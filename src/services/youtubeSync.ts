/**
 * YouTube Sync Service
 * Syncs YouTube playlists and videos to Supabase database
 * Automatically organizes by subject and chapter based on playlist names
 */

import { supabase, supabaseAdmin } from '../lib/supabase';
import {
	fetchChannelPlaylists,
	fetchPlaylistVideos,
	fetchLiveStreams,
	fetchCurrentLiveStreams,
	parsePlaylistTitle,
	type YouTubePlaylist,
	type YouTubeVideo,
	type YouTubeLiveStream
} from './youtube';

/**
 * Sync all YouTube data to database
 */
export async function syncYouTubeData() {
	try {
		console.log('🚀 Starting YouTube sync...');
		
		// Verify admin client is configured
		const adminKey = supabaseAdmin.rest.headers['apikey'] || 'not found';
		const keyPreview = adminKey.length > 20 ? adminKey.substring(0, 20) + '...' : adminKey;
		console.log('🔑 Using admin client with key:', keyPreview);
		
		console.log('📋 Step 1: Syncing playlists and videos...');
		
		// 1. Fetch and sync playlists/videos
		await syncPlaylistsAndVideos();
		
		console.log('📋 Step 2: Syncing live streams...');
		// 2. Sync live streams (don't fail if this errors)
		try {
			await syncLiveStreams();
		} catch (liveError) {
			console.warn('⚠️ Live stream sync failed (non-critical):', liveError);
		}
		
		console.log('✅ YouTube sync completed successfully');
		return { success: true };
	} catch (error) {
		console.error('❌ Error syncing YouTube data:', error);
		throw error;
	}
}

/**
 * Sync playlists and videos
 */
async function syncPlaylistsAndVideos() {
	const playlists = await fetchChannelPlaylists();
	console.log(`Found ${playlists.length} playlists to sync`);
	
	if (playlists.length === 0) {
		console.warn('⚠️ No playlists found to sync!');
		console.warn('📋 Make sure:');
		console.warn('   1. Playlists are set to PUBLIC or UNLISTED (not Private)');
		console.warn('   2. Playlist names follow format: "Chapter X - [Title] - [Subject]"');
		console.warn('   3. Channel ID is correct: UCGcv4ED1CzNnLfoJstW4hKA');
		console.warn('   4. API key has YouTube Data API v3 enabled');
		return;
	}
	
	for (const playlist of playlists) {
		console.log(`Processing playlist: "${playlist.title}"`);
		const { subject, chapter, title } = parsePlaylistTitle(playlist.title);
		
		if (!subject) {
			console.warn(`Skipping playlist "${playlist.title}" - no subject found. Parsed: subject=${subject}, chapter=${chapter}, title=${title}`);
			continue;
		}
		
		console.log(`Parsed playlist: subject="${subject}", chapter="${chapter}", title="${title}"`);
		
		// Find or create course for this subject
		let course = await findOrCreateCourse(subject);
		
		if (!course) {
			console.error(`Failed to create/find course for subject: ${subject}`);
			continue;
		}
		
		console.log(`Course found/created: ${course.title} (${course.id})`);
		
		// Find or create chapter - combine chapter and title if both exist
		let chapterTitle: string;
		if (chapter && title) {
			chapterTitle = `${chapter} - ${title}`;
		} else if (chapter) {
			chapterTitle = chapter;
		} else if (title) {
			chapterTitle = title;
		} else {
			chapterTitle = playlist.title;
		}
		let chapterRecord = await findOrCreateChapter(course.id, chapterTitle);
		
		if (!chapterRecord) {
			console.error(`Failed to create/find chapter: ${chapterTitle}`);
			continue;
		}
		
		console.log(`Chapter found/created: ${chapterRecord.title} (${chapterRecord.id})`);
		
		// Fetch and sync videos from playlist
		console.log(`Fetching videos from playlist: ${playlist.id}`);
		const videos = await fetchPlaylistVideos(playlist.id);
		console.log(`Found ${videos.length} videos in playlist "${playlist.title}"`);
		
		for (let index = 0; index < videos.length; index++) {
			console.log(`Syncing video ${index + 1}/${videos.length}: ${videos[index].title}`);
			await syncVideo(videos[index], course.id, chapterRecord.id, index);
		}
		
		console.log(`✅ Synced playlist "${playlist.title}": ${videos.length} videos`);
	}
}

/**
 * Find or create course by subject
 */
async function findOrCreateCourse(subject: string) {
	// Use admin client to bypass RLS for sync operations
	// Try to find existing course (any status)
	const { data: existingCourses } = await supabaseAdmin
		.from('courses')
		.select('*')
		.eq('subject', subject)
		.order('created_at', { ascending: false })
		.limit(1);
	
	const existing = existingCourses && existingCourses.length > 0 ? existingCourses[0] : null;
	
	if (existing) {
		// Ensure course is published
		if (!existing.is_published) {
			await supabaseAdmin
				.from('courses')
				.update({ is_published: true })
				.eq('id', existing.id);
			existing.is_published = true;
		}
		return existing;
	}
	
	// Create new course
	const courseTitle = `${subject} Course`;
	console.log(`Creating new course: "${courseTitle}" for subject: "${subject}"`);
	
	const { data: newCourse, error } = await supabaseAdmin
		.from('courses')
		.insert({
			title: courseTitle,
			subject: subject,
			level: 'General',
			description: `Auto-synced ${subject} course from YouTube`,
			is_published: true,
			free_for_institute: true,
			price: null
		})
		.select()
		.single();
	
	if (error) {
		console.error('❌ Error creating course:', error);
		console.error('   Error code:', error.code);
		console.error('   Error message:', error.message);
		console.error('   Error details:', error.details);
		console.error('   Error hint:', error.hint);
		
		// If RLS error, provide helpful message
		if (error.code === '42501' || error.message?.includes('row-level security')) {
			console.error('🔒 RLS Policy Error Detected!');
			console.error('   The service role key should bypass RLS.');
			console.error('   Check that supabaseServiceRoleKey is correct in app.json');
			console.error('   Service role key should start with: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...');
		}
		return null;
	}
	
	console.log(`✅ Course created successfully: ${newCourse?.id}`);
	return newCourse;
}

