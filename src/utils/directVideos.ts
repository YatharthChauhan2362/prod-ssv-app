/**
 * Direct Video Links - No API Needed!
 * Store video links directly and play without YouTube API
 */

export interface DirectVideo {
	id: string;
	title: string;
	youtubeUrl: string;
	subject?: string;
	chapter?: number;
	thumbnail?: string;
}

/**
 * Example: Hardcoded video list (no API needed)
 * You can store these in database, JSON file, or hardcode
 */
export const DIRECT_VIDEOS: DirectVideo[] = [
	{
		id: '1',
		title: 'Test Video',
		youtubeUrl: 'https://youtu.be/9G5DXwjk5q4',
		subject: 'Physics',
		chapter: 1
	},
	// Add more videos here...
];

/**
 * Get video by ID
 */
export function getVideoById(id: string): DirectVideo | undefined {
	return DIRECT_VIDEOS.find(v => v.id === id);
}

/**
 * Get videos by subject
 */
export function getVideosBySubject(subject: string): DirectVideo[] {
	return DIRECT_VIDEOS.filter(v => v.subject === subject);
}

/**
 * Get videos by chapter
 */
export function getVideosByChapter(chapter: number): DirectVideo[] {
	return DIRECT_VIDEOS.filter(v => v.chapter === chapter);
}

/**
 * Example: Add video to database directly (no API)
 */
export async function addVideoToDatabase(
	chapterId: string,
	title: string,
	youtubeUrl: string,
	orderIndex: number = 0
) {
	// This would use Supabase directly
	// No YouTube API needed!
	const { supabase } = await import('../lib/supabase');
	
	const { data, error } = await supabase
		.from('topics')
		.insert({
			chapter_id: chapterId,
			title: title,
			youtube_link: youtubeUrl, // Just the URL, no API call!
			order_index: orderIndex,
			is_published: true
		});

	return { data, error };
}
