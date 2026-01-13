import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	ActivityIndicator,
	RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getNotifications, markNotificationAsRead, deleteNotification } from '../services/notificationService';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

interface Notification {
	id: string;
	type: 'course' | 'pdf' | 'review' | 'progress' | 'download' | 'general';
	title: string;
	message: string;
	timestamp: string;
	read: boolean;
	actionUrl?: string;
	// PDF-specific data
	pdfUrl?: string;
	pdfName?: string;
	fileName?: string;
	// Course-specific data
	courseId?: string;
	subject?: string;
}

export default function NotificationsScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [loading, setLoading] = useState(false); // Start with false for instant display
	const [refreshing, setRefreshing] = useState(false);
	const [isCheckingContent, setIsCheckingContent] = useState(false);

	useEffect(() => {
		// Load immediately - will show cached notifications instantly
		loadNotifications();
		// Check for new notifications every 2 minutes (in background)
		// This ensures users get notified of new content from admin
		const interval = setInterval(() => {
			if (!isCheckingContent) {
				loadNotifications(false); // Actually check for new content
			}
		}, 120000); // 2 minutes instead of 30 seconds to reduce API calls
		return () => clearInterval(interval);
	}, [isCheckingContent]);

	const loadNotifications = async (skipBackgroundCheck = false) => {
		try {
			// Load notifications from service immediately (fast - from AsyncStorage)
			let allNotifications = await getNotifications();

			// Debug: Log PDF notifications to check if pdfUrl is present
			const pdfNotifications = allNotifications.filter(n => n.type === 'pdf');
			if (pdfNotifications.length > 0) {
				console.log('PDF Notifications found:', pdfNotifications.map(n => ({
					id: n.id,
					title: n.title,
					pdfUrl: n.pdfUrl,
					pdfName: n.pdfName,
				})));
			}

			// Sort by timestamp (newest first)
			allNotifications.sort((a, b) => {
				return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
			});

			// Show notifications immediately without waiting for background checks
			setNotifications(allNotifications);
			setLoading(false);

			// Check for new content in the background (non-blocking)
			if (!skipBackgroundCheck && !isCheckingContent) {
				setIsCheckingContent(true);
				checkForNewContent(allNotifications).then(() => {
					// Reload after checking for updates
					getNotifications().then(updated => {
						updated.sort((a, b) => {
							return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
						});
						setNotifications(updated);
					});
				}).catch(error => {
					console.error('Error in background check:', error);
				}).finally(() => {
					setIsCheckingContent(false);
				});
			}
		} catch (error) {
			console.error('Error loading notifications:', error);
			setLoading(false);
		} finally {
			setRefreshing(false);
		}
	};

	const checkForNewContent = async (existingNotifications: Notification[]) => {
		try {
			const { createNotification } = await import('../services/notificationService');
			const lastCheckKey = '@last_notification_check';
			const lastCheck = await AsyncStorage.getItem(lastCheckKey);
			const now = new Date().toISOString();

			// Get user's standard
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) return;

			const user = JSON.parse(authUser);
			const userStandard = user.standard || '';

			// Check for new courses and PDFs in parallel
			const [coursesCheck, pdfsCheck] = await Promise.all([
				checkNewCourses(userStandard, lastCheck),
				checkNewPDFs(userStandard, lastCheck),
			]);

			// Create all notifications in parallel
			const allNewNotifications = [...coursesCheck, ...pdfsCheck];
			await Promise.all(allNewNotifications.map(notif => createNotification(notif)));

			// Check for monthly progress report (first of month)
			const progressCheck = checkMonthlyProgressReport();
			if (progressCheck) {
				const exists = existingNotifications.some(n => 
					n.type === 'progress' && 
					new Date(n.timestamp).toDateString() === new Date().toDateString()
				);
				if (!exists) {
					await createNotification(progressCheck);
				}
			}

			await AsyncStorage.setItem(lastCheckKey, now);
		} catch (error) {
			console.error('Error checking for new content:', error);
		}
	};

	const checkNewCourses = async (standard: string, lastCheck: string | null): Promise<Omit<Notification, 'id' | 'timestamp' | 'read'>[]> => {
		const notifications: Omit<Notification, 'id' | 'timestamp' | 'read'>[] = [];
		try {
			const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
			const apiUrls = SUBJECTS.map(subject => {
				switch (subject) {
					case 'Physics':
						return { subject, apiUrl: process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '' };
					case 'Chemistry':
						return { subject, apiUrl: process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '' };
					case 'Mathematics':
						return { subject, apiUrl: process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '' };
					default:
						return { subject, apiUrl: '' };
				}
			});

			// Make all API calls in parallel
			const promises = apiUrls
				.filter(({ apiUrl }) => apiUrl)
				.map(async ({ subject, apiUrl }) => {
					try {
						const response = await fetch(apiUrl, {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({ action: 'listCourses', standard }),
						});
						const data = await response.json();
						if (data.success && data.courses) {
							const newCourses = data.courses.filter((course: any) => {
								if (!lastCheck) return true;
								const courseTimestamp = course.createdAt || course.updatedAt;
								if (!courseTimestamp) return false; // Skip if no timestamp
								const courseDate = new Date(courseTimestamp);
								const lastCheckDate = new Date(lastCheck);
								// Check if course is newer than last check (with 1 second buffer for timing issues)
								return courseDate.getTime() > (lastCheckDate.getTime() - 1000);
							});

							if (newCourses.length > 0) {
								return {
									type: 'course',
									title: `New ${subject} Courses Available`,
									message: `${newCourses.length} new ${subject.toLowerCase()} course(s) have been added`,
									actionUrl: 'CourseList',
								} as Omit<Notification, 'id' | 'timestamp' | 'read'>;
							}
						}
					} catch (error) {
						console.error(`Error checking ${subject} courses:`, error);
					}
					return null;
				});

			const results = await Promise.all(promises);
			results.forEach(result => {
				if (result) notifications.push(result);
			});
		} catch (error) {
			console.error('Error checking new courses:', error);
		}
		return notifications;
	};

	const checkNewPDFs = async (standard: string, lastCheck: string | null): Promise<Omit<Notification, 'id' | 'timestamp' | 'read'>[]> => {
		const notifications: Omit<Notification, 'id' | 'timestamp' | 'read'>[] = [];
		try {
			const apiUrl = process.env.EXPO_PUBLIC_PDFS_API_URL;
			if (!apiUrl) return notifications;

			const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
			
			// Make all API calls in parallel
			const promises = SUBJECTS.map(async (subject) => {
				try {
					const response = await fetch(apiUrl, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ action: 'listPDFs', subject, standard }),
					});
					const data = await response.json();
					if (data.success && data.pdfs) {
						const newPDFs = data.pdfs.filter((pdf: any) => {
							if (!lastCheck) return true;
							const pdfTimestamp = pdf.createdAt || pdf.updatedAt;
							if (!pdfTimestamp) return false; // Skip if no timestamp
							const pdfDate = new Date(pdfTimestamp);
							const lastCheckDate = new Date(lastCheck);
							// Check if PDF is newer than last check (with 1 second buffer for timing issues)
							return pdfDate.getTime() > (lastCheckDate.getTime() - 1000);
						});

						if (newPDFs.length > 0) {
							// Create individual notifications for each PDF
							return newPDFs.map((pdf: any) => ({
								type: 'pdf' as const,
								title: `New ${subject} PDF Available`,
								message: `${pdf.pdfName || pdf.fileName || 'PDF'} has been uploaded`,
								actionUrl: 'PDFViewer',
								pdfUrl: pdf.pdfUrl,
								pdfName: pdf.pdfName || pdf.fileName,
								fileName: pdf.fileName || pdf.pdfName,
							}));
						}
					}
				} catch (error) {
					console.error(`Error checking ${subject} PDFs:`, error);
				}
				return null;
			});

			const results = await Promise.all(promises);
			results.forEach(result => {
				if (result) {
					// Handle both single notification and array of notifications
					if (Array.isArray(result)) {
						notifications.push(...result);
					} else {
						notifications.push(result);
					}
				}
			});
		} catch (error) {
			console.error('Error checking new PDFs:', error);
		}
		return notifications;
	};

	const checkMonthlyProgressReport = (): Omit<Notification, 'id' | 'timestamp' | 'read'> | null => {
		const now = new Date();
		const isFirstOfMonth = now.getDate() === 1;
		const hour = now.getHours();
		
		// Show progress report notification on 1st of month at 9 AM
		if (isFirstOfMonth && hour >= 9 && hour < 10) {
			return {
				type: 'progress',
				title: 'Monthly Progress Report Available',
				message: 'Your monthly learning progress report is ready. Check your achievements!',
				actionUrl: 'ProgressReport',
			};
		}
		return null;
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadNotifications();
	};

	const markAsRead = async (notificationId: string) => {
		await markNotificationAsRead(notificationId);
		const updated = await getNotifications();
		setNotifications(updated.sort((a, b) => 
			new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
		));
	};

	const markAllAsRead = async () => {
		const updated = notifications.map(n => ({ ...n, read: true }));
		setNotifications(updated);
		await AsyncStorage.setItem('@notifications', JSON.stringify(updated));
		// Update notification count in HomeScreen by triggering a refresh
		// This will be handled by the HomeScreen's interval check
	};

	const handleDeleteNotification = async (notificationId: string) => {
		await deleteNotification(notificationId);
		const updated = await getNotifications();
		setNotifications(updated.sort((a, b) => 
			new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
		));
	};

	const handleNotificationPress = (notification: Notification) => {
		markAsRead(notification.id);
		
		console.log('Notification pressed:', {
			type: notification.type,
			pdfUrl: notification.pdfUrl,
			pdfName: notification.pdfName,
			actionUrl: notification.actionUrl,
		});
		
		try {
			// Handle PDF notifications - open specific PDF
			if (notification.type === 'pdf') {
				if (notification.pdfUrl) {
					console.log('Navigating to PDF:', notification.pdfUrl);
					// Get the root navigator (Tab Navigator)
					const rootNavigator = (navigation as any).getParent()?.getParent() || (navigation as any).getParent();
					
					if (rootNavigator) {
						console.log('Using root navigator to navigate to Notes tab');
						try {
							rootNavigator.navigate('Notes', {
								screen: 'PDFViewer',
								params: {
									pdfUrl: notification.pdfUrl,
									pdfName: notification.pdfName || 'PDF Document',
									fileName: notification.fileName || notification.pdfName || 'document.pdf',
								},
							});
						} catch (navError) {
							console.error('Navigation error with root navigator:', navError);
							// Try alternative navigation method
							(navigation as any).dispatch(
								CommonActions.navigate({
									name: 'Notes',
									params: {
										screen: 'PDFViewer',
										params: {
											pdfUrl: notification.pdfUrl,
											pdfName: notification.pdfName || 'PDF Document',
											fileName: notification.fileName || notification.pdfName || 'document.pdf',
										},
									},
								})
							);
						}
					} else {
						console.log('Root navigator not found, trying direct navigation');
						// Try navigating directly using CommonActions
						(navigation as any).dispatch(
							CommonActions.navigate({
								name: 'Notes',
								params: {
									screen: 'PDFViewer',
									params: {
										pdfUrl: notification.pdfUrl,
										pdfName: notification.pdfName || 'PDF Document',
										fileName: notification.fileName || notification.pdfName || 'document.pdf',
									},
								},
							})
						);
					}
				} else {
					console.log('PDF notification but no pdfUrl, navigating to Notes list');
					// Fallback: navigate to Notes list if no PDF URL
					const rootNavigator = (navigation as any).getParent()?.getParent() || (navigation as any).getParent();
					if (rootNavigator) {
						rootNavigator.navigate('Notes', { screen: 'NotesList' });
					} else {
						(navigation as any).navigate('Notes' as never);
					}
				}
			}
			// Handle course notifications - navigate to course list
			else if (notification.type === 'course' && notification.actionUrl) {
				(navigation as any).navigate('Course', { screen: notification.actionUrl });
			}
			// Handle progress notifications
			else if (notification.type === 'progress' && notification.actionUrl) {
				(navigation as any).navigate('Course', { screen: notification.actionUrl });
			}
			// Handle other notifications with actionUrl
			else if (notification.actionUrl) {
				(navigation as any).navigate('Course', { screen: notification.actionUrl });
			}
		} catch (error) {
			console.error('Error navigating from notification:', error);
			// Fallback: just navigate to the actionUrl screen or Notes
			if (notification.type === 'pdf') {
				const rootNavigator = (navigation as any).getParent()?.getParent() || (navigation as any).getParent();
				if (rootNavigator) {
					rootNavigator.navigate('Notes', { screen: 'NotesList' });
				}
			} else if (notification.actionUrl) {
				(navigation as any).navigate('Course', { screen: notification.actionUrl });
			}
		}
	};

	const formatDate = (dateString: string) => {
		try {
			const date = new Date(dateString);
			const now = new Date();
			const diffMs = now.getTime() - date.getTime();
			const diffMins = Math.floor(diffMs / 60000);
			const diffHours = Math.floor(diffMs / 3600000);
			const diffDays = Math.floor(diffMs / 86400000);

			if (diffMins < 1) return 'Just now';
			if (diffMins < 60) return `${diffMins}m ago`;
			if (diffHours < 24) return `${diffHours}h ago`;
			if (diffDays < 7) return `${diffDays}d ago`;
			return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
		} catch {
			return 'Unknown';
		}
	};

	const getNotificationIcon = (type: string) => {
		switch (type) {
			case 'course':
				return 'book';
			case 'pdf':
				return 'document-text';
			case 'review':
				return 'star';
			case 'progress':
				return 'bar-chart';
			case 'download':
				return 'download';
			default:
				return 'notifications';
		}
	};

	const unreadCount = notifications.filter(n => !n.read).length;

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.topHeader, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
					activeOpacity={0.7}
				>
					<Ionicons name="arrow-back" size={24} color={WHITE} />
				</TouchableOpacity>
				<Text style={styles.topHeaderTitle}>Notifications</Text>
				{unreadCount > 0 ? (
					<TouchableOpacity
						style={styles.markAllButton}
						onPress={markAllAsRead}
						activeOpacity={0.7}
					>
						<Text style={styles.markAllText}>Mark all read</Text>
					</TouchableOpacity>
				) : (
					<View style={styles.headerSpacer} />
				)}
			</View>

			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading notifications...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={
						<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
					}
				>
					{notifications.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="notifications-off-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No notifications</Text>
							<Text style={styles.emptySubtext}>
								You'll be notified about new courses, PDFs, and updates
							</Text>
						</View>
					) : (
						<View style={styles.notificationsList}>
							{notifications.map((notification) => (
								<TouchableOpacity
									key={notification.id}
									style={[
										styles.notificationItem,
										!notification.read && styles.unreadNotification,
									]}
									onPress={() => handleNotificationPress(notification)}
									activeOpacity={0.7}
								>
									<View style={styles.notificationIconContainer}>
										<Ionicons
											name={getNotificationIcon(notification.type) as any}
											size={24}
											color={PRIMARY_BLUE}
										/>
									</View>
									<View style={styles.notificationContent}>
										<View style={styles.notificationHeader}>
											<Text style={styles.notificationTitle} numberOfLines={1}>
												{notification.title}
											</Text>
											{!notification.read && (
												<View style={styles.unreadDot} />
											)}
										</View>
										<Text style={styles.notificationMessage} numberOfLines={2}>
											{notification.message}
										</Text>
										<Text style={styles.notificationTime}>
											{formatDate(notification.timestamp)}
										</Text>
									</View>
									<TouchableOpacity
										style={styles.deleteButton}
										onPress={(e) => {
											e.stopPropagation();
											handleDeleteNotification(notification.id);
										}}
										hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
									>
										<Ionicons name="close-circle" size={20} color={TEXT_SECONDARY} />
									</TouchableOpacity>
								</TouchableOpacity>
							))}
						</View>
					)}
				</ScrollView>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT_BLUE,
	},
	topHeader: {
		flexDirection: 'row',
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
	backButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	topHeaderTitle: {
		flex: 1,
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
	},
	headerSpacer: {
		width: 44,
	},
	markAllButton: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		minWidth: 80,
		alignItems: 'flex-end',
	},
	markAllText: {
		fontSize: 14,
		fontWeight: '600',
		color: WHITE,
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
	},
	loadingText: {
		marginTop: 12,
		fontSize: 14,
		color: TEXT_SECONDARY,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
	},
	emptyContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 80,
	},
	emptyText: {
		fontSize: 18,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginTop: 16,
	},
	emptySubtext: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginTop: 8,
		textAlign: 'center',
	},
	notificationsList: {
		gap: 12,
	},
	notificationItem: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	unreadNotification: {
		backgroundColor: 'rgba(78, 135, 255, 0.05)',
		borderColor: PRIMARY_BLUE,
		borderWidth: 1.5,
	},
	notificationIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 12,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
		backgroundColor: 'rgba(78, 135, 255, 0.1)',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.2)',
	},
	notificationContent: {
		flex: 1,
		marginRight: 8,
	},
	notificationHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 4,
	},
	notificationTitle: {
		flex: 1,
		fontSize: 15,
		fontWeight: '700',
		color: TEXT_PRIMARY,
	},
	notificationMessage: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		marginBottom: 6,
		lineHeight: 18,
	},
	notificationTime: {
		fontSize: 11,
		color: TEXT_SECONDARY,
	},
	unreadDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: PRIMARY_BLUE,
		marginLeft: 8,
	},
	deleteButton: {
		padding: 4,
		justifyContent: 'center',
		alignItems: 'center',
	},
});
