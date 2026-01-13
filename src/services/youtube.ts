/**
 * YouTube Data API v3 Service
 * Fetches playlists, videos, and live streams from YouTube channel
 * Handles private videos and scheduled live streams
 */

import Constants from 'expo-constants';

// Get API key from environment or Expo config
const getApiKey = () => {
	// Try Expo Constants first (for Expo apps)
	if (Constants.expoConfig?.extra?.youtubeApiKey) {
		return Constants.expoConfig.extra.youtubeApiKey;
	}
	// Try process.env (for development)
	if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_YOUTUBE_API_KEY) {
		return process.env.EXPO_PUBLIC_YOUTUBE_API_KEY;
	}
	// Direct fallback (for testing - replace with your key)
	return 'AIzaSyDZ9Gd5mvqUix9TK3G9h5pc6XaPCem2w_I';
};

const YOUTUBE_API_KEY = getApiKey();
const YOUTUBE_CHANNEL_ID = 'UCGcv4ED1CzNnLfoJstW4hKA';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Log API key status (without exposing full key)
if (!YOUTUBE_API_KEY) {
	console.warn('⚠️ YouTube API Key not found!');
} else {
	const keyPreview = YOUTUBE_API_KEY.substring(0, 10) + '...' + YOUTUBE_API_KEY.substring(YOUTUBE_API_KEY.length - 4);
	console.log('🔑 YouTube API Key loaded:', keyPreview);
	console.log('📺 YouTube Channel ID:', YOUTUBE_CHANNEL_ID);
}

export interface YouTubeVideo {
	id: string;
	title: string;
	description: string;
	thumbnail: string;
	duration: string;
	publishedAt: string;
	videoId: string;
	playlistId?: string;
	privacyStatus?: string; // Added to track video privacy
}

export interface YouTubePlaylist {
	id: string;
	title: string;
	description: string;
	thumbnail: string;
	videoCount: number;
	publishedAt: string;
}

export interface YouTubeLiveStream {
	id: string;
	title: string;
	description: string;
	thumbnail: string;
	scheduledStartTime: string;
	actualStartTime?: string;
	status: 'upcoming' | 'live' | 'completed';
}

/**
 * Parse playlist/video title to extract subject and chapter
 * Format: "Chapter 1 - Motion and Forces - Physics" or "1.1 - Topic - Chapter 1 - Motion and Forces - Physics"
 * Returns: { subject: 'Physics', chapter: 'Chapter 1', title: 'Motion and Forces', chapterNumber: 1 }
 */
export function parsePlaylistTitle(playlistTitle: string): {
	subject: string | null;
	chapter: string | null;
	title: string | null;
	chapterNumber: number | null;
} {
	const subjects = ['Physics', 'Chemistry', 'Mathematics', 'Maths'];
	const titleLower = playlistTitle.toLowerCase().trim();
	
	// Try to extract subject (must be at the end, optionally after a dash)
	let subject: string | null = null;
	for (const subj of subjects) {
		const subjLower = subj.toLowerCase();
		// Check if title ends with subject (with or without dash prefix)
		if (titleLower.endsWith(subjLower) || 
			titleLower.endsWith(` - ${subjLower}`) ||
			titleLower.endsWith(`- ${subjLower}`)) {
			subject = subj === 'Maths' ? 'Mathematics' : subj;
			break;
		}
	}
	
	// Extract chapter number (Chapter 1, Chapter 2, etc.)
	const chapterMatch = playlistTitle.match(/chapter\s*(\d+)/i);
	const chapterNumber = chapterMatch ? parseInt(chapterMatch[1]) : null;
	const chapter = chapterNumber ? `Chapter ${chapterNumber}` : null;
	
	// Extract title (middle part between chapter and subject)
	let title: string | null = null;
	const parts = playlistTitle.split(' - ').map(p => p.trim());
	
	// Find the index of the chapter part (e.g., "Chapter 1")
	let chapterIndex = -1;
	for (let i = 0; i < parts.length; i++) {
		if (parts[i].toLowerCase().includes('chapter')) {
			chapterIndex = i;
			break;
		}
	}
	
	if (parts.length >= 3) {
		if (chapterIndex >= 0 && chapterIndex < parts.length - 1) {
			// Format: "1.1 - Introduction - Chapter 1 - Motion and Forces - Physics"
			// or "Chapter 1 - Motion and Forces - Physics"
			// Extract title between chapter and subject
			if (chapterIndex + 1 < parts.length - 1) {
				// There's content between chapter and subject
				title = parts.slice(chapterIndex + 1, -1).join(' - ').trim() || null;
			} else {
				// No title between chapter and subject
				title = null;
			}
		} else {
			// Format: "Chapter X - Title - Subject" (no chapter index found, use old logic)
			title = parts.slice(1, -1).join(' - ').trim() || null;
		}
	} else if (parts.length === 2) {
		// Format: "Chapter X - Subject" or "Title - Subject"
		// Check if first part is a chapter
		if (parts[0].toLowerCase().includes('chapter')) {
			// "Chapter X - Subject" - no title
			title = null;
		} else {
			// "Title - Subject" - title is first part
			title = parts[0];
		}
	}
	
	return { subject, chapter, title: title || null, chapterNumber };
}

