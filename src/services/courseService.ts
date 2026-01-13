/**
 * Course Service
 * Fetches courses from Google Apps Script APIs (Physics, Chemistry, Mathematics)
 * Data is stored in Google Sheets organized by subject and concept type
 */

import {
	getCached,
	setCached,
	CACHE_KEYS,
	CACHE_DURATION,
} from './cacheService';

export interface Course {
	id: string;
	title: string;
	subject: string;
	concept: string;
	chapterName: string;
	courseName?: string; // Main course name (top hierarchy)
	videoName?: string;
	thumbnailUrl: string;
	videoUrl: string;
	price: number;
	expiryDate?: string; // ISO date string - after this date, course requires payment even for code users
	createdAt: string;
	updatedAt: string;
}

export interface CourseGroup {
	subject: string;
	concepts: {
		concept: string;
		courses: Course[];
	}[];
}

export interface Chapter {
	id: string;
	name: string;
	number: number;
	subject: string;
	standard: string;
	courseId?: string;
}

export interface Topic {
	id: string;
	chapter_id: string;
	title: string;
	description?: string;
	youtube_link: string;
	thumbnail_url?: string;
	duration_minutes?: number;
	order_index: number;
	is_published: boolean;
}

/**
 * Fetch courses from a specific subject API with retry logic
 */
async function fetchCoursesFromAPI(
	apiUrl: string,
	subject: string,
	standard?: string,
	retries: number = 2
): Promise<Course[]> {
	for (let attempt = 0; attempt <= retries; attempt++) {
		try {
			// Add timeout to prevent hanging requests
			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 second timeout for better reliability

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					action: 'listCourses',
					concept: '', // Get all concepts
					standard: standard || '', // Filter by user's standard
				}),
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			// Check if response is OK
			if (!response.ok) {
				const errorText = await response.text();
				console.warn(
					`${subject} API returned status ${response.status}: ${errorText.substring(0, 100)}`
				);
				if (attempt < retries) continue; // Retry
				return [];
			}

			// Check if response is JSON
			const contentType = response.headers.get('content-type');
			if (!contentType || !contentType.includes('application/json')) {
				const text = await response.text();
				console.warn(
					`${subject} API returned non-JSON response: ${text.substring(0, 200)}`
				);
				if (attempt < retries) continue; // Retry
				return [];
			}

			// Parse JSON safely
			let data;
			try {
				data = await response.json();
			} catch (parseError) {
				const text = await response.text();
				console.error(
					`${subject} API JSON parse error. Response: ${text.substring(0, 200)}`,
					parseError
				);
				if (attempt < retries) continue; // Retry
				return [];
			}

			if (data.success && data.courses) {
				// Transform the data to match our Course interface
				return data.courses.map((course: any, index: number) => ({
					id: `${subject}-${course.concept || 'unknown'}-${index}-${course.createdAt || Date.now()}`,
					title: course.chapterName || 'Untitled Chapter',
					subject: subject,
					concept: course.concept || 'Unknown',
					chapterName: course.chapterName || '',
					videoName: course.videoName || course.chapterName || '',
					thumbnailUrl: course.thumbnailUrl || '',
					videoUrl: course.videoUrl || '',
					price: course.price || 0,
					createdAt: course.createdAt || '',
					updatedAt: course.updatedAt || '',
				}));
			}

			return [];
		} catch (error: any) {
			const isAbortError = error?.name === 'AbortError';
			const isNetworkError =
				error?.message?.includes('Network request failed') ||
				error?.message?.includes('Failed to fetch') ||
				error?.name === 'TypeError' ||
				isAbortError;

			if (isNetworkError && attempt < retries) {
				// Wait before retrying (exponential backoff)
				const delay = Math.min(1000 * Math.pow(2, attempt), 5000);
				if (isAbortError) {
					console.warn(
						`${subject} request timed out (attempt ${attempt + 1}/${retries + 1}), retrying in ${delay}ms...`
					);
				} else {
					console.warn(
						`${subject} network error (attempt ${attempt + 1}/${retries + 1}), retrying in ${delay}ms...`
					);
				}
				await new Promise((resolve) => setTimeout(resolve, delay));
				continue;
			}

			// Log error appropriately
			if (isAbortError) {
				console.warn(
					`${subject} courses request timed out after ${retries + 1} attempts. Using cached data if available.`
				);
			} else {
				console.error(`Error fetching ${subject} courses (attempt ${attempt + 1}):`, error);
			}
			
			if (attempt === retries) {
				// Last attempt failed
				return [];
			}
		}
	}

	return [];
}

