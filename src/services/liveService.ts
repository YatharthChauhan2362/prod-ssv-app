/**
 * Live Stream Service
 * Fetches live streams from Supabase (synced from YouTube)
 */

import { supabase } from '../lib/supabase';

export interface LiveStream {
	id: string;
	youtube_video_id: string;
	title: string;
	description?: string;
	thumbnail_url?: string;
	scheduled_start_time?: string;
	actual_start_time?: string;
	status: 'upcoming' | 'live' | 'completed';
	subject?: string;
	teacher_name?: string;
}

/**
 * Fetch currently live streams
 */
export async function fetchCurrentLiveStreams(): Promise<LiveStream[]> {
	try {
		const { data, error } = await supabase
			.from('live_streams')
			.select('*')
			.eq('status', 'live')
			.order('actual_start_time', { ascending: false });

		if (error) {
			console.error('Error fetching current live streams:', error);
			return [];
		}

		return data || [];
	} catch (error) {
		console.error('Error fetching current live streams:', error);
		return [];
	}
}

/**
 * Fetch upcoming live streams
 */
export async function fetchUpcomingLiveStreams(): Promise<LiveStream[]> {
	try {
		const { data, error } = await supabase
			.from('live_streams')
			.select('*')
			.eq('status', 'upcoming')
			.order('scheduled_start_time', { ascending: true });

		if (error) {
			console.error('Error fetching upcoming live streams:', error);
			return [];
		}

		return data || [];
	} catch (error) {
		console.error('Error fetching upcoming live streams:', error);
		return [];
	}
}

/**
 * Fetch all live streams (current + upcoming)
 */
export async function fetchAllLiveStreams(): Promise<{
	current: LiveStream[];
	upcoming: LiveStream[];
}> {
	const [current, upcoming] = await Promise.all([
		fetchCurrentLiveStreams(),
		fetchUpcomingLiveStreams()
	]);

	return { current, upcoming };
}