/**
 * Parse video title to extract chapter number and sub-video number
 * Format: "1.1 - Topic Name" or "1.2 - Another Topic"
 * Returns: { mainChapter: 1, subVideo: 1, title: 'Topic Name' }
 */
export function parseVideoTitle(videoTitle: string): {
	mainChapter: number | null;
	subVideo: number | null;
	title: string;
} {
	// Match patterns like "1.1", "1.2", "2.3", etc. at the start
	const subVideoMatch = videoTitle.match(/^(\d+)\.(\d+)\s*[-–]\s*(.+)/i);
	if (subVideoMatch) {
		return {
			mainChapter: parseInt(subVideoMatch[1]),
			subVideo: parseInt(subVideoMatch[2]),
			title: subVideoMatch[3].trim()
		};
	}
	
	// Match patterns like "Chapter 1.1" or "1.1" without dash
	const altMatch = videoTitle.match(/(?:chapter\s*)?(\d+)\.(\d+)/i);
	if (altMatch) {
		const restOfTitle = videoTitle.replace(/(?:chapter\s*)?\d+\.\d+\s*[-–]?\s*/i, '').trim();
		return {
			mainChapter: parseInt(altMatch[1]),
			subVideo: parseInt(altMatch[2]),
			title: restOfTitle || videoTitle
		};
	}
	
	// Try to extract from full format: "1.1 - Topic - Chapter 1 - Motion - Physics"
	const fullMatch = videoTitle.match(/^(\d+)\.(\d+)\s*[-–]\s*(.+?)(?:\s*-\s*Chapter\s*\d+.*)?$/i);
	if (fullMatch) {
		return {
			mainChapter: parseInt(fullMatch[1]),
			subVideo: parseInt(fullMatch[2]),
			title: fullMatch[3].trim()
		};
	}
	
	return {
		mainChapter: null,
		subVideo: null,
		title: videoTitle
	};
}

/**
 * Fetch all playlists from the YouTube channel
 */
