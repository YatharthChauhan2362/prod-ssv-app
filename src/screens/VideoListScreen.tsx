import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Dimensions,
	Alert,
	Modal,
	ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, CommonActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { fetchCoursesGrouped, fetchVideosForChapterConcept, type Course } from '../services/courseService';
import { hasUserPaidForCourse, createPaymentOrder, verifyPayment } from '../services/paymentService';
import ModernLoading from '../components/ModernLoading';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PRIMARY_BLUE = '#4E87FF';

const getSubjectColor = (subject: string) => {
	switch (subject) {
		case 'Physics': return { bg: '#FEF2F2', border: '#FCA5A5', text: '#EF4444' };
		case 'Chemistry': return { bg: '#E8F9FD', border: '#90E0EF', text: '#00B4D8' };
		case 'Mathematics': return { bg: '#F5F3FF', border: '#C4B5FD', text: '#8B5CF6' };
		default: return { bg: '#F0F7FF', border: 'rgba(78, 135, 255, 0.2)', text: '#4E87FF' };
	}
};

export default function VideoListScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const params = (route.params as any) || {};
	const { chapterName, chapterNumber, subject, concept, course: parentCourse } = params;

	const [videos, setVideos] = useState<Course[]>([]);
	const [pdfs, setPdfs] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [userProfile, setUserProfile] = useState<any>({});
	const [paidCourses, setPaidCourses] = useState<Set<string>>(new Set());
	const [processingPayment, setProcessingPayment] = useState<string | null>(null);
	const [showPurchaseModal, setShowPurchaseModal] = useState(false);
	const [purchaseCourse, setPurchaseCourse] = useState<Course | null>(null);
	const [showPaymentWebView, setShowPaymentWebView] = useState(false);
	const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
	const [currentPaymentOrder, setCurrentPaymentOrder] = useState<any>(null);

	useEffect(() => {
		loadUserProfile();
	}, []);

	useEffect(() => {
		if (userProfile && userProfile.standard) {
			loadVideos();
			loadPDFs();
			if (userProfile.studentId) {
				loadPaidCourses();
			}
		}
	}, [userProfile]);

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

	const loadPaidCourses = async () => {
		try {
			const studentId = userProfile?.studentId;
			if (!studentId) return;

			// Load cached paid courses immediately
			const cachedPaid = await AsyncStorage.getItem('@paid_courses');
			if (cachedPaid) {
				setPaidCourses(new Set(JSON.parse(cachedPaid)));
			}

			// Fetch fresh paid courses in background
			(async () => {
				try {
					const { getUserPayments } = await import('../services/paymentService');
					const payments = await getUserPayments(studentId);
					const paidSet = new Set(
						payments
							.filter(p => p.status === 'success')
							.map(p => p.courseId)
					);
					setPaidCourses(paidSet);
					// Cache the paid courses
					await AsyncStorage.setItem('@paid_courses', JSON.stringify(Array.from(paidSet)));
				} catch (error) {
					console.error('Error loading paid courses:', error);
				}
			})();
		} catch (error) {
			console.error('Error loading paid courses:', error);
		}
	};

	const loadVideos = async (skipBackgroundRefresh = false) => {
		try {
			const userStandard = userProfile?.standard || '';
			if (!userStandard || !chapterNumber || !concept) {
				const missing = [];
				if (!userStandard) missing.push('user standard');
				if (!chapterNumber) missing.push('chapter number');
				if (!concept) missing.push('concept');
				console.error(`Missing required parameters: ${missing.join(', ')}. Params:`, { userStandard, chapterNumber, concept, subject });
				setLoading(false);
				return;
			}

			const cacheKey = `@cached_videos_${subject}_${chapterNumber}_${concept}_${userStandard}`;

			// Load cached data immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedVideos: Course[] = JSON.parse(cached);
					setVideos(cachedVideos);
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
						const data = await fetchVideosForChapterConcept(subject, chapterNumber, concept, userStandard);

						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(data));

						setVideos(data);
					} catch (error) {
						console.error('Error loading videos:', error);
					} finally {
						setLoading(false);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading videos:', error);
			setLoading(false);
		}
	};

	const loadPDFs = async (skipBackgroundRefresh = false) => {
		try {
			const userStandard = userProfile?.standard || '';
			if (!userStandard || !chapterNumber || !concept) {
				return;
			}

			// Determine API URL
			let apiUrl = '';
			if (subject === 'Physics') {
				apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
			} else if (subject === 'Chemistry') {
				apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
			} else if (subject === 'Mathematics') {
				apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
			}

			if (!apiUrl) {
				return;
			}

			const cacheKey = `@cached_pdfs_${subject}_${chapterNumber}_${concept}_${userStandard}`;

			// Load cached data immediately
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedPDFs: any[] = JSON.parse(cached);
					setPdfs(cachedPDFs.filter((pdf: any) => pdf.pdfUrl && pdf.pdfUrl.trim() !== ''));
				}
			} catch (error) {
				// Ignore cache errors
			}

			// Fetch fresh data in the background
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const pdfsResponse = await fetch(apiUrl, {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({
								action: 'listPDFs',
								chapterNumber: chapterNumber,
								concept: concept,
								standard: userStandard || '',
							}),
						});

						const pdfsData = await pdfsResponse.json();
						if (pdfsData.success && pdfsData.pdfs) {
							const validPDFs = pdfsData.pdfs.filter((pdf: any) => pdf.pdfUrl && pdf.pdfUrl.trim() !== '');
							setPdfs(validPDFs);
							// Cache the fresh data
							await AsyncStorage.setItem(cacheKey, JSON.stringify(validPDFs));
						}
					} catch (error) {
						console.error('Error loading PDFs:', error);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading PDFs:', error);
		}
	};

	// Helper function to check if course is expired
	const isCourseExpired = (course: Course): boolean => {
		if (!course.expiryDate) return false; // No expiry date means never expires
		const expiryDate = new Date(course.expiryDate);
		const now = new Date();
		return now > expiryDate;
	};

	const canAccessVideo = (videoCourse: Course): boolean => {
		// Check expiry first - if expired, require payment even for code users
		const courseToCheck = parentCourse || videoCourse;
		if (isCourseExpired(courseToCheck)) {
			// Course expired - check if user has paid
			const courseIdentifier = `${courseToCheck.subject}-${courseToCheck.courseName || courseToCheck.chapterName}`;
			return paidCourses.has(courseIdentifier) || paidCourses.has(courseToCheck.id);
		}

		// Course not expired - check free access
		if (userProfile?.hasFreeAccess) return true;

		// Free courses (price = 0) are accessible to all
		if (!courseToCheck.price || courseToCheck.price === 0) return true;

		// Check if user has paid for this course (synchronous check using cached paid courses)
		// Course purchase unlocks full course - use courseName as identifier
		const courseIdentifier = `${courseToCheck.subject}-${courseToCheck.courseName || courseToCheck.chapterName}`;

		// Check in paid courses set (instant check, no async call)
		return paidCourses.has(courseIdentifier) || paidCourses.has(courseToCheck.id);
	};

	const handleVideoPress = (course: Course) => {
		// Check if user can access the video (synchronous, instant check)
		const canAccess = canAccessVideo(course);

		if (!canAccess) {
			// Show purchase modal immediately
			const courseToShow = parentCourse || course;
			if (!courseToShow.price || courseToShow.price === 0) {
				// Should not happen, but allow access if price is 0
				navigateToVideo(course);
				return;
			}

			setPurchaseCourse(courseToShow);
			setShowPurchaseModal(true);
			return;
		}

		navigateToVideo(course);
	};

	const navigateToVideo = (course: Course) => {
		(navigation as any).navigate('Course', {
			screen: 'VideoPlayer',
			params: {
				videoUrl: course.videoUrl,
				videoTitle: course.videoName || course.chapterName || course.title,
				title: course.videoName || course.chapterName || course.title,
				subject: course.subject,
			},
		});
	};

	const handlePDFPress = (pdf: any) => {
		// Check if PDF is paid (price > 0) and user doesn't have free access. Use parentCourse price if PDF price is missing.
		const courseToCheck = parentCourse;
		const pdfPrice = pdf.price || (courseToCheck && courseToCheck.price ? courseToCheck.price : 0);
		const isPaid = pdfPrice > 0;

		// Check course access for paid PDFs
		if (isPaid && !userProfile?.hasFreeAccess) {
			// Check if user has paid for the course
			const courseToCheck = parentCourse;
			if (courseToCheck) {
				const courseIdentifier = `${courseToCheck.subject}-${courseToCheck.courseName || courseToCheck.chapterName}`;
				const hasAccess = paidCourses.has(courseIdentifier) || paidCourses.has(courseToCheck.id);

				if (!hasAccess) {
					// Show purchase modal
					setPurchaseCourse(courseToCheck);
					setShowPurchaseModal(true);
					return;
				}
			} else {
				// No parent course, show purchase alert
				Alert.alert(
					'Purchase PDF',
					`This PDF costs ₹${pdfPrice.toFixed(2)}. Please purchase the full course to access this PDF.`,
					[{ text: 'OK' }]
				);
				return;
			}
		}

		// PDF is free or user has access - allow viewing
		// Navigate to Notes tab and then to PDFViewer
		const rootNavigator = (navigation as any).getParent()?.getParent() || (navigation as any).getParent();
		const pdfFileName = pdf.pdfName || pdf.fileName || 'document.pdf';
		if (rootNavigator) {
			rootNavigator.dispatch(
				CommonActions.navigate({
					name: 'Notes',
					params: {
						screen: 'PDFViewer',
						params: {
							pdfUrl: pdf.pdfUrl,
							pdfName: pdf.pdfName || 'Document',
							fileName: pdfFileName,
							isFree: pdfPrice === 0,
						},
					},
				})
			);
		} else {
			// Fallback: try direct navigation
			(navigation as any).dispatch(
				CommonActions.navigate({
					name: 'Notes',
					params: {
						screen: 'PDFViewer',
						params: {
							pdfUrl: pdf.pdfUrl,
							pdfName: pdf.pdfName || 'Document',
							fileName: pdfFileName,
							isFree: pdfPrice === 0,
						},
					},
				})
			);
		}
	};

	const handlePayment = async (course: Course) => {
		if (!userProfile?.studentId) {
			Alert.alert('Error', 'Please login to purchase courses');
			setShowPurchaseModal(false);
			return;
		}

		if (processingPayment === course.id) return;

		// Store course for payment
		setPurchaseCourse(course);
		setProcessingPayment(course.id);

		// Close purchase modal and show payment WebView immediately
		setShowPurchaseModal(false);

		// Create initial loading HTML (shows immediately)
		const loadingHtml = `
			<!DOCTYPE html>
			<html>
			<head>
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
				<style>
					body { 
						margin: 0; 
						padding: 20px; 
						font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
						display: flex; 
						justify-content: center; 
						align-items: center; 
						min-height: 100vh; 
						background: #f5f5f5; 
					}
					.container { 
						text-align: center; 
					}
					.loading { 
						font-size: 18px; 
						color: #4E87FF; 
						margin-top: 20px; 
						font-weight: 500;
					}
					.spinner {
						border: 3px solid #f3f3f3;
						border-top: 3px solid #4E87FF;
						border-radius: 50%;
						width: 40px;
						height: 40px;
						animation: spin 1s linear infinite;
						margin: 0 auto;
					}
					@keyframes spin {
						0% { transform: rotate(0deg); }
						100% { transform: rotate(360deg); }
					}
				</style>
			</head>
			<body>
				<div class="container">
					<div class="spinner"></div>
					<div class="loading">Initializing payment...</div>
				</div>
			</body>
			</html>
		`;

		setPaymentUrl(loadingHtml);
		setShowPaymentWebView(true);

		try {
			// Create payment order in background
			// Use courseName for full course access (unlocks all chapters, concepts, videos, PDFs)
			const courseToPay = parentCourse || course;
			const courseIdentifier = courseToPay.courseName
				? `${courseToPay.subject}-${courseToPay.courseName}`
				: `${course.subject}-${course.chapterName}-${course.concept}`;

			const order = await createPaymentOrder(
				userProfile.studentId,
				courseIdentifier,
				courseToPay.price
			);

			// Store payment details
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
							name: 'SSV Learning',
							description: 'Course: ${(course.chapterName || course.title).replace(/'/g, "\\'")}',
							order_id: '${order.orderId}',
							handler: function(response) {
								window.ReactNativeWebView.postMessage(JSON.stringify({
									type: 'payment-success',
									data: response
								}));
							},
							prefill: {
								email: '${(userProfile.email || '').replace(/'/g, "\\'")}',
								contact: '${(userProfile.phone || '').replace(/'/g, "\\'")}'
							},
							theme: {
								color: '#4E87FF'
							},
							modal: {
								ondismiss: function() {
									window.ReactNativeWebView.postMessage(JSON.stringify({
										type: 'payment-cancelled'
									}));
								}
							}
						};
						
						const rzp = new Razorpay(options);
						rzp.open();
					</script>
				</body>
				</html>
			`;

			// Update WebView with payment HTML (this will trigger a reload)
			setPaymentUrl(htmlContent);
		} catch (error: any) {
			console.error('Error initiating payment:', error);
			setShowPaymentWebView(false);
			setPaymentUrl(null);
			setProcessingPayment(null);
			Alert.alert('Error', 'Failed to initiate payment. Please try again.');
		}
	};

	const handlePaymentWebViewMessage = (event: any) => {
		try {
			const message = JSON.parse(event.nativeEvent.data);

			if (message.type === 'payment-success') {
				// Payment successful
				if (purchaseCourse && message.data) {
					verifyAndCompletePayment(message.data);
				}
			} else if (message.type === 'payment-cancelled') {
				// Payment cancelled
				setShowPaymentWebView(false);
				setPaymentUrl(null);
				setCurrentPaymentOrder(null);
				setProcessingPayment(null);
				Alert.alert('Payment Cancelled', 'Payment was cancelled. Please try again if you want to purchase this course.');
			}
		} catch (error) {
			console.error('Error handling WebView message:', error);
		}
	};

	const verifyAndCompletePayment = async (paymentData: any) => {
		if (!purchaseCourse || !userProfile?.studentId) return;

		try {
			const courseIdentifier = `${purchaseCourse.subject}-${purchaseCourse.chapterName}-${purchaseCourse.concept}`;
			const verified = await verifyPayment(userProfile.studentId, courseIdentifier, paymentData);

			setShowPaymentWebView(false);
			setPaymentUrl(null);
			setCurrentPaymentOrder(null);
			setProcessingPayment(null);
			setPurchaseCourse(null);

			if (verified) {
				// Update paid courses immediately
				if (purchaseCourse) {
					const courseIdentifier = `${purchaseCourse.subject}-${purchaseCourse.chapterName}-${purchaseCourse.concept}`;
					const updatedPaid = new Set(paidCourses);
					updatedPaid.add(courseIdentifier);
					updatedPaid.add(purchaseCourse.id);
					setPaidCourses(updatedPaid);
					// Cache updated paid courses
					AsyncStorage.setItem('@paid_courses', JSON.stringify(Array.from(updatedPaid)));
				}

				Alert.alert('Success', 'Payment successful! You can now access the course content.', [
					{
						text: 'OK',
						onPress: () => {
							// Reload videos to reflect payment status
							loadVideos(true);
						},
					},
				]);
			} else {
				Alert.alert('Error', 'Payment verification failed. Please contact support.');
			}
		} catch (error: any) {
			console.error('Error verifying payment:', error);
			Alert.alert('Error', 'Failed to verify payment. Please contact support.');
			setShowPaymentWebView(false);
			setPaymentUrl(null);
			setCurrentPaymentOrder(null);
			setProcessingPayment(null);
		}
	};

	const WHITE = '#FFFFFF';
	const colors = getSubjectColor(subject);

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.text }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => {
						if (navigation.canGoBack()) {
							navigation.goBack();
						}
					}}
					activeOpacity={0.7}
				>
					<View style={styles.backButtonContainer}>
						<Ionicons name="arrow-back" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
				<View style={styles.headerTitleContainer}>
					<Text style={styles.headerTitle} numberOfLines={1}>{concept}</Text>
				</View>
				<View style={styles.headerSpacer} />
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{loading ? (
					<View style={styles.loadingContainer}>
						<ModernLoading size="large" color={colors.text} />
						<Text style={styles.loadingText}>Loading content...</Text>
					</View>
				) : videos.length === 0 && pdfs.length === 0 ? (
					<View style={styles.emptyState}>
						<Ionicons name="document-text-outline" size={64} color="#D1D5DB" />
						<Text style={styles.emptyStateText}>No content available</Text>
					</View>
				) : (
					<View style={styles.contentContainer}>
						{/* Videos Section */}
						{videos.length > 0 && (
							<>
								<Text style={styles.sectionTitle}>Available Videos</Text>
								{videos.map((video, index) => (
									<TouchableOpacity
										key={video.id}
										style={styles.videoCard}
										onPress={() => handleVideoPress(video)}
										activeOpacity={0.8}
									>
										{/* Video Info */}
										<View style={styles.videoInfo}>
											<Text style={styles.videoTitle} numberOfLines={2}>
												{video.videoName || video.chapterName || video.title}
											</Text>
											<View style={styles.videoFooter}>
												<View style={[styles.subjectBadge, { backgroundColor: colors.bg }]}>
													<Text style={[styles.subjectText, { color: colors.text }]}>
														{subject}
													</Text>
												</View>
												<Ionicons name="play-circle" size={24} color={colors.text} />
											</View>
										</View>
									</TouchableOpacity>
								))}
							</>
						)}

						{/* PDFs Section */}
						{pdfs.length > 0 && (
							<>
								<Text style={[styles.sectionTitle, videos.length > 0 && styles.sectionTitleWithMargin]}>
									Available PDFs
								</Text>
								{pdfs.map((pdf, index) => {
									const pdfPrice = pdf.price || 0;
									const isPaid = pdfPrice > 0;
									return (
										<TouchableOpacity
											key={pdf.id || `pdf-${index}`}
											style={styles.pdfCard}
											onPress={() => handlePDFPress(pdf)}
											activeOpacity={0.8}
										>
											{/* PDF Info */}
											<View style={styles.pdfInfo}>
												<View style={[styles.pdfIconContainer, { backgroundColor: colors.bg }]}>
													<Ionicons name="document-text" size={24} color={colors.text} />
												</View>
												<View style={styles.pdfDetails}>
													<Text style={styles.pdfTitle} numberOfLines={2}>
														{pdf.pdfName || pdf.fileName || 'Document'}
													</Text>
													<View style={styles.pdfFooter}>
														<View style={[styles.subjectBadge, { backgroundColor: colors.bg }]}>
															<Text style={[styles.subjectText, { color: colors.text }]}>
																{subject}
															</Text>
														</View>
														{isPaid && (
															<View style={styles.priceBadge}>
																<Text style={styles.priceText}>
																	₹{pdfPrice.toFixed(2)}
																</Text>
															</View>
														)}
														{!isPaid && (
															<Text style={styles.freeBadge}>Free</Text>
														)}
														<Ionicons name="document-text-outline" size={24} color={colors.text} />
													</View>
												</View>
											</View>
										</TouchableOpacity>
									);
								})}
							</>
						)}
					</View>
				)}
			</ScrollView>

			{/* Purchase Course Modal */}
			<Modal
				visible={showPurchaseModal}
				transparent={true}
				animationType="fade"
				onRequestClose={() => setShowPurchaseModal(false)}
			>
				<View style={styles.modalOverlay}>
					<View style={styles.modalContent}>
						<View style={styles.modalHeader}>
							<Text style={styles.modalTitle}>Purchase to Unlock</Text>
							<TouchableOpacity
								onPress={() => setShowPurchaseModal(false)}
								style={styles.modalCloseButton}
							>
								<Ionicons name="close" size={24} color="#6B7280" />
							</TouchableOpacity>
						</View>

						{purchaseCourse && (
							<>
								<View style={styles.modalBody}>
									<View style={styles.courseInfoCard}>
										<Ionicons name="lock-closed" size={48} color={PRIMARY_BLUE} />
										<Text style={styles.courseName}>
											{purchaseCourse.chapterName || purchaseCourse.title}
										</Text>
										<Text style={styles.courseSubject}>{purchaseCourse.subject}</Text>
									</View>

									<View style={styles.priceSection}>
										<Text style={styles.priceLabel}>Course Price</Text>
										<Text style={styles.priceAmount}>
											₹{purchaseCourse.price.toFixed(2)}
										</Text>
									</View>

									<View style={styles.featuresList}>
										<View style={styles.featureItem}>
											<Ionicons name="checkmark-circle" size={20} color="#10B981" />
											<Text style={styles.featureText}>Access to all videos</Text>
										</View>
										<View style={styles.featureItem}>
											<Ionicons name="checkmark-circle" size={20} color="#10B981" />
											<Text style={styles.featureText}>Download study materials</Text>
										</View>
										<View style={styles.featureItem}>
											<Ionicons name="checkmark-circle" size={20} color="#10B981" />
											<Text style={styles.featureText}>Lifetime access</Text>
										</View>
									</View>
								</View>

								<View style={styles.modalFooter}>
									<TouchableOpacity
										style={styles.cancelButton}
										onPress={() => setShowPurchaseModal(false)}
									>
										<Text style={styles.cancelButtonText}>Cancel</Text>
									</TouchableOpacity>
									<TouchableOpacity
										style={[
											styles.purchaseButton,
											processingPayment === purchaseCourse.id && styles.purchaseButtonDisabled
										]}
										onPress={() => handlePayment(purchaseCourse)}
										disabled={processingPayment === purchaseCourse.id}
										activeOpacity={0.8}
									>
										{processingPayment === purchaseCourse.id ? (
											<ActivityIndicator size="small" color="#FFFFFF" />
										) : (
											<>
												<Text style={styles.purchaseButtonText}>
													Purchase to Unlock (₹{purchaseCourse.price.toFixed(2)})
												</Text>
												<Ionicons name="card" size={20} color="#FFFFFF" />
											</>
										)}
									</TouchableOpacity>
								</View>
							</>
						)}
					</View>
				</View>
			</Modal>

			{/* Razorpay Payment WebView Modal */}
			{showPaymentWebView && paymentUrl && (
				<Modal
					visible={showPaymentWebView}
					animationType="slide"
					onRequestClose={() => {
						setShowPaymentWebView(false);
						setPaymentUrl(null);
						setCurrentPaymentOrder(null);
						setProcessingPayment(null);
						setPurchaseCourse(null);
					}}
				>
					<View style={styles.webViewContainer}>
						<View style={styles.webViewHeader}>
							<TouchableOpacity
								onPress={() => {
									setShowPaymentWebView(false);
									setPaymentUrl(null);
									setCurrentPaymentOrder(null);
									setProcessingPayment(null);
									setPurchaseCourse(null);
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
									<ModernLoading size="large" color={PRIMARY_BLUE} />
									<Text style={styles.loadingText}>Loading payment gateway...</Text>
								</View>
							)}
						/>
					</View>
				</Modal>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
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
	headerTitleContainer: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
	headerTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#FFFFFF',
		textAlign: 'center',
	},
	headerSpacer: {
		width: 44
	},
	scrollView: {
		flex: 1
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 40
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 80
	},
	loadingText: {
		marginTop: 16,
		fontSize: 16,
		color: '#6B7280'
	},
	emptyState: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 80
	},
	emptyStateText: {
		marginTop: 16,
		fontSize: 16,
		color: '#6B7280'
	},
	contentContainer: {
		gap: 12
	},
	videosContainer: {
		gap: 16
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#4E87FF',
		marginBottom: 8
	},
	sectionTitleWithMargin: {
		marginTop: 24
	},
	videoCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		overflow: 'hidden',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3
	},
	videoInfo: {
		padding: 16,
		gap: 12
	},
	videoTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		lineHeight: 22
	},
	videoFooter: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	subjectBadge: {
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 6,
		backgroundColor: 'rgba(78, 135, 255, 0.1)',
	},
	subjectText: {
		fontSize: 12,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		color: PRIMARY_BLUE,
	},
	// Modal Styles
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
		justifyContent: 'center',
		alignItems: 'center',
		padding: 20,
	},
	modalContent: {
		backgroundColor: '#FFFFFF',
		borderRadius: 24,
		width: '100%',
		maxWidth: 400,
		maxHeight: '80%',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 8 },
		shadowOpacity: 0.25,
		shadowRadius: 16,
		elevation: 12,
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 20,
		borderBottomWidth: 1,
		borderBottomColor: '#F3F4F6',
	},
	modalTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
	},
	modalCloseButton: {
		width: 32,
		height: 32,
		justifyContent: 'center',
		alignItems: 'center',
	},
	modalBody: {
		padding: 20,
	},
	courseInfoCard: {
		alignItems: 'center',
		padding: 24,
		backgroundColor: '#F9FAFB',
		borderRadius: 16,
		marginBottom: 20,
	},
	courseName: {
		fontSize: 18,
		fontWeight: '600',
		color: '#111827',
		marginTop: 12,
		textAlign: 'center',
	},
	courseSubject: {
		fontSize: 14,
		color: '#6B7280',
		marginTop: 4,
	},
	priceSection: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 16,
		backgroundColor: '#F0F7FF',
		borderRadius: 12,
		marginBottom: 20,
	},
	priceLabel: {
		fontSize: 16,
		fontWeight: '500',
		color: '#6B7280',
	},
	priceAmount: {
		fontSize: 24,
		fontWeight: '700',
		color: PRIMARY_BLUE,
	},
	featuresList: {
		gap: 12,
	},
	featureItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	featureText: {
		fontSize: 14,
		color: '#374151',
	},
	modalFooter: {
		flexDirection: 'row',
		gap: 12,
		padding: 20,
		borderTopWidth: 1,
		borderTopColor: '#F3F4F6',
	},
	cancelButton: {
		flex: 1,
		paddingVertical: 14,
		paddingHorizontal: 20,
		borderRadius: 12,
		backgroundColor: '#F3F4F6',
		alignItems: 'center',
		justifyContent: 'center',
	},
	cancelButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#6B7280',
	},
	purchaseButton: {
		flex: 2,
		flexDirection: 'row',
		paddingVertical: 14,
		paddingHorizontal: 20,
		borderRadius: 12,
		backgroundColor: PRIMARY_BLUE,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 6,
	},
	purchaseButtonDisabled: {
		opacity: 0.6,
	},
	purchaseButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	// WebView Styles
	webViewContainer: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	webViewHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		padding: 16,
		paddingTop: 50,
		backgroundColor: '#FFFFFF',
		borderBottomWidth: 1,
		borderBottomColor: '#F3F4F6',
	},
	webViewTitle: {
		fontSize: 18,
		fontWeight: '600',
		color: '#111827',
	},
	closeButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
	},
	webView: {
		flex: 1,
	},

	// PDF Card Styles
	pdfCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		overflow: 'hidden',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		marginBottom: 12
	},
	pdfInfo: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		gap: 16
	},
	pdfIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 24,
		backgroundColor: 'rgba(78, 135, 255, 0.1)',
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.2)'
	},
	pdfDetails: {
		flex: 1
	},
	pdfTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 8
	},
	pdfFooter: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8
	},
	priceBadge: {
		backgroundColor: '#FEF3C7',
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 6
	},
	priceText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#92400E'
	},
	freeBadge: {
		fontSize: 12,
		fontWeight: '600',
		color: '#10B981'
	}
});
