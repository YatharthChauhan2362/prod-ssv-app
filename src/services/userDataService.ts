/**
 * User Data Service
 * Stores user progress, downloads, and other activity data in Google Sheets
 * Creates sub-sheets automatically as needed
 */

import {
	getCached,
	setCached,
	CACHE_KEYS,
	CACHE_DURATION,
} from './cacheService';

const API_URL = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;

export interface VideoProgress {
	videoId: string;
	videoName: string;
	subject: string;
	watchedDuration: number;
	totalDuration: number;
	lastWatched: string;
	completed: boolean;
}

export interface DownloadRecord {
	fileId: string;
	fileName: string;
	fileType: 'pdf' | 'video';
	fileUrl: string;
	downloadedAt: string;
	fileSize?: number;
}

/**
 * Save video progress to backend
 */
export async function saveVideoProgress(
	studentId: string,
	progress: VideoProgress
): Promise<boolean> {
	try {
		if (!API_URL) {
			console.error('API URL not configured');
			return false;
		}

		const response = await fetch(API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'saveVideoProgress',
				studentId,
				progress,
			}),
		});

		const data = await response.json();
		return data.success === true;
	} catch (error) {
		console.error('Error saving video progress:', error);
		return false;
	}
}

/**
 * Save download record to backend
 */
export async function saveDownloadRecord(
	studentId: string,
	download: DownloadRecord
): Promise<boolean> {
	try {
		if (!API_URL) {
			console.error('API URL not configured');
			return false;
		}

		const response = await fetch(API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'saveDownloadRecord',
				studentId,
				download,
			}),
		});

		const data = await response.json();
		return data.success === true;
	} catch (error) {
		console.error('Error saving download record:', error);
		return false;
	}
}

/**
 * Get user progress from backend
 */
export async function getUserProgress(studentId: string): Promise<VideoProgress[]> {
	try {
		const cacheKey = CACHE_KEYS.USER_PROGRESS(studentId);
		
		// Try cache first
		const cached = await getCached<VideoProgress[]>(cacheKey, CACHE_DURATION.USER_PROGRESS);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const fresh = await getUserProgressFresh(studentId);
					await setCached(cacheKey, fresh);
				} catch (error) {
					console.error('Error refreshing user progress in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh
		return await getUserProgressFresh(studentId);
	} catch (error) {
		console.error('Error getting user progress:', error);
		return [];
	}
}

/**
 * Get user progress fresh from API (internal function)
 */
async function getUserProgressFresh(studentId: string): Promise<VideoProgress[]> {
	try {
		if (!API_URL) {
			console.error('API URL not configured');
			return [];
		}

		const response = await fetch(API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'getUserProgress',
				studentId,
			}),
		});

		const data = await response.json();
		const progress = data.success ? (data.progress || []) : [];
		
		// Cache the results
		const cacheKey = CACHE_KEYS.USER_PROGRESS(studentId);
		await setCached(cacheKey, progress);
		
		return progress;
	} catch (error) {
		console.error('Error getting user progress fresh:', error);
		return [];
	}
}

/**
 * Get user downloads from backend
 */
export async function getUserDownloads(studentId: string): Promise<DownloadRecord[]> {
	try {
		const cacheKey = CACHE_KEYS.USER_DOWNLOADS(studentId);
		
		// Try cache first
		const cached = await getCached<DownloadRecord[]>(cacheKey, CACHE_DURATION.USER_DOWNLOADS);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const fresh = await getUserDownloadsFresh(studentId);
					await setCached(cacheKey, fresh);
				} catch (error) {
					console.error('Error refreshing user downloads in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh
		return await getUserDownloadsFresh(studentId);
	} catch (error) {
		console.error('Error getting user downloads:', error);
		return [];
	}
}

/**
 * Get user downloads fresh from API (internal function)
 */
async function getUserDownloadsFresh(studentId: string): Promise<DownloadRecord[]> {
	try {
		if (!API_URL) {
			console.error('API URL not configured');
			return [];
		}

		const response = await fetch(API_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				action: 'getUserDownloads',
				studentId,
			}),
		});

		const data = await response.json();
		const downloads = data.success ? (data.downloads || []) : [];
		
		// Cache the results
		const cacheKey = CACHE_KEYS.USER_DOWNLOADS(studentId);
		await setCached(cacheKey, downloads);
		
		return downloads;
	} catch (error) {
		console.error('Error getting user downloads fresh:', error);
		return [];
	}
}