export async function fetchChannelPlaylists(): Promise<YouTubePlaylist[]> {
	try {
		const url = `${YOUTUBE_API_BASE}/playlists?part=snippet,contentDetails&channelId=${YOUTUBE_CHANNEL_ID}&maxResults=50&key=${YOUTUBE_API_KEY}`;
		console.log('Fetching playlists from:', url.replace(YOUTUBE_API_KEY, 'API_KEY_HIDDEN'));
		
		const response = await fetch(url);
		
		if (!response.ok) {
			const errorText = await response.text();
			console.error('YouTube API error response:', response.status, response.statusText, errorText);
			throw new Error(`YouTube API error: ${response.status} ${response.statusText} - ${errorText}`);
		}
		
		const data = await response.json();
		
		if (data.error) {
			console.error('❌ YouTube API returned error:', data.error);
			const errorCode = data.error.code;
			const errorMsg = data.error.message || JSON.stringify(data.error);
			
			if (errorCode === 400 && (errorMsg.includes('API key') || errorMsg.includes('INVALID_ARGUMENT'))) {
				console.error('🔑 API Key Error Details:');
				console.error('   - The API key in app.json is invalid or expired');
				console.error('   - See GET_YOUTUBE_API_KEY.md for instructions to get a new key');
				console.error('   - Current key location: app.json → extra.youtubeApiKey');
				throw new Error(`Invalid YouTube API Key. Please get a new key from Google Cloud Console. See GET_YOUTUBE_API_KEY.md for instructions.`);
			}
			
			if (errorCode === 403 || errorMsg.includes('quota')) {
				console.error('⚠️ Quota or Permission Error:');
				console.error('   - API quota may be exceeded');
				console.error('   - Or API key lacks permissions');
				console.error('   - Check Google Cloud Console → APIs & Services → Dashboard');
				throw new Error(`YouTube API quota exceeded or access denied. Check API key permissions in Google Cloud Console.`);
			}
			
			throw new Error(`YouTube API error (${errorCode}): ${errorMsg}`);
		}
		
		if (!data.items || data.items.length === 0) {
			console.warn('⚠️ No playlists found in response');
			console.warn('📊 API Response Summary:');
			console.warn(`   - Total Results: ${data.pageInfo?.totalResults || 0}`);
			console.warn(`   - Items Returned: ${data.items?.length || 0}`);
			
			if (data.pageInfo?.totalResults > 0 && (!data.items || data.items.length === 0)) {
				console.warn('🔒 ISSUE DETECTED: Playlists exist but are PRIVATE!');
				console.warn('   - The API found playlists (totalResults > 0)');
				console.warn('   - But cannot access them because they are set to PRIVATE');
				console.warn('   - YouTube API can only access PUBLIC or UNLISTED playlists');
				console.warn('');
				console.warn('✅ SOLUTION:');
				console.warn('   1. Go to YouTube Studio: https://studio.youtube.com');
				console.warn('   2. Navigate to Content → Playlists');
				console.warn('   3. Find your playlist: "Chapter 1 - Motion and Forces - Physics"');
				console.warn('   4. Click the visibility icon (eye icon) next to it');
				console.warn('   5. Change from "Private" to "Public" or "Unlisted"');
				console.warn('   6. Save and run sync again');
			} else {
				console.warn('📋 Other possible reasons:');
				console.warn('   1. All playlists are set to PRIVATE');
				console.warn('   2. Channel ID is incorrect');
				console.warn('   3. No playlists exist on this channel');
				console.warn('💡 Solution: Set playlists to PUBLIC or UNLISTED (not Private)');
			}
			console.warn('📊 Full API response:', JSON.stringify(data, null, 2));
			return [];
		}
		
		console.log(`✅ Found ${data.items.length} playlists`);
		const playlists = data.items.map((item: any) => ({
			id: item.id,
			title: item.snippet.title,
			description: item.snippet.description || '',
			thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url || '',
			videoCount: item.contentDetails.itemCount || 0,
			publishedAt: item.snippet.publishedAt
		}));
		
		console.log('📋 Playlists found:', playlists.map(p => `"${p.title}"`).join(', '));
		return playlists;
	} catch (error: any) {
		console.error('Error fetching playlists:', error);
		console.error('Error details:', {
			message: error.message,
			stack: error.stack,
			channelId: YOUTUBE_CHANNEL_ID,
			apiKeyPresent: !!YOUTUBE_API_KEY
		});
		throw error;
	}
}

/**
 * Fetch all videos from a specific playlist
 */
