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
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUserPayments } from '../services/paymentService';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

interface Purchase {
	paymentId: string;
	courseId: string;
	amount: number;
	status: string;
	createdAt: string;
	paymentMethod: string;
}

export default function PurchasesScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [purchases, setPurchases] = useState<Purchase[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [hasFreeAccess, setHasFreeAccess] = useState(false);

	useEffect(() => {
		loadPurchases();
	}, []);

	const loadPurchases = async () => {
		try {
			setLoading(true);
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				setPurchases([]);
				return;
			}

			const user = JSON.parse(authUser);
			const studentId = user.studentId || user.email;
			const freeAccess = user.hasFreeAccess === true;
			setHasFreeAccess(freeAccess);

			if (freeAccess) {
				// User has free access (entered code), no need to load purchases
				setPurchases([]);
				return;
			}

			if (studentId) {
				const payments = await getUserPayments(studentId);
				const successfulPayments = payments
					.filter((p: any) => p.status === 'success')
					.map((p: any) => ({
						paymentId: p.paymentId || '',
						courseId: p.courseId || '',
						amount: p.amount || 0,
						status: p.status || '',
						createdAt: p.createdAt || '',
						paymentMethod: p.paymentMethod || 'razorpay',
					}))
					.sort((a, b) => {
						return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
					});
				setPurchases(successfulPayments);
			}
		} catch (error) {
			console.error('Error loading purchases:', error);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadPurchases();
	};

	const formatDate = (dateString: string) => {
		try {
			const date = new Date(dateString);
			return date.toLocaleDateString('en-IN', {
				day: 'numeric',
				month: 'short',
				year: 'numeric',
				hour: '2-digit',
				minute: '2-digit',
			});
		} catch {
			return dateString;
		}
	};

	const parseCourseId = (courseId: string) => {
		const parts = courseId.split('-');
		if (parts.length >= 3) {
			return {
				subject: parts[0],
				chapter: parts.slice(1, -1).join(' '),
				concept: parts[parts.length - 1],
			};
		}
		return {
			subject: 'Unknown',
			chapter: courseId,
			concept: '',
		};
	};

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
				>
					<Ionicons name="arrow-back" size={24} color={WHITE} />
				</TouchableOpacity>
				<Text style={styles.headerTitle}>Purchases</Text>
				<View style={styles.placeholder} />
			</View>

			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading purchases...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={
						<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
					}
				>
					{hasFreeAccess ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="checkmark-circle" size={64} color="#10B981" />
							<Text style={styles.emptyText}>Already have paid plan</Text>
							<Text style={styles.emptySubtext}>
								You have free access to all courses through your registration code
							</Text>
						</View>
					) : purchases.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="card-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No purchases yet</Text>
							<Text style={styles.emptySubtext}>
								Explore courses and make your first purchase
							</Text>
							<TouchableOpacity
								style={styles.exploreButton}
								onPress={() => {
									(navigation as any).navigate('Course', { screen: 'CourseList' });
								}}
								activeOpacity={0.7}
							>
								<Text style={styles.exploreButtonText}>Explore Courses</Text>
							</TouchableOpacity>
						</View>
					) : (
						<View style={styles.purchasesList}>
							{purchases.map((purchase) => {
								const courseInfo = parseCourseId(purchase.courseId);
								return (
									<View key={purchase.paymentId} style={styles.purchaseItem}>
										<View style={styles.purchaseIconContainer}>
											<Ionicons name="checkmark-circle" size={24} color="#10B981" />
										</View>
										<View style={styles.purchaseInfo}>
											<Text style={styles.purchaseTitle} numberOfLines={2}>
												{courseInfo.chapter}
											</Text>
											<Text style={styles.purchaseSubtitle}>
												{courseInfo.subject} {courseInfo.concept && `• ${courseInfo.concept}`}
											</Text>
											<Text style={styles.purchaseMeta}>
												{formatDate(purchase.createdAt)}
											</Text>
										</View>
										<View style={styles.purchaseAmount}>
											<Text style={styles.amountText}>₹{purchase.amount.toFixed(2)}</Text>
										</View>
									</View>
								);
							})}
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
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingBottom: 16,
		backgroundColor: PRIMARY_BLUE,
		borderBottomLeftRadius: 24,
		borderBottomRightRadius: 24,
	},
	backButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerTitle: {
		flex: 1,
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
	},
	placeholder: {
		width: 40,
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
	purchasesList: {
		gap: 12,
	},
	purchaseItem: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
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
	purchaseIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 12,
		backgroundColor: 'rgba(16, 185, 129, 0.1)',
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	purchaseInfo: {
		flex: 1,
	},
	purchaseTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	purchaseSubtitle: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		marginBottom: 4,
	},
	purchaseMeta: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	purchaseAmount: {
		alignItems: 'flex-end',
	},
	amountText: {
		fontSize: 18,
		fontWeight: '700',
		color: '#10B981',
	},
	exploreButton: {
		marginTop: 20,
		backgroundColor: PRIMARY_BLUE,
		paddingHorizontal: 24,
		paddingVertical: 12,
		borderRadius: 12,
	},
	exploreButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: WHITE,
	},
});
