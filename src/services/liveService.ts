/**
 * Live Stream Service
 * Fetches live streams from Supabase (synced from YouTube)
 */

import { supabase } from '../lib/supabase';
import {
	getCached,
	setCached,
	CACHE_KEYS,
	CACHE_DURATION,
} from './cacheService';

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
		const cacheKey = CACHE_KEYS.LIVE_STREAMS;
		
		// Try cache first (live streams change frequently, so cache is short)
		const cached = await getCached<LiveStream[]>(cacheKey, CACHE_DURATION.LIVE_STREAMS);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const fresh = await fetchCurrentLiveStreamsFresh();
					await setCached(cacheKey, fresh);
				} catch (error) {
					console.error('Error refreshing live streams in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh
		return await fetchCurrentLiveStreamsFresh();
	} catch (error) {
		console.error('Error fetching current live streams:', error);
		return [];
	}
}

/**
 * Fetch currently live streams fresh from API (internal function)
 */
async function fetchCurrentLiveStreamsFresh(): Promise<LiveStream[]> {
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

		const streams = data || [];
		
		// Cache the results
		const cacheKey = CACHE_KEYS.LIVE_STREAMS;
		await setCached(cacheKey, streams);
		
		return streams;
	} catch (error) {
		console.error('Error fetching current live streams fresh:', error);
		return [];
	}
}

/**
 * Fetch upcoming live streams
 */
export async function fetchUpcomingLiveStreams(): Promise<LiveStream[]> {
	try {
		const cacheKey = CACHE_KEYS.UPCOMING_LIVE_STREAMS;
		
		// Try cache first
		const cached = await getCached<LiveStream[]>(cacheKey, CACHE_DURATION.LIVE_STREAMS);
		if (cached) {
			// Refresh in background
			(async () => {
				try {
					const fresh = await fetchUpcomingLiveStreamsFresh();
					await setCached(cacheKey, fresh);
				} catch (error) {
					console.error('Error refreshing upcoming live streams in background:', error);
				}
			})();
			return cached;
		}

		// No cache, fetch fresh
		return await fetchUpcomingLiveStreamsFresh();
	} catch (error) {
		console.error('Error fetching upcoming live streams:', error);
		return [];
	}
}

/**
 * Fetch upcoming live streams fresh from API (internal function)
 */
async function fetchUpcomingLiveStreamsFresh(): Promise<LiveStream[]> {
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

		const streams = data || [];
		
		// Cache the results
		const cacheKey = CACHE_KEYS.UPCOMING_LIVE_STREAMS;
		await setCached(cacheKey, streams);
		
		return streams;
	} catch (error) {
		console.error('Error fetching upcoming live streams fresh:', error);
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