export async function fetchPlaylistVideos(playlistId: string): Promise<YouTubeVideo[]> {
	try {
		const videos: YouTubeVideo[] = [];
		let nextPageToken: string | undefined = undefined;
		
		do {
			const url = `${YOUTUBE_API_BASE}/playlistItems?part=snippet,contentDetails&playlistId=${playlistId}&maxResults=50&key=${YOUTUBE_API_KEY}${nextPageToken ? `&pageToken=${nextPageToken}` : ''}`;
			
			const response = await fetch(url);
			
			if (!response.ok) {
				throw new Error(`YouTube API error: ${response.statusText}`);
			}
			
			const data = await response.json();
			
			if (data.items) {
				// Get video details for each item
				const videoIds = data.items.map((item: any) => item.contentDetails.videoId).join(',');
				
				const videoDetailsResponse = await fetch(
					`${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,status&id=${videoIds}&key=${YOUTUBE_API_KEY}`
				);
				
				if (videoDetailsResponse.ok) {
					const videoDetails = await videoDetailsResponse.json();
					
					if (videoDetails.items) {
						for (const video of videoDetails.items) {
							// Include all videos (private, unlisted, and public)
							// Only exclude deleted or failed uploads
							const isDeleted = video.status.uploadStatus === 'deleted' || video.status.uploadStatus === 'failed';
							const isValidPrivacy = video.status.privacyStatus === 'private' || 
							                      video.status.privacyStatus === 'unlisted' || 
							                      video.status.privacyStatus === 'public';
							
							if (!isDeleted && isValidPrivacy) {
								videos.push({
									id: video.id,
									title: video.snippet.title,
									description: video.snippet.description || '',
									thumbnail: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.default?.url || '',
									duration: parseDuration(video.contentDetails.duration),
									publishedAt: video.snippet.publishedAt,
									videoId: video.id,
									playlistId: playlistId,
									privacyStatus: video.status.privacyStatus // Store privacy status
								});
								console.log(`✅ Added video: "${video.snippet.title}" (${video.status.privacyStatus})`);
							} else {
								console.log(`⏭️ Skipped video: "${video.snippet.title}" (privacy: ${video.status.privacyStatus}, upload: ${video.status.uploadStatus})`);
							}
						}
					}
				}
			}
			
			nextPageToken = data.nextPageToken;
		} while (nextPageToken);
		
		return videos;
	} catch (error) {
		console.error('Error fetching playlist videos:', error);
		throw error;
	}
}

/**
 * Fetch scheduled live streams from the channel
 */
export async function fetchLiveStreams(): Promise<YouTubeLiveStream[]> {
	try {
		const url = `${YOUTUBE_API_BASE}/search?part=snippet&channelId=${YOUTUBE_CHANNEL_ID}&eventType=upcoming&type=video&maxResults=50&key=${YOUTUBE_API_KEY}`;
		console.log('Fetching live streams from:', url.replace(YOUTUBE_API_KEY, 'API_KEY_HIDDEN'));
		
		const response = await fetch(url);
		
		if (!response.ok) {
			const errorText = await response.text();
			console.error('YouTube API error response:', response.status, response.statusText, errorText);
			// Don't throw error for live streams - just return empty array
			console.warn('Could not fetch live streams, continuing...');
			return [];
		}
		
		const data = await response.json();
		
		if (data.error) {
			const errorCode = data.error.code;
			const errorMsg = data.error.message || '';
			
			// Handle quota exceeded
			if (errorCode === 403 && (errorMsg.includes('quota') || errorMsg.includes('quotaExceeded'))) {
				console.error('❌ YouTube API quota exceeded!');
				console.error('   - Daily quota limit reached');
				console.error('   - Quota resets at midnight Pacific Time');
				console.error('   - Consider using cached data or reducing API calls');
				throw new Error('YouTube API quota exceeded');
			}
			
			console.error('YouTube API returned error:', data.error);
			console.warn('Could not fetch live streams, continuing...');
			return [];
		}
		
		if (!data.items) {
			console.log('No upcoming live streams found');
			return [];
		}
		
		const videoIds = data.items.map((item: any) => item.id.videoId).join(',');
		
		// Get detailed information about live streams
		const detailsResponse = await fetch(
			`${YOUTUBE_API_BASE}/videos?part=snippet,liveStreamingDetails,status&id=${videoIds}&key=${YOUTUBE_API_KEY}`
		);
		
		if (!detailsResponse.ok) {
			return [];
		}
		
		const detailsData = await detailsResponse.json();
		
		return detailsData.items.map((item: any) => {
			const liveDetails = item.liveStreamingDetails || {};
			const scheduledStart = liveDetails.scheduledStartTime;
			const actualStart = liveDetails.actualStartTime;
			
			let status: 'upcoming' | 'live' | 'completed' = 'upcoming';
			if (actualStart) {
				status = 'live';
			} else if (scheduledStart && new Date(scheduledStart) < new Date()) {
				status = 'completed';
			}
			
			return {
				id: item.id,
				title: item.snippet.title,
				description: item.snippet.description || '',
				thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url || '',
				scheduledStartTime: scheduledStart || '',
				actualStartTime: actualStart,
				status
			};
		});
	} catch (error) {
		console.error('Error fetching live streams:', error);
		throw error;
	}
}

