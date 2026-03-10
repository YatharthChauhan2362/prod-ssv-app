import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Platform,
	Dimensions,
	RefreshControl,
	Alert,
	Modal,
	Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { fetchCoursesGrouped, fetchCourses, type Course, type CourseGroup } from '../services/courseService';
import { createPaymentOrder, verifyPayment, hasUserPaidForCourse } from '../services/paymentService';
import ModernLoading from '../components/ModernLoading';
import { useSubject } from '../context/SubjectContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const { width } = Dimensions.get('window');
const menuWidth = Math.min(width * 0.8, 320);
const IMAGE_HEIGHT = (SCREEN_WIDTH - 40) * (9 / 16); // 16:9 aspect ratio with padding

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';

const SUBJECT_FILTERS = ['All', 'Physics', 'Chemistry', 'Mathematics'];

const subjectColorsMap: Record<string, { bg: string; accent: string; border: string }> = {
	Physics: { bg: '#FEF2F2', accent: '#EF4444', border: '#FCA5A5' },
	Chemistry: { bg: '#E8F9FD', accent: '#00B4D8', border: '#90E0EF' },
	Mathematics: { bg: '#F5F3FF', accent: '#8B5CF6', border: '#C4B5FD' }
};

export default function CourseScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const routeParams = (route.params as any) || {};
	const initialSubject = routeParams.subjectFilter || SUBJECT_FILTERS[0];
	const [selectedSubject, setSelectedSubject] = useState(initialSubject);
	const { setActiveSubject } = useSubject();
	const [courseGroups, setCourseGroups] = useState<CourseGroup[]>([]);
	const [allCourses, setAllCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [hasFreeAccess, setHasFreeAccess] = useState(false);
	const [userStudentId, setUserStudentId] = useState<string | null>(null);
	const [paidCourses, setPaidCourses] = useState<Set<string>>(new Set());
	const [processingPayment, setProcessingPayment] = useState<string | null>(null);
	const [showPaymentWebView, setShowPaymentWebView] = useState(false);
	const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
	const [currentPaymentCourse, setCurrentPaymentCourse] = useState<Course | null>(null);

	// Sync local selectedSubject with global activeSubject
	useEffect(() => {
		setActiveSubject(selectedSubject);
	}, [selectedSubject, setActiveSubject]);
	const [currentPaymentOrder, setCurrentPaymentOrder] = useState<any>(null);
	const [showMenu, setShowMenu] = useState(false);
	const [menuAnimation] = useState(new Animated.Value(-menuWidth));
	const [activeMenuItem, setActiveMenuItem] = useState<string | null>(null);
	const [notificationCount, setNotificationCount] = useState(0);
	const [userProfile, setUserProfile] = useState<any>({});

	useEffect(() => {
		loadUserData();
		loadNotificationCount();
		// Refresh notification count every 30 seconds
		const interval = setInterval(loadNotificationCount, 30000);
		return () => clearInterval(interval);
	}, []);

	// Load courses after user profile is loaded
	useEffect(() => {
		if (userProfile && userProfile.standard) {
			loadCourses();
		}
	}, [userProfile]);

	// Refresh courses and notification count when screen comes into focus
	useFocusEffect(
		useCallback(() => {
			if (userProfile && userProfile.standard) {
				loadCourses();
			}
			loadNotificationCount();
		}, [userProfile])
	);

	// Update selected subject when route params change
	useEffect(() => {
		if (routeParams.subjectFilter) {
			setSelectedSubject(routeParams.subjectFilter);
		}
	}, [routeParams.subjectFilter]);

	const loadUserData = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const userData = JSON.parse(authUser);
				setHasFreeAccess(userData.hasFreeAccess === true);
				setUserStudentId(userData.studentId || null);
				setUserProfile(userData);

				// Load paid courses if user doesn't have free access
				if (!userData.hasFreeAccess && userData.studentId) {
					loadPaidCourses(userData.studentId);
				}
			}
		} catch (error) {
			console.error('Error loading user data:', error);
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
						// Navigation will be handled by parent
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

	const loadPaidCourses = async (studentId: string) => {
		try {
			const { getUserPayments } = await import('../services/paymentService');
			const payments = await getUserPayments(studentId);
			const paidSet = new Set(
				payments
					.filter(p => p.status === 'success')
					.map(p => p.courseId)
			);
			setPaidCourses(paidSet);
		} catch (error) {
			console.error('Error loading paid courses:', error);
		}
	};

	const loadCourses = async (skipBackgroundRefresh = false) => {
		try {
			// Get user's standard from profile
			const userStandard = userProfile?.standard || '';
			if (!userStandard) {
				console.error('User standard not found');
				setLoading(false);
				setRefreshing(false);
				return;
			}

			const cacheKey = `@cached_courses_${userStandard}`;

			// Load cached courses immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedCourses: Course[] = JSON.parse(cached);
					// Sort by latest first (by updatedAt or createdAt)
					const sortedCached = cachedCourses.sort((a, b) => {
						const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
						const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
						return bTime - aTime; // Descending order (newest first)
					});
					setAllCourses(sortedCached);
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
						// Load all courses and flatten them (remove concept grouping)
						console.log('📚 Loading courses from APIs...');
						const courses = await fetchCourses(userStandard);
						console.log(`✅ Loaded ${courses.length} courses`);

						// Sort by latest first (by updatedAt or createdAt)
						const sortedCourses = courses.sort((a, b) => {
							const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
							const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
							return bTime - aTime; // Descending order (newest first)
						});

						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(sortedCourses));

						// Update UI with fresh data
						setAllCourses(sortedCourses || []);
					} catch (error) {
						console.error('❌ Error loading courses:', error);
						if (allCourses.length === 0) {
							setAllCourses([]);
						}
					} finally {
						setLoading(false);
						setRefreshing(false);
					}
				})();
			}
		} catch (error) {
			console.error('❌ Error loading courses:', error);
			setLoading(false);
			setRefreshing(false);
		}
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadCourses();
	};

	// Group courses by subject only (no concept grouping)
	const coursesBySubject = useMemo(() => {
		const filtered = selectedSubject === 'All'
			? allCourses
			: allCourses.filter(course => course.subject === selectedSubject);

		// Sort by latest first (by updatedAt or createdAt)
		const sorted = filtered.sort((a, b) => {
			const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
			const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
			return bTime - aTime; // Descending order (newest first)
		});

		// Group by subject
		const grouped: Record<string, Course[]> = {};
		sorted.forEach(course => {
			if (!grouped[course.subject]) {
				grouped[course.subject] = [];
			}
			grouped[course.subject]!.push(course);
		});

		return grouped;
	}, [allCourses, selectedSubject]);

	// Convert Google Drive view URL to direct image URL
	const getImageUrl = (url: string): string => {
		if (!url) return '';
		// If it's already a direct URL, return as is
		if (url.includes('drive.google.com/uc?export=view') || url.includes('drive.google.com/uc?id=')) {
			return url;
		}
		// Convert Google Drive view URL to direct image URL
		if (url.includes('drive.google.com/file/d/')) {
			const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
			if (match && match[1]) {
				return `https://drive.google.com/uc?export=view&id=${match[1]}`;
			}
		}
		// If it's a /view URL, try to extract ID
		if (url.includes('/view')) {
			const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
			if (match && match[1]) {
				return `https://drive.google.com/uc?export=view&id=${match[1]}`;
			}
		}
		return url;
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
		if (hasFreeAccess) return true;

		// Free courses (price = 0) are accessible to all
		if (!course.price || course.price === 0) return true;

		// Check if user has paid for this course
		// Course purchase unlocks full course - use courseName as identifier
		const courseIdentifier = `${course.subject}-${course.courseName || course.chapterName}`;
		return paidCourses.has(courseIdentifier) || paidCourses.has(course.id);
	};

	const getCourseIdentifier = (course: Course): string => {
		// Use courseName for full course access (unlocks all chapters, concepts, videos, PDFs)
		return course.courseName
			? `${course.subject}-${course.courseName}`
			: `${course.subject}-${course.chapterName}-${course.concept}`;
	};

	const handlePaymentWebViewMessage = (event: any) => {
		try {
			const message = JSON.parse(event.nativeEvent.data);

			if (message.type === 'payment-success') {
				// Payment successful
				if (currentPaymentCourse && message.data) {
					verifyAndCompletePayment(message.data);
				}
			} else if (message.type === 'payment-cancelled') {
				// Payment cancelled
				setShowPaymentWebView(false);
				setPaymentUrl(null);
				setCurrentPaymentCourse(null);
				setCurrentPaymentOrder(null);
				setProcessingPayment(null);
				Alert.alert('Payment Cancelled', 'Payment was cancelled. Please try again if you want to purchase this course.');
			}
		} catch (error) {
			console.error('Error handling WebView message:', error);
		}
	};

	const verifyAndCompletePayment = async (paymentData: any) => {
		if (!currentPaymentCourse || !userStudentId) return;

		try {
			const courseIdentifier = getCourseIdentifier(currentPaymentCourse);
			const verified = await verifyPayment(userStudentId, courseIdentifier, paymentData);

			setShowPaymentWebView(false);
			setPaymentUrl(null);
			setCurrentPaymentCourse(null);
			setCurrentPaymentOrder(null);
			setProcessingPayment(null);

			if (verified) {
				Alert.alert('Success', 'Payment successful! You can now access this course.', [
					{
						text: 'OK',
						onPress: () => {
							// Reload paid courses
							if (userStudentId) {
								loadPaidCourses(userStudentId);
							}
							// Navigate to course
							handleCoursePress(currentPaymentCourse);
						},
					},
				]);
			} else {
				Alert.alert('Error', 'Payment verification failed. Please contact support.');
			}
		} catch (error: any) {
			Alert.alert('Error', 'Payment verification failed. Please contact support.');
			setShowPaymentWebView(false);
			setPaymentUrl(null);
			setCurrentPaymentCourse(null);
			setCurrentPaymentOrder(null);
			setProcessingPayment(null);
		}
	};

	const handleCoursePress = async (course: Course) => {
		// Always allow navigation to course detail (browsing)
		// Payment will be checked when accessing videos/PDFs
		(navigation as any).navigate('Course', {
			screen: 'ChapterSelection',
			params: {
				subject: course.subject,
				thumbnailUrl: course.thumbnailUrl,
				course: course, // Pass course object for payment check later
			},
		});
	};

	const handlePayment = async (course: Course) => {
		if (!userStudentId) {
			Alert.alert('Error', 'Please login to purchase courses');
			return;
		}

		if (processingPayment === course.id) return;

		setProcessingPayment(course.id);

		try {
			// Create a unique course identifier for payment
			const courseIdentifier = getCourseIdentifier(course);

			// Create payment order
			const order = await createPaymentOrder(
				userStudentId,
				courseIdentifier,
				course.price
			);

			// Store payment details for WebView
			setCurrentPaymentCourse(course);
			setCurrentPaymentOrder(order);

			// Create HTML content with Razorpay checkout
			const keyId = order.keyId || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_Rar6iSvzWDhXUr';
			const amount = Math.round(order.amount * 100); // Convert to paise

			const htmlContent = `
				<!DOCTYPE html>
				<html>
				<head>
					<meta name="viewport" content="width=device-width, initial-scale=1.0">
					<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
					<style>
						body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
							display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f5f5f5; }
						.container { text-align: center; }
						.loading { font-size: 16px; color: #666; margin-top: 20px; }
					</style>
				</head>
				<body>
					<div class="container">
						<div class="loading">Initializing payment...</div>
					</div>
					<script>
						const options = {
							key: '${keyId}',
							amount: ${amount},
							currency: 'INR',
							name: 'SSV Classes',
							description: '${(course.chapterName || course.title).replace(/'/g, "\\'")}',
							order_id: '${order.orderId}',
							prefill: { email: '', contact: '', name: '' },
							theme: { color: '#2563EB' },
							handler: function(response) {
								window.ReactNativeWebView.postMessage(JSON.stringify({
									type: 'payment-success',
									data: {
										razorpay_payment_id: response.razorpay_payment_id,
										razorpay_order_id: response.razorpay_order_id,
										razorpay_signature: response.razorpay_signature
									}
								}));
							},
							modal: {
								ondismiss: function() {
									window.ReactNativeWebView.postMessage(JSON.stringify({
										type: 'payment-cancelled'
									}));
								}
							}
						};
						
						const razorpay = new Razorpay(options);
						razorpay.open();
					</script>
				</body>
				</html>
			`;

			setPaymentUrl(htmlContent);
			setShowPaymentWebView(true);
		} catch (error: any) {
			Alert.alert('Payment Error', error.message || 'Failed to initiate payment. Please try again.');
			setProcessingPayment(null);
		}
	};

	const PRIMARY_BLUE = '#4E87FF';
	const WHITE = '#FFFFFF';

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, {
				paddingTop: insets.top + 12,
				backgroundColor: selectedSubject !== 'All'
					? (subjectColorsMap[selectedSubject]?.accent || PRIMARY_BLUE)
					: PRIMARY_BLUE
			}]}>
				<TouchableOpacity
					style={styles.menuButton}
					onPress={toggleMenu}
					activeOpacity={0.7}
				>
					<View style={styles.menuButtonContainer}>
						<Ionicons name="menu" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
				<Text style={styles.headerTitle}>Courses</Text>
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

			{/* Razorpay Payment WebView Modal */}
			{showPaymentWebView && paymentUrl && (
				<Modal
					visible={showPaymentWebView}
					animationType="slide"
					onRequestClose={() => {
						setShowPaymentWebView(false);
						setPaymentUrl(null);
						setCurrentPaymentCourse(null);
						setCurrentPaymentOrder(null);
						setProcessingPayment(null);
					}}
				>
					<View style={styles.webViewContainer}>
						<View style={styles.webViewHeader}>
							<TouchableOpacity
								onPress={() => {
									setShowPaymentWebView(false);
									setPaymentUrl(null);
									setCurrentPaymentCourse(null);
									setCurrentPaymentOrder(null);
									setProcessingPayment(null);
								}}
								style={styles.closeButton}
							>
								<Ionicons name="close" size={24} color="#111827" />
							</TouchableOpacity>
							<Text style={styles.webViewTitle}>Complete Payment</Text>
							<View style={{ width: 24 }} />
						</View>
						<WebView
							source={{ html: paymentUrl }}
							onMessage={handlePaymentWebViewMessage}
							style={styles.webView}
							javaScriptEnabled={true}
							domStorageEnabled={true}
							startInLoadingState={true}
							renderLoading={() => (
								<View style={styles.loadingContainer}>
									<ModernLoading size="large" color="#4E87FF" />
									<Text style={styles.loadingText}>Loading payment gateway...</Text>
								</View>
							)}
						/>
					</View>
				</Modal>
			)}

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
			)}

			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				showsVerticalScrollIndicator={false}
				refreshControl={
					<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
				}
			>
				{/* Subject Filters */}
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.subjectFilters}
				>
					{SUBJECT_FILTERS.map((subject) => {
						const isActive = selectedSubject === subject;
						const isAll = subject === 'All';
						const colors = subjectColorsMap[subject] || { bg: '#FFFFFF', accent: '#2563EB', border: '#DBEAFE' };
						return (
							<TouchableOpacity
								key={subject}
								style={[
									styles.filterChip,
									!isAll && { borderColor: colors.border, backgroundColor: colors.bg },
									isActive && { backgroundColor: isAll ? '#2563EB' : colors.accent, borderColor: isAll ? '#2563EB' : colors.accent }
								]}
								onPress={() => {
									setSelectedSubject(subject);
									setActiveSubject(subject);
								}}
								activeOpacity={0.7}
							>
								<Text
									style={[
										styles.filterChipText,
										!isAll && { color: colors.accent },
										isActive && styles.filterChipTextActive
									]}
								>
									{subject}
								</Text>
							</TouchableOpacity>
						);
					})}
				</ScrollView>

				{/* Course List - Direct Chapters by Subject */}
				<View style={styles.courseList}>
					{loading ? (
						<View style={styles.emptyState}>
							<ModernLoading size="large" color="#4E87FF" />
							<Text style={styles.emptyStateTitle}>Loading courses...</Text>
						</View>
					) : Object.keys(coursesBySubject).length === 0 ? (
						<View style={styles.emptyState}>
							<Ionicons name="book-outline" size={64} color="#D1D5DB" />
							<Text style={styles.emptyStateTitle}>No courses found</Text>
							<Text style={styles.emptyStateSubtitle}>
								No courses available yet
							</Text>
						</View>
					) : (
						Object.keys(coursesBySubject).map((subject) => {
							const subjectColors = subjectColorsMap[subject] || {
								bg: '#F3F4F6',
								accent: '#6B7280',
								border: '#E5E7EB'
							};
							const courses = coursesBySubject[subject] || [];

							return (
								<View key={subject} style={styles.subjectSection}>
									{/* Chapters List - Full Display with Thumbnail, Name, and View Course Button */}
									<View style={styles.chaptersContainer}>
										{courses.map((course) => (
											<View
												key={course.id}
												style={[
													styles.chapterCardFull,
													{ borderColor: subjectColors.border, shadowColor: subjectColors.accent }
												]}
											>
												{/* Full Thumbnail in 16:9 aspect ratio - Clickable */}
												<TouchableOpacity
													activeOpacity={0.9}
													onPress={() => handleCoursePress(course)}
												>
													<Image
														source={{
															uri: getImageUrl(course.thumbnailUrl) || 'https://github.com/YatharthChauhan2362/test/blob/main/Salesforce%20Certified%20Agentforce%20Specialist.png?raw=true'
														}}
														style={styles.chapterThumbnailFull}
														contentFit="cover"
														cachePolicy="memory-disk"
														transition={200}
														onError={(error) => {
															console.log('Image load error:', error);
															console.log('Failed URL:', course.thumbnailUrl);
														}}
													/>
												</TouchableOpacity>

												{/* Chapter Name */}
												<Text style={styles.chapterNameFull} numberOfLines={2}>
													{course.chapterName || course.title}
												</Text>

												{/* Subject Name */}
												<Text style={[styles.subjectNameFull, { color: subjectColors.accent }]}>
													{subject}
												</Text>

												{/* Price Display (if not free access and course has price and not purchased) */}
												{!hasFreeAccess && course.price > 0 && !canAccessCourse(course) && (
													<View style={styles.priceContainer}>
														<Text style={styles.priceLabel}>Price:</Text>
														<Text style={styles.priceAmount}>₹{course.price.toFixed(2)}</Text>
													</View>
												)}

												{/* View Course / Buy Button */}
												<TouchableOpacity
													style={[
														styles.viewCourseButton,
														{ backgroundColor: subjectColors.accent }
													]}
													onPress={() => handleCoursePress(course)}
													activeOpacity={0.8}
												>
													<Text style={styles.viewCourseText}>View Course</Text>
													<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
												</TouchableOpacity>
											</View>
										))}
									</View>
								</View>
							);
						})
					)}
				</View>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF'
	},
	scrollContainer: {
		paddingBottom: 100,
		backgroundColor: '#F0F7FF'
	},
	header: {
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
	headerTitle: {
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
	title: {
		fontSize: 28,
		fontWeight: '700',
		color: '#1E3A8A'
	},
	subjectFilters: {
		paddingHorizontal: 20,
		paddingVertical: 12,
		gap: 10
	},
	courseList: {
		paddingHorizontal: 12,
		paddingTop: 8
	},
	courseCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		marginBottom: 16,
		overflow: 'hidden',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6
	},
	courseImage: {
		width: '100%',
		height: IMAGE_HEIGHT,
		backgroundColor: '#F3F4F6'
	},
	courseDetails: {
		padding: 16,
		gap: 8
	},
	subjectBadge: {
		alignSelf: 'flex-start',
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 8
	},
	subjectText: {
		fontSize: 12,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5
	},
	courseTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		lineHeight: 24
	},
	filterChip: {
		paddingHorizontal: 18,
		paddingVertical: 10,
		borderRadius: 20,
		backgroundColor: '#FFFFFF',
		borderWidth: 1,
		borderColor: '#DBEAFE',
		marginRight: 8
	},
	filterChipActive: {
		backgroundColor: '#2563EB',
		borderColor: '#2563EB'
	},
	filterChipText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#2563EB'
	},
	filterChipTextActive: {
		color: '#FFFFFF'
	},
	emptyState: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 80
	},
	emptyStateTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#6B7280',
		marginTop: 16
	},
	emptyStateSubtitle: {
		fontSize: 14,
		color: '#9CA3AF',
		marginTop: 8,
		textAlign: 'center',
		paddingHorizontal: 40
	},
	subjectSection: {
		marginBottom: 24,
	},
	subjectHeader: {
		paddingHorizontal: 20,
		paddingVertical: 12,
		marginBottom: 12,
		borderRadius: 12,
	},
	subjectHeaderText: {
		fontSize: 20,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	conceptSection: {
		marginBottom: 16,
		backgroundColor: '#FFFFFF',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		overflow: 'hidden',
	},
	conceptHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingVertical: 14,
		backgroundColor: '#F9FAFB',
	},
	conceptHeaderContent: {
		flex: 1,
	},
	conceptTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4,
	},
	conceptCount: {
		fontSize: 12,
		color: '#6B7280',
	},
	chaptersContainer: {
		padding: 0,
		gap: 12,
	},
	chapterCardFull: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		overflow: 'hidden',
		marginBottom: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3
	},
	chapterThumbnailFull: {
		width: '100%',
		height: (SCREEN_WIDTH - 40) * (9 / 16), // 16:9 aspect ratio
		backgroundColor: '#E5E7EB'
	},
	chapterNameFull: {
		fontSize: 22,
		fontWeight: '700',
		color: '#111827',
		paddingHorizontal: 16,
		paddingTop: 20,
		paddingBottom: 4,
		lineHeight: 30
	},
	subjectNameFull: {
		fontSize: 14,
		fontWeight: '600',
		paddingHorizontal: 16,
		paddingBottom: 16,
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	viewCourseButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 14,
		paddingHorizontal: 24,
		marginHorizontal: 16,
		marginBottom: 20,
		borderRadius: 12,
		gap: 8,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 4
	},
	viewCourseText: {
		fontSize: 16,
		fontWeight: '700',
		color: '#FFFFFF',
		letterSpacing: 0.5
	},
	priceContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 16,
		paddingBottom: 8,
		gap: 8
	},
	priceLabel: {
		fontSize: 14,
		color: '#6B7280',
		fontWeight: '500'
	},
	priceAmount: {
		fontSize: 18,
		color: '#111827',
		fontWeight: '700'
	},
	webViewContainer: {
		flex: 1,
		backgroundColor: '#FFFFFF'
	},
	webViewHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
		paddingTop: Platform.OS === 'ios' ? 50 : 12
	},
	webViewTitle: {
		fontSize: 18,
		fontWeight: '600',
		color: '#111827'
	},
	closeButton: {
		padding: 4
	},
	webView: {
		flex: 1
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#FFFFFF'
	},
	loadingText: {
		marginTop: 12,
		fontSize: 14,
		color: '#6B7280'
	}
});