/**
 * Fetch all courses from all subjects
 */
export async function fetchCourses(standard?: string): Promise<Course[]> {
	try {
		const cacheKey = CACHE_KEYS.ALL_COURSES(standard);
		
		// Try to load from cache first
		const cached = await getCached<Course[]>(cacheKey, CACHE_DURATION.COURSES);
		if (cached) {
			// Return cached data immediately, then refresh in background
			(async () => {
				try {
					const fresh = await fetchCoursesFresh(standard);
					if (fresh.length > 0) {
						await setCached(cacheKey, fresh);
					}
				} catch (error) {
					console.error('Error refreshing courses in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh data
		return await fetchCoursesFresh(standard);
	} catch (error) {
		console.error('Error fetching courses:', error);
		return [];
	}
}

/**
 * Fetch courses fresh from API (internal function)
 * Uses Promise.allSettled so one failure doesn't break all
 */
async function fetchCoursesFresh(standard?: string): Promise<Course[]> {
	try {
		const physicsApiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL;
		const chemistryApiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL;
		const mathematicsApiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL;

		if (!physicsApiUrl || !chemistryApiUrl || !mathematicsApiUrl) {
			console.error('Course API URLs not configured');
			return [];
		}

		// Fetch courses from all subjects in parallel
		// Use allSettled so one failure doesn't break all
		const results = await Promise.allSettled([
			fetchCoursesFromAPI(physicsApiUrl, 'Physics', standard),
			fetchCoursesFromAPI(chemistryApiUrl, 'Chemistry', standard),
			fetchCoursesFromAPI(mathematicsApiUrl, 'Mathematics', standard),
		]);

		// Extract successful results
		const physicsCourses =
			results[0].status === 'fulfilled' ? results[0].value : [];
		const chemistryCourses =
			results[1].status === 'fulfilled' ? results[1].value : [];
		const mathematicsCourses =
			results[2].status === 'fulfilled' ? results[2].value : [];

		// Log any failures
		results.forEach((result, index) => {
			if (result.status === 'rejected') {
				const subjects = ['Physics', 'Chemistry', 'Mathematics'];
				console.error(
					`Failed to fetch ${subjects[index]} courses:`,
					result.reason
				);
			}
		});

		// Combine all courses (empty arrays for failed requests)
		const allCourses = [
			...physicsCourses,
			...chemistryCourses,
			...mathematicsCourses,
		];

		// Only cache if we got at least some courses
		if (allCourses.length > 0) {
			const cacheKey = CACHE_KEYS.ALL_COURSES(standard);
			await setCached(cacheKey, allCourses);
		}

		return allCourses;
	} catch (error) {
		console.error('Error fetching courses fresh:', error);
		return [];
	}
}

/**
 * Fetch courses grouped by subject and concept type (hierarchical)
 */
export async function fetchCoursesGrouped(standard?: string): Promise<CourseGroup[]> {
	try {
		const allCourses = await fetchCourses(standard);

		// Group by subject
		const subjectGroups = new Map<string, Map<string, Course[]>>();

		allCourses.forEach((course) => {
			if (!subjectGroups.has(course.subject)) {
				subjectGroups.set(course.subject, new Map());
			}

			const conceptMap = subjectGroups.get(course.subject)!;
			if (!conceptMap.has(course.concept)) {
				conceptMap.set(course.concept, []);
			}

			conceptMap.get(course.concept)!.push(course);
		});

		// Convert to array format
		const result: CourseGroup[] = [];
		subjectGroups.forEach((conceptMap, subject) => {
			const concepts: { concept: string; courses: Course[] }[] = [];
			conceptMap.forEach((courses, concept) => {
				concepts.push({ concept, courses });
			});
			result.push({ subject, concepts });
		});

		return result;
	} catch (error) {
		console.error('Error fetching grouped courses:', error);
		return [];
	}
}

/**
 * Fetch courses by subject
 */
export async function fetchCoursesBySubject(subject: string, standard?: string): Promise<Course[]> {
	try {
		const cacheKey = CACHE_KEYS.COURSES_BY_SUBJECT(subject, standard);
		
		// Try cache first
		const cached = await getCached<Course[]>(cacheKey, CACHE_DURATION.COURSES);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const allCourses = await fetchCourses(standard);
					const filtered = allCourses.filter((course) => course.subject === subject);
					if (filtered.length > 0) {
						await setCached(cacheKey, filtered);
					}
				} catch (error) {
					console.error('Error refreshing courses by subject in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch and filter
		const allCourses = await fetchCourses(standard);
		const filtered = allCourses.filter((course) => course.subject === subject);
		
		// Cache the filtered results
		if (filtered.length > 0) {
			await setCached(cacheKey, filtered);
		}
		
		return filtered;
	} catch (error) {
		console.error('Error fetching courses by subject:', error);
		return [];
	}
}

/**
 * Fetch course with all chapters and topics
 */
export async function fetchCourseDetails(courseId: string): Promise<{
	course: Course | null;
	chapters: (Chapter & { topics: Topic[] })[];
}> {
	try {
		// Fetch course
		const { data: course, error: courseError } = await supabase
			.from('courses')
			.select('*')
			.eq('id', courseId)
			.eq('is_published', true)
			.single();

		if (courseError || !course) {
			console.error('Error fetching course:', courseError);
			return { course: null, chapters: [] };
		}

		// Fetch chapters with topics
		const { data: chapters, error: chaptersError } = await supabase
			.from('chapters')
			.select(`
				*,
				topics (*)
			`)
			.eq('course_id', courseId)
			.order('order_index', { ascending: true });

		if (chaptersError) {
			console.error('Error fetching chapters:', chaptersError);
			return { course, chapters: [] };
		}

		// Sort topics within each chapter
		const chaptersWithSortedTopics = (chapters || []).map((chapter: any) => ({
			...chapter,
			topics: (chapter.topics || [])
				.filter((topic: Topic) => topic.is_published)
				.sort((a: Topic, b: Topic) => a.order_index - b.order_index)
		}));

		return {
			course,
			chapters: chaptersWithSortedTopics
		};
	} catch (error) {
		console.error('Error fetching course details:', error);
		return { course: null, chapters: [] };
	}
}

/**
 * Fetch chapters for a subject
 * @param subject - The subject (Physics, Chemistry, Mathematics)
 * @param standard - The standard/grade level
 * @param courseName - Optional course name to filter chapters (reduces data load)
 */
export async function fetchChapters(subject: string, standard?: string, courseName?: string): Promise<Chapter[]> {
	try {
		const cacheKey = CACHE_KEYS.CHAPTERS(subject, standard, courseName);
		
		// Try cache first
		const cached = await getCached<Chapter[]>(cacheKey, CACHE_DURATION.CHAPTERS);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const fresh = await fetchChaptersFresh(subject, standard, courseName);
					if (fresh.length > 0) {
						await setCached(cacheKey, fresh);
					}
				} catch (error) {
					console.error('Error refreshing chapters in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh
		return await fetchChaptersFresh(subject, standard, courseName);
	} catch (error) {
		console.error(`Error fetching ${subject} chapters:`, error);
		return [];
	}
}

/**
 * Fetch chapters fresh from API (internal function)
 */
async function fetchChaptersFresh(subject: string, standard?: string, courseName?: string): Promise<Chapter[]> {
	try {
		// Determine API URL based on subject
		let apiUrl = '';
		if (subject === 'Physics') {
			apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
		} else if (subject === 'Chemistry') {
			apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
		} else if (subject === 'Mathematics') {
			apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
		}

		if (!apiUrl) {
			console.error(`${subject} API URL not configured`);
			return [];
		}

		const requestBody: any = {
			action: 'listChapters',
			subject: subject,
			standard: standard || '',
		};

		// Add courseName filter if provided to reduce data load
		if (courseName) {
			requestBody.courseName = courseName;
		}

		// Add timeout
		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 second timeout

		const response = await fetch(apiUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(requestBody),
			signal: controller.signal,
		});

		clearTimeout(timeoutId);

		// Check response status
		if (!response.ok) {
			console.warn(`${subject} chapters API returned status ${response.status}`);
			return [];
		}

		// Check if response is JSON
		const contentType = response.headers.get('content-type');
		if (!contentType || !contentType.includes('application/json')) {
			const text = await response.text();
			console.warn(`${subject} chapters API returned non-JSON: ${text.substring(0, 200)}`);
			return [];
		}

		let data;
		try {
			data = await response.json();
		} catch (parseError) {
			const text = await response.text();
			console.error(`${subject} chapters JSON parse error: ${text.substring(0, 200)}`, parseError);
			return [];
		}

		if (data.success && data.chapters) {
			let chapters = data.chapters.map((chapter: any, index: number) => ({
				id: chapter.id || `${subject}-chapter-${index}`,
				name: chapter.name || chapter.title || `Chapter ${index + 1}`,
				number: chapter.number || index + 1,
				subject: subject,
				standard: chapter.standard || standard || '',
				courseId: chapter.courseId || '',
			}));

			// Additional client-side filtering if courseName was provided but backend didn't filter
			if (courseName) {
				chapters = chapters.filter((ch: Chapter) => 
					!ch.courseId || ch.courseId === courseName || (chapter as any).courseName === courseName
				);
			}

			// Cache the results
			const cacheKey = CACHE_KEYS.CHAPTERS(subject, standard, courseName);
			await setCached(cacheKey, chapters);
			
			return chapters;
		}

		return [];
	} catch (error: any) {
		if (error?.name === 'AbortError') {
			console.warn(`${subject} chapters request timed out`);
		} else {
			console.error(`Error fetching ${subject} chapters fresh:`, error);
		}
		return [];
	}
}

/**
 * Fetch concepts for a chapter
 */
export async function fetchConceptsForChapter(subject: string, chapterNumber: number, standard?: string): Promise<string[]> {
	try {
		// Determine API URL based on subject
		let apiUrl = '';
		if (subject === 'Physics') {
			apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
		} else if (subject === 'Chemistry') {
			apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
		} else if (subject === 'Mathematics') {
			apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
		}

		if (!apiUrl) {
			console.error(`${subject} API URL not configured`);
			return [];
		}

		// Fetch videos and PDFs to determine which concepts exist
		// Use allSettled so one failure doesn't break both
		const results = await Promise.allSettled([
			(async () => {
				try {
					const controller = new AbortController();
					const timeoutId = setTimeout(() => controller.abort(), 15000);
					const response = await fetch(apiUrl, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							action: 'listVideos',
							chapterNumber: chapterNumber,
							concept: '',
							standard: standard || '',
						}),
						signal: controller.signal,
					});
					clearTimeout(timeoutId);
					if (!response.ok) return null;
					const contentType = response.headers.get('content-type');
					if (!contentType || !contentType.includes('application/json')) return null;
					return await response.json();
				} catch (error) {
					console.warn(`Error fetching videos for concepts (${subject}):`, error);
					return null;
				}
			})(),
			(async () => {
				try {
					const controller = new AbortController();
					const timeoutId = setTimeout(() => controller.abort(), 15000);
					const response = await fetch(apiUrl, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							action: 'listPDFs',
							chapterNumber: chapterNumber,
							concept: '',
							standard: standard || '',
						}),
						signal: controller.signal,
					});
					clearTimeout(timeoutId);
					if (!response.ok) return null;
					const contentType = response.headers.get('content-type');
					if (!contentType || !contentType.includes('application/json')) return null;
					return await response.json();
				} catch (error) {
					console.warn(`Error fetching PDFs for concepts (${subject}):`, error);
					return null;
				}
			})(),
		]);

		const videosData = results[0].status === 'fulfilled' ? results[0].value : null;
		const pdfsData = results[1].status === 'fulfilled' ? results[1].value : null;

		const conceptsSet = new Set<string>();
		
		if (videosData.success && videosData.videos) {
			videosData.videos.forEach((video: any) => {
				if (video.concept) conceptsSet.add(video.concept);
			});
		}

		if (pdfsData.success && pdfsData.pdfs) {
			pdfsData.pdfs.forEach((pdf: any) => {
				if (pdf.concept) conceptsSet.add(pdf.concept);
			});
		}

		return Array.from(conceptsSet);
	} catch (error) {
		console.error(`Error fetching concepts for ${subject} chapter ${chapterNumber}:`, error);
		return [];
	}
}

