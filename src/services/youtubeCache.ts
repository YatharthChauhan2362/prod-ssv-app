/**
 * YouTube API Cache Service
 * Reduces API quota usage by caching responses
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@youtube_cache_';
const CACHE_DURATION = {
	VIDEOS: 30 * 60 * 1000, // 30 minutes
	LIVE_STREAMS: 5 * 60 * 1000, // 5 minutes (live streams change frequently)
	COURSES: 30 * 60 * 1000, // 30 minutes
};

interface CacheEntry<T> {
	data: T;
	timestamp: number;
}

/**
 * Get cached data if still valid
 */
export async function getCached<T>(key: string, maxAge: number): Promise<T | null> {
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
		console.error('Error reading cache:', error);
		return null;
	}
}

/**
 * Store data in cache
 */
export async function setCached<T>(key: string, data: T): Promise<void> {
	try {
		const entry: CacheEntry<T> = {
			data,
			timestamp: Date.now(),
		};
		await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(entry));
	} catch (error) {
		console.error('Error writing cache:', error);
	}
}

/**
 * Clear all YouTube cache
 */
export async function clearCache(): Promise<void> {
	try {
		const keys = await AsyncStorage.getAllKeys();
		const cacheKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));
		await AsyncStorage.multiRemove(cacheKeys);
		console.log('✅ Cleared YouTube cache');
	} catch (error) {
		console.error('Error clearing cache:', error);
	}
}

/**
 * Cache keys
 */
export const CACHE_KEYS = {
	CHANNEL_VIDEOS: 'channel_videos',
	LIVE_STREAMS: 'live_streams',
	CURRENT_LIVE: 'current_live',
	COURSES: 'courses',
};

/**
 * Get cached videos
 */
export async function getCachedVideos() {
	return getCached(CACHE_KEYS.CHANNEL_VIDEOS, CACHE_DURATION.VIDEOS);
}

/**
 * Cache videos
 */
export async function cacheVideos(videos: any[]) {
	await setCached(CACHE_KEYS.CHANNEL_VIDEOS, videos);
}

/**
 * Get cached live streams
 */
export async function getCachedLiveStreams() {
	return getCached(CACHE_KEYS.LIVE_STREAMS, CACHE_DURATION.LIVE_STREAMS);
}

/**
 * Cache live streams
 */
export async function cacheLiveStreams(streams: any) {
	await setCached(CACHE_KEYS.LIVE_STREAMS, streams);
}

/**
 * Get cached courses
 */
export async function getCachedCourses() {
	return getCached(CACHE_KEYS.COURSES, CACHE_DURATION.COURSES);
}

/**
 * Cache courses
 */
export async function cacheCourses(courses: any[]) {
	await setCached(CACHE_KEYS.COURSES, courses);
}
