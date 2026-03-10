import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Platform,
	Alert,
	Animated,
	Image,
	Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ModernLoading from '../components/ModernLoading';
import ModernDownloadIcon from '../components/ModernDownloadIcon';
import { useSubject } from '../context/SubjectContext';

const { width } = Dimensions.get('window');
const menuWidth = Math.min(width * 0.8, 320);

const FILTER_TABS = ['All Notes', 'Physics', 'Chemistry', 'Mathematics'];

type PDFNote = {
	id: string;
	pdfName: string;
	subject: string;
	pdfUrl: string;
	fileName: string;
	createdAt: string;
	updatedAt: string;
	isFree?: boolean; // true for free, false for paid (deprecated, use price instead)
	price?: number; // 0 = free, >0 = paid
};

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';

const subjectIcons: Record<string, string> = {
	Physics: 'P',
	Chemistry: 'C',
	Mathematics: 'M'
};

const getSubjectColor = (subject: string) => {
	switch (subject) {
		case 'Physics': return { bg: '#FEF2F2', border: '#FCA5A5', text: '#EF4444' };
		case 'Chemistry': return { bg: '#E8F9FD', border: '#90E0EF', text: '#00B4D8' };
		case 'Mathematics': return { bg: '#F5F3FF', border: '#C4B5FD', text: '#8B5CF6' };
		default: return { bg: '#F0F7FF', border: 'rgba(78, 135, 255, 0.2)', text: '#4E87FF' };
	}
};

