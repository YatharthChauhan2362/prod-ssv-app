/**
 * YouTube Quota Management
 * Tracks quota status and prevents unnecessary API calls
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const QUOTA_EXCEEDED_KEY = '@youtube_quota_exceeded';
const QUOTA_RESET_TIME_KEY = '@youtube_quota_reset_time';

/**
 * Mark quota as exceeded
 */
export async function markQuotaExceeded(): Promise<void> {
	try {
		await AsyncStorage.setItem(QUOTA_EXCEEDED_KEY, 'true');
		// Quota resets at midnight Pacific Time (next day)
		const now = new Date();
		const tomorrow = new Date(now);
		tomorrow.setDate(tomorrow.getDate() + 1);
		tomorrow.setHours(0, 0, 0, 0); // Midnight
		
		// Convert to Pacific Time (UTC-8)
		const pacificTime = new Date(tomorrow.getTime() - 8 * 60 * 60 * 1000);
		await AsyncStorage.setItem(QUOTA_RESET_TIME_KEY, pacificTime.getTime().toString());
		
		console.log('⚠️ YouTube quota exceeded - will skip API calls until reset');
	} catch (error) {
		console.error('Error marking quota exceeded:', error);
	}
}

/**
 * Check if quota is exceeded
 */
export async function isQuotaExceeded(): Promise<boolean> {
	try {
		const exceeded = await AsyncStorage.getItem(QUOTA_EXCEEDED_KEY);
		if (exceeded !== 'true') {
			return false;
		}
		
		// Check if quota should have reset
		const resetTimeStr = await AsyncStorage.getItem(QUOTA_RESET_TIME_KEY);
		if (resetTimeStr) {
			const resetTime = parseInt(resetTimeStr, 10);
			const now = Date.now();
			
			if (now >= resetTime) {
				// Quota should have reset, clear the flag
				await clearQuotaExceeded();
				return false;
			}
		}
		
		return true;
	} catch (error) {
		console.error('Error checking quota status:', error);
		return false;
	}
}

/**
 * Clear quota exceeded flag
 */
export async function clearQuotaExceeded(): Promise<void> {
	try {
		await AsyncStorage.removeItem(QUOTA_EXCEEDED_KEY);
		await AsyncStorage.removeItem(QUOTA_RESET_TIME_KEY);
		console.log('✅ Quota reset - API calls enabled again');
	} catch (error) {
		console.error('Error clearing quota flag:', error);
	}
}

/**
 * Get time until quota resets (in hours)
 */
export async function getQuotaResetTime(): Promise<number | null> {
	try {
		const resetTimeStr = await AsyncStorage.getItem(QUOTA_RESET_TIME_KEY);
		if (!resetTimeStr) {
			return null;
		}
		
		const resetTime = parseInt(resetTimeStr, 10);
		const now = Date.now();
		const hoursUntilReset = (resetTime - now) / (1000 * 60 * 60);
		
		return Math.max(0, hoursUntilReset);
	} catch (error) {
		return null;
	}
}
