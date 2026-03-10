import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Image as RNImage,
	Alert,
	Platform,
	Dimensions,
	Linking,
	Modal,
	Animated,
	ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sharing from 'expo-sharing';
import * as StoreReview from 'expo-store-review';
import { fetchCourses, type Course } from '../services/courseService';
import { hasUserPaidForCourse, createPaymentOrder } from '../services/paymentService';
import { preloadAllData, preloadDataInBackground } from '../services/preloadService';
import AIChatbotButton from '../components/AIChatbotButton';
import { useSubject } from '../context/SubjectContext';

const { width } = Dimensions.get('window');
const menuWidth = Math.min(width * 0.8, 320);

// Match menu bar theme colors
const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';

type Props = {
	onLogout?: () => void;
};

interface UserProfile {
	name?: string;
	email?: string;
	phone?: string;
	studentId?: string;
	hasFreeAccess?: boolean;
}

export default function HomeScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const { setActiveSubject } = useSubject();
	const [userProfile, setUserProfile] = useState<UserProfile>({});
	const [showMenu, setShowMenu] = useState(false);
	const [showProfileMenu, setShowProfileMenu] = useState(false);
	const [menuAnimation] = useState(new Animated.Value(-menuWidth));
	const [activeMenuItem, setActiveMenuItem] = useState<string | null>(null);
	const [notificationCount, setNotificationCount] = useState(0);
	const [featuredCourse, setFeaturedCourse] = useState<Course | null>(null);
	const [loadingFeaturedCourse, setLoadingFeaturedCourse] = useState(false);
	const [paidCourses, setPaidCourses] = useState<Set<string>>(new Set());
	const [processingPayment, setProcessingPayment] = useState<string | null>(null);
	const [lastWatchedTime, setLastWatchedTime] = useState<number>(0);
	const [reviews, setReviews] = useState<any[]>([]);
	const [loadingReviews, setLoadingReviews] = useState(false);
	const [allCourses, setAllCourses] = useState<Course[]>([]);
	const [loadingCourses, setLoadingCourses] = useState(false);
	const [currentCourseIndex, setCurrentCourseIndex] = useState(0);
	const scrollViewRef = useRef<ScrollView>(null);

	// Define menu items IDs for animations (static array)
	const menuItemIds = ['courses', 'pdf', 'freeResources', 'testimonial'];
	const [cardAnimations] = useState(() =>
		menuItemIds.reduce((acc, id) => {
			acc[id] = {
				scale: new Animated.Value(1),
				opacity: new Animated.Value(1),
			};
			return acc;
		}, {} as Record<string, { scale: Animated.Value; opacity: Animated.Value }>)
	);

	useEffect(() => {
		loadUserProfile();
		loadNotificationCount();
		loadFeaturedCourse();
		loadPaidCourses();
		loadReviews();
		loadAllCourses();

		// Preload all data in background for immediate future access
		(async () => {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				preloadDataInBackground(user.standard, user.studentId);
			}
		})();

		// Refresh notification count every 30 seconds
		const interval = setInterval(loadNotificationCount, 30000);
		return () => clearInterval(interval);
	}, []);

	// Auto-scroll courses slider
	useEffect(() => {
		if (allCourses.length === 0) return;

		const autoScrollInterval = setInterval(() => {
			setCurrentCourseIndex((prevIndex) => {
				const nextIndex = (prevIndex + 1) % allCourses.length;
				// Scroll to next course (card width is width - 40, with 20px margin on each side)
				if (scrollViewRef.current) {
					scrollViewRef.current.scrollTo({
						x: nextIndex * (width - 40), // Card width (full width minus padding)
						animated: true,
					});
				}
				return nextIndex;
			});
		}, 3000); // Auto-scroll every 3 seconds

		return () => clearInterval(autoScrollInterval);
	}, [allCourses.length, width]);

	// Refresh featured course when screen comes into focus
	useFocusEffect(
		useCallback(() => {
			loadFeaturedCourse();
			loadPaidCourses();
			loadAllCourses();
		}, [])
	);

	// Refresh notification count when screen comes into focus
	useFocusEffect(
		useCallback(() => {
			loadNotificationCount();
		}, [])
	);

	const loadUserProfile = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setUserProfile({
					name: user.name || 'Student',
					email: user.email || '',
					phone: user.phone || '',
					studentId: user.studentId || '',
					hasFreeAccess: user.hasFreeAccess || false,
				});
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

	const loadPaidCourses = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) return;

			const user = JSON.parse(authUser);
			const studentId = user.studentId;
			if (!studentId) return;

			// Load paid courses from AsyncStorage cache first
			const cachedPaid = await AsyncStorage.getItem('@paid_courses');
			if (cachedPaid) {
				setPaidCourses(new Set(JSON.parse(cachedPaid)));
			}

			// Fetch fresh data in background
			// This would require API call to get paid courses
			// For now, we'll use the cached data
		} catch (error) {
			console.error('Error loading paid courses:', error);
		}
	};

	const loadAllCourses = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				setLoadingCourses(false);
				return;
			}

			const user = JSON.parse(authUser);
			const userStandard = user.standard || '';
			if (!userStandard) {
				setLoadingCourses(false);
				return;
			}

			setLoadingCourses(true);
			const courses = await fetchCourses(userStandard);

			// Sort by latest first (by createdAt or updatedAt)
			const sortedCourses = courses.sort((a, b) => {
				const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
				const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
				return bTime - aTime;
			});

			setAllCourses(sortedCourses);
			setLoadingCourses(false);
		} catch (error) {
			console.error('Error loading all courses:', error);
			setLoadingCourses(false);
		}
	};

	const loadFeaturedCourse = async () => {
		try {
			// Get user's standard
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				setLoadingFeaturedCourse(false);
				return;
			}

			const user = JSON.parse(authUser);
			const userStandard = user.standard || '';
			if (!userStandard) {
				setLoadingFeaturedCourse(false);
				return;
			}

			// Try to load cached featured course first for instant display
			const cacheKey = `@cached_featured_course_${userStandard}`;
			const cachedData = await AsyncStorage.getItem(cacheKey);

			if (cachedData) {
				try {
					const cachedCourse = JSON.parse(cachedData);
					setFeaturedCourse(cachedCourse);
					setLoadingFeaturedCourse(false);

					// Continue to fetch fresh data in background
				} catch (e) {
					console.error('Error parsing cached featured course:', e);
				}
			} else {
				setLoadingFeaturedCourse(true);
			}

			// Get last watched course from video progress
			const progressData = await AsyncStorage.getItem('@video_progress');
			const progress: Record<string, any> = progressData ? JSON.parse(progressData) : {};

			let lastWatchedCourse: Course | null = null;
			let maxWatchedTime = 0;

			// Find the most recently watched course
			for (const [videoKey, videoData] of Object.entries(progress)) {
				const data = videoData as any;
				if (data.lastWatched) {
					const watchedTime = new Date(data.lastWatched).getTime();
					if (watchedTime > maxWatchedTime) {
						maxWatchedTime = watchedTime;
						// We'll need to match this to a course later
						lastWatchedCourse = {
							id: videoKey,
							title: data.videoName || '',
							subject: data.subject || '',
							concept: '',
							chapterName: data.videoName || '',
							thumbnailUrl: '',
							videoUrl: '',
							price: 0,
							createdAt: data.lastWatched,
							updatedAt: data.lastWatched,
						};
					}
				}
			}
			setLastWatchedTime(maxWatchedTime);

			// Fetch all courses (this runs in background if cached data exists)
			const allCourses = await fetchCourses(userStandard);

			if (allCourses.length === 0) {
				setFeaturedCourse(null);
				setLoadingFeaturedCourse(false);
				await AsyncStorage.setItem(cacheKey, JSON.stringify(null));
				return;
			}

			// Find latest uploaded course
			const sortedCourses = allCourses.sort((a, b) => {
				const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
				const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
				return bTime - aTime;
			});
			const latestCourse = sortedCourses[0];

			if (!latestCourse) {
				setFeaturedCourse(null);
				setLoadingFeaturedCourse(false);
				await AsyncStorage.setItem(cacheKey, JSON.stringify(null));
				return;
			}

			let selectedCourse = latestCourse;

			// If user has watched a course, try to find it in the courses list
			if (lastWatchedCourse && maxWatchedTime > 0) {
				// Try to find the course by matching subject and chapter name
				const matchedCourse = allCourses.find(course =>
					course.subject === lastWatchedCourse?.subject &&
					(course.chapterName === lastWatchedCourse?.chapterName ||
						course.title === lastWatchedCourse?.title)
				);

				if (matchedCourse) {
					// Check if last watched is more recent than latest course
					const latestCourseTime = new Date(latestCourse.updatedAt || latestCourse.createdAt || 0).getTime();
					if (maxWatchedTime > latestCourseTime) {
						selectedCourse = matchedCourse;
					}
				}
			}

			// Update featured course and cache it
			setFeaturedCourse(selectedCourse);
			await AsyncStorage.setItem(cacheKey, JSON.stringify(selectedCourse));
			setLoadingFeaturedCourse(false);
		} catch (error) {
			console.error('Error loading featured course:', error);
			setLoadingFeaturedCourse(false);
		}
	};

	// Helper function to check if course is expired
	const isCourseExpired = (course: Course): boolean => {
		if (!course.expiryDate) return false; // No expiry date means never expires
		const expiryDate = new Date(course.expiryDate);
		const now = new Date();
		return now > expiryDate;
	};

	const canAccessCourse = (course: Course): boolean => {
		// Check expiry first - if expired, require payment even for code users
		if (isCourseExpired(course)) {
			// Course expired - check if user has paid
			const courseIdentifier = `${course.subject}-${course.courseName || course.chapterName}`;
			return paidCourses.has(courseIdentifier) || paidCourses.has(course.id);
		}

		// Course not expired - check free access
		if (userProfile.hasFreeAccess) return true;
		if (course.price === 0) return true;

		// Course purchase unlocks full course - use courseName as identifier
		const courseIdentifier = `${course.subject}-${course.courseName || course.chapterName}`;
		return paidCourses.has(courseIdentifier) || paidCourses.has(course.id);
	};

	const handleFeaturedCoursePress = async () => {
		if (!featuredCourse) return;

		// Always allow navigation to course detail (browsing)
		// Payment will be checked when accessing videos/PDFs
		(navigation as any).navigate('Course', {
			screen: 'ChapterSelection',
			params: {
				subject: featuredCourse.subject,
				thumbnailUrl: featuredCourse.thumbnailUrl,
				course: featuredCourse, // Pass course object for payment check later
			},
		});
	};

	const getImageUrl = (url: string): string => {
		if (!url) return '';
		// If it's already a direct URL, return as is
		if (url.includes('drive.google.com/uc?export=view') || url.includes('drive.google.com/uc?id=')) {
			return url;
		}
		// If it's a Google Drive view URL, convert to direct link
		if (url.includes('drive.google.com/file/d/')) {
			const fileIdMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
			if (fileIdMatch && fileIdMatch[1]) {
				return `https://drive.google.com/uc?export=view&id=${fileIdMatch[1]}`;
			}
		}
		// If it's a Google Drive open URL, convert to direct link
		if (url.includes('drive.google.com/open?id=')) {
			const fileIdMatch = url.match(/id=([a-zA-Z0-9_-]+)/);
			if (fileIdMatch && fileIdMatch[1]) {
				return `https://drive.google.com/uc?export=view&id=${fileIdMatch[1]}`;
			}
		}
		// Return as is if it's already a valid URL
		return url;
	};

	const handleFeaturedCoursePayment = async () => {
		if (!featuredCourse || !userProfile.studentId) {
			Alert.alert('Error', 'Please login to purchase courses');
			return;
		}

		if (processingPayment === featuredCourse.id) return;

		setProcessingPayment(featuredCourse.id);

		try {
			const courseIdentifier = `${featuredCourse.subject}-${featuredCourse.chapterName}`;
			const order = await createPaymentOrder(
				userProfile.studentId,
				courseIdentifier,
				featuredCourse.price
			);

			// For now, just show alert - full payment flow would require WebView
			Alert.alert(
				'Payment Required',
				`This course costs ₹${featuredCourse.price.toFixed(2)}. Payment integration required.`,
				[{ text: 'OK' }]
			);
		} catch (error: any) {
			console.error('Payment error:', error);
			Alert.alert('Error', 'Failed to process payment: ' + (error.message || 'Unknown error'));
		} finally {
			setProcessingPayment(null);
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
				{
					text: 'Cancel',
					style: 'cancel',
					onPress: () => {
						setShowProfileMenu(false);
						closeMenu();
					},
				},
				{
					text: 'Logout',
					style: 'destructive',
					onPress: () => {
						setShowProfileMenu(false);
						closeMenu();
						onLogout?.();
					},
				},
			]
		);
	};

	const getInitials = (name: string) => {
		if (!name) return 'U';
		const parts = name.trim().split(' ').filter(p => p && p.length > 0);
		if (parts.length >= 2 && parts[0] && parts[1]) {
			const firstChar = parts[0].charAt(0);
			const secondChar = parts[1].charAt(0);
			if (firstChar && secondChar) {
				return (firstChar + secondChar).toUpperCase();
			}
		}
		return name.charAt(0)?.toUpperCase() || 'U';
	};

	const handleShareApp = async () => {
		try {
			const isAvailable = await Sharing.isAvailableAsync();
			if (isAvailable) {
				await Sharing.shareAsync('https://play.google.com/store/apps/details?id=YOUR_APP_ID');
			} else {
				Alert.alert('Sharing not available', 'Sharing is not available on this device.');
			}
		} catch (error) {
			console.error('Error sharing app:', error);
		}
	};

	const handleRateApp = async () => {
		try {
			const isAvailable = await StoreReview.isAvailableAsync();
			if (isAvailable) {
				await StoreReview.requestReview();
			} else {
				Alert.alert('Rating', 'Please rate us on the App Store or Play Store!');
			}
		} catch (error) {
			console.error('Error rating app:', error);
		}
	};

	const handleFollowUs = () => {
		Alert.alert('Follow Us', 'Follow us on social media for updates!');
	};

	const handleJoinWhatsApp = () => {
		const whatsappLink = 'https://chat.whatsapp.com/YOUR_GROUP_LINK';
		Linking.openURL(whatsappLink).catch(() => {
			Alert.alert('Error', 'Could not open WhatsApp. Please check if WhatsApp is installed.');
		});
	};

	const formatReviewText = (text: string, maxLength: number = 100) => {
		if (!text) return '';
		if (text.length <= maxLength) return text;

		const startLength = Math.floor(maxLength * 0.4);
		const endLength = Math.floor(maxLength * 0.4);
		const start = text.substring(0, startLength);
		const end = text.substring(text.length - endLength);

		return `${start}...${end}`;
	};

	const loadReviews = async () => {
		setLoadingReviews(true);
		try {
			const cacheKey = '@cached_reviews';

			// Load cached reviews immediately
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedData = JSON.parse(cached);
					setReviews((cachedData.reviews || []).slice(0, 3));
					setLoadingReviews(false);
				}
			} catch (error) {
				// Continue to fetch
			}

			// Fetch fresh data in background
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				setLoadingReviews(false);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'getReviews' }),
			});

			const data = await response.json();
			if (data.success && data.reviews) {
				const reviewsList = data.reviews.slice(0, 3);

				const cacheData = {
					reviews: data.reviews,
				};
				await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));

				setReviews(reviewsList);
			}
		} catch (error) {
			console.error('Error loading reviews:', error);
		} finally {
			setLoadingReviews(false);
		}
	};

	// menuItems removed as we explicitly define the bento box layout below

	const handleCardPressIn = (itemId: string) => {
		const anim = cardAnimations[itemId];
		if (anim) {
			Animated.parallel([
				Animated.spring(anim.scale, {
					toValue: 0.95,
					useNativeDriver: true,
					tension: 300,
					friction: 10,
				}),
				Animated.timing(anim.opacity, {
					toValue: 0.8,
					duration: 150,
					useNativeDriver: true,
				}),
			]).start();
		}
	};

	const handleCardPressOut = (itemId: string) => {
		const anim = cardAnimations[itemId];
		if (anim) {
			Animated.parallel([
				Animated.spring(anim.scale, {
					toValue: 1,
					useNativeDriver: true,
					tension: 300,
					friction: 10,
				}),
				Animated.timing(anim.opacity, {
					toValue: 1,
					duration: 150,
					useNativeDriver: true,
				}),
			]).start();
		}
	};

	const subjects = [
		{ name: 'Physics', letter: 'P', color: '#EF4444', gradientColors: ['#FF6B6B', '#EF4444', '#DC2626'] as const },
		{ name: 'Chemistry', letter: 'C', color: '#00B4D8', gradientColors: ['#48CAE4', '#00B4D8', '#0096C7'] as const },
		{ name: 'Mathematics', letter: 'M', color: '#8B5CF6', gradientColors: ['#A78BFA', '#8B5CF6', '#7C3AED'] as const },
	];

	const navigateAndClose = (navigateFn: () => void) => {
		// Navigate immediately - don't wait for menu animation
		navigateFn();
		// Close menu in background (animation still plays but doesn't block navigation)
		closeMenu();
	};

	const sideMenuItems = [
		{
			id: 'profile',
			title: 'Profile',
			icon: 'person-outline',
			onPress: () => navigateAndClose(() =>
				(navigation as any).navigate('Course', { screen: 'Profile' })
			),
		},
		{
			id: 'downloads',
			title: 'Downloads',
			icon: 'download-outline',
			onPress: () => navigateAndClose(() =>
				(navigation as any).navigate('Course', { screen: 'Downloads' })
			),
		},
		{
			id: 'progress',
			title: 'Progress Report',
			icon: 'bar-chart-outline',
			onPress: () => navigateAndClose(() =>
				(navigation as any).navigate('Course', { screen: 'ProgressReport' })
			),
		},
		{
			id: 'review',
			title: 'Review',
			icon: 'star-outline',
			onPress: () => navigateAndClose(() =>
				(navigation as any).navigate('Course', { screen: 'Review' })
			),
		},
		{
			id: 'purchases',
			title: 'Purchases',
			icon: 'card-outline',
			onPress: () => navigateAndClose(() =>
				(navigation as any).navigate('Course', { screen: 'Purchases' })
			),
			showOnlyIfPaid: true,
		},
		{
			id: 'guide',
			title: 'User Guide',
			icon: 'book-outline',
			onPress: () => navigateAndClose(() =>
				(navigation as any).navigate('Course', { screen: 'UserGuide' })
			),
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


	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.menuButton}
					onPress={toggleMenu}
					activeOpacity={0.7}
				>
					<View style={styles.menuButtonContainer}>
						<Ionicons name="menu" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>

				<TouchableOpacity
					style={styles.headerText}
					onPress={() => {
						(navigation as any).navigate('Course', { screen: 'Profile' });
					}}
					activeOpacity={0.7}
				>
					<Text style={styles.greeting}>Welcome back,</Text>
					<Text style={styles.userName}>
						{userProfile.name?.split(' ')[0] || 'Student'}
					</Text>
				</TouchableOpacity>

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
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Courses Slider - Auto-scrolling horizontal slider */}
				{allCourses.length > 0 && (
					<View style={styles.coursesSliderSection}>
						<Text style={styles.sectionTitle}>Latest Courses</Text>
						{loadingCourses ? (
							<ActivityIndicator size="small" color={PRIMARY_BLUE} />
						) : (
							<ScrollView
								ref={scrollViewRef}
								horizontal
								showsHorizontalScrollIndicator={false}
								pagingEnabled={false}
								snapToInterval={width - 20}
								decelerationRate="fast"
								style={styles.coursesSlider}
								contentContainerStyle={styles.coursesSliderContent}
								onMomentumScrollEnd={(event) => {
									const index = Math.round(event.nativeEvent.contentOffset.x / (width - 20));
									setCurrentCourseIndex(index);
								}}
							>
								{allCourses.map((course, index) => (
									<TouchableOpacity
										key={course.id || index}
										style={[
											styles.courseSliderCard,
											index === 0 && styles.courseSliderCardFirst,
											index === allCourses.length - 1 && styles.courseSliderCardLast,
										]}
										onPress={() => {
											setActiveSubject(course.subject);
											(navigation as any).navigate('Course', {
												screen: 'ChapterSelection',
												params: {
													subject: course.subject,
													thumbnailUrl: course.thumbnailUrl,
													course: course,
												},
											});
										}}
										activeOpacity={0.9}
									>
										<View style={styles.courseSliderImageContainer}>
											<Image
												source={{
													uri: getImageUrl(course.thumbnailUrl) || 'https://github.com/YatharthChauhan2362/test/blob/main/Salesforce%20Certified%20Agentforce%20Specialist.png?raw=true'
												}}
												style={styles.courseSliderImage}
												contentFit="cover"
												cachePolicy="memory-disk"
											/>
										</View>
										<View style={styles.courseSliderContent}>
											<View style={styles.courseSliderHeader}>
												<View style={[
													styles.courseSliderSubjectBadge,
													{
														backgroundColor: course.subject === 'Physics' ? '#FEE2E2' :
															course.subject === 'Chemistry' ? '#E8F9FD' : '#E0E7FF'
													}
												]}>
													<Text style={[
														styles.courseSliderSubjectText,
														{
															color: course.subject === 'Physics' ? '#EF4444' :
																course.subject === 'Chemistry' ? '#00B4D8' : '#4F46E5'
														}
													]}>
														{course.subject}
													</Text>
												</View>
											</View>
											<Text style={styles.courseSliderTitle} numberOfLines={2}>
												{course.chapterName || course.title}
											</Text>
										</View>
									</TouchableOpacity>
								))}
							</ScrollView>
						)}
						{/* Pagination dots */}
						{allCourses.length > 1 && (
							<View style={styles.paginationDots}>
								{allCourses.map((_, index) => (
									<View
										key={index}
										style={[
											styles.paginationDot,
											index === currentCourseIndex && styles.paginationDotActive,
										]}
									/>
								))}
							</View>
						)}
					</View>
				)}

				{/* Quick Access Bento Box */}
				<View style={styles.bentoSection}>
					<Text style={styles.sectionTitle}>Quick Access</Text>
					<View style={styles.bentoContainer}>
						{/* Top Row */}
						<View style={styles.bentoTopRow}>
							{/* Large Left Card - Courses */}
							<Animated.View style={[styles.bentoCardWrapper, styles.bentoLeftColumn, { transform: [{ scale: cardAnimations['courses']?.scale || 1 }], opacity: cardAnimations['courses']?.opacity || 1 }]}>
								<TouchableOpacity
									style={[styles.bentoCard, styles.bentoCardLarge]}
									activeOpacity={0.9}
									onPressIn={() => handleCardPressIn('courses')}
									onPressOut={() => handleCardPressOut('courses')}
									onPress={() => (navigation as any).navigate('Course', { screen: 'CourseList' })}
								>
									<LinearGradient
										colors={['#7B68EE', '#5547E8', '#3C4FDB']}
										start={{ x: 0.1, y: 0 }}
										end={{ x: 0.9, y: 1 }}
										style={styles.bentoGradientFill}
									>
										<View style={styles.bentoIconBadgeLeft}>
											<Ionicons name="play" size={26} color="#FFFFFF" style={{ marginLeft: 3 }} />
										</View>
										<View style={styles.bentoTextContainerBottom}>
											<Text style={styles.bentoTitleLarge}>Courses</Text>
											<Text style={styles.bentoSubtitleLarge} numberOfLines={2}>48 Interactive{'\n'}video lectures{'\n'}available</Text>
										</View>
									</LinearGradient>
								</TouchableOpacity>
							</Animated.View>

							{/* Right Column */}
							<View style={styles.bentoRightColumn}>
								{/* PDF Library */}
								<Animated.View style={[styles.bentoCardWrapper, { transform: [{ scale: cardAnimations['pdf']?.scale || 1 }], opacity: cardAnimations['pdf']?.opacity || 1 }]}>
									<TouchableOpacity
										style={[styles.bentoCard, styles.bentoCardSmall]}
										activeOpacity={0.9}
										onPressIn={() => handleCardPressIn('pdf')}
										onPressOut={() => handleCardPressOut('pdf')}
										onPress={() => navigation.navigate('Notes' as never)}
									>
										<LinearGradient
											colors={['#48CAE4', '#00B4D8', '#0096C7']}
											start={{ x: 0, y: 0 }}
											end={{ x: 1, y: 1 }}
											style={styles.bentoGradientFill}
										>
											<View style={styles.bentoIconNewBadgeRow}>
												<View style={[styles.bentoIconBadgeRight, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
													<Ionicons name="document-text" size={20} color="#FFFFFF" />
												</View>
												<View style={styles.bentoNewBadge}>
													<Text style={styles.bentoNewBadgeText}>NEW</Text>
												</View>
											</View>
											<Text style={styles.bentoTitleSmall}>PDF Library</Text>
										</LinearGradient>
									</TouchableOpacity>
								</Animated.View>

								{/* Review */}
								<Animated.View style={[styles.bentoCardWrapper, { transform: [{ scale: cardAnimations['testimonial']?.scale || 1 }], opacity: cardAnimations['testimonial']?.opacity || 1 }]}>
									<TouchableOpacity
										style={[styles.bentoCard, styles.bentoCardSmall, { marginTop: 12 }]}
										activeOpacity={0.9}
										onPressIn={() => handleCardPressIn('testimonial')}
										onPressOut={() => handleCardPressOut('testimonial')}
										onPress={() => (navigation as any).navigate('Home', { screen: 'ReviewsDisplay' })}
									>
										<LinearGradient
											colors={['#FB923C', '#F97316', '#EA580C']}
											start={{ x: 0, y: 0 }}
											end={{ x: 1, y: 1 }}
											style={styles.bentoGradientFill}
										>
											<View style={[styles.bentoIconBadgeRight, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
												<Ionicons name="star" size={20} color="#FFFFFF" />
											</View>
											<Text style={styles.bentoTitleSmall}>Review</Text>
										</LinearGradient>
									</TouchableOpacity>
								</Animated.View>
							</View>
						</View>

						{/* Bottom Row - Free Materials */}
						<Animated.View style={[styles.bentoCardWrapper, { transform: [{ scale: cardAnimations['freeResources']?.scale || 1 }], opacity: cardAnimations['freeResources']?.opacity || 1, marginTop: 12 }]}>
							<TouchableOpacity
								style={[styles.bentoCard, styles.bentoCardHorizontal]}
								activeOpacity={0.9}
								onPressIn={() => handleCardPressIn('freeResources')}
								onPressOut={() => handleCardPressOut('freeResources')}
								onPress={() => {
									setActiveSubject('All');
									(navigation as any).navigate('Notes', { screen: 'NotesList', params: { showFreeOnly: true } });
								}}
							>
								<View style={styles.bentoHorizontalContent}>
									<View style={styles.bentoIconHorizontal}>
										<Ionicons name="gift" size={24} color="#E11D48" />
									</View>
									<View style={styles.bentoTextContainerHorizontal}>
										<Text style={styles.bentoTitleHorizontal}>Free Materials</Text>
										<Text style={styles.bentoSubtitleHorizontal}>Unlock premium PDFs today</Text>
									</View>
									<Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
								</View>
							</TouchableOpacity>
						</Animated.View>
					</View>
				</View>

				{/* Subjects Section */}
				<View style={styles.subjectsSection}>
					<Text style={styles.sectionTitle}>Subjects</Text>
					<View style={styles.subjectsRow}>
						{subjects.map((subject, index) => (
							<TouchableOpacity
								key={index}
								style={[
									styles.subjectCard,
									{
										borderColor: `${subject.color}30`,
										shadowColor: subject.color,
									}
								]}
								onPress={() => {
									setActiveSubject(subject.name);
									// Navigate to Course tab and set the subject filter
									(navigation as any).navigate('Course', {
										screen: 'CourseList',
										params: { subjectFilter: subject.name }
									} as never);
								}}
								activeOpacity={0.8}
							>
								<LinearGradient
									colors={subject.gradientColors}
									start={{ x: 0, y: 0 }}
									end={{ x: 1, y: 1 }}
									style={[
										styles.subjectLetterContainer,
										{ shadowColor: subject.color }
									]}
								>
									<Text style={styles.subjectLetter}>{subject.letter}</Text>
								</LinearGradient>
							</TouchableOpacity>
						))}
					</View>
				</View>

				{/* Reviews Section */}
				{reviews.length > 0 && (
					<View style={styles.reviewsSection}>
						<View style={styles.reviewsSectionHeader}>
							<Text style={styles.sectionTitle}>Reviews</Text>
							<TouchableOpacity
								onPress={() => {
									(navigation as any).navigate('Home', { screen: 'ReviewsDisplay' });
								}}
							>
								<Text style={styles.viewAllText}>View All</Text>
							</TouchableOpacity>
						</View>
						<View style={styles.reviewsList}>
							{reviews.map((review) => (
								<TouchableOpacity
									key={review.id}
									style={styles.reviewCard}
									onPress={() => {
										(navigation as any).navigate('Home', { screen: 'ReviewsDisplay' });
									}}
									activeOpacity={0.7}
								>
									<View style={styles.reviewAvatarPlaceholder}>
										<Ionicons name="person" size={24} color={'#F97316'} />
									</View>
									<View style={styles.reviewContent}>
										<View style={styles.reviewHeader}>
											<Text style={styles.reviewName}>{review.studentName}</Text>
											<View style={styles.reviewStars}>
												{[1, 2, 3, 4, 5].map((star) => (
													<Ionicons
														key={star}
														name={star <= review.rating ? 'star' : 'star-outline'}
														size={14}
														color={star <= review.rating ? '#FBBF24' : '#D1D5DB'}
													/>
												))}
											</View>
										</View>
										<Text style={styles.reviewText} numberOfLines={3}>{formatReviewText(review.reviewText, 150)}</Text>
									</View>
								</TouchableOpacity>
							))}
						</View>
					</View>
				)}
			</ScrollView>

			{/* Side Menu Drawer */}
			{showMenu && (
				<>
					{/* Drawer rendered FIRST (lower in paint order) */}
					<Animated.View
						style={[
							styles.sideMenu,
							{
								transform: [{ translateX: menuAnimation }],
								top: insets.top,
								paddingTop: 20,
								paddingBottom: insets.bottom + 20,
							},
						]}
					>
						<ScrollView
							style={styles.sideMenuScroll}
							contentContainerStyle={{ paddingBottom: 20 }}
							showsVerticalScrollIndicator={false}
						>
							{/* SSV Branding Section */}
							<View style={styles.menuBrandingSection}>
								<View style={styles.menuBrandingRow}>
									<RNImage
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
											onPress={() => item.onPress()}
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
					{/* Overlay rendered AFTER drawer - only covers area to the RIGHT of drawer */}
					<TouchableOpacity
						style={[styles.menuOverlay, { left: menuWidth }]}
						activeOpacity={1}
						onPress={closeMenu}
					/>
				</>
			)}

			{/* Profile Menu Modal */}
			{showProfileMenu && (
				<View style={styles.modalOverlay}>
					<TouchableOpacity
						style={styles.modalBackdrop}
						activeOpacity={1}
						onPress={() => setShowProfileMenu(false)}
					/>
					<View style={[styles.profileMenu, { top: insets.top + 60 }]}>
						{/* Profile Info */}
						<View style={styles.profileMenuHeader}>
							<View style={styles.profileMenuAvatar}>
								<Text style={styles.profileMenuAvatarText}>
									{getInitials(userProfile.name || 'U')}
								</Text>
							</View>
							<View style={styles.profileMenuInfo}>
								<Text style={styles.profileMenuName}>
									{userProfile.name || 'Student'}
								</Text>
								{userProfile.email && (
									<Text style={styles.profileMenuEmail}>{userProfile.email}</Text>
								)}
								{userProfile.phone && (
									<Text style={styles.profileMenuPhone}>{userProfile.phone}</Text>
								)}
								{userProfile.studentId && (
									<Text style={styles.profileMenuId}>ID: {userProfile.studentId}</Text>
								)}
							</View>
						</View>

						<View style={styles.profileMenuDivider} />

						{/* Menu Items */}
						<TouchableOpacity
							style={styles.profileMenuItem}
							onPress={() => {
								setShowProfileMenu(false);
								setTimeout(() => {
									(navigation as any).navigate('Course', { screen: 'EditProfile' });
								}, 300);
							}}
							activeOpacity={0.7}
						>
							<View style={styles.profileMenuIconContainer}>
								<Ionicons name="create-outline" size={22} color={PRIMARY_BLUE} />
							</View>
							<Text style={styles.profileMenuText}>Edit Profile</Text>
							<Ionicons name="chevron-forward" size={20} color={TEXT_SECONDARY} />
						</TouchableOpacity>

						<TouchableOpacity
							style={styles.profileMenuItem}
							onPress={() => {
								setShowProfileMenu(false);
								setTimeout(() => {
									(navigation as any).navigate('Course', { screen: 'HelpSupport' });
								}, 300);
							}}
							activeOpacity={0.7}
						>
							<View style={styles.profileMenuIconContainer}>
								<Ionicons name="help-circle-outline" size={22} color={PRIMARY_BLUE} />
							</View>
							<Text style={styles.profileMenuText}>Help & Support</Text>
							<Ionicons name="chevron-forward" size={20} color={TEXT_SECONDARY} />
						</TouchableOpacity>

						<View style={styles.profileMenuDivider} />

						<TouchableOpacity
							style={styles.profileMenuItem}
							onPress={handleLogout}
							activeOpacity={0.7}
						>
							<View style={styles.profileMenuIconContainer}>
								<Ionicons name="log-out-outline" size={22} color="#EF4444" />
							</View>
							<Text style={[styles.profileMenuText, styles.logoutText]}>Logout</Text>
						</TouchableOpacity>
					</View>
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF',
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 16,
		backgroundColor: PRIMARY_BLUE,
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
	headerText: {
		flex: 1,
		alignItems: 'center',
		paddingHorizontal: 12,
	},
	greeting: {
		fontSize: 13,
		color: 'rgba(255, 255, 255, 0.9)',
		fontWeight: '500',
		marginBottom: 2,
		letterSpacing: 0.2,
	},
	userName: {
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		letterSpacing: -0.3,
	},
	notificationButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
		position: 'relative',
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
		top: 4,
		right: 4,
		width: 18,
		height: 18,
		borderRadius: 9,
		backgroundColor: '#EF4444',
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 2,
		borderColor: WHITE,
	},
	notificationBadgeText: {
		fontSize: 9,
		fontWeight: '700',
		color: WHITE,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 100,
	},
	bentoSection: {
		marginBottom: 24,
	},
	sectionTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 16,
	},
	bentoContainer: {
		flexDirection: 'column',
	},
	bentoTopRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
	},
	bentoLeftColumn: {
		width: '48%',
	},
	bentoRightColumn: {
		width: '48%',
		flexDirection: 'column',
		justifyContent: 'space-between',
	},
	bentoCardWrapper: {
		width: '100%',
	},
	bentoCard: {
		borderRadius: 28,
		overflow: 'hidden',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 8 },
		shadowOpacity: 0.12,
		shadowRadius: 16,
		elevation: 8,
	},
	bentoGradientFill: {
		flex: 1,
		padding: 16,
		justifyContent: 'space-between',
	},
	bentoCardLarge: {
		height: 250,
	},

	bentoCardSmall: {
		height: 119, // (250 - 12) / 2 = 119
	},
	bentoCardHorizontal: {
		backgroundColor: '#FFFFFF',
		padding: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.2)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.1,
		shadowRadius: 12,
		elevation: 4,
	},
	bentoIconBadgeLeft: {
		width: 52,
		height: 52,
		borderRadius: 18,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	bentoIconBadgeRight: {
		width: 44,
		height: 44,
		borderRadius: 14,
		justifyContent: 'center',
		alignItems: 'center',
	},
	bentoTextContainerBottom: {
		marginTop: 'auto',
	},
	bentoTitleLarge: {
		fontSize: 24,
		fontWeight: '800',
		color: '#FFFFFF',
		marginBottom: 6,
		letterSpacing: 0.2,
	},
	bentoSubtitleLarge: {
		fontSize: 14,
		color: 'rgba(255, 255, 255, 0.85)',
		fontWeight: '500',
		lineHeight: 20,
	},
	bentoTitleSmall: {
		fontSize: 17,
		fontWeight: '700',
		color: '#FFFFFF',
		letterSpacing: 0.2,
	},
	bentoIconNewBadgeRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
	},
	bentoNewBadge: {
		backgroundColor: 'rgba(255, 255, 255, 0.25)',
		paddingHorizontal: 10,
		paddingVertical: 5,
		borderRadius: 14,
	},
	bentoNewBadgeText: {
		color: '#FFFFFF',
		fontSize: 10,
		fontWeight: '800',
		letterSpacing: 0.5,
	},
	bentoHorizontalContent: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	bentoIconHorizontal: {
		width: 52,
		height: 52,
		borderRadius: 16,
		backgroundColor: 'rgba(225, 29, 72, 0.1)', // Rose red tint background aligned with icon color
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 16,
	},
	bentoTextContainerHorizontal: {
		flex: 1,
	},
	bentoTitleHorizontal: {
		fontSize: 17,
		fontWeight: '800',
		color: '#111827',
		marginBottom: 3,
		letterSpacing: 0.1,
	},
	bentoSubtitleHorizontal: {
		fontSize: 14,
		color: '#6B7280',
		fontWeight: '500',
	},
	subjectsSection: {
		marginBottom: 24,
	},
	subjectsRow: {
		flexDirection: 'row',
		gap: 12,
	},
	subjectCard: {
		flex: 1,
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		minHeight: 120,
		justifyContent: 'center',
		overflow: 'hidden',
	},
	subjectLetterContainer: {
		width: 64,
		height: 64,
		borderRadius: 16,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 12,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.25,
		shadowRadius: 8,
		elevation: 4,
	},
	subjectLetter: {
		fontSize: 32,
		fontWeight: '700',
		color: WHITE,
	},
	subjectName: {
		fontSize: 14,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		textAlign: 'center',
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
		width: width * 0.8,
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
	modalOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		zIndex: 1000,
	},
	modalBackdrop: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
	},
	profileMenu: {
		position: 'absolute',
		right: 20,
		backgroundColor: WHITE,
		borderRadius: 20,
		minWidth: 300,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.2,
		shadowRadius: 12,
		elevation: 8,
		overflow: 'hidden',
	},
	profileMenuHeader: {
		flexDirection: 'row',
		padding: 20,
		alignItems: 'center',
	},
	profileMenuAvatar: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 3,
	},
	profileMenuAvatarText: {
		fontSize: 24,
		fontWeight: '700',
		color: WHITE,
	},
	profileMenuInfo: {
		flex: 1,
	},
	profileMenuName: {
		fontSize: 18,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	profileMenuEmail: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		marginBottom: 2,
	},
	profileMenuPhone: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		marginBottom: 2,
	},
	profileMenuId: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		fontWeight: '500',
	},
	profileMenuDivider: {
		height: 1,
		backgroundColor: '#E5E7EB',
		marginHorizontal: 20,
		marginVertical: 8,
	},
	profileMenuItem: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		paddingHorizontal: 20,
		gap: 12,
	},
	profileMenuIconContainer: {
		width: 36,
		height: 36,
		borderRadius: 10,
		backgroundColor: `${PRIMARY_BLUE}15`,
		justifyContent: 'center',
		alignItems: 'center',
	},
	profileMenuText: {
		flex: 1,
		fontSize: 15,
		fontWeight: '600',
		color: TEXT_PRIMARY,
	},
	logoutText: {
		color: '#EF4444',
	},
	coursesSliderSection: {
		marginBottom: 24,
	},
	coursesSlider: {
		marginHorizontal: -20,
	},
	coursesSliderContent: {
		paddingLeft: 20,
		paddingRight: 20,
	},
	courseSliderCard: {
		width: width - 40,
		marginRight: 20,
		backgroundColor: WHITE,
		borderRadius: 20,
		overflow: 'hidden',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.1)',
	},
	courseSliderCardFirst: {
		marginLeft: 0,
		marginRight: 20,
	},
	courseSliderCardLast: {
		marginRight: 0,
	},
	courseSliderImageContainer: {
		width: '100%',
		height: 180,
		backgroundColor: '#F3F4F6',
		overflow: 'hidden',
	},
	courseSliderImage: {
		width: '100%',
		height: '100%',
	},
	courseSliderContent: {
		padding: 16,
	},
	courseSliderHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 8,
	},
	courseSliderSubjectBadge: {
		paddingHorizontal: 12,
		paddingVertical: 4,
		borderRadius: 12,
	},
	courseSliderSubjectText: {
		fontSize: 12,
		fontWeight: '700',
	},
	courseSliderTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		lineHeight: 22,
	},
	paginationDots: {
		flexDirection: 'row',
		justifyContent: 'center',
		alignItems: 'center',
		marginTop: 12,
		gap: 8,
	},
	paginationDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: '#D1D5DB',
	},
	paginationDotActive: {
		width: 24,
		backgroundColor: PRIMARY_BLUE,
	},
	featuredCourseContainer: {
		marginBottom: 24,
	},
	featuredCourseLabel: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_SECONDARY,
		marginBottom: 12,
	},
	featuredCourseCard: {
		backgroundColor: WHITE,
		borderRadius: 20,
		overflow: 'hidden',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.1)',
	},
	featuredCourseImageContainer: {
		width: '100%',
		height: 200,
		backgroundColor: '#F3F4F6',
		overflow: 'hidden',
		borderRadius: 20,
	},
	featuredCourseImage: {
		width: '100%',
		height: '100%',
	},
	featuredCourseContent: {
		padding: 16,
	},
	featuredCourseHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 8,
	},
	featuredCourseSubjectBadge: {
		paddingHorizontal: 12,
		paddingVertical: 4,
		borderRadius: 12,
	},
	featuredCourseSubjectText: {
		fontSize: 12,
		fontWeight: '700',
	},
	featuredCourseTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 12,
		lineHeight: 24,
	},
	featuredCourseButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 12,
		paddingHorizontal: 20,
		borderRadius: 12,
		gap: 8,
	},
	featuredCourseButtonFree: {
		backgroundColor: PRIMARY_BLUE,
	},
	featuredCourseButtonPaid: {
		backgroundColor: '#10B981',
	},
	featuredCourseButtonDisabled: {
		opacity: 0.6,
	},
	featuredCourseButtonText: {
		color: WHITE,
		fontSize: 16,
		fontWeight: '700',
	},
	reviewsSection: {
		marginBottom: 24,
	},
	reviewsSectionHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 12,
	},
	viewAllText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#F97316',
	},
	reviewsList: {
		gap: 12,
	},
	reviewCard: {
		width: '100%',
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		flexDirection: 'row',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.05,
		shadowRadius: 4,
		elevation: 2,
	},
	reviewAvatarPlaceholder: {
		width: 50,
		height: 50,
		borderRadius: 25,
		backgroundColor: '#FFF7ED', // Orange theme for person BG box
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
		flexShrink: 0,
	},
	reviewContent: {
		flex: 1,
	},
	reviewHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 8,
	},
	reviewStars: {
		flexDirection: 'row',
		gap: 2,
	},
	reviewName: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		flex: 1,
	},
	reviewText: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		lineHeight: 20,
	},
});
