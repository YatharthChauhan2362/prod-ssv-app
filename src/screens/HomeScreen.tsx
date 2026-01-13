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
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sharing from 'expo-sharing';
import * as StoreReview from 'expo-store-review';
import { fetchCourses, type Course } from '../services/courseService';
import { hasUserPaidForCourse, createPaymentOrder } from '../services/paymentService';

const { width } = Dimensions.get('window');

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
	const [userProfile, setUserProfile] = useState<UserProfile>({});
	const [showMenu, setShowMenu] = useState(false);
	const [showProfileMenu, setShowProfileMenu] = useState(false);
	const menuWidth = Math.min(width * 0.8, 320);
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

	// Define menuItems first (needed for cardAnimations initialization)
	const menuItems = [
		{
			id: 'courses',
			title: 'Courses',
			subtitle: 'Video Lectures',
			icon: 'play-circle',
			iconColor: '#FFFFFF',
			iconBgGradient: ['#4E87FF', '#6B9FFF'], // Blue gradient
			cardBgColor: 'rgba(78, 135, 255, 0.08)',
			borderColor: 'rgba(78, 135, 255, 0.3)',
			onPress: () => {
				(navigation as any).navigate('Course', { screen: 'CourseList' });
			},
		},
		{
			id: 'pdf',
			title: 'PDF',
			subtitle: 'Study Materials',
			icon: 'document-text',
			iconColor: '#FFFFFF',
			iconBgGradient: ['#10B981', '#34D399'], // Green gradient
			cardBgColor: 'rgba(16, 185, 129, 0.08)',
			borderColor: 'rgba(16, 185, 129, 0.3)',
			onPress: () => navigation.navigate('Notes' as never),
		},
		{
			id: 'freeResources',
			title: 'Free',
			subtitle: 'Free PDFs',
			icon: 'gift',
			iconColor: '#FFFFFF',
			iconBgGradient: ['#F59E0B', '#FBBF24'], // Amber gradient
			cardBgColor: 'rgba(245, 158, 11, 0.08)',
			borderColor: 'rgba(245, 158, 11, 0.3)',
			onPress: () => {
				(navigation as any).navigate('Notes', {
					screen: 'NotesList',
					params: { showFreeOnly: true },
				});
			},
		},
		{
			id: 'testimonial',
			title: 'Review',
			subtitle: 'View Reviews',
			icon: 'star',
			iconColor: '#FFFFFF',
			iconBgGradient: ['#EF4444', '#F87171'], // Red gradient
			cardBgColor: 'rgba(239, 68, 68, 0.08)',
			borderColor: 'rgba(239, 68, 68, 0.3)',
			onPress: () => {
				(navigation as any).navigate('Course', { screen: 'ReviewsDisplay' });
			},
		},
	];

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
		{ name: 'Physics', letter: 'P' },
		{ name: 'Chemistry', letter: 'C' },
		{ name: 'Mathematics', letter: 'M' },
	];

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
				{/* Featured Course Section - Only show if course exists */}
				{featuredCourse && (
					<View style={styles.featuredCourseContainer}>
						{loadingFeaturedCourse ? (
							<ActivityIndicator size="large" color={PRIMARY_BLUE} />
						) : (
							<TouchableOpacity
								style={styles.featuredCourseCard}
								onPress={handleFeaturedCoursePress}
								activeOpacity={0.9}
								disabled={processingPayment === featuredCourse.id}
							>
								<View style={styles.featuredCourseImageContainer}>
									<Image
										source={{
											uri: getImageUrl(featuredCourse.thumbnailUrl) || 'https://github.com/YatharthChauhan2362/test/blob/main/Salesforce%20Certified%20Agentforce%20Specialist.png?raw=true'
										}}
										style={styles.featuredCourseImage}
										contentFit="cover"
										cachePolicy="memory-disk"
										transition={200}
										onError={(error) => {
											console.log('Image load error:', error);
											console.log('Failed URL:', featuredCourse.thumbnailUrl);
										}}
									/>
								</View>
								<View style={styles.featuredCourseContent}>
									<View style={styles.featuredCourseHeader}>
										<View style={[
											styles.featuredCourseSubjectBadge,
											{ backgroundColor: featuredCourse.subject === 'Physics' ? '#FEE2E2' : 
																				featuredCourse.subject === 'Chemistry' ? 'rgba(78, 135, 255, 0.1)' : '#E0E7FF' }
										]}>
											<Text style={[
												styles.featuredCourseSubjectText,
												{ color: featuredCourse.subject === 'Physics' ? '#EF4444' : 
																		featuredCourse.subject === 'Chemistry' ? PRIMARY_BLUE : '#4F46E5' }
											]}>
												{featuredCourse.subject}
											</Text>
										</View>
									</View>
									<Text style={styles.featuredCourseTitle} numberOfLines={2}>
										{featuredCourse.chapterName || featuredCourse.title}
									</Text>
									<TouchableOpacity
										style={[
											styles.featuredCourseButton,
											styles.featuredCourseButtonFree,
											processingPayment === featuredCourse.id && styles.featuredCourseButtonDisabled
										]}
										onPress={handleFeaturedCoursePress}
										disabled={processingPayment === featuredCourse.id}
										activeOpacity={0.8}
									>
										{processingPayment === featuredCourse.id ? (
											<ActivityIndicator size="small" color="#FFFFFF" />
										) : (
											<>
												<Text style={styles.featuredCourseButtonText}>
													View Course
												</Text>
												<Ionicons 
													name="play-circle" 
													size={20} 
													color="#FFFFFF" 
												/>
											</>
										)}
									</TouchableOpacity>
								</View>
							</TouchableOpacity>
						)}
					</View>
				)}

				{/* Main Menu Items */}
				<View style={styles.menuSection}>
					<Text style={styles.sectionTitle}>Quick Access</Text>
					<View style={styles.menuGrid}>
						{menuItems.map((item) => {
							const anim = cardAnimations[item.id];
							return (
								<Animated.View
									key={item.id}
									style={[
										styles.menuCardContainer,
										{
											transform: [{ scale: anim?.scale || 1 }],
											opacity: anim?.opacity || 1,
										},
									]}
								>
									<TouchableOpacity
										style={[
											styles.menuCard,
											{
												backgroundColor: item.cardBgColor,
												borderColor: item.borderColor,
											},
										]}
										onPress={item.onPress}
										onPressIn={() => handleCardPressIn(item.id)}
										onPressOut={() => handleCardPressOut(item.id)}
										activeOpacity={0.9}
									>
										{/* Decorative background circle */}
										<View
											style={[
												styles.menuCardDecoration,
												{
													backgroundColor: item.iconBgGradient[0],
													opacity: 0.1,
												},
											]}
										/>
										<View
											style={[
												styles.menuIconContainer,
												{
													backgroundColor: item.iconBgGradient[0],
													borderColor: item.borderColor,
												},
											]}
										>
											<View
												style={[
													styles.menuIconGradient,
													{
														backgroundColor: item.iconBgGradient[1],
													},
												]}
											/>
											<Ionicons
												name={item.icon as any}
												size={36}
												color={item.iconColor}
												style={styles.menuIcon}
											/>
										</View>
										<Text style={styles.menuTitle}>{item.title}</Text>
										<Text style={styles.menuSubtitle}>{item.subtitle}</Text>
									</TouchableOpacity>
								</Animated.View>
							);
						})}
					</View>
				</View>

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
								pagingEnabled
								snapToInterval={width - 40}
								decelerationRate="fast"
								style={styles.coursesSlider}
								contentContainerStyle={styles.coursesSliderContent}
								onMomentumScrollEnd={(event) => {
									const index = Math.round(event.nativeEvent.contentOffset.x / (width - 40));
									setCurrentCourseIndex(index);
								}}
							>
								{allCourses.map((course, index) => (
									<TouchableOpacity
										key={course.id || index}
										style={styles.courseSliderCard}
										onPress={() => {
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
													{ backgroundColor: course.subject === 'Physics' ? '#FEE2E2' : 
																			course.subject === 'Chemistry' ? 'rgba(78, 135, 255, 0.1)' : '#E0E7FF' }
												]}>
													<Text style={[
														styles.courseSliderSubjectText,
														{ color: course.subject === 'Physics' ? '#EF4444' : 
																		course.subject === 'Chemistry' ? PRIMARY_BLUE : '#4F46E5' }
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

				{/* Subjects Section */}
				<View style={styles.subjectsSection}>
					<Text style={styles.sectionTitle}>Subjects</Text>
					<View style={styles.subjectsRow}>
						{subjects.map((subject, index) => (
							<TouchableOpacity
								key={index}
								style={styles.subjectCard}
								onPress={() => {
									// Navigate to Course tab and set the subject filter
									(navigation as any).navigate('Course', {
										screen: 'CourseList',
										params: { subjectFilter: subject.name }
									} as never);
								}}
								activeOpacity={0.8}
							>
								<View style={styles.subjectLetterContainer}>
									<Text style={styles.subjectLetter}>{subject.letter}</Text>
								</View>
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
									(navigation as any).navigate('Course', { screen: 'ReviewsDisplay' });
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
										(navigation as any).navigate('Course', { screen: 'ReviewsDisplay' });
									}}
									activeOpacity={0.7}
								>
									<View style={styles.reviewAvatarPlaceholder}>
										<Ionicons name="person" size={24} color={TEXT_SECONDARY} />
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
											onPressIn={() => setActiveMenuItem(item.id)}
											onPressOut={() => setActiveMenuItem(null)}
											onPress={() => {
												setActiveMenuItem(null);
												item.onPress();
											}}
											activeOpacity={1}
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
								onPressIn={() => setActiveMenuItem('logout')}
								onPressOut={() => setActiveMenuItem(null)}
								onPress={handleLogout}
								activeOpacity={1}
							>
								<Text style={styles.sideMenuLogoutText}>Logout</Text>
							</TouchableOpacity>
						</ScrollView>
					</Animated.View>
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
	menuSection: {
		marginBottom: 24,
	},
	sectionTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 16,
	},
	menuGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
	},
	menuCardContainer: {
		width: (width - 52) / 2,
	},
	menuCard: {
		width: '100%',
		backgroundColor: 'rgba(255, 255, 255, 0.95)',
		borderRadius: 24,
		padding: 24,
		alignItems: 'center',
		borderWidth: 2,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.12,
		shadowRadius: 12,
		elevation: 5,
		minHeight: 180,
		justifyContent: 'center',
		overflow: 'hidden',
		position: 'relative',
	},
	menuCardDecoration: {
		position: 'absolute',
		width: 120,
		height: 120,
		borderRadius: 60,
		top: -40,
		right: -40,
		opacity: 0.15,
	},
	menuIconContainer: {
		width: 80,
		height: 80,
		borderRadius: 20,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 16,
		borderWidth: 0,
		overflow: 'hidden',
		position: 'relative',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.2,
		shadowRadius: 8,
		elevation: 4,
	},
	menuIconGradient: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		opacity: 0.6,
		borderRadius: 20,
	},
	menuIcon: {
		zIndex: 1,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.3,
		shadowRadius: 4,
	},
	menuTitle: {
		fontSize: 17,
		fontWeight: '800',
		color: TEXT_PRIMARY,
		marginBottom: 6,
		textAlign: 'center',
		letterSpacing: 0.3,
	},
	menuSubtitle: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		textAlign: 'center',
		fontWeight: '600',
		opacity: 0.8,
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
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 12,
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.2,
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
		paddingHorizontal: 20,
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
		paddingHorizontal: 20,
	},
	viewAllText: {
		fontSize: 14,
		fontWeight: '600',
		color: PRIMARY_BLUE,
	},
	reviewsList: {
		paddingHorizontal: 20,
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
		backgroundColor: BG_LIGHT,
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
