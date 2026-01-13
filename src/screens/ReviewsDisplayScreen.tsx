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
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';
const BG_LIGHT_BLUE = '#F0F7FF';

interface Review {
	id: string;
	studentId: string;
	studentName: string;
	rating: number;
	reviewText: string;
	createdAt: string;
}

export default function ReviewsDisplayScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [reviews, setReviews] = useState<Review[]>([]);
	const [notificationCount, setNotificationCount] = useState(0);

	useFocusEffect(
		React.useCallback(() => {
			loadReviews();
			loadNotificationCount();
		}, [])
	);

	const loadNotificationCount = async () => {
		try {
			const { getUnreadCount } = await import('../services/notificationService');
			const count = await getUnreadCount();
			setNotificationCount(count);
		} catch (error) {
			console.error('Error loading notification count:', error);
		}
	};

	const loadReviews = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_reviews';
			
			// Load cached reviews immediately
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedData = JSON.parse(cached);
					setReviews(cachedData.reviews || []);
					setLoading(false);
				} else {
					setLoading(true);
				}
			} catch (error) {
				setLoading(true);
			}

			// Fetch fresh data in background
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
						if (!apiUrl) {
							setLoading(false);
							return;
						}

						const response = await fetch(apiUrl, {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({ action: 'getReviews' }),
						});

						const data = await response.json();
						if (data.success && data.reviews) {
							const cacheData = {
								reviews: data.reviews,
							};
							await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
							
							setReviews(data.reviews);
						}
					} catch (error) {
						console.error('Error loading reviews:', error);
					} finally {
						setLoading(false);
						setRefreshing(false);
					}
				})();
			} else {
				setLoading(false);
				setRefreshing(false);
			}
		} catch (error) {
			console.error('Error loading reviews:', error);
			setLoading(false);
			setRefreshing(false);
		}
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadReviews();
	};

	const renderStars = (rating: number) => {
		return (
			<View style={styles.starsContainer}>
				{[1, 2, 3, 4, 5].map((star) => (
					<Ionicons
						key={star}
						name={star <= rating ? 'star' : 'star-outline'}
						size={16}
						color={star <= rating ? '#FBBF24' : '#D1D5DB'}
					/>
				))}
			</View>
		);
	};

	const formatReviewText = (text: string, maxLength: number = 100) => {
		if (!text) return '';
		if (text.length <= maxLength) return text;
		
		const startLength = Math.floor(maxLength * 0.4); // 40% at start
		const endLength = Math.floor(maxLength * 0.4); // 40% at end
		const start = text.substring(0, startLength);
		const end = text.substring(text.length - endLength);
		
		return `${start}...${end}`;
	};

	return (
		<View style={[styles.container, { paddingTop: insets.top }]}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
					<View style={styles.backButtonContainer}>
						<Ionicons name="arrow-back" size={24} color={WHITE} />
					</View>
				</TouchableOpacity>
				<View style={styles.headerTitleContainer}>
					<Text style={styles.title}>Reviews</Text>
				</View>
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

			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading reviews...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
				>
					{reviews.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="star-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No reviews yet</Text>
							<Text style={styles.emptyHintText}>
								Submit a review from the left menu to get started
							</Text>
						</View>
					) : (
						reviews.map((review) => (
							<View key={review.id} style={styles.reviewCard}>
								<View style={styles.reviewHeader}>
									<View style={styles.avatarPlaceholder}>
										<Ionicons name="person" size={24} color={TEXT_SECONDARY} />
									</View>
									<View style={styles.reviewInfo}>
										<Text style={styles.studentName}>{review.studentName}</Text>
										{renderStars(review.rating)}
									</View>
								</View>
								<Text style={styles.reviewText}>{formatReviewText(review.reviewText)}</Text>
							</View>
						))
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
	header: {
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
	title: {
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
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
	addButton: {
		padding: 4,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 16,
		paddingBottom: 32,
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
	emptyContainer: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 60,
	},
	emptyText: {
		fontSize: 18,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginTop: 16,
		marginBottom: 24,
	},
	reviewCard: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 16,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	reviewHeader: {
		flexDirection: 'row',
		marginBottom: 12,
	},
	avatarPlaceholder: {
		width: 50,
		height: 50,
		borderRadius: 25,
		backgroundColor: BG_LIGHT,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	reviewInfo: {
		flex: 1,
	},
	studentName: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	starsContainer: {
		flexDirection: 'row',
		gap: 2,
		marginTop: 4,
	},
	reviewText: {
		fontSize: 14,
		color: TEXT_PRIMARY,
		lineHeight: 20,
		marginBottom: 12,
	},
	reviewDate: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	emptyHintText: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginTop: 8,
		textAlign: 'center',
	},
});