/**
 * Find or create chapter
 */
async function findOrCreateChapter(courseId: string, chapterTitle: string) {
	// Use admin client to bypass RLS for sync operations
	// Try to find existing chapter
	const { data: existing } = await supabaseAdmin
		.from('chapters')
		.select('*')
		.eq('course_id', courseId)
		.eq('title', chapterTitle)
		.single();
	
	if (existing) {
		return existing;
	}
	
	// Get max order_index
	const { data: chapters } = await supabaseAdmin
		.from('chapters')
		.select('order_index')
		.eq('course_id', courseId)
		.order('order_index', { ascending: false })
		.limit(1);
	
	const orderIndex = chapters && chapters.length > 0 ? (chapters[0].order_index + 1) : 0;
	
	// Create new chapter
	const { data: newChapter, error } = await supabaseAdmin
		.from('chapters')
		.insert({
			course_id: courseId,
			title: chapterTitle,
			order_index: orderIndex
		})
		.select()
		.single();
	
	if (error) {
		console.error('Error creating chapter:', error);
		return null;
	}
	
	return newChapter;
}

/**
 * Sync individual video
 */
async function syncVideo(
	video: YouTubeVideo,
	courseId: string,
	chapterId: string,
	orderIndex: number
) {
	const youtubeUrl = `https://www.youtube.com/watch?v=${video.videoId}`;
	
	// Use admin client to bypass RLS for sync operations
	// Check if video already exists
	const { data: existing } = await supabaseAdmin
		.from('topics')
		.select('*')
		.eq('youtube_link', youtubeUrl)
		.single();
	
	if (existing) {
		// Update existing video
		await supabaseAdmin
			.from('topics')
			.update({
				title: video.title,
				description: video.description,
				thumbnail_url: video.thumbnail,
				duration_minutes: parseDurationToMinutes(video.duration),
				order_index: orderIndex,
				is_published: true
			})
			.eq('id', existing.id);
		return;
	}
	
	// Create new video topic
	await supabaseAdmin
		.from('topics')
		.insert({
			chapter_id: chapterId,
			title: video.title,
			description: video.description,
			youtube_link: youtubeUrl,
			thumbnail_url: video.thumbnail,
			duration_minutes: parseDurationToMinutes(video.duration),
			order_index: orderIndex,
			is_published: true
		});
}

/**
 * Sync live streams
 */
async function syncLiveStreams() {
	try {
		// Fetch current live and upcoming streams
		const [currentLive, upcoming] = await Promise.all([
			fetchCurrentLiveStreams().catch(err => {
				console.warn('Error fetching current live streams:', err);
				return [];
			}),
			fetchLiveStreams().catch(err => {
				console.warn('Error fetching upcoming live streams:', err);
				return [];
			})
		]);
		
		const allStreams = [...currentLive, ...upcoming];
		
		// Sync each stream to database
		// Use admin client to bypass RLS for sync operations
		for (const stream of allStreams) {
			// Check if stream already exists
			const { data: existing } = await supabaseAdmin
				.from('live_streams')
				.select('*')
				.eq('youtube_video_id', stream.id)
				.single();
			
			const streamData = {
				youtube_video_id: stream.id,
				title: stream.title,
				description: stream.description || null,
				thumbnail_url: stream.thumbnail || null,
				scheduled_start_time: stream.scheduledStartTime || null,
				actual_start_time: stream.actualStartTime || null,
				status: stream.status,
				subject: extractSubjectFromTitle(stream.title),
				updated_at: new Date().toISOString()
			};
			
			if (existing) {
				// Update existing stream
				await supabaseAdmin
					.from('live_streams')
					.update(streamData)
					.eq('id', existing.id);
			} else {
				// Insert new stream
				await supabaseAdmin
					.from('live_streams')
					.insert(streamData);
			}
		}
		
		console.log(`Synced ${allStreams.length} live streams (${currentLive.length} live, ${upcoming.length} upcoming)`);
		return { currentLive, upcoming };
	} catch (error) {
		console.error('Error in syncLiveStreams:', error);
		// Don't throw - live streams are optional
		return { currentLive: [], upcoming: [] };
	}
}

/**
 * Extract subject from stream title
 */
function extractSubjectFromTitle(title: string): string | null {
	const subjects = ['Physics', 'Chemistry', 'Mathematics'];
	for (const subject of subjects) {
		if (title.toLowerCase().includes(subject.toLowerCase())) {
			return subject;
		}
	}
	return null;
}

/**
 * Parse duration string to minutes
 */
function parseDurationToMinutes(duration: string): number {
	const parts = duration.split(':').reverse();
	let totalSeconds = 0;
	
	if (parts[0]) totalSeconds += parseInt(parts[0]) || 0; // seconds
	if (parts[1]) totalSeconds += (parseInt(parts[1]) || 0) * 60; // minutes
	if (parts[2]) totalSeconds += (parseInt(parts[2]) || 0) * 3600; // hours
	
	return Math.ceil(totalSeconds / 60);
}

/**
 * Manual sync trigger (can be called from admin panel)
 */
export async function manualSync() {
	try {
		await syncYouTubeData();
		return { success: true, message: 'YouTube data synced successfully' };
	} catch (error: any) {
		return { success: false, message: error.message || 'Sync failed' };
	}
}