export default function NotesScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const showFreeOnly = (route.params as any)?.showFreeOnly || false;
	const [selectedFilter, setSelectedFilter] = useState('All Notes');
	const { setActiveSubject } = useSubject();
	const [pdfs, setPdfs] = useState<PDFNote[]>([]);
	const [loading, setLoading] = useState(true);
	const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
	const [showMenu, setShowMenu] = useState(false);
	const [menuAnimation] = useState(new Animated.Value(-menuWidth));
	const [activeMenuItem, setActiveMenuItem] = useState<string | null>(null);
	const [notificationCount, setNotificationCount] = useState(0);
	const [userProfile, setUserProfile] = useState<any>({});

	useEffect(() => {
		loadUserProfile();
		loadNotificationCount();
		// Refresh notification count every 30 seconds
		const interval = setInterval(loadNotificationCount, 30000);
		return () => clearInterval(interval);
	}, []);

	// Load PDFs after user profile is loaded
	useEffect(() => {
		if (userProfile && userProfile.standard) {
			loadPDFs();
		}
	}, [userProfile]);

	// Refresh PDFs and notification count when screen comes into focus
	useFocusEffect(
		useCallback(() => {
			if (userProfile && userProfile.standard) {
				loadPDFs();
			}
			loadNotificationCount();
		}, [userProfile])
	);

	const loadUserProfile = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setUserProfile(user);
			}
		} catch (error) {
			console.error('Error loading user profile:', error);
		}
	};

	const loadNotificationCount = async () => {
		try {
			const { getUnreadCount } = await import('../services/notificationService');
			const count = await getUnreadCount();
			setNotificationCount(count);
		} catch (error) {
			console.error('Error loading notification count:', error);
		}
	};

	const toggleMenu = () => {
		if (showMenu) {
			Animated.spring(menuAnimation, {
				toValue: -menuWidth,
				useNativeDriver: true,
				tension: 65,
				friction: 11,
			}).start(() => setShowMenu(false));
		} else {
			setShowMenu(true);
			Animated.spring(menuAnimation, {
				toValue: 0,
				useNativeDriver: true,
				tension: 65,
				friction: 11,
			}).start();
		}
	};

	const closeMenu = () => {
		Animated.spring(menuAnimation, {
			toValue: -menuWidth,
			useNativeDriver: true,
			tension: 65,
			friction: 11,
		}).start(() => setShowMenu(false));
	};

	const handleLogout = () => {
		Alert.alert(
			'Logout',
			'Are you sure you want to logout?',
			[
				{ text: 'Cancel', style: 'cancel', onPress: () => { closeMenu(); } },
				{
					text: 'Logout',
					style: 'destructive',
					onPress: () => {
						closeMenu();
					},
				},
			]
		);
	};


	const handleFollowUs = () => {
		Alert.alert('Follow Us', 'Follow us on social media for updates!');
	};

	const handleJoinWhatsApp = () => {
		Alert.alert('WhatsApp Community', 'Join our WhatsApp community for updates!');
	};

	const sideMenuItems = [
		{
			id: 'profile',
			title: 'Profile',
			icon: 'person-outline',
			onPress: () => {
				closeMenu();
				setTimeout(() => {
					(navigation as any).navigate('Course', { screen: 'Profile' });
				}, 300);
			},
		},
		{
			id: 'downloads',
			title: 'Downloads',
			icon: 'download-outline',
			onPress: () => {
				closeMenu();
				setTimeout(() => {
					(navigation as any).navigate('Course', { screen: 'Downloads' });
				}, 300);
			},
		},
		{
			id: 'progress',
			title: 'Progress Report',
			icon: 'bar-chart-outline',
			onPress: () => {
				closeMenu();
				setTimeout(() => {
					(navigation as any).navigate('Course', { screen: 'ProgressReport' });
				}, 300);
			},
		},
		{
			id: 'review',
			title: 'Review',
			icon: 'star-outline',
			onPress: () => {
				closeMenu();
				setTimeout(() => {
					(navigation as any).navigate('Course', { screen: 'Review' });
				}, 300);
			},
		},
		{
			id: 'purchases',
			title: 'Purchases',
			icon: 'card-outline',
			onPress: () => {
				closeMenu();
				setTimeout(() => {
					(navigation as any).navigate('Course', { screen: 'Purchases' });
				}, 300);
			},
			showOnlyIfPaid: true,
		},
		{
			id: 'guide',
			title: 'User Guide',
			icon: 'book-outline',
			onPress: () => {
				closeMenu();
				setTimeout(() => {
					(navigation as any).navigate('Course', { screen: 'UserGuide' });
				}, 300);
			},
		},
		{
			id: 'follow',
			title: 'Follow Us',
			icon: 'logo-instagram',
			onPress: () => {
				closeMenu();
				handleFollowUs();
			},
		},
	];

	const loadPDFs = async (skipBackgroundRefresh = false) => {
		try {
			// Get user's standard from profile
			const userStandard = userProfile?.standard || '';
			if (!userStandard) {
				console.error('User standard not found');
				setLoading(false);
				return;
			}

			const cacheKey = `@cached_pdfs_${userStandard}`;

			// Load cached PDFs immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedPDFs: PDFNote[] = JSON.parse(cached);
					setPdfs(cachedPDFs);
					setLoading(false);
				} else {
					setLoading(true);
				}
			} catch (error) {
				setLoading(true);
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const apiUrl = process.env.EXPO_PUBLIC_PDFS_API_URL;
						if (!apiUrl) {
							console.error('PDFs API URL not configured');
							return;
						}

						const response = await fetch(apiUrl, {
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								action: 'listPDFs',
								subject: '', // Get all PDFs
								standard: userStandard, // Filter by user's standard
							}),
						});

						const data = await response.json();

						if (data.success && data.pdfs) {
							// Transform PDFs to notes format with unique IDs and deduplication
							// Use a Map to deduplicate by subject + pdfName (case-insensitive)
							const pdfMap = new Map<string, PDFNote>();

							data.pdfs.forEach((pdf: any, index: number) => {
								// Create a unique key based on subject and pdfName (normalized)
								// This ensures we don't show duplicates even if URL changes
								const normalizedName = (pdf.pdfName || pdf.fileName || '').trim().toLowerCase();
								const normalizedSubject = (pdf.subject || 'Unknown').trim().toLowerCase();
								const uniqueKey = `${normalizedSubject}-${normalizedName}`;

								// If key exists, prefer the one with the most recent updatedAt
								if (pdfMap.has(uniqueKey)) {
									const existing = pdfMap.get(uniqueKey)!;
									const existingDate = new Date(existing.updatedAt || existing.createdAt || 0);
									const currentDate = new Date(pdf.updatedAt || pdf.createdAt || 0);

									// Keep the one with the most recent update
									if (currentDate > existingDate) {
										pdfMap.set(uniqueKey, {
											id: `pdf-${pdf.subject || 'Unknown'}-${normalizedName}-${pdf.pdfUrl || Date.now()}`,
											pdfName: pdf.pdfName || pdf.fileName,
											subject: pdf.subject || 'Unknown',
											pdfUrl: pdf.pdfUrl,
											fileName: pdf.fileName,
											createdAt: pdf.createdAt,
											updatedAt: pdf.updatedAt,
											isFree: pdf.isFree !== undefined ? pdf.isFree : true, // Default to free
										});
									}
								} else {
									// Add new entry
									pdfMap.set(uniqueKey, {
										id: `pdf-${pdf.subject || 'Unknown'}-${normalizedName}-${pdf.pdfUrl || Date.now()}`,
										pdfName: pdf.pdfName || pdf.fileName,
										subject: pdf.subject || 'Unknown',
										pdfUrl: pdf.pdfUrl,
										fileName: pdf.fileName,
										createdAt: pdf.createdAt,
										updatedAt: pdf.updatedAt,
										isFree: (pdf as any).price !== undefined ? ((pdf as any).price === 0) : (pdf.isFree !== undefined ? pdf.isFree : true), // Check price first, then isFree, default to free
										price: (pdf as any).price || 0, // Store price for payment logic
									});
								}
							});

							// Convert map values to array
							const notes = Array.from(pdfMap.values());

							// Cache the fresh data
							await AsyncStorage.setItem(cacheKey, JSON.stringify(notes));

							// Update UI with fresh data
							setPdfs(notes);
						}
					} catch (error: any) {
						console.error('Error loading PDFs:', error);
					} finally {
						setLoading(false);
					}
				})();
			}
		} catch (error: any) {
			console.error('Error loading PDFs:', error);
			setLoading(false);
		}
	};

	const handlePDFPress = (pdf: PDFNote) => {
		// Check if PDF is paid (price > 0) and user doesn't have free access
		const pdfPrice = (pdf as any).price || 0;
		const isPaid = pdfPrice > 0;

		if (isPaid && !userProfile?.hasFreeAccess) {
			// Show purchase modal for paid PDF
			Alert.alert(
				'Purchase to Unlock',
				`Please purchase the full course to unlock this PDF. Cost: ₹${pdfPrice.toFixed(2)}`,
				[
					{ text: 'Cancel', style: 'cancel' },
					{
						text: 'Purchase',
						onPress: () => {
							// Navigate to payment screen or handle payment
							// For now, show alert that payment integration is needed
							Alert.alert('Payment', 'Payment integration for individual PDFs coming soon. Please purchase the full course to access this PDF.');
						},
					},
				]
			);
			return;
		}

		// PDF is free or user has free access - allow viewing
		navigation.navigate('PDFViewer' as never, {
			pdfUrl: pdf.pdfUrl,
			pdfName: pdf.pdfName,
			fileName: pdf.fileName,
			isFree: pdfPrice === 0, // Pass isFree status based on price
		} as never);
	};

	const handleDownload = async (pdf: PDFNote, e: any) => {
		e.stopPropagation(); // Prevent navigation when clicking download

		if (!pdf.pdfUrl) {
			Alert.alert('Error', 'PDF URL not available');
			return;
		}

		setDownloadingIds(prev => new Set(prev).add(pdf.id));

		try {
			// Download PDF to local storage
			const sanitizedFileName = (pdf.fileName || 'document.pdf').replace(/[^a-zA-Z0-9.-]/g, '_');
			const fileUri = FileSystem.documentDirectory + sanitizedFileName;

			const downloadResumable = FileSystem.createDownloadResumable(
				pdf.pdfUrl,
				fileUri
			);

			const result = await downloadResumable.downloadAsync();

			if (result && result.uri) {
				// Check if sharing is available
				const isAvailable = await Sharing.isAvailableAsync();

				if (isAvailable) {
					await Sharing.shareAsync(result.uri, {
						mimeType: 'application/pdf',
						dialogTitle: `Save ${pdf.pdfName.replace(/\.pdf$/i, '')}`,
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
			setDownloadingIds(prev => {
				const newSet = new Set(prev);
				newSet.delete(pdf.id);
				return newSet;
			});
		}
	};

	// Remove .pdf extension from PDF name for display
	const formatPDFName = (name: string) => {
		return name.replace(/\.pdf$/i, '');
	};

	const filteredNotes = useMemo(() => {
		let filtered = pdfs;

		// Filter by free only if showFreeOnly is true
		if (showFreeOnly) {
			filtered = filtered.filter(note => {
				const price = (note as any).price || 0;
				// Show only free PDFs (price === 0)
				return price === 0;
			});
		}

		// Then filter by subject
		if (selectedFilter === 'All Notes') {
			return filtered;
		}
		return filtered.filter(note => note.subject === selectedFilter);
	}, [selectedFilter, pdfs, showFreeOnly]);

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.topHeader, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.menuButton}
					onPress={toggleMenu}
					activeOpacity={0.7}
				>
					<View style={styles.menuButtonContainer}>
						<Ionicons name="menu" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
				<Text style={styles.topHeaderTitle}>{showFreeOnly ? 'Free Resources' : 'Notes'}</Text>
				<TouchableOpacity
					style={styles.notificationButton}
					onPress={() => {
						(navigation as any).navigate('Course', { screen: 'Notifications' });
					}}
					activeOpacity={0.7}
				>
					<View style={styles.notificationButtonContainer}>
						<Ionicons name="notifications-outline" size={22} color={WHITE} />
						{notificationCount > 0 && (
							<View style={styles.notificationBadge}>
								<Text style={styles.notificationBadgeText}>
									{notificationCount > 99 ? '99+' : notificationCount.toString()}
								</Text>
							</View>
						)}
					</View>
				</TouchableOpacity>
			</View>

			<ScrollView
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Filter Tabs */}
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.filterContainer}
				>
					{FILTER_TABS.map((filter) => {
						const isActive = selectedFilter === filter;
						const colors = getSubjectColor(filter);
						const isAllNotes = filter === 'All Notes';
						return (
							<TouchableOpacity
								key={filter}
								style={[
									styles.filterTab,
									!isAllNotes && { borderColor: colors.border, backgroundColor: colors.bg },
									isActive && { backgroundColor: isAllNotes ? '#4E87FF' : colors.text, borderColor: isAllNotes ? '#4E87FF' : colors.text }
								]}
								onPress={() => {
									setSelectedFilter(filter);
									setActiveSubject(filter === 'All Notes' ? 'All' : filter);
								}}
							>
								<Text style={[
									styles.filterText,
									!isAllNotes && { color: colors.text },
									isActive && styles.filterTextActive
								]}>
									{filter}
								</Text>
							</TouchableOpacity>
						);
					})}
				</ScrollView>

				{/* Notes List */}
				<View style={styles.notesList}>
					{loading ? (
						<View style={styles.emptyState}>
							<ModernLoading size="large" color="#4E87FF" />
							<Text style={styles.emptyTitle}>Loading PDFs...</Text>
						</View>
					) : filteredNotes.length === 0 ? (
						<View style={styles.emptyState}>
							<Ionicons name="document-text-outline" size={64} color="#D1D5DB" />
							<Text style={styles.emptyTitle}>No PDFs found</Text>
							<Text style={styles.emptySubtitle}>
								{selectedFilter === 'All Notes'
									? 'No PDFs have been uploaded yet'
									: `No PDFs available for ${selectedFilter}`}
							</Text>
						</View>
					) : (
						filteredNotes.map((note) => {
							const subjectIcon = subjectIcons[note.subject] || '📄';
							const colors = getSubjectColor(note.subject);
							return (
								<TouchableOpacity
									key={note.id}
									style={[styles.noteCard, { borderColor: colors.border, backgroundColor: colors.bg }]}
									activeOpacity={0.8}
									onPress={() => handlePDFPress(note)}
								>
									{/* Thumbnail Preview */}
									<View style={[styles.thumbnailContainer, { backgroundColor: colors.text }]}>
										<Text style={styles.subjectIconText}>{subjectIcon}</Text>
									</View>

									{/* Note Info */}
									<View style={styles.noteInfo}>
										<View style={styles.subjectBadge}>
											<View style={[styles.subjectDot, { backgroundColor: colors.text }]} />
											<Text style={[styles.subjectText, { color: colors.text }]}>
												{note.subject}
											</Text>
										</View>
										<Text style={styles.noteTitle} numberOfLines={2}>
											{formatPDFName(note.pdfName)}
										</Text>
									</View>

									{/* Download Icon */}
									<ModernDownloadIcon
										size={24}
										color={colors.text}
										onPress={(e) => handleDownload(note, e)}
										downloading={downloadingIds.has(note.id)}
										style={styles.downloadIcon}
									/>
								</TouchableOpacity>
							);
						})
					)}
				</View>
			</ScrollView>

			{/* Side Menu Drawer */}
			{
				showMenu && (
					<>
						<TouchableOpacity
							style={styles.menuOverlay}
							activeOpacity={1}
							onPress={closeMenu}
						/>
						<Animated.View
							style={[
								styles.sideMenu,
								{
									transform: [{ translateX: menuAnimation }],
									top: 0,
									paddingTop: insets.top + 20,
									paddingBottom: insets.bottom + 20,
								},
							]}
						>
							<ScrollView style={styles.sideMenuScroll} showsVerticalScrollIndicator={false}>
								{/* SSV Branding Section */}
								<View style={styles.menuBrandingSection}>
									<View style={styles.menuBrandingRow}>
										<Image
											source={require('../../assets/ssv.jpg')}
											style={styles.menuBrandingLogo}
											resizeMode="cover"
										/>
										<View style={styles.menuBrandingTextContainer}>
											<Text style={styles.menuBrandingName}>Shree Siddhivinayak Classes</Text>
											<Text style={styles.menuBrandingTagline}>Jai Ganesh</Text>
										</View>
									</View>
								</View>

								{/* Menu Items */}
								<View style={styles.menuItemsSection}>
									{sideMenuItems.map((item) => {
										// Hide purchases if user has free access
										if (item.showOnlyIfPaid && userProfile.hasFreeAccess) {
											return null;
										}
										const isActive = activeMenuItem === item.id;
										return (
											<TouchableOpacity
												key={item.id}
												style={[
													styles.sideMenuItem,
													isActive && styles.sideMenuItemActive,
												]}
												onPress={() => {
													setActiveMenuItem(null);
													item.onPress();
												}}
												activeOpacity={0.7}
												delayPressIn={0}
												hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
											>
												<Text style={[
													styles.sideMenuItemText,
													isActive && styles.sideMenuItemTextActive,
												]}>
													{item.title}
												</Text>
												<Ionicons
													name="chevron-forward"
													size={20}
													color={isActive ? PRIMARY_BLUE : TEXT_SECONDARY}
												/>
											</TouchableOpacity>
										);
									})}
								</View>

								{/* Logout */}
								<TouchableOpacity
									style={[
										styles.sideMenuLogout,
										activeMenuItem === 'logout' && styles.sideMenuLogoutActive,
									]}
									onPress={handleLogout}
									activeOpacity={0.7}
									delayPressIn={0}
									hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
								>
									<Text style={styles.sideMenuLogoutText}>Logout</Text>
								</TouchableOpacity>
							</ScrollView>
						</Animated.View>
					</>
				)
			}
		</View >
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF'
	},
	scrollContent: {
		paddingBottom: 100,
		backgroundColor: '#F0F7FF',
		paddingTop: 20,
	},
	topHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 16,
		backgroundColor: '#4E87FF',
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
	topHeaderTitle: {
		flex: 1,
		fontSize: 20,
		fontWeight: '700',
		color: '#FFFFFF',
		textAlign: 'center',
	},
	headerSpacer: {
		width: 44,
	},
	menuButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	menuButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	notificationButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	notificationButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
		position: 'relative',
	},
	notificationBadge: {
		position: 'absolute',
		top: -2,
		right: -2,
		backgroundColor: '#EF4444',
		borderRadius: 10,
		minWidth: 20,
		height: 20,
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 4,
		borderWidth: 2,
		borderColor: WHITE,
	},
	notificationBadgeText: {
		color: WHITE,
		fontSize: 10,
		fontWeight: '700',
	},
	menuOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
		zIndex: 998,
	},
	sideMenu: {
		position: 'absolute',
		left: 0,
		width: menuWidth,
		maxWidth: 320,
		height: '100%',
		backgroundColor: '#F0F7FF',
		zIndex: 999,
		shadowColor: '#000',
		shadowOffset: { width: 2, height: 0 },
		shadowOpacity: 0.25,
		shadowRadius: 10,
		elevation: 10,
		borderTopRightRadius: 32,
		borderBottomRightRadius: 32,
	},
	sideMenuScroll: {
		flex: 1,
		contentContainerStyle: {
			paddingBottom: 20,
		},
	},
	menuBrandingSection: {
		padding: 20,
		paddingBottom: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	menuBrandingRow: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	menuBrandingLogo: {
		width: 60,
		height: 60,
		borderRadius: 30,
		borderWidth: 2,
		borderColor: PRIMARY_BLUE,
		marginRight: 12,
	},
	menuBrandingTextContainer: {
		flex: 1,
	},
	menuBrandingName: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		textAlign: 'left',
		marginBottom: 4,
	},
	menuBrandingTagline: {
		fontSize: 11,
		color: TEXT_SECONDARY,
		textAlign: 'left',
		fontWeight: '500',
	},
	menuItemsSection: {
		paddingVertical: 8,
	},
	sideMenuItem: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		paddingHorizontal: 20,
		borderRadius: 12,
		marginHorizontal: 12,
		marginVertical: 4,
	},
	sideMenuItemActive: {
		backgroundColor: `${PRIMARY_BLUE}15`,
	},
	sideMenuItemText: {
		flex: 1,
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
	},
	sideMenuItemTextActive: {
		color: PRIMARY_BLUE,
	},
	sideMenuLogout: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		paddingHorizontal: 20,
		marginTop: 8,
		marginBottom: 20,
		borderRadius: 12,
		marginHorizontal: 12,
	},
	sideMenuLogoutActive: {
		backgroundColor: '#FEE2E2',
	},
	sideMenuLogoutText: {
		flex: 1,
		fontSize: 16,
		fontWeight: '600',
		color: '#EF4444',
	},
	header: {
		paddingHorizontal: 20,
		paddingBottom: 16
	},
	headerTitle: {
		fontSize: 28,
		fontWeight: '700',
		color: '#1E3A8A',
		marginBottom: 4
	},
	headerSubtitle: {
		fontSize: 14,
		color: '#2563EB'
	},
	filterContainer: {
		paddingHorizontal: 20,
		paddingVertical: 12,
		gap: 10
	},
	filterTab: {
		paddingHorizontal: 18,
		paddingVertical: 10,
		borderRadius: 20,
		backgroundColor: '#FFFFFF',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.2)',
		marginRight: 8
	},
	filterTabActive: {
		backgroundColor: '#4E87FF',
		borderColor: '#4E87FF'
	},
	filterText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#4E87FF'
	},
	filterTextActive: {
		color: '#FFFFFF'
	},
	notesList: {
		paddingHorizontal: 20,
		paddingTop: 8
	},
	noteCard: {
		flexDirection: 'row',
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		marginBottom: 10,
		padding: 14,
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		overflow: 'hidden',
	},
	thumbnailContainer: {
		width: 70,
		height: 70,
		borderRadius: 10,
		position: 'relative',
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 14,
		backgroundColor: PRIMARY_BLUE,
		borderWidth: 0,
	},
	subjectIconText: {
		fontSize: 32,
		fontWeight: '700',
		color: WHITE,
	},
	thumbnail: {
		width: '100%',
		height: '100%',
		borderRadius: 12
	},
	thumbnailPlaceholder: {
		width: '100%',
		height: '100%',
		justifyContent: 'center',
		alignItems: 'center'
	},
	downloadIcon: {
		justifyContent: 'center',
		alignItems: 'center',
		paddingLeft: 12,
		paddingRight: 4,
		minWidth: 40,
	},
	noteInfo: {
		flex: 1,
		justifyContent: 'center'
	},
	subjectBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 8
	},
	subjectDot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		marginRight: 6,
		backgroundColor: '#4E87FF',
	},
	subjectText: {
		fontSize: 11,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		color: '#4E87FF',
	},
	noteTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 6,
		lineHeight: 22
	},
	noteChapter: {
		fontSize: 13,
		color: '#6B7280'
	},
	emptyState: {
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 80,
		paddingHorizontal: 40
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginTop: 16,
		marginBottom: 8
	},
	emptySubtitle: {
		fontSize: 14,
		color: '#6B7280',
		textAlign: 'center'
	}
});

