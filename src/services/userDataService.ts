/**
 * User Data Service
 * Stores user progress, downloads, and other activity data in Google Sheets
 * Creates sub-sheets automatically as needed
 */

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
		return data.success ? (data.progress || []) : [];
	} catch (error) {
		console.error('Error getting user progress:', error);
		return [];
	}
}

/**
 * Get user downloads from backend
 */
export async function getUserDownloads(studentId: string): Promise<DownloadRecord[]> {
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
		return data.success ? (data.downloads || []) : [];
	} catch (error) {
		console.error('Error getting user downloads:', error);
		return [];
	}
}