/**
 * Fetch currently live streams
 */
export async function fetchCurrentLiveStreams(): Promise<YouTubeLiveStream[]> {
	try {
		const url = `${YOUTUBE_API_BASE}/search?part=snippet&channelId=${YOUTUBE_CHANNEL_ID}&eventType=live&type=video&maxResults=10&key=${YOUTUBE_API_KEY}`;
		console.log('Fetching current live streams from:', url.replace(YOUTUBE_API_KEY, 'API_KEY_HIDDEN'));
		
		const response = await fetch(url);
		
		if (!response.ok) {
			const errorText = await response.text();
			console.warn('Could not fetch current live streams:', response.status, errorText);
			return [];
		}
		
		const data = await response.json();
		
		if (data.error) {
			console.warn('YouTube API error for live streams:', data.error);
			return [];
		}
		
		if (!data.items) {
			console.log('No current live streams found');
			return [];
		}
		
		const videoIds = data.items.map((item: any) => item.id.videoId).join(',');
		
		const detailsResponse = await fetch(
			`${YOUTUBE_API_BASE}/videos?part=snippet,liveStreamingDetails,status&id=${videoIds}&key=${YOUTUBE_API_KEY}`
		);
		
		if (!detailsResponse.ok) {
			return [];
		}
		
		const detailsData = await detailsResponse.json();
		
		return detailsData.items.map((item: any) => ({
			id: item.id,
			title: item.snippet.title,
			description: item.snippet.description || '',
			thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url || '',
			scheduledStartTime: item.liveStreamingDetails?.scheduledStartTime || '',
			actualStartTime: item.liveStreamingDetails?.actualStartTime,
			status: 'live' as const
		}));
	} catch (error) {
		console.error('Error fetching current live streams:', error);
		return [];
	}
}

/**
 * Parse ISO 8601 duration to readable format
 */
function parseDuration(duration: string): string {
	const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
	if (!match) return '0:00';
	
	const hours = (match[1] || '').replace('H', '') || '0';
	const minutes = (match[2] || '').replace('M', '') || '0';
	const seconds = (match[3] || '').replace('S', '') || '0';
	
	if (parseInt(hours) > 0) {
		return `${hours}:${minutes.padStart(2, '0')}:${seconds.padStart(2, '0')}`;
	}
	return `${minutes}:${seconds.padStart(2, '0')}`;
}

/**
 * Get channel's uploads playlist ID
 */
async function getChannelUploadsPlaylistId(): Promise<string | null> {
	try {
		const url = `${YOUTUBE_API_BASE}/channels?part=contentDetails&id=${YOUTUBE_CHANNEL_ID}&key=${YOUTUBE_API_KEY}`;
		const response = await fetch(url);
		
		if (!response.ok) {
			return null;
		}
		
		const data = await response.json();
		if (data.items && data.items[0]?.contentDetails?.relatedPlaylists?.uploads) {
			return data.items[0].contentDetails.relatedPlaylists.uploads;
		}
		return null;
	} catch (error) {
		console.error('Error getting uploads playlist:', error);
		return null;
	}
}

