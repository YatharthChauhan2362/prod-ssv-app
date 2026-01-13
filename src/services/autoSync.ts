/**
 * Automatic YouTube Sync Service
 * Automatically syncs YouTube data when app loads and periodically
 * No manual admin sync needed - fetches directly from YouTube
 */

import { syncYouTubeData } from './youtubeSync';
import { fetchLiveStreams, fetchCurrentLiveStreams, parsePlaylistTitle, parseVideoTitle, fetchChannelVideos } from './youtube';
import { supabase } from '../lib/supabase';
import { getCachedVideos, cacheVideos, getCachedCourses, cacheCourses, getCachedLiveStreams, cacheLiveStreams } from './youtubeCache';
import { isQuotaExceeded, markQuotaExceeded } from './youtubeQuota';

let syncInterval: NodeJS.Timeout | null = null;
let isSyncing = false;

/**
 * Start automatic sync - runs on app load and every 5 minutes
 */
export function startAutoSync() {
	// Initial sync
	performAutoSync();

	// Set up periodic sync (every 30 minutes to reduce quota usage)
	if (syncInterval) {
		clearInterval(syncInterval);
	}
	
	syncInterval = setInterval(() => {
		performAutoSync();
	}, 30 * 60 * 1000); // 30 minutes (reduced from 5 to save quota)

	console.log('✅ Auto-sync started - will sync every 30 minutes');
}

/**
 * Stop automatic sync
 */
export function stopAutoSync() {
	if (syncInterval) {
		clearInterval(syncInterval);
		syncInterval = null;
	}
	console.log('⏹️ Auto-sync stopped');
}

/**
 * Perform automatic sync
 */
async function performAutoSync() {
	if (isSyncing) {
		console.log('⏳ Sync already in progress, skipping...');
		return;
	}

	isSyncing = true;
	try {
		console.log('🔄 Starting automatic YouTube sync...');
		await syncYouTubeData();
		console.log('✅ Automatic sync completed');
	} catch (error) {
		console.error('❌ Automatic sync failed:', error);
	} finally {
		isSyncing = false;
	}
}

/**
 * Force immediate sync (can be called manually if needed)
 */
export async function forceSync() {
	await performAutoSync();
}

/**
 * Fetch courses directly from YouTube (bypasses database)
 * Works with unlisted videos organized by naming pattern
 * Format: "1.1 - Introduction - Chapter 1 - Motion and Forces - Physics"
 */
