/**
 * AI Service - OpenRouter Integration
 * Production-ready with token optimization and caching
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Use environment variable or fallback to app.json config
const OPENROUTER_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || Constants.expoConfig?.extra?.openRouterApiKey || '';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

if (!OPENROUTER_API_KEY) {
	console.warn('⚠️ OPENROUTER_API_KEY not found. Please set EXPO_PUBLIC_OPENROUTER_API_KEY or add openRouterApiKey to app.json extra config.');
}

// Cache for common questions to reduce API calls
const CACHE_PREFIX = '@ai_cache_';
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

interface CacheEntry {
	response: string;
	timestamp: number;
}

interface AIContext {
	subject?: string;
	chapter?: string;
	standard?: string;
	userName?: string;
	courseList?: string[];
}

/**
 * Get cached AI response if available
 */
async function getCachedResponse(question: string): Promise<string | null> {
	try {
		const cacheKey = `${CACHE_PREFIX}${question.toLowerCase().trim()}`;
		const cached = await AsyncStorage.getItem(cacheKey);
		if (!cached) return null;

		const entry: CacheEntry = JSON.parse(cached);
		const age = Date.now() - entry.timestamp;

		if (age > CACHE_DURATION) {
			await AsyncStorage.removeItem(cacheKey);
			return null;
		}

		return entry.response;
	} catch (error) {
		console.error('Error reading AI cache:', error);
		return null;
	}
}

/**
 * Cache AI response
 */
async function cacheResponse(question: string, response: string): Promise<void> {
	try {
		const cacheKey = `${CACHE_PREFIX}${question.toLowerCase().trim()}`;
		const entry: CacheEntry = {
			response,
			timestamp: Date.now(),
		};
		await AsyncStorage.setItem(cacheKey, JSON.stringify(entry));
	} catch (error) {
		console.error('Error caching AI response:', error);
	}
}

/**
 * Build optimized prompt with context
 * Minimizes token usage while providing clear educational guidance
 */
function buildPrompt(question: string, context?: AIContext): string {
	let prompt = 'You are SSV AI, an expert tutor for Shree Siddhivinayak Classes. Help students with Physics, Chemistry, and Mathematics (standards 8-12). Focus on NEET, GUJCET, and GHSEB exam preparation. Provide clear, concise explanations in simple language. Explain concepts step-by-step when needed.';
	
	if (context) {
		if (context.subject) {
			prompt += ` Subject: ${context.subject}.`;
		}
		if (context.chapter) {
			prompt += ` Chapter: ${context.chapter}.`;
		}
		if (context.standard) {
			prompt += ` Standard: ${context.standard}.`;
		}
		if (context.courseList && context.courseList.length > 0) {
			prompt += ` Available courses: ${context.courseList.slice(0, 5).join(', ')}.`;
		}
	}
	
	prompt += `\n\nQuestion: ${question}\n\nAnswer (in markdown format, use hashtags and bold text):`;
	
	return prompt;
}

/**
 * Call OpenRouter API with optimized token usage and retry logic
 */
async function callOpenRouterAPI(prompt: string, retries: number = 3): Promise<string> {
	for (let attempt = 0; attempt < retries; attempt++) {
		try {
			const response = await fetch(OPENROUTER_API_URL, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
					'HTTP-Referer': 'https://ssv-learning.app', // Optional: for analytics
					'X-Title': 'SSV Learning App', // Optional: for analytics
				},
				body: JSON.stringify({
					model: 'mistralai/ministral-3b', // Fast and cost-effective model
					messages: [
						{
							role: 'user',
							content: prompt,
						},
					],
							max_tokens: 2000, // Increased for full study plan responses
					temperature: 0.7,
				}),
			});

			if (!response.ok) {
				const errorText = await response.text();
				let errorData;
				try {
					errorData = JSON.parse(errorText);
				} catch {
					errorData = { error: { message: errorText } };
				}

				// Handle 429 (rate limit) with retry delay
				if (response.status === 429) {
					const retryAfter = response.headers.get('retry-after');
					const delaySeconds = retryAfter ? parseInt(retryAfter) : 30;
					
					if (attempt < retries - 1) {
						console.log(`Rate limit exceeded. Retrying in ${delaySeconds} seconds... (Attempt ${attempt + 1}/${retries})`);
						await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
						continue;
					}
					
					throw new Error('API rate limit exceeded. Please try again later.');
				}

				console.error('OpenRouter API error:', errorText);
				throw new Error(`API error: ${response.status}`);
			}

			const data = await response.json();
			
			if (data.choices && data.choices[0] && data.choices[0].message?.content) {
				return data.choices[0].message.content;
			}

			throw new Error('Invalid response format');
		} catch (error: any) {
			// If it's the last attempt, throw the error
			if (attempt === retries - 1) {
				console.error('Error calling OpenRouter API:', error);
				throw error;
			}
			
			// For other errors, wait a bit before retrying
			if (error.message && !error.message.includes('rate limit')) {
				await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
			}
		}
	}
	
	throw new Error('Failed to call API after retries');
}

/**
 * Ask AI a question with context and caching
 */
