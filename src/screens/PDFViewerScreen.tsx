import React, { useState, useRef } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TouchableOpacity,
	Alert,
	Platform,
	StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ModernLoading from '../components/ModernLoading';
import ModernDownloadIcon from '../components/ModernDownloadIcon';

export default function PDFViewerScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const webViewRef = useRef<WebView>(null);
	
	const params = (route.params as any) || {};
	const pdfUrl = params.pdfUrl || '';
	const pdfName = params.pdfName || 'PDF Document';
	const fileName = params.fileName || 'document.pdf';
	
	const [loading, setLoading] = useState(true);
	const [downloading, setDownloading] = useState(false);
	const [zoomLevel, setZoomLevel] = useState(1.0);
	const MIN_ZOOM = 0.5;
	const MAX_ZOOM = 3.0;
	const ZOOM_STEP = 0.25;

	const handleZoomIn = () => {
		if (zoomLevel < MAX_ZOOM) {
			const newZoom = Math.min(zoomLevel + ZOOM_STEP, MAX_ZOOM);
			setZoomLevel(newZoom);
			webViewRef.current?.injectJavaScript(`
				document.body.style.zoom = ${newZoom};
				true;
			`);
		}
	};

	const handleZoomOut = () => {
		if (zoomLevel > MIN_ZOOM) {
			const newZoom = Math.max(zoomLevel - ZOOM_STEP, MIN_ZOOM);
			setZoomLevel(newZoom);
			webViewRef.current?.injectJavaScript(`
				document.body.style.zoom = ${newZoom};
				true;
			`);
		}
	};

	const handleResetZoom = () => {
		setZoomLevel(1.0);
		webViewRef.current?.injectJavaScript(`
			document.body.style.zoom = 1.0;
			true;
		`);
	};

	// Convert Google Drive download URL to preview URL for in-app viewing
	const getPreviewUrl = (url: string) => {
		// Extract file ID from Google Drive URL
		let fileId = '';
		
		// Handle download URL format: https://drive.google.com/uc?export=download&id=FILE_ID
		if (url.includes('drive.google.com/uc?export=download&id=')) {
			fileId = url.split('id=')[1]?.split('&')[0] || '';
		}
		// Handle view URL format: https://drive.google.com/file/d/FILE_ID/view
		else if (url.includes('drive.google.com/file/d/')) {
			const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
			if (match && match[1]) {
				fileId = match[1];
			}
		}
		
		if (fileId) {
			// Use Google Drive's embedded viewer for in-app preview
			return `https://drive.google.com/file/d/${fileId}/preview`;
		}
		
		// Fallback: return original URL
		return url;
	};

	const previewUrl = getPreviewUrl(pdfUrl);

	const handleDownload = async () => {
		if (!pdfUrl) {
			Alert.alert('Error', 'PDF URL not available');
			return;
		}

		setDownloading(true);
		try {
			// Use the original download URL (not preview URL)
			const downloadUrl = pdfUrl;
			
			// Download PDF to local storage
			const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
			const fileUri = FileSystem.documentDirectory + sanitizedFileName;
			
			const downloadResumable = FileSystem.createDownloadResumable(
				downloadUrl,
				fileUri
			);

			const result = await downloadResumable.downloadAsync();
			
			if (result && result.uri) {
				// Check if sharing is available
				const isAvailable = await Sharing.isAvailableAsync();
				
				if (isAvailable) {
					await Sharing.shareAsync(result.uri, {
						mimeType: 'application/pdf',
						dialogTitle: `Save ${pdfName.replace(/\.pdf$/i, '')}`,
					});
					Alert.alert('Success', 'PDF downloaded successfully!');
				} else {
					Alert.alert('Success', `PDF saved to: ${result.uri}`);
				}
			} else {
				Alert.alert('Error', 'Failed to download PDF');
			}
		} catch (error: any) {
			console.error('Download error:', error);
			Alert.alert('Error', 'Failed to download PDF: ' + error.message);
		} finally {
			setDownloading(false);
		}
	};

	return (
		<View style={styles.container}>
			<StatusBar barStyle="light-content" />
			
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
					activeOpacity={0.7}
				>
					<View style={styles.backButtonContainer}>
						<Ionicons name="arrow-back" size={22} color="#FFFFFF" />
					</View>
				</TouchableOpacity>
				
				<View style={styles.headerSpacer} />
				
				<ModernDownloadIcon
					size={20}
					color="#FFFFFF"
					onPress={handleDownload}
					downloading={downloading}
					showText={false}
					style={styles.downloadButton}
				/>
			</View>

			{/* PDF Preview */}
			{loading && (
				<View style={styles.loadingOverlay}>
					<ModernLoading size="large" color="#4E87FF" />
					<Text style={styles.loadingText}>Loading PDF...</Text>
				</View>
			)}

			<WebView
				ref={webViewRef}
				source={{ uri: previewUrl }}
				style={styles.webview}
				onLoadStart={() => setLoading(true)}
				onLoadEnd={() => {
					setLoading(false);
					// Set initial zoom level
					webViewRef.current?.injectJavaScript(`
						document.body.style.zoom = ${zoomLevel};
						true;
					`);
				}}
				onError={(syntheticEvent) => {
					const { nativeEvent } = syntheticEvent;
					console.error('WebView error:', nativeEvent);
					setLoading(false);
					Alert.alert('Error', 'Failed to load PDF. Please try again.');
				}}
				javaScriptEnabled={true}
				domStorageEnabled={true}
				startInLoadingState={true}
				scalesPageToFit={true}
				showsHorizontalScrollIndicator={true}
				showsVerticalScrollIndicator={true}
				bounces={false}
				scrollEnabled={true}
				allowsInlineMediaPlayback={true}
				mediaPlaybackRequiresUserAction={false}
				allowsFullscreenVideo={false}
				onShouldStartLoadWithRequest={(request) => {
					const url = request.url || '';
					// Block any attempts to open in new window/tab
					if (request.navigationType === 'other' && url.includes('view') && !url.includes('preview')) {
						return false;
					}
					// Only allow the preview URL and necessary resources
					if (url.includes('drive.google.com') || 
						url.includes('googleusercontent.com') ||
						url.includes('gstatic.com') ||
						url.startsWith('about:blank') ||
						url.startsWith('data:')) {
						return true;
					}
					// Block navigation to external sites
					return false;
				}}
				onOpenWindow={(syntheticEvent) => {
					// Block opening new windows/tabs
					return false;
				}}
				injectedJavaScript={`
					(function() {
						// Set initial zoom
						document.body.style.zoom = ${zoomLevel};
						
						// Enable pinch-to-zoom
						var viewport = document.querySelector('meta[name="viewport"]');
						if (!viewport) {
							viewport = document.createElement('meta');
							viewport.name = 'viewport';
							document.head.appendChild(viewport);
						}
						viewport.content = 'width=device-width, initial-scale=${zoomLevel}, maximum-scale=${MAX_ZOOM}, minimum-scale=${MIN_ZOOM}, user-scalable=yes';
						
						// Override window.open to prevent new tabs
						window.open = function() {
							return null;
						};
						
						// Remove sharing and "open in new tab" options
						function hideShareOptions() {
							// Hide share button
							var shareButtons = document.querySelectorAll('[aria-label*="Share"], [aria-label*="share"], [data-tooltip*="Share"], [data-tooltip*="share"], [title*="Share"], [title*="share"]');
							shareButtons.forEach(function(btn) {
								if (btn) {
									btn.style.display = 'none';
									btn.remove();
								}
							});
							
							// Hide "Open in new tab" links and buttons
							var openLinks = document.querySelectorAll('a[href*="view"], a[href*="file/d"], button[aria-label*="Open"], button[data-tooltip*="Open"]');
							openLinks.forEach(function(link) {
								var text = (link.textContent || link.getAttribute('aria-label') || '').toLowerCase();
								if (text.includes('open') || text.includes('new tab') || text.includes('new window')) {
									link.style.display = 'none';
									link.remove();
								}
							});
							
							// Hide three-dot menu that might contain share option
							var menus = document.querySelectorAll('[aria-label*="More"], [aria-label*="more"], [data-tooltip*="More"], [title*="More"]');
							menus.forEach(function(menu) {
								if (menu) {
									menu.style.display = 'none';
									menu.remove();
								}
							});
							
							// Hide any buttons with share icon or open icon
							var actionButtons = document.querySelectorAll('button[aria-label*="Share"], button[data-tooltip*="Share"], button[aria-label*="Open"], button[data-tooltip*="Open"]');
							actionButtons.forEach(function(btn) {
								if (btn) {
									btn.style.display = 'none';
									btn.remove();
								}
							});
							
							// Remove share menu items
							var shareMenuItems = document.querySelectorAll('[role="menuitem"][aria-label*="Share"], [role="menuitem"][aria-label*="share"]');
							shareMenuItems.forEach(function(item) {
								if (item) {
									item.style.display = 'none';
									item.remove();
								}
							});
							
							// Hide download button from Google Drive UI (we have our own)
							var downloadButtons = document.querySelectorAll('button[aria-label*="Download"], button[data-tooltip*="Download"]');
							downloadButtons.forEach(function(btn) {
								if (btn && !btn.closest('[data-custom="true"]')) {
									btn.style.display = 'none';
									btn.remove();
								}
							});
							
							// Hide toolbar actions
							var toolbars = document.querySelectorAll('[role="toolbar"], .ndfHFb-c4YZDc, .ndfHFb-c4YZDc-to915-LgbsSe');
							toolbars.forEach(function(toolbar) {
								var buttons = toolbar.querySelectorAll('button, a');
								buttons.forEach(function(btn) {
									var label = (btn.getAttribute('aria-label') || btn.getAttribute('data-tooltip') || '').toLowerCase();
									if (label.includes('share') || label.includes('open') || label.includes('more')) {
										btn.style.display = 'none';
										btn.remove();
									}
								});
							});
						}
						
						// Run immediately and on intervals
						hideShareOptions();
						setTimeout(hideShareOptions, 500);
						setTimeout(hideShareOptions, 1000);
						setTimeout(hideShareOptions, 2000);
						
						// Also run after page fully loads
						window.addEventListener('load', function() {
							setTimeout(hideShareOptions, 500);
							setTimeout(hideShareOptions, 1000);
						});
						
						// Use MutationObserver to catch dynamically added elements
						var observer = new MutationObserver(function(mutations) {
							hideShareOptions();
						});
						
						observer.observe(document.body, {
							childList: true,
							subtree: true
						});
					})();
					true; // Required for injected JavaScript
				`}
				injectedJavaScriptBeforeContentLoaded={`
					// Block right-click context menu
					document.addEventListener('contextmenu', function(e) {
						e.preventDefault();
						return false;
					}, true);
					
					// Override window.open before page loads
					window.open = function() {
						return null;
					};
					true;
				`}
			/>

			{/* Zoom Controls */}
			<View style={[styles.zoomControls, { bottom: insets.bottom + 20 }]}>
				<TouchableOpacity
					style={[styles.zoomButton, zoomLevel <= MIN_ZOOM && styles.zoomButtonDisabled]}
					onPress={handleZoomOut}
					disabled={zoomLevel <= MIN_ZOOM}
					activeOpacity={0.7}
				>
					<Ionicons name="remove-outline" size={24} color={zoomLevel <= MIN_ZOOM ? '#9CA3AF' : '#FFFFFF'} />
				</TouchableOpacity>
				<View style={styles.zoomLevelContainer}>
					<Text style={styles.zoomLevelText}>{Math.round(zoomLevel * 100)}%</Text>
				</View>
				<TouchableOpacity
					style={[styles.zoomButton, zoomLevel >= MAX_ZOOM && styles.zoomButtonDisabled]}
					onPress={handleZoomIn}
					disabled={zoomLevel >= MAX_ZOOM}
					activeOpacity={0.7}
				>
					<Ionicons name="add-outline" size={24} color={zoomLevel >= MAX_ZOOM ? '#9CA3AF' : '#FFFFFF'} />
				</TouchableOpacity>
				{zoomLevel !== 1.0 && (
					<TouchableOpacity
						style={styles.zoomResetButton}
						onPress={handleResetZoom}
						activeOpacity={0.7}
					>
						<Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
					</TouchableOpacity>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#000000',
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#4E87FF',
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 16,
		borderTopLeftRadius: 0,
		borderTopRightRadius: 0,
		borderBottomLeftRadius: 32,
		borderBottomRightRadius: 32,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6,
	},
	backButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	backButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerSpacer: {
		flex: 1,
	},
	downloadButton: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		paddingHorizontal: 16,
		paddingVertical: 10,
		borderRadius: 12,
		marginLeft: 8,
	},
	downloadText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
		marginLeft: 6,
	},
	webview: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	loadingOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: '#FFFFFF',
		justifyContent: 'center',
		alignItems: 'center',
		zIndex: 1,
	},
	loadingText: {
		marginTop: 12,
		fontSize: 14,
		color: '#6B7280',
	},
	zoomControls: {
		position: 'absolute',
		right: 20,
		bottom: 100,
		backgroundColor: 'rgba(78, 135, 255, 0.95)',
		borderRadius: 12,
		padding: 8,
		flexDirection: 'row',
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 8,
	},
	zoomButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		borderRadius: 8,
		marginHorizontal: 4,
	},
	zoomButtonDisabled: {
		opacity: 0.5,
	},
	zoomLevelContainer: {
		minWidth: 50,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 8,
	},
	zoomLevelText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
	zoomResetButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		borderRadius: 8,
		marginLeft: 4,
	},
});
