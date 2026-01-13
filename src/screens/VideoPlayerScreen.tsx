import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
	View,
	StyleSheet,
	TouchableOpacity,
	Dimensions,
	StatusBar,
	Text,
	ActivityIndicator,
	Alert,
	Modal,
	ScrollView,
	PanResponder
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEvent } from 'expo';
import * as ScreenOrientation from 'expo-screen-orientation';
import { extractVideoId } from '../services/courseService';
import { isDirectVideoUrl } from '../services/videoStorage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

export default function VideoPlayerScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const webViewRef = useRef<WebView>(null);
	
	const params = (route.params as any) || {};
	const youtubeUrl = params.youtubeUrl || '';
	const videoUrl = params.videoUrl || youtubeUrl || '';
	const videoId = params.videoId || extractVideoId(youtubeUrl) || '';
	const videoTitle = params.videoTitle || 'Video';
	const insets = useSafeAreaInsets();
	const [loading, setLoading] = useState(true);
	const [showControls, setShowControls] = useState(true);
	const [showQualityModal, setShowQualityModal] = useState(false);
	const [showSpeedModal, setShowSpeedModal] = useState(false);
	const [playbackRate, setPlaybackRate] = useState(1.0);
	const [selectedQuality, setSelectedQuality] = useState('Auto');
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);
	const [isSeeking, setIsSeeking] = useState(false);
	const [seekPosition, setSeekPosition] = useState(0);
	const seekBarRef = useRef<View>(null);
	const seekBarWidthRef = useRef(width - 160);
	const isDraggingRef = useRef(false);
	const [isLandscape, setIsLandscape] = useState(false);
	const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));

	// Listen to dimension changes
	useEffect(() => {
		const subscription = Dimensions.addEventListener('change', ({ window }) => {
			setScreenDimensions(window);
			// Update seek bar width
			seekBarWidthRef.current = window.width - 160;
		});

		return () => subscription?.remove();
	}, []);

	// Listen to orientation changes and auto-lock based on device rotation
	useEffect(() => {
		// Check initial orientation
		const checkInitialOrientation = async () => {
			try {
				const orientation = await ScreenOrientation.getOrientationAsync();
				const isCurrentlyLandscape = 
					orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT ||
					orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
				
				if (isCurrentlyLandscape) {
					setIsLandscape(true);
					await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
				} else {
					setIsLandscape(false);
					// Try to lock to portrait, fallback to unlock if not supported
					try {
						await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
					} catch (error) {
						// If portrait not supported, unlock to allow rotation
						await ScreenOrientation.unlockAsync();
					}
				}
			} catch (error) {
				// Ignore errors
			}
		};

		checkInitialOrientation();

		// Listen to orientation changes
		const subscription = ScreenOrientation.addOrientationChangeListener(async (event) => {
			const orientation = event.orientationInfo.orientation;
			const isCurrentlyLandscape = 
				orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT ||
				orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
			
			if (isCurrentlyLandscape && !isLandscape) {
				// Device rotated to landscape - auto-lock it
				try {
					await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
					setIsLandscape(true);
				} catch (error) {
					// Ignore errors
				}
			} else if (!isCurrentlyLandscape && isLandscape) {
				// Device rotated to portrait - auto-lock it
				setIsLandscape(false);
				try {
					await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
				} catch (error) {
					// If portrait not supported, unlock to allow rotation
					try {
						await ScreenOrientation.unlockAsync();
					} catch (unlockError) {
						// Ignore errors
					}
				}
			}
		});

		return () => {
			ScreenOrientation.removeOrientationChangeListener(subscription);
		};
	}, [isLandscape]);
	
	// Speed options
	const speedOptions = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

	// Handle orientation toggle
	const toggleOrientation = async () => {
		try {
			if (isLandscape) {
				// Switch to portrait - use PORTRAIT_UP which is more widely supported
				try {
					await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
					setIsLandscape(false);
				} catch (portraitError) {
					// If portrait not supported, just unlock to allow any orientation
					await ScreenOrientation.unlockAsync();
					setIsLandscape(false);
				}
			} else {
				// Switch to landscape
				await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
				setIsLandscape(true);
			}
		} catch (error) {
			console.error('Error changing orientation:', error);
			// Fallback: unlock orientation if lock fails
			try {
				await ScreenOrientation.unlockAsync();
			} catch (unlockError) {
				console.error('Error unlocking orientation:', unlockError);
			}
		}
	};

	// Unlock orientation on mount to allow free rotation
	useFocusEffect(
		useCallback(() => {
			// Unlock orientation to allow device rotation
			ScreenOrientation.unlockAsync();
			
			return () => {
				// Unlock orientation when leaving video player
				ScreenOrientation.unlockAsync();
			};
		}, [])
	);

	// Also handle on unmount
	useEffect(() => {
		return () => {
			// Unlock on unmount
			ScreenOrientation.unlockAsync();
		};
	}, []);
	
	// Quality options (for future use - expo-video may support this)
	const qualityOptions = ['Auto', '1080p', '720p', '480p', '360p'];
	
	// Format time helper
	const formatTime = (seconds: number): string => {
		if (!seconds || isNaN(seconds)) return '0:00';
		const mins = Math.floor(seconds / 60);
		const secs = Math.floor(seconds % 60);
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	};
	
	// Auto-hide controls after 3 seconds
	useEffect(() => {
		if (showControls && (isDirectVideo || isGoogleDriveUrl) && isPlaying) {
			const timer = setTimeout(() => {
				setShowControls(false);
			}, 3000);
			return () => clearTimeout(timer);
		}
	}, [showControls, isDirectVideo, isGoogleDriveUrl, isPlaying]);
	
	// Check if it's a Google Drive URL
	const isGoogleDriveUrl = videoUrl && (videoUrl.includes('drive.google.com') || videoUrl.includes('docs.google.com'));
	
	// Convert Google Drive URL to direct streaming URL
	const getPlayableUrl = (url: string): string => {
		if (!url) return '';
		
		// Extract file ID from Google Drive URL
		let fileId = '';
		
		// Handle view URL: https://drive.google.com/file/d/FILE_ID/view
		if (url.includes('drive.google.com/file/d/')) {
			const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
			if (match && match[1]) {
				fileId = match[1];
			}
		}
		// Handle download URL: https://drive.google.com/uc?export=download&id=FILE_ID
		else if (url.includes('drive.google.com/uc?export=download&id=')) {
			fileId = url.split('id=')[1]?.split('&')[0] || '';
		}
		
		if (fileId) {
			// Use direct streaming URL for immediate playback (no processing)
			// This format allows direct video streaming without Google Drive processing
			return `https://drive.google.com/uc?export=download&id=${fileId}`;
		}
		
		return url;
	};
	
	const playableUrl = isGoogleDriveUrl ? getPlayableUrl(videoUrl) : videoUrl;
	const isDirectVideo = playableUrl && isDirectVideoUrl(playableUrl) && !isGoogleDriveUrl;
	
	// Load saved progress when video player initializes
	const [savedProgress, setSavedProgress] = useState<number | null>(null);
	const [progressLoaded, setProgressLoaded] = useState(false);

	useEffect(() => {
		const loadSavedProgress = async () => {
			try {
				const videoKey = videoId || videoUrl || videoTitle;
				if (!videoKey) return;

				const progressData = await AsyncStorage.getItem('@video_progress');
				if (progressData) {
					const progress: Record<string, any> = JSON.parse(progressData);
					const videoProgress = progress[videoKey];
					
					if (videoProgress && videoProgress.watchedDuration && videoProgress.totalDuration) {
						// Only resume if video wasn't completed (less than 90% watched)
						const completionPercentage = (videoProgress.watchedDuration / videoProgress.totalDuration) * 100;
						if (completionPercentage < 90) {
							setSavedProgress(videoProgress.watchedDuration);
						}
					}
				}
			} catch (error) {
				console.error('Error loading saved progress:', error);
			} finally {
				setProgressLoaded(true);
			}
		};

		loadSavedProgress();
	}, [videoId, videoUrl, videoTitle]);

	// Use expo-video player for direct videos (including Google Drive direct URLs)
	const player = useVideoPlayer((isDirectVideo || isGoogleDriveUrl) ? playableUrl : '', (player) => {
		player.loop = false;
		player.muted = false;
		player.rate = playbackRate;
		
		// Resume from saved progress if available
		if (savedProgress !== null && savedProgress > 0) {
			player.currentTime = savedProgress;
		}
		
		player.play();
	});
	
	// Listen to player playing status changes
	const { isPlaying } = useEvent(
		(isDirectVideo || isGoogleDriveUrl) ? player : null,
		'playingChange',
		{ isPlaying: false }
	);
	
	// Clear loading when video starts playing
	useEffect(() => {
		if (isPlaying && loading && (isDirectVideo || isGoogleDriveUrl)) {
			setLoading(false);
		}
	}, [isPlaying, loading, isDirectVideo, isGoogleDriveUrl]);

	// Check if video has ended and handle replay
	useEffect(() => {
		if (player && (isDirectVideo || isGoogleDriveUrl) && duration > 0) {
			// If video has ended (within 0.5s of duration) and is not playing, reset to start
			if (currentTime >= duration - 0.5 && !isPlaying && duration > 0) {
				// Video has ended - reset to beginning for next play
				player.currentTime = 0;
			}
		}
	}, [currentTime, duration, isPlaying, player, isDirectVideo, isGoogleDriveUrl]);
	
	// Apply saved progress once player is ready
	useEffect(() => {
		if (player && (isDirectVideo || isGoogleDriveUrl) && savedProgress !== null && savedProgress > 0 && progressLoaded && duration === 0) {
			// Wait for duration to be available, then seek to saved position
			const checkDuration = setInterval(() => {
				if (player.duration && player.duration > 0) {
					clearInterval(checkDuration);
					// Only resume if not completed (less than 90%)
					const completionPercentage = (savedProgress / player.duration) * 100;
					if (completionPercentage < 90) {
						player.currentTime = savedProgress;
						setCurrentTime(savedProgress);
					}
				}
			}, 100);

			return () => clearInterval(checkDuration);
		}
	}, [player, savedProgress, progressLoaded, duration, isDirectVideo, isGoogleDriveUrl]);

	// Listen to player status for current time and duration
	useEffect(() => {
		if (!player || (!isDirectVideo && !isGoogleDriveUrl)) return;
		
		const updateTime = async () => {
			if (player && !isSeeking && !isDraggingRef.current) {
				try {
					const current = player.currentTime ?? 0;
					const total = player.duration ?? 0;
					if (!isNaN(current) && current >= 0) {
						setCurrentTime(current);
					}
					if (!isNaN(total) && total > 0) {
						setDuration(total);
					}

					// Save progress to AsyncStorage every 5 seconds (throttled)
					if (current > 0 && total > 0) {
						const videoKey = videoId || videoUrl || videoTitle;
						const lastSaveKey = `@last_progress_save_${videoKey}`;
						try {
							const lastSaveTime = await AsyncStorage.getItem(lastSaveKey);
							const now = Date.now();
							const shouldSave = !lastSaveTime || (now - parseInt(lastSaveTime)) > 5000; // 5 seconds
							
							if (shouldSave) {
								const progressData = await AsyncStorage.getItem('@video_progress');
								const progress: Record<string, any> = progressData ? JSON.parse(progressData) : {};
								
								// Update existing entry or create new one (no duplicates)
								progress[videoKey] = {
									videoId: videoId || '',
									videoUrl: videoUrl || '',
									videoName: videoTitle,
									subject: params.subject || 'Unknown',
									watchedDuration: current,
									totalDuration: total,
									lastWatched: new Date().toISOString(),
								};
								
								await AsyncStorage.setItem('@video_progress', JSON.stringify(progress));
								await AsyncStorage.setItem(lastSaveKey, now.toString());
							}
						} catch (error) {
							// Silently fail - progress tracking is not critical
						}
					}
				} catch (error) {
					// Ignore errors
				}
			}
		};
		
		// Initial update
		updateTime();
		
		// Update every 100ms for smoother updates
		const interval = setInterval(updateTime, 100);
		
		return () => clearInterval(interval);
	}, [player, isDirectVideo, isGoogleDriveUrl, isSeeking, videoId, videoUrl, videoTitle, params]);
	
	// Calculate percentage from touch position (using locationX which is relative to the view)
	const getPercentageFromTouch = (locationX: number): number => {
		const barWidth = seekBarWidthRef.current;
		if (barWidth <= 0) return 0;
		return Math.max(0, Math.min(100, (locationX / barWidth) * 100));
	};
	
	// Handle seek operation
	const performSeek = (percentage: number) => {
		if (!player || duration === 0) return;
		
		const seekTime = (percentage / 100) * duration;
		try {
			player.currentTime = seekTime;
			setCurrentTime(seekTime);
			setSeekPosition(percentage);
		} catch (error) {
			console.error('Error seeking:', error);
		}
	};
	
	// Handle seek bar press (tap)
	const handleSeekBarPress = (event: any) => {
		if (isDraggingRef.current) return; // Ignore if dragging
		
		if (!player || duration === 0) return;
		
		const locationX = event.nativeEvent.locationX;
		const percentage = getPercentageFromTouch(locationX);
		performSeek(percentage);
	};
	
	// Pan responder for dragging the seek bar
	const panResponder = useRef(
		PanResponder.create({
			onStartShouldSetPanResponder: () => false, // Don't capture immediately - let tap work first
			onMoveShouldSetPanResponder: (evt, gestureState) => {
				// Only respond if there's significant horizontal movement (dragging)
				return Math.abs(gestureState.dx) > 15;
			},
			onPanResponderGrant: (evt) => {
				isDraggingRef.current = true;
				setIsSeeking(true);
				// Update position immediately on start
				const locationX = evt.nativeEvent.locationX;
				const percentage = getPercentageFromTouch(locationX);
				setSeekPosition(percentage);
			},
			onPanResponderMove: (evt) => {
				if (duration === 0 || seekBarWidthRef.current <= 0) return;
				
				const locationX = evt.nativeEvent.locationX;
				const percentage = getPercentageFromTouch(locationX);
				setSeekPosition(percentage);
			},
			onPanResponderRelease: (evt) => {
				if (!player || duration === 0) {
					setIsSeeking(false);
					isDraggingRef.current = false;
					return;
				}
				
				const locationX = evt.nativeEvent.locationX;
				const percentage = getPercentageFromTouch(locationX);
				performSeek(percentage);
				
				setIsSeeking(false);
				// Reset dragging flag after a short delay
				setTimeout(() => {
					isDraggingRef.current = false;
				}, 150);
			},
			onPanResponderTerminate: () => {
				setIsSeeking(false);
				isDraggingRef.current = false;
			},
		})
	).current;
	
	// Update playback rate when it changes
	useEffect(() => {
		if (player && (isDirectVideo || isGoogleDriveUrl)) {
			player.rate = playbackRate;
		}
	}, [playbackRate, player, isDirectVideo, isGoogleDriveUrl]);
	
	const handleSpeedChange = (speed: number) => {
		setPlaybackRate(speed);
		setShowSpeedModal(false);
		if (player) {
			player.rate = speed;
		}
	};
	
	const handleQualityChange = (quality: string) => {
		setSelectedQuality(quality);
		setShowQualityModal(false);
		// Quality change implementation depends on expo-video API
		// For now, we'll just store the selection
	};

	const getVideoId = () => {
		if (videoId) return videoId;
		if (youtubeUrl && !isDirectVideo) {
			const extracted = extractVideoId(youtubeUrl);
			return extracted;
		}
		return null;
	};

	const finalVideoId = getVideoId();

	useEffect(() => {
		if (!finalVideoId && !isDirectVideo && !isGoogleDriveUrl) {
			console.log('⚠️ No video ID found, going back...');
			setTimeout(() => {
				navigation.goBack();
			}, 1000);
		} else {
			console.log('✅ Video ID:', finalVideoId, 'Direct video:', isDirectVideo, 'Google Drive:', isGoogleDriveUrl);
		}
	}, [finalVideoId, isDirectVideo, isGoogleDriveUrl, navigation]);

	// Timeout fallback - clear loading after 10 seconds
	useEffect(() => {
		const timeout = setTimeout(() => {
			if (loading) {
				console.log('⚠️ Video loading timeout - clearing loading state');
				setLoading(false);
			}
		}, 10000);
		
		return () => clearTimeout(timeout);
	}, [loading]);

	if (!finalVideoId && !isDirectVideo && !isGoogleDriveUrl) {
		return (
			<View style={styles.container}>
				<StatusBar hidden />
				<View style={styles.errorContainer}>
					<TouchableOpacity
						style={styles.backButton}
						onPress={() => navigation.goBack()}
					>
						<Ionicons name="arrow-back" size={28} color="#FFFFFF" />
					</TouchableOpacity>
					<Ionicons name="alert-circle-outline" size={64} color="#FFFFFF" />
					<Text style={styles.errorText}>No video found</Text>
				</View>
			</View>
		);
	}

	// Create YouTube embed URL with parameters to minimize UI
	const embedUrl = `https://www.youtube.com/embed/${finalVideoId}?autoplay=1&modestbranding=1&rel=0&showinfo=0&controls=1&playsinline=1&iv_load_policy=3&cc_load_policy=0&fs=0&disablekb=0&enablejsapi=1`;

	// Comprehensive blocking JavaScript for YouTube
	const blockingScript = `
		(function() {
			// Block ALL window.open calls
			const originalWindowOpen = window.open;
			window.open = function(url, name, features) {
				console.log('🚫 Blocked window.open:', url);
				return null;
			};

			// Block navigator.share
			if (navigator.share) {
				navigator.share = function() {
					console.log('🚫 Blocked navigator.share()');
					return Promise.reject(new Error('Share blocked'));
				};
			}

			// Block YouTube share and download functions
			function blockYouTubeActions() {
				if (window.ytplayer) {
					try {
						Object.defineProperty(window.ytplayer, 'shareVideo', {
							value: function() { return false; },
							writable: false,
							configurable: false
						});
						Object.defineProperty(window.ytplayer, 'share', {
							value: function() { return false; },
							writable: false,
							configurable: false
						});
					} catch(e) {}
				}
			}

			// Hide share and download buttons with CSS
			const style = document.createElement('style');
			style.id = 'yt-blocker';
			style.innerHTML = '.ytp-share-button, .ytp-share-button-visible, .ytp-share-panel, .ytp-share-panel-visible, .ytp-share-icon, .ytp-share-icon-visible, .ytp-share-button-container, .ytp-share-button-wrapper, .ytp-download-button, .ytp-download-button-visible, button[aria-label*="Share"], button[aria-label*="share"], button[aria-label*="Download"], button[aria-label*="download"], button[title*="Share"], button[title*="share"], button[title*="Download"], button[title*="download"], .ytp-menuitem[aria-label*="Share"], .ytp-menuitem[aria-label*="share"], .ytp-menuitem[aria-label*="Download"], .ytp-menuitem[aria-label*="download"], .ytp-chrome-controls .ytp-button[aria-label*="Share"], .ytp-chrome-controls .ytp-button[aria-label*="share"], .ytp-chrome-controls .ytp-button[aria-label*="Download"], .ytp-chrome-controls .ytp-button[aria-label*="download"], .ytp-popup[data-panel-id="share"], .ytp-popup[data-panel-id="share-panel"], [class*="share"], [class*="Share"], [class*="download"], [class*="Download"], [id*="share"], [id*="Share"], [id*="download"], [id*="Download"] { display: none !important; visibility: hidden !important; opacity: 0 !important; width: 0 !important; height: 0 !important; pointer-events: none !important; position: absolute !important; left: -9999px !important; z-index: -9999 !important; }';
			if (!document.getElementById('yt-blocker')) {
				document.head.appendChild(style);
			}

			// Remove share and download buttons from DOM
			function removeActionButtons() {
				const selectors = [
					'.ytp-share-button', '.ytp-share-button-visible', '.ytp-share-panel',
					'.ytp-download-button', '.ytp-download-button-visible',
					'button[aria-label*="Share"]', 'button[aria-label*="share"]',
					'button[aria-label*="Download"]', 'button[aria-label*="download"]',
					'button[title*="Share"]', 'button[title*="share"]',
					'button[title*="Download"]', 'button[title*="download"]',
					'.ytp-menuitem[aria-label*="Share"]', '.ytp-menuitem[aria-label*="share"]',
					'.ytp-menuitem[aria-label*="Download"]', '.ytp-menuitem[aria-label*="download"]',
					'[class*="share"]', '[class*="Share"]', '[class*="download"]', '[class*="Download"]',
					'[id*="share"]', '[id*="Share"]', '[id*="download"]', '[id*="Download"]'
				];
				
				selectors.forEach(selector => {
					try {
						document.querySelectorAll(selector).forEach(el => {
							if (el) {
								el.style.cssText = 'display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;width:0!important;height:0!important;';
								el.setAttribute('disabled', 'true');
								el.onclick = function(e) {
									e.preventDefault();
									e.stopPropagation();
									e.stopImmediatePropagation();
									return false;
								};
								if (el.parentElement) {
									try {
										el.parentElement.removeChild(el);
									} catch(e) {}
								}
							}
						});
					} catch(e) {}
				});
			}

			// Block all share/download-related clicks
			function blockActionClick(e) {
				const target = e.target || e.srcElement;
				if (target) {
					const ariaLabel = (target.getAttribute('aria-label') || '').toLowerCase();
					const title = (target.getAttribute('title') || '').toLowerCase();
					const className = (target.className || '').toLowerCase();
					const id = (target.id || '').toLowerCase();
					
					if (ariaLabel.includes('share') || ariaLabel.includes('download') ||
						title.includes('share') || title.includes('download') ||
						className.includes('share') || className.includes('download') ||
						id.includes('share') || id.includes('download')) {
						e.preventDefault();
						e.stopPropagation();
						e.stopImmediatePropagation();
						e.cancelBubble = true;
						e.returnValue = false;
						return false;
					}
				}
			}

			// Add event listeners
			['click', 'touchend', 'touchstart', 'mousedown', 'mouseup'].forEach(eventType => {
				document.addEventListener(eventType, blockActionClick, true);
			});

			// MutationObserver for dynamic elements
			const observer = new MutationObserver(() => {
				removeActionButtons();
				blockYouTubeActions();
			});
			observer.observe(document.body, { 
				childList: true, 
				subtree: true, 
				attributes: true 
			});

			// Initial cleanup
			removeActionButtons();
			blockYouTubeActions();

			// Continuous cleanup
			setInterval(removeActionButtons, 100);
			setInterval(blockYouTubeActions, 500);

			// Notify that page is ready
			window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
		})();
		true;
	`;

	return (
		<View style={styles.container}>
			<StatusBar hidden />
			<View style={styles.headerContainer}>
			<TouchableOpacity
				style={styles.backButton}
				onPress={() => navigation.goBack()}
			>
				<Ionicons name="arrow-back" size={28} color="#FFFFFF" />
			</TouchableOpacity>

			<View style={styles.titleContainer}>
				<Text style={styles.videoTitle} numberOfLines={2}>{videoTitle}</Text>
			</View>

			<TouchableOpacity
				style={styles.rotateButton}
				onPress={toggleOrientation}
			>
				<Ionicons 
					name={isLandscape ? "phone-portrait-outline" : "phone-landscape-outline"} 
					size={24} 
					color="#FFFFFF" 
				/>
			</TouchableOpacity>
		</View>

			{loading && (
				<View style={styles.loadingOverlay}>
					<ActivityIndicator size="large" color="#EF4444" />
					<Text style={styles.loadingText}>Loading video...</Text>
				</View>
			)}

			{isGoogleDriveUrl || isDirectVideo ? (
				<>
					<VideoView
						player={player}
						style={styles.video}
						fullscreenOptions={{ enterFullscreenButton: true, exitFullscreenButton: true }}
						allowsPictureInPicture
						contentFit="contain"
						nativeControls={false}
						onLoadStart={() => {
							setLoading(true);
						}}
						onLoad={() => {
							setLoading(false);
						}}
						onError={(error) => {
							console.error('Video player error:', error);
							setLoading(false);
							Alert.alert('Video Error', 'Failed to load video. The video format may not be supported or the URL is not accessible.');
						}}
					/>
					
					{/* Custom Controls Overlay */}
					<TouchableOpacity
						style={styles.videoOverlay}
						activeOpacity={1}
						onPress={() => setShowControls(!showControls)}
					>
						{showControls && (
							<View style={styles.controlsContainer}>
								{/* Play/Pause Button */}
								<TouchableOpacity
									style={styles.controlButton}
									onPress={(e) => {
										e.stopPropagation();
										if (player) {
											// Check if video has ended (currentTime >= duration)
											const hasEnded = duration > 0 && currentTime >= duration - 0.5; // 0.5s tolerance
											
											if (hasEnded) {
												// Restart from beginning
												player.currentTime = 0;
												player.play();
											} else if (isPlaying) {
												player.pause();
											} else {
												player.play();
											}
										}
									}}
								>
									<Ionicons
										name={isPlaying ? 'pause' : 'play'}
										size={32}
										color="#FFFFFF"
									/>
								</TouchableOpacity>
							</View>
						)}
					</TouchableOpacity>
					
					{/* Seek Bar */}
					{showControls && duration > 0 && (
						<View style={[styles.seekBarContainer, { bottom: Math.max(insets.bottom, 20) + 60 }]}>
							<Text style={styles.timeText}>
								{formatTime(isSeeking ? (seekPosition / 100) * duration : currentTime)}
							</Text>
							<View 
								ref={seekBarRef}
								style={styles.seekBarWrapper}
								onLayout={(event) => {
									const { width: w } = event.nativeEvent.layout;
									if (w > 0) {
										seekBarWidthRef.current = w;
									}
								}}
								{...panResponder.panHandlers}
							>
								<TouchableOpacity
									style={styles.seekBarTrack}
									activeOpacity={1}
									onPress={handleSeekBarPress}
								>
									<View 
										style={[
											styles.seekBarProgress,
											{ 
												width: `${isSeeking 
													? seekPosition 
													: duration > 0 
														? Math.min(100, Math.max(0, (currentTime / duration) * 100))
														: 0}%` 
											}
										]} 
									/>
									<View
										style={[
											styles.seekBarThumb,
											{ 
												left: `${isSeeking 
													? seekPosition 
													: duration > 0 
														? Math.min(100, Math.max(0, (currentTime / duration) * 100))
														: 0}%` 
											}
										]}
									/>
								</TouchableOpacity>
							</View>
							<Text style={styles.timeText}>{formatTime(duration)}</Text>
						</View>
					)}
					
					{/* Control Panel at Bottom */}
					<View style={[styles.controlPanel, { paddingBottom: Math.max(insets.bottom, 20) }]}>
						{/* Speed Control */}
						<TouchableOpacity
							style={styles.controlOption}
							onPress={() => setShowSpeedModal(true)}
							activeOpacity={0.7}
						>
							<Ionicons name="speedometer-outline" size={20} color="#FFFFFF" />
							<Text style={styles.controlText}>{playbackRate}x</Text>
						</TouchableOpacity>
						
						{/* Quality Control */}
						<TouchableOpacity
							style={styles.controlOption}
							onPress={() => setShowQualityModal(true)}
							activeOpacity={0.7}
						>
							<Ionicons name="settings-outline" size={20} color="#FFFFFF" />
							<Text style={styles.controlText}>{selectedQuality}</Text>
						</TouchableOpacity>
					</View>
					
					{/* Speed Selection Modal */}
					<Modal
						visible={showSpeedModal}
						transparent={true}
						animationType="slide"
						onRequestClose={() => setShowSpeedModal(false)}
					>
						<TouchableOpacity
							style={styles.modalOverlay}
							activeOpacity={1}
							onPress={() => setShowSpeedModal(false)}
						>
							<View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
								<View style={styles.modalHeader}>
									<Text style={styles.modalTitle}>Playback Speed</Text>
									<TouchableOpacity
										onPress={() => setShowSpeedModal(false)}
										style={styles.modalCloseButton}
									>
										<Ionicons name="close" size={24} color="#FFFFFF" />
									</TouchableOpacity>
								</View>
								<ScrollView style={styles.modalOptions}>
									{speedOptions.map((speed) => (
										<TouchableOpacity
											key={speed}
											style={[
												styles.modalOption,
												playbackRate === speed && styles.modalOptionActive
											]}
											onPress={() => handleSpeedChange(speed)}
										>
											<Text
												style={[
													styles.modalOptionText,
													playbackRate === speed && styles.modalOptionTextActive
												]}
											>
												{speed}x
											</Text>
											{playbackRate === speed && (
												<Ionicons name="checkmark" size={20} color="#2563EB" />
											)}
										</TouchableOpacity>
									))}
								</ScrollView>
							</View>
						</TouchableOpacity>
					</Modal>
					
					{/* Quality Selection Modal */}
					<Modal
						visible={showQualityModal}
						transparent={true}
						animationType="slide"
						onRequestClose={() => setShowQualityModal(false)}
					>
						<TouchableOpacity
							style={styles.modalOverlay}
							activeOpacity={1}
							onPress={() => setShowQualityModal(false)}
						>
							<View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
								<View style={styles.modalHeader}>
									<Text style={styles.modalTitle}>Video Quality</Text>
									<TouchableOpacity
										onPress={() => setShowQualityModal(false)}
										style={styles.modalCloseButton}
									>
										<Ionicons name="close" size={24} color="#FFFFFF" />
									</TouchableOpacity>
								</View>
								<ScrollView style={styles.modalOptions}>
									{qualityOptions.map((quality) => (
										<TouchableOpacity
											key={quality}
											style={[
												styles.modalOption,
												selectedQuality === quality && styles.modalOptionActive
											]}
											onPress={() => handleQualityChange(quality)}
										>
											<Text
												style={[
													styles.modalOptionText,
													selectedQuality === quality && styles.modalOptionTextActive
												]}
											>
												{quality}
											</Text>
											{selectedQuality === quality && (
												<Ionicons name="checkmark" size={20} color="#2563EB" />
											)}
										</TouchableOpacity>
									))}
								</ScrollView>
							</View>
						</TouchableOpacity>
					</Modal>
				</>
			) : (
				<WebView
					ref={webViewRef}
					source={{ uri: embedUrl }}
					style={styles.webview}
					allowsFullscreenVideo={false}
					mediaPlaybackRequiresUserAction={false}
					javaScriptEnabled={true}
					domStorageEnabled={true}
					startInLoadingState={true}
					onLoadStart={() => {
						setLoading(true);
					}}
					onLoadEnd={() => {
						setLoading(false);
					}}
					onError={(syntheticEvent) => {
						const { nativeEvent } = syntheticEvent;
						console.error('WebView error:', nativeEvent);
						setLoading(false);
						Alert.alert('Video Error', 'Failed to load video. Please try again.');
					}}
					onMessage={(event) => {
						try {
							const data = JSON.parse(event.nativeEvent.data);
							if (data.type === 'ready') {
								setLoading(false);
							}
						} catch (e) {
							// Ignore parse errors
						}
					}}
					onShouldStartLoadWithRequest={(request) => {
						const url = request.url || '';
						
						// Allow YouTube embed and necessary resources
						if (url.includes('youtube.com/embed') ||
							url.includes('youtube-nocookie.com/embed') ||
							url.includes('googlevideo.com') ||
							url.includes('ytimg.com') ||
							url.includes('gstatic.com') ||
							url.includes('googleapis.com') ||
							url.includes('accounts.google.com') ||
							url.startsWith('about:blank') ||
							url.startsWith('data:')) {
							return true;
						}
						
						// Block ALL external URLs (share, watch pages, etc.)
						if (url.includes('youtube.com/watch') ||
							url.includes('youtu.be') ||
							url.includes('share') ||
							url.includes('Share') ||
							url.startsWith('http://') ||
							url.startsWith('https://')) {
							console.log('🚫 Blocked navigation:', url);
							return false;
						}
						
						return true;
					}}
					injectedJavaScript={blockingScript}
					injectedJavaScriptBeforeContentLoaded={blockingScript}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#000000',
		width: '100%',
		height: '100%',
	},
	headerContainer: {
		position: 'absolute',
		top: 50,
		left: 0,
		right: 0,
		flexDirection: 'row',
		alignItems: 'center',
		zIndex: 10,
		paddingHorizontal: 20,
	},
	backButton: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: 'rgba(0, 0, 0, 0.6)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	titleContainer: {
		flex: 1,
		marginLeft: 12,
		marginRight: 12,
		justifyContent: 'center',
	},
	videoTitle: {
		color: '#FFFFFF',
		fontSize: 18,
		fontWeight: '700',
		textAlign: 'center',
		lineHeight: 24,
	},
	webview: {
		flex: 1,
		backgroundColor: '#000000'
	},
	video: {
		flex: 1,
		width: '100%',
		height: '100%',
		backgroundColor: '#000000'
	},
	loadingOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#000000',
		zIndex: 5
	},
	loadingText: {
		color: '#FFFFFF',
		marginTop: 16,
		fontSize: 16
	},
	errorContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#000000',
		padding: 20
	},
	errorText: {
		color: '#FFFFFF',
		fontSize: 16,
		textAlign: 'center',
		marginTop: 20
	},
	videoOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center',
		zIndex: 2
	},
	controlsContainer: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		width: '100%',
		height: '100%',
		justifyContent: 'center',
		alignItems: 'center'
	},
	controlButton: {
		width: 72,
		height: 72,
		borderRadius: 36,
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		justifyContent: 'center',
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 8,
	},
	rotateButton: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: 'rgba(0, 0, 0, 0.6)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	controlPanel: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		flexDirection: 'row',
		justifyContent: 'space-around',
		alignItems: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		paddingVertical: 12,
		paddingHorizontal: 20,
		zIndex: 3
	},
	controlOption: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 20,
		gap: 8
	},
	controlText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600'
	},
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		justifyContent: 'flex-end'
	},
	modalContent: {
		backgroundColor: '#1F2937',
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		maxHeight: height * 0.6,
		paddingTop: 20
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingBottom: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#374151'
	},
	modalTitle: {
		color: '#FFFFFF',
		fontSize: 18,
		fontWeight: '700'
	},
	modalCloseButton: {
		padding: 4
	},
	modalOptions: {
		maxHeight: height * 0.5
	},
	modalOption: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingVertical: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#374151'
	},
	modalOptionActive: {
		backgroundColor: 'rgba(37, 99, 235, 0.1)'
	},
	modalOptionText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '500'
	},
	modalOptionTextActive: {
		color: '#2563EB',
		fontWeight: '700'
	},
	seekBarContainer: {
		position: 'absolute',
		left: 0,
		right: 0,
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 20,
		zIndex: 4,
		gap: 12
	},
	timeText: {
		color: '#FFFFFF',
		fontSize: 12,
		fontWeight: '600',
		minWidth: 45,
		textAlign: 'center'
	},
	seekBarWrapper: {
		flex: 1,
		height: 40,
		justifyContent: 'center',
		paddingVertical: 10,
		touchAction: 'none'
	},
	seekBarTrack: {
		width: '100%',
		height: 6,
		backgroundColor: 'rgba(255, 255, 255, 0.3)',
		borderRadius: 3,
		position: 'relative',
		touchAction: 'none'
	},
	seekBarProgress: {
		position: 'absolute',
		left: 0,
		top: 0,
		height: '100%',
		backgroundColor: '#2563EB',
		borderRadius: 2
	},
	seekBarThumb: {
		position: 'absolute',
		top: -10,
		width: 24,
		height: 24,
		borderRadius: 12,
		backgroundColor: '#FFFFFF',
		marginLeft: -12,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.4,
		shadowRadius: 4,
		elevation: 6,
		borderWidth: 2,
		borderColor: '#2563EB'
	}
});
