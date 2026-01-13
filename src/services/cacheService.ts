/**
 * Comprehensive Cache Service
 * Provides caching for all app data with automatic expiration and background refresh
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@app_cache_';

// Cache durations in milliseconds
export const CACHE_DURATION = {
	COURSES: 24 * 60 * 60 * 1000, // 24 hours
	CHAPTERS: 24 * 60 * 60 * 1000, // 24 hours
	CONCEPTS: 24 * 60 * 60 * 1000, // 24 hours
	VIDEOS: 12 * 60 * 60 * 1000, // 12 hours
	PDFS: 12 * 60 * 60 * 1000, // 12 hours
	LIVE_STREAMS: 5 * 60 * 1000, // 5 minutes
	PAID_COURSES: 6 * 60 * 60 * 1000, // 6 hours
	USER_PROGRESS: 30 * 60 * 1000, // 30 minutes
	USER_DOWNLOADS: 30 * 60 * 1000, // 30 minutes
	REVIEWS: 2 * 60 * 60 * 1000, // 2 hours
	NOTIFICATIONS: 5 * 60 * 1000, // 5 minutes
	USER_PROFILE: 24 * 60 * 60 * 1000, // 24 hours
	PAYMENTS: 1 * 60 * 60 * 1000, // 1 hour
};

interface CacheEntry<T> {
	data: T;
	timestamp: number;
	version?: number; // For cache invalidation
}

/**
 * Get cached data if still valid
 */
export async function getCached<T>(
	key: string,
	maxAge: number = CACHE_DURATION.COURSES
): Promise<T | null> {
	try {
		const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
		if (!cached) return null;

		const entry: CacheEntry<T> = JSON.parse(cached);
		const age = Date.now() - entry.timestamp;

		if (age > maxAge) {
			// Cache expired, remove it
			await AsyncStorage.removeItem(`${CACHE_PREFIX}${key}`);
			return null;
		}

		return entry.data;
	} catch (error) {
		console.error(`Error reading cache for key ${key}:`, error);
		return null;
	}
}

/**
 * Store data in cache
 */
export async function setCached<T>(
	key: string,
	data: T,
	version?: number
): Promise<void> {
	try {
		const entry: CacheEntry<T> = {
			data,
			timestamp: Date.now(),
			version,
		};
		await AsyncStorage.setItem(
			`${CACHE_PREFIX}${key}`,
			JSON.stringify(entry)
		);
	} catch (error) {
		console.error(`Error writing cache for key ${key}:`, error);
	}
}

/**
 * Remove cached data
 */
export async function removeCached(key: string): Promise<void> {
	try {
		await AsyncStorage.removeItem(`${CACHE_PREFIX}${key}`);
	} catch (error) {
		console.error(`Error removing cache for key ${key}:`, error);
	}
}

/**
 * Clear all app cache
 */
export async function clearAllCache(): Promise<void> {
	try {
		const keys = await AsyncStorage.getAllKeys();
		const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
		await AsyncStorage.multiRemove(cacheKeys);
		console.log('✅ Cleared all app cache');
	} catch (error) {
		console.error('Error clearing all cache:', error);
	}
}

/**
 * Clear cache by pattern (e.g., all courses cache)
 */
export async function clearCacheByPattern(pattern: string): Promise<void> {
	try {
		const keys = await AsyncStorage.getAllKeys();
		const cacheKeys = keys.filter(
			(key) =>
				key.startsWith(CACHE_PREFIX) && key.includes(pattern)
		);
		await AsyncStorage.multiRemove(cacheKeys);
		console.log(`✅ Cleared cache matching pattern: ${pattern}`);
	} catch (error) {
		console.error('Error clearing cache by pattern:', error);
	}
}

/**
 * Get cache age in milliseconds
 */
export async function getCacheAge(key: string): Promise<number | null> {
	try {
		const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
		if (!cached) return null;

		const entry: CacheEntry<any> = JSON.parse(cached);
		return Date.now() - entry.timestamp;
	} catch (error) {
		return null;
	}
}

/**
 * Check if cache exists and is valid
 */
export async function isCacheValid(
	key: string,
	maxAge: number = CACHE_DURATION.COURSES
): Promise<boolean> {
	const age = await getCacheAge(key);
	if (age === null) return false;
	return age <= maxAge;
}

/**
 * Cache keys for different data types
 */
export const CACHE_KEYS = {
	// Courses
	ALL_COURSES: (standard?: string) => `all_courses_${standard || 'all'}`,
	COURSES_BY_SUBJECT: (subject: string, standard?: string) =>
		`courses_${subject}_${standard || 'all'}`,
	COURSES_GROUPED: (standard?: string) => `courses_grouped_${standard || 'all'}`,
	
	// Chapters
	CHAPTERS: (subject: string, standard?: string, courseName?: string) =>
		`chapters_${subject}_${standard || 'all'}_${courseName || 'all'}`,
	
	// Concepts
	CONCEPTS: (subject: string, chapterNumber: number, standard?: string) =>
		`concepts_${subject}_${chapterNumber}_${standard || 'all'}`,
	
	// Videos
	VIDEOS: (
		subject: string,
		chapterNumber: number,
		concept: string,
		standard?: string
	) =>
		`videos_${subject}_${chapterNumber}_${concept}_${standard || 'all'}`,
	
	// PDFs
	PDFS: (
		subject: string,
		chapterNumber: number,
		concept: string,
		standard?: string
	) =>
		`pdfs_${subject}_${chapterNumber}_${concept}_${standard || 'all'}`,
	
	// Live streams
	LIVE_STREAMS: 'live_streams',
	UPCOMING_LIVE_STREAMS: 'upcoming_live_streams',
	
	// User data
	PAID_COURSES: (studentId: string) => `paid_courses_${studentId}`,
	USER_PROGRESS: (studentId: string) => `user_progress_${studentId}`,
	USER_DOWNLOADS: (studentId: string) => `user_downloads_${studentId}`,
	USER_PAYMENTS: (studentId: string) => `user_payments_${studentId}`,
	
	// Reviews
	REVIEWS: 'reviews',
	
	// Featured course
	FEATURED_COURSE: (standard?: string) => `featured_course_${standard || 'all'}`,
};

/**
 * Preload critical data for immediate display
 * Call this on app startup or login
 */
export async function preloadCriticalData(
	standard?: string,
	studentId?: string
): Promise<void> {
	try {
		console.log('🔄 Preloading critical data...');
		const preloadPromises: Promise<any>[] = [];

		// Preload courses (most important)
		if (standard) {
			preloadPromises.push(
				getCached(CACHE_KEYS.ALL_COURSES(standard), CACHE_DURATION.COURSES)
			);
		}

		// Preload paid courses if studentId provided
		if (studentId) {
			preloadPromises.push(
				getCached(
					CACHE_KEYS.PAID_COURSES(studentId),
					CACHE_DURATION.PAID_COURSES
				)
			);
			preloadPromises.push(
				getCached(
					CACHE_KEYS.USER_PROGRESS(studentId),
					CACHE_DURATION.USER_PROGRESS
				)
			);
		}

		// Preload reviews
		preloadPromises.push(
			getCached(CACHE_KEYS.REVIEWS, CACHE_DURATION.REVIEWS)
		);

		// Preload live streams
		preloadPromises.push(
			getCached(CACHE_KEYS.LIVE_STREAMS, CACHE_DURATION.LIVE_STREAMS)
		);

		await Promise.all(preloadPromises);
		console.log('✅ Critical data preloaded');
	} catch (error) {
		console.error('Error preloading critical data:', error);
	}
}
