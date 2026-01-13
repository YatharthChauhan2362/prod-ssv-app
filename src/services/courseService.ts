/**
 * Course Service
 * Fetches courses from Google Apps Script APIs (Physics, Chemistry, Mathematics)
 * Data is stored in Google Sheets organized by subject and concept type
 */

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
 * Fetch courses from a specific subject API
 */
async function fetchCoursesFromAPI(apiUrl: string, subject: string, standard?: string): Promise<Course[]> {
	try {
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
		});

		const data = await response.json();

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
	} catch (error) {
		console.error(`Error fetching ${subject} courses:`, error);
		return [];
	}
}

/**
 * Fetch all courses from all subjects
 */
export async function fetchCourses(standard?: string): Promise<Course[]> {
	try {
		const physicsApiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL;
		const chemistryApiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL;
		const mathematicsApiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL;

		if (!physicsApiUrl || !chemistryApiUrl || !mathematicsApiUrl) {
			console.error('Course API URLs not configured');
			return [];
		}

		// Fetch courses from all subjects in parallel
		const [physicsCourses, chemistryCourses, mathematicsCourses] = await Promise.all([
			fetchCoursesFromAPI(physicsApiUrl, 'Physics', standard),
			fetchCoursesFromAPI(chemistryApiUrl, 'Chemistry', standard),
			fetchCoursesFromAPI(mathematicsApiUrl, 'Mathematics', standard),
		]);

		// Combine all courses
		return [...physicsCourses, ...chemistryCourses, ...mathematicsCourses];
	} catch (error) {
		console.error('Error fetching courses:', error);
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
		const allCourses = await fetchCourses(standard);
		return allCourses.filter((course) => course.subject === subject);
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

		const response = await fetch(apiUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(requestBody),
		});

		const data = await response.json();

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

			return chapters;
		}

		return [];
	} catch (error) {
		console.error(`Error fetching ${subject} chapters:`, error);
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
		const [videosResponse, pdfsResponse] = await Promise.all([
			fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'listVideos',
					chapterNumber: chapterNumber,
					concept: '',
					standard: standard || '',
				}),
			}),
			fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'listPDFs',
					chapterNumber: chapterNumber,
					concept: '',
					standard: standard || '',
				}),
			}),
		]);

		const videosData = await videosResponse.json();
		const pdfsData = await pdfsResponse.json();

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

		const response = await fetch(apiUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				action: 'listVideos',
				chapterNumber: chapterNumber,
				concept: concept,
				standard: standard || '',
			}),
		});

		const data = await response.json();

		if (data.success && data.videos) {
			return data.videos.map((video: any, index: number) => ({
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
		}

		return [];
	} catch (error) {
		console.error(`Error fetching videos for ${subject} chapter ${chapterNumber} concept ${concept}:`, error);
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