/**
 * Fetch videos directly from channel (works with public and unlisted videos)
 * For admins, also includes private videos
 * This fetches all videos from the channel without needing playlists
 */
export async function fetchChannelVideos(maxResults: number = 100, includePrivate: boolean = false): Promise<YouTubeVideo[]> {
	try {
		const allVideos: YouTubeVideo[] = [];
		
		// Method 1: Try using channel's uploads playlist (ONLY way to get unlisted videos)
		// The Search API does NOT return unlisted videos, so we MUST use uploads playlist
		console.log('📹 Method 1: Using channel uploads playlist (required for unlisted videos)...');
		const uploadsPlaylistId = await getChannelUploadsPlaylistId();
		
		if (uploadsPlaylistId) {
			console.log(`✅ Found uploads playlist: ${uploadsPlaylistId}`);
			try {
				const playlistVideos = await fetchPlaylistVideos(uploadsPlaylistId);
				console.log(`📋 Fetched ${playlistVideos.length} videos from uploads playlist`);
				
				if (playlistVideos.length > 0) {
					// fetchPlaylistVideos now includes privacyStatus in each video
					console.log(`📊 Filtering ${playlistVideos.length} videos by privacy status...`);
					
					for (const video of playlistVideos) {
						const privacyStatus = video.privacyStatus;
						
						if (!privacyStatus) {
							console.log(`   ⚠️ Video "${video.title}" missing privacy status, skipping...`);
							continue;
						}
						
						const isAllowed = includePrivate 
							? (privacyStatus === 'public' || privacyStatus === 'unlisted' || privacyStatus === 'private')
							: (privacyStatus === 'public' || privacyStatus === 'unlisted');
						
						if (isAllowed) {
							allVideos.push({
								id: video.id,
								title: video.title,
								description: video.description,
								thumbnail: video.thumbnail,
								duration: video.duration,
								publishedAt: video.publishedAt,
								videoId: video.videoId
							});
							console.log(`   ✅ Added ${privacyStatus} video: "${video.title}"`);
						} else {
							console.log(`   ⏭️ Skipped ${privacyStatus} video: "${video.title}"`);
						}
					}
				}
				
				console.log(`✅ Found ${allVideos.length} videos via uploads playlist (${includePrivate ? 'including private' : 'public/unlisted only'})`);
				if (allVideos.length > 0) {
					return allVideos;
				} else {
					console.warn('⚠️ Uploads playlist returned videos but none matched privacy filter');
				}
			} catch (error) {
				console.error('❌ Uploads playlist method failed:', error);
				console.warn('⚠️ Cannot fetch unlisted videos without uploads playlist access');
			}
		} else {
			console.error('❌ Could not get uploads playlist ID');
			console.warn('⚠️ Cannot fetch unlisted videos - uploads playlist not accessible');
		}
		
		// Method 2: Use search API as fallback (ONLY returns PUBLIC videos, NOT unlisted)
		// This is a last resort and will NOT find unlisted videos
		console.log('📹 Method 2: Using search API (WARNING: will NOT find unlisted videos)...');
		let nextPageToken: string | undefined = undefined;
		let totalFetched = 0;
		
		do {
			const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&channelId=${YOUTUBE_CHANNEL_ID}&type=video&order=date&maxResults=50&key=${YOUTUBE_API_KEY}${nextPageToken ? `&pageToken=${nextPageToken}` : ''}`;
			console.log(`   Fetching page ${Math.floor(totalFetched / 50) + 1}...`);
			
			const response = await fetch(searchUrl);
			
					if (!response.ok) {
						const errorText = await response.text();
						
						// Handle quota exceeded
						if (response.status === 403 && errorText.includes('quota')) {
							console.error('   ❌ YouTube API quota exceeded!');
							console.error('   - Daily quota limit reached (10,000 units/day)');
							console.error('   - Quota resets at midnight Pacific Time');
							throw new Error('YouTube API quota exceeded');
						}
						
						console.error(`   ❌ Error ${response.status}:`, errorText.substring(0, 200));
						break;
					}
			
			const data = await response.json();
			
					if (data.error) {
						const errorCode = data.error.code;
						const errorMsg = data.error.message || '';
						
						// Handle quota exceeded
						if (errorCode === 403 && (errorMsg.includes('quota') || errorMsg.includes('quotaExceeded'))) {
							console.error('   ❌ YouTube API quota exceeded!');
							console.error('   - Daily quota limit reached (10,000 units/day)');
							console.error('   - Quota resets at midnight Pacific Time');
							console.error('   - Using cached data if available');
							throw new Error('YouTube API quota exceeded');
						}
						
						console.error('   ❌ YouTube API error:', JSON.stringify(data.error, null, 2));
						break;
					}
			
			if (!data.items || data.items.length === 0) {
				console.log('   ℹ️ No more videos found in search results');
				break;
			}
			
			console.log(`   ✅ Found ${data.items.length} videos in search results`);
			
			// Get video IDs
			const videoIds = data.items.map((item: any) => item.id?.videoId).filter(Boolean);
			
			if (videoIds.length > 0) {
				console.log(`   📋 Fetching details for ${videoIds.length} videos...`);
				// Fetch detailed information for these videos
				const detailsUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,status&id=${videoIds.join(',')}&key=${YOUTUBE_API_KEY}`;
				const detailsResponse = await fetch(detailsUrl);
				
				if (detailsResponse.ok) {
					const detailsData = await detailsResponse.json();
					
					if (detailsData.items) {
						for (const video of detailsData.items) {
							// Include videos based on privacy and admin status
							const privacyStatus = video.status.privacyStatus;
							const isAllowed = includePrivate 
								? (privacyStatus === 'public' || privacyStatus === 'unlisted' || privacyStatus === 'private')
								: (privacyStatus === 'public' || privacyStatus === 'unlisted');
							
							if (isAllowed) {
								allVideos.push({
									id: video.id,
									title: video.snippet.title,
									description: video.snippet.description || '',
									thumbnail: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.default?.url || '',
									duration: parseDuration(video.contentDetails.duration),
									publishedAt: video.snippet.publishedAt,
									videoId: video.id
								});
								console.log(`   ✅ Added ${privacyStatus} video: "${video.snippet.title}"`);
							} else {
								console.log(`   ⏭️ Skipped ${privacyStatus} video: "${video.snippet.title}"`);
							}
						}
					}
				} else {
					console.error(`   ❌ Error fetching video details: ${detailsResponse.status}`);
				}
			}
			
			totalFetched += data.items.length;
			nextPageToken = data.nextPageToken;
			
			// Stop if we've reached maxResults
			if (totalFetched >= maxResults) {
				break;
			}
		} while (nextPageToken && totalFetched < maxResults);
		
		console.log(`✅ Total: Found ${allVideos.length} public/unlisted videos from channel`);
		
		if (allVideos.length === 0) {
			console.warn('⚠️ No videos found. Possible reasons:');
			console.warn('   1. All videos are set to Private');
			console.warn('   2. Channel has no videos');
			console.warn('   3. API key lacks permissions (check Google Cloud Console)');
			console.warn('   4. Channel ID is incorrect');
			console.warn('   5. Videos were just uploaded (may take a few minutes to appear)');
		}
		
				return allVideos;
			} catch (error: any) {
				// If quota exceeded, throw to allow cache fallback
				if (error?.message?.includes('quota')) {
					throw error;
				}
				console.error('❌ Error fetching channel videos:', error);
				return [];
			}
		}

/**
 * Extract video ID from YouTube URL
 */
export function extractVideoId(url: string): string | null {
	const patterns = [
		/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
		/youtube\.com\/v\/([^&\n?#]+)/
	];
	
	for (const pattern of patterns) {
		const match = url.match(pattern);
		if (match) {
			return match[1];
		}
	}
	
	return null;
}