export async function fetchCoursesFromYouTube(includePrivate: boolean = false) {
	try {
		// Check if quota is exceeded (skip API calls)
		const quotaExceeded = await isQuotaExceeded();
		if (quotaExceeded) {
			console.log('⚠️ YouTube quota exceeded - using cache or database only');
			const cached = await getCachedCourses();
			if (cached && cached.length > 0) {
				console.log('✅ Using cached courses (quota exceeded)');
				return cached;
			}
			console.log('ℹ️ No cache available, will use database fallback');
			return [];
		}

		// Try cache first (unless admin requesting private videos)
		if (!includePrivate) {
			const cached = await getCachedCourses();
			if (cached) {
				console.log('✅ Using cached courses (saving API quota)');
				return cached;
			}
		}

		// Fetch videos directly from channel (no playlist dependency)
		// This works with unlisted videos
		// For admins, also includes private videos
		console.log(`📹 Fetching videos directly from channel (includePrivate: ${includePrivate})...`);
		let channelVideos;
		try {
			channelVideos = await fetchChannelVideos(100, includePrivate);
		} catch (error: any) {
			// If quota exceeded, mark it and try cached courses
			if (error?.message?.includes('quota')) {
				await markQuotaExceeded();
				console.warn('⚠️ YouTube API quota exceeded, trying cached courses...');
				const cached = await getCachedCourses();
				if (cached && cached.length > 0) {
					console.log('✅ Using cached courses as fallback');
					return cached;
				}
				// If no cache, return empty array (will fallback to database)
				console.log('ℹ️ No cached courses available, will use database fallback');
				return [];
			}
			// For other errors, still throw
			throw error;
		}
		
		if (channelVideos.length === 0) {
			console.warn('⚠️ No unlisted videos found. Make sure videos are set to Unlisted (not Private)');
			return [];
		}
		
		console.log(`✅ Found ${channelVideos.length} unlisted videos`);
		
		// Group videos by subject, then by chapter number
		// Structure: Subject -> Chapter Number -> Videos (with sub-video numbers like 1.1, 1.2)
		const videosBySubject = new Map<string, Map<number, { chapterInfo: any, videos: any[] }>>();
		let processedCount = 0;
		let skippedCount = 0;
		
		for (const video of channelVideos) {
			// Parse video title to get chapter info
			// Format: "1.1 - Introduction - Chapter 1 - Motion and Forces - Physics"
			const { subject, chapter, title: chapterTitle, chapterNumber } = parsePlaylistTitle(video.title);
			const { mainChapter, subVideo, title: videoTitle } = parseVideoTitle(video.title);
			
			console.log(`📹 Processing video: "${video.title}"`);
			console.log(`   Parsed - subject: ${subject}, chapter: ${chapter}, chapterNumber: ${chapterNumber}, chapterTitle: ${chapterTitle}`);
			console.log(`   Parsed - mainChapter: ${mainChapter}, subVideo: ${subVideo}, videoTitle: ${videoTitle}`);
			
			// Use subject from end of title (last word: Physics, Chemistry, Mathematics)
			const subjectKey = subject || 'General';
			
			// Determine which chapter this video belongs to
			// Priority: mainChapter from video title (1.1, 1.2) > chapterNumber from full title
			const finalChapterNum = mainChapter || chapterNumber;
			
			if (!finalChapterNum) {
				// Skip videos that don't have chapter info
				console.log(`⏭️ Skipping video without chapter number: "${video.title}"`);
				skippedCount++;
				continue;
			}
			
			console.log(`   ✅ Using subject: ${subjectKey}, chapter: ${finalChapterNum}`);
			processedCount++;
			
			// Create subject map if doesn't exist
			if (!videosBySubject.has(subjectKey)) {
				videosBySubject.set(subjectKey, new Map());
			}
			
			const subjectMap = videosBySubject.get(subjectKey)!;
			
			// Create chapter entry if doesn't exist
			if (!subjectMap.has(finalChapterNum)) {
				// Try to get chapter title from video title or use default
				const chapterName = chapterTitle || chapter || `Chapter ${finalChapterNum}`;
				subjectMap.set(finalChapterNum, {
					chapterInfo: {
						number: finalChapterNum,
						title: chapterName,
						fullTitle: chapter ? `${chapter} - ${chapterName}` : chapterName
					},
					videos: []
				});
			}
			
			// Add video to chapter
			const chapterData = subjectMap.get(finalChapterNum)!;
			
			// Use parsed video title or original title
			const displayTitle = videoTitle || video.title;
			
			chapterData.videos.push({
				...video,
				displayTitle: displayTitle,
				subVideoNumber: subVideo,
				sortKey: subVideo || 999 // For sorting sub-videos
			});
		}
		
		// Create courses from grouped videos
		const coursesMap = new Map<string, any>();
		
		for (const [subject, chaptersMap] of videosBySubject.entries()) {
			const chapters: any[] = [];
			
			// Convert chapters map to array and sort by chapter number
			const chapterEntries = Array.from(chaptersMap.entries()).sort((a, b) => a[0] - b[0]);
			
			for (const [chapterNum, chapterData] of chapterEntries) {
				// Sort videos by sub-video number (1.1, 1.2, 1.3, etc.)
				const sortedVideos = chapterData.videos.sort((a, b) => {
					if (a.sortKey !== b.sortKey) {
						return a.sortKey - b.sortKey;
					}
					// If no sub-video number, sort by title
					return a.displayTitle.localeCompare(b.displayTitle);
				});
				
				chapters.push({
					id: `chapter_${subject.toLowerCase()}_${chapterNum}`,
					title: chapterData.chapterInfo.fullTitle,
					videos: sortedVideos.map(v => ({
						id: v.videoId,
						title: v.displayTitle,
						thumbnail: v.thumbnail,
						duration: v.duration,
						youtube_link: `https://www.youtube.com/watch?v=${v.videoId}`
					}))
				});
			}
			
			coursesMap.set(subject, {
				id: `yt_${subject.toLowerCase()}`,
				title: `${subject} Course`,
				subject: subject,
				thumbnail_url: chapters[0]?.videos[0]?.thumbnail || '',
				chapters: chapters
			});
		}
		
		console.log(`📊 Processing Summary:`);
		console.log(`   - Total videos: ${channelVideos.length}`);
		console.log(`   - Processed: ${processedCount}`);
		console.log(`   - Skipped: ${skippedCount}`);
		console.log(`   - Courses created: ${coursesMap.size}`);
		console.log(`📚 Courses: ${Array.from(coursesMap.keys()).join(', ')}`);
		
		if (coursesMap.size === 0) {
			console.warn('⚠️ No courses created! Check video title format: "1.1 - Topic - Chapter 1 - Chapter Name - Physics"');
		}
		
		const courses = Array.from(coursesMap.values());
		
		// Cache the results (only if not admin/private)
		if (!includePrivate) {
			await cacheCourses(courses);
		}
		
		return courses;
	} catch (error: any) {
		// If quota exceeded and no cache, return empty array (database fallback)
		if (error?.message?.includes('quota')) {
			console.warn('⚠️ YouTube API quota exceeded, returning empty array for database fallback');
			return [];
		}
		console.error('Error fetching courses from YouTube:', error);
		return [];
	}
}

/**
 * Fetch live streams directly from YouTube
 */
export async function fetchLiveStreamsFromYouTube() {
	try {
		// Try cache first
		const cached = await getCachedLiveStreams();
		if (cached) {
			console.log('✅ Using cached live streams (saving API quota)');
			return cached;
		}

		const [current, upcoming] = await Promise.all([
			fetchCurrentLiveStreams(),
			fetchLiveStreams()
		]);

		const result = {
			current: current.map(stream => ({
				id: stream.id,
				title: stream.title,
				description: stream.description,
				thumbnail: stream.thumbnail,
				status: stream.status,
				scheduledStartTime: stream.scheduledStartTime,
				actualStartTime: stream.actualStartTime
			})),
			upcoming: upcoming.map(stream => ({
				id: stream.id,
				title: stream.title,
				description: stream.description,
				thumbnail: stream.thumbnail,
				status: stream.status,
				scheduledStartTime: stream.scheduledStartTime
			}))
		};

		// Cache the results
		await cacheLiveStreams(result);

		return result;
	} catch (error: any) {
		// If quota exceeded, try to return cached data
		if (error?.message?.includes('quota') || error?.message?.includes('403')) {
			console.warn('⚠️ YouTube API quota exceeded, trying cached data...');
			const cached = await getCachedLiveStreams();
			if (cached) {
				console.log('✅ Using cached live streams as fallback');
				return cached;
			}
		}
		console.error('Error fetching live streams from YouTube:', error);
		return { current: [], upcoming: [] };
	}
}