export async function askAI(
	question: string,
	context?: AIContext
): Promise<string> {
	try {
		// Check cache first
		const cached = await getCachedResponse(question);
		if (cached) {
			return cached;
		}

		// Build optimized prompt
		const prompt = buildPrompt(question, context);

		// Call API
		const response = await callOpenRouterAPI(prompt);

		// Cache the response
		await cacheResponse(question, response);

		return response;
	} catch (error: any) {
		console.error('Error in askAI:', error);
		
		// Fallback responses with helpful messages
		if (error.message?.includes('quota') || error.message?.includes('429') || error.message?.includes('exceeded')) {
			return 'I\'ve reached my usage limit. Please wait a moment and try again, or contact support if this persists.';
		}
		
		if (error.message?.includes('network') || error.message?.includes('fetch')) {
			return 'Network error. Please check your connection and try again.';
		}
		
		return 'Sorry, I encountered an error. Please try again in a moment.';
	}
}

/**
 * Get course suggestions based on question
 * Analyzes question to suggest relevant courses
 */
export async function getCourseSuggestions(
	question: string,
	availableCourses: Array<{ subject: string; chapterName: string; id: string }>
): Promise<Array<{ subject: string; chapterName: string; id: string }>> {
	try {
		if (availableCourses.length === 0) return [];

		// Build concise prompt for course suggestion
		const courseList = availableCourses
			.slice(0, 20) // Limit to reduce tokens
			.map(c => `${c.subject} - ${c.chapterName}`)
			.join(', ');

		const prompt = `Based on this question: "${question}", suggest 3-5 most relevant courses from this list: ${courseList}. 
		Respond ONLY with course names in format: "Subject - Chapter Name", one per line.`;

		const response = await callOpenRouterAPI(prompt);
		
		// Parse response to find matching courses
		const suggestions: Array<{ subject: string; chapterName: string; id: string }> = [];
		const lines = response.split('\n').filter((line: string) => line.trim());

		for (const line of lines.slice(0, 5)) {
			const match = availableCourses.find(course => 
				line.includes(course.subject) && line.includes(course.chapterName)
			);
			if (match && !suggestions.find(s => s.id === match.id)) {
				suggestions.push(match);
			}
		}

		return suggestions;
	} catch (error) {
		console.error('Error getting course suggestions:', error);
		return [];
	}
}

/**
 * Generate personalized study plan based on exam date and user progress
 */
export async function generateStudyPlan(context: {
	examType: string;
	examDate: string;
	daysUntilExam: number;
	standard?: string;
	progressSummary?: {
		totalVideos: number;
		completedVideos: number;
		subjects: string[];
		totalWatchTime: number;
	};
	courseList?: string;
	additionalDetails?: string;
}): Promise<string> {
	try {
		// Build comprehensive prompt for study plan generation
		let prompt = 'You are SSV AI, an expert study planner for Shree Siddhivinayak Classes. Generate a detailed, personalized study plan for exam preparation.\n\n';
		
		prompt += `Exam Information:\n`;
		prompt += `- Exam Type: ${context.examType}\n`;
		prompt += `- Exam Date: ${context.examDate}\n`;
		prompt += `- Days Until Exam: ${context.daysUntilExam} days\n`;
		
		if (context.standard) {
			prompt += `- Student Standard: ${context.standard}\n`;
		}
		
		if (context.progressSummary) {
			prompt += `\nCurrent Progress:\n`;
			prompt += `- Total Videos Watched: ${context.progressSummary.totalVideos}\n`;
			prompt += `- Completed Videos: ${context.progressSummary.completedVideos}\n`;
			prompt += `- Subjects Studied: ${context.progressSummary.subjects.join(', ') || 'None'}\n`;
			const hoursWatched = Math.round(context.progressSummary.totalWatchTime / 3600);
			prompt += `- Total Study Time: ${hoursWatched} hours\n`;
		}
		
		if (context.courseList) {
			prompt += `\nAvailable Courses: ${context.courseList}\n`;
		}
		
		if (context.additionalDetails && context.additionalDetails.trim()) {
			prompt += `\nAdditional Student Information:\n${context.additionalDetails}\n`;
		}
		
		prompt += `\nGenerate a comprehensive study plan that includes:\n`;
		prompt += `1. **Overview**: Brief summary of the study plan strategy\n`;
		prompt += `2. **Weekly Breakdown**: Week-by-week schedule for the next ${Math.ceil(context.daysUntilExam / 7)} weeks\n`;
		prompt += `3. **Daily Schedule**: Sample daily study routine (hours per day, subjects to focus)\n`;
		prompt += `4. **Course Recommendations**: Specific courses/chapters to prioritize\n`;
		prompt += `5. **Study Tips**: Exam-specific preparation tips\n`;
		prompt += `6. **Revision Strategy**: When and how to revise completed topics\n`;
		prompt += `\nFormat your response using markdown with headings (###), bold text (**text**), and hashtags (#topic) for better readability.\n`;
		prompt += `Make the plan realistic, achievable, and tailored to the available time.`;
		
		// Call API
		const response = await callOpenRouterAPI(prompt);
		
		return response;
	} catch (error: any) {
		console.error('Error generating study plan:', error);
		
		// Fallback responses
		if (error.message?.includes('quota') || error.message?.includes('429')) {
			throw new Error('API quota exceeded. Please try again later.');
		}
		if (error.message?.includes('network') || error.message?.includes('fetch')) {
			throw new Error('Network error. Please check your connection and try again.');
		}
		
		throw new Error('Failed to generate study plan. Please try again.');
	}
}

/**
 * Clear AI cache
 */
export async function clearAICache(): Promise<void> {
	try {
		const keys = await AsyncStorage.getAllKeys();
		const cacheKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));
		await AsyncStorage.multiRemove(cacheKeys);
	} catch (error) {
		console.error('Error clearing AI cache:', error);
	}
}