/**
 * Fetch videos for a chapter and concept
 */
export async function fetchVideosForChapterConcept(subject: string, chapterNumber: number, concept: string, standard?: string): Promise<Course[]> {
	try {
		const cacheKey = CACHE_KEYS.VIDEOS(subject, chapterNumber, concept, standard);
		
		// Try cache first
		const cached = await getCached<Course[]>(cacheKey, CACHE_DURATION.VIDEOS);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const fresh = await fetchVideosForChapterConceptFresh(subject, chapterNumber, concept, standard);
					if (fresh.length > 0) {
						await setCached(cacheKey, fresh);
					}
				} catch (error) {
					console.error('Error refreshing videos in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh
		return await fetchVideosForChapterConceptFresh(subject, chapterNumber, concept, standard);
	} catch (error) {
		console.error(`Error fetching videos for ${subject} chapter ${chapterNumber} concept ${concept}:`, error);
		return [];
	}
}

/**
 * Fetch videos fresh from API (internal function)
 */
async function fetchVideosForChapterConceptFresh(subject: string, chapterNumber: number, concept: string, standard?: string): Promise<Course[]> {
	try {
		let apiUrl = '';
		if (subject === 'Physics') {
			apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
		} else if (subject === 'Chemistry') {
			apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
		} else if (subject === 'Mathematics') {
			apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
		}

		if (!apiUrl) {
			console.error(`${subject} API URL not configured`);
			return [];
		}

		// Add timeout
		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 second timeout

		const response = await fetch(apiUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				action: 'listVideos',
				chapterNumber: chapterNumber,
				concept: concept,
				standard: standard || '',
			}),
			signal: controller.signal,
		});

		clearTimeout(timeoutId);

		// Check response status
		if (!response.ok) {
			console.warn(`${subject} videos API returned status ${response.status}`);
			return [];
		}

		// Check if response is JSON
		const contentType = response.headers.get('content-type');
		if (!contentType || !contentType.includes('application/json')) {
			const text = await response.text();
			console.warn(`${subject} videos API returned non-JSON: ${text.substring(0, 200)}`);
			return [];
		}

		let data;
		try {
			data = await response.json();
		} catch (parseError) {
			const text = await response.text();
			console.error(`${subject} videos JSON parse error: ${text.substring(0, 200)}`, parseError);
			return [];
		}

		if (data.success && data.videos) {
			const videos = data.videos.map((video: any, index: number) => ({
				id: video.id || `${subject}-${chapterNumber}-${concept}-${index}`,
				title: video.videoName || `Video ${index + 1}`,
				subject: subject,
				concept: concept,
				chapterName: `Chapter ${chapterNumber}`,
				videoName: video.videoName || '',
				thumbnailUrl: '',
				videoUrl: video.videoUrl || '',
				price: 0,
				createdAt: video.createdAt || '',
				updatedAt: video.updatedAt || '',
			}));

			// Cache the results
			const cacheKey = CACHE_KEYS.VIDEOS(subject, chapterNumber, concept, standard);
			await setCached(cacheKey, videos);
			
			return videos;
		}

		return [];
	} catch (error: any) {
		if (error?.name === 'AbortError') {
			console.warn(`${subject} videos request timed out`);
		} else if (error?.message?.includes('Network request failed')) {
			console.warn(`${subject} videos network request failed`);
		} else {
			console.error(`Error fetching videos fresh for ${subject} chapter ${chapterNumber} concept ${concept}:`, error);
		}
		return [];
	}
}

/**
 * Extract video ID from YouTube URL
 */
export function extractVideoId(url: string): string | null {
	const patterns = [
		/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
		/youtube\.com\/v\/([^&\n?#]+)/
	];

	for (const pattern of patterns) {
		const match = url.match(pattern);
		if (match) {
			return match[1];
		}
	}

	return null;
}

