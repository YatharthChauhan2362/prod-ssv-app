/**
 * Preload Service
 * Preloads all critical data on app startup for immediate display
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchCourses } from './courseService';
import { getUserPayments } from './paymentService';
import { getUserProgress, getUserDownloads } from './userDataService';
import { fetchAllLiveStreams } from './liveService';
import { preloadCriticalData, CACHE_KEYS, CACHE_DURATION, getCached } from './cacheService';

/**
 * Preload all data for a user
 * Call this after login or on app startup
 */
export async function preloadAllData(standard?: string, studentId?: string): Promise<void> {
	try {
		console.log('🚀 Starting comprehensive data preload...');
		const startTime = Date.now();
		
		const preloadPromises: Promise<any>[] = [];

		// 1. Preload courses (most critical)
		if (standard) {
			preloadPromises.push(
				fetchCourses(standard).catch(err => {
					console.error('Error preloading courses:', err);
					return [];
				})
			);
		}

		// 2. Preload user-specific data if logged in
		if (studentId) {
			// Paid courses
			preloadPromises.push(
				getUserPayments(studentId).then(payments => {
					// Build paid courses set
					const paidSet = new Set<string>();
					payments.forEach((payment: any) => {
						if (payment.status === 'success' && payment.courseId) {
							paidSet.add(payment.courseId);
						}
					});
					return AsyncStorage.setItem('@paid_courses', JSON.stringify(Array.from(paidSet)));
				}).catch(err => {
					console.error('Error preloading paid courses:', err);
				})
			);

			// User progress
			preloadPromises.push(
				getUserProgress(studentId).catch(err => {
					console.error('Error preloading user progress:', err);
					return [];
				})
			);

			// User downloads
			preloadPromises.push(
				getUserDownloads(studentId).catch(err => {
					console.error('Error preloading user downloads:', err);
					return [];
				})
			);
		}

		// 3. Preload live streams
		preloadPromises.push(
			fetchAllLiveStreams().catch(err => {
				console.error('Error preloading live streams:', err);
				return { current: [], upcoming: [] };
			})
		);

		// 4. Preload reviews (if available)
		preloadPromises.push(
			getCached(CACHE_KEYS.REVIEWS, CACHE_DURATION.REVIEWS).catch(() => null)
		);

		// Wait for all preloads to complete
		await Promise.all(preloadPromises);
		
		const duration = Date.now() - startTime;
		console.log(`✅ Data preload completed in ${duration}ms`);
	} catch (error) {
		console.error('Error in comprehensive data preload:', error);
	}
}

/**
 * Preload data silently in background
 * Use this for background refresh without blocking UI
 */
export async function preloadDataInBackground(standard?: string, studentId?: string): Promise<void> {
	// Run preload without blocking
	setTimeout(() => {
		preloadAllData(standard, studentId).catch(err => {
			console.error('Background preload error:', err);
		});
	}, 1000); // Start after 1 second to not interfere with initial render
}

/**
 * Preload critical data for immediate display
 * This is faster and loads only the most important data
 */
export async function preloadCriticalDataFast(standard?: string, studentId?: string): Promise<void> {
	try {
		await preloadCriticalData(standard, studentId);
	} catch (error) {
		console.error('Error in fast critical data preload:', error);
	}
}
