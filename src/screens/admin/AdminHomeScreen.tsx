import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	ActivityIndicator,
	RefreshControl,
	TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';

interface Analytics {
	totalUsers: number;
	totalPurchased: number;
	totalCourses: number;
	totalVideos: number;
	totalPDFs: number;
	totalRevenue?: number; // Net revenue after 2% deduction
	usersByStandard: Record<string, number>;
}

type Props = {
	onLogout?: () => void;
};

export default function AdminHomeScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const [menuVisible, setMenuVisible] = useState(false);
	const [loading, setLoading] = useState(false); // Start with false for instant display
	const [refreshing, setRefreshing] = useState(false);
	const [analytics, setAnalytics] = useState<Analytics>({
		totalUsers: 0,
		totalPurchased: 0,
		totalCourses: 0,
		totalVideos: 0,
		totalPDFs: 0,
		totalRevenue: 0,
		usersByStandard: {},
	});
	const [selectedStandard, setSelectedStandard] = useState<string | null>(null);

	useEffect(() => {
		loadAnalytics();
	}, []);

	const loadAnalytics = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_admin_analytics';

			// Load cached analytics immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedAnalytics = JSON.parse(cached);
					// Show cached data instantly - no loading spinner
					setAnalytics(cachedAnalytics);
					setLoading(false);
				} else {
					// Only show loading if no cache exists
					setLoading(true);
				}
			} catch (error) {
				// Only show loading if cache read fails
				setLoading(true);
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
						if (!apiUrl) {
							console.error('API URL not configured');
							return;
						}

						// Fetch analytics
						const response = await fetch(apiUrl, {
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								action: 'getAnalytics',
							}),
						});

						const data = await response.json();
						if (data.success) {
							// Cache the fresh data
							await AsyncStorage.setItem(cacheKey, JSON.stringify(data.analytics));
							// Update UI with fresh data (silently updates in background)
							setAnalytics(data.analytics);
						}
					} catch (error) {
						console.error('Error loading analytics:', error);
					} finally {
						setLoading(false);
						setRefreshing(false);
					}
				})();
			} else {
				// If skipping background refresh, ensure loading is false
				setLoading(false);
				setRefreshing(false);
			}
		} catch (error) {
			console.error('Error loading analytics:', error);
			setLoading(false);
			setRefreshing(false);
		}
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadAnalytics();
	};

	const StatCard = ({
		icon,
		label,
		value,
		color,
		onPress,
	}: {
		icon: string;
		label: string;
		value: number | string;
		color: string;
		onPress?: () => void;
	}) => {
		const CardComponent = onPress ? TouchableOpacity : View;
		return (
			<CardComponent style={styles.statCard} onPress={onPress} activeOpacity={0.7}>
				<View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
					<Ionicons name={icon as any} size={24} color={color} />
				</View>
				<Text style={styles.statValue}>{value}</Text>
				<Text style={styles.statLabel}>{label}</Text>
				{onPress && (
					<View style={styles.viewMoreBadge}>
						<Text style={styles.viewMoreText}>View All</Text>
						<Ionicons name="chevron-forward" size={14} color="#4E87FF" />
					</View>
				)}
			</CardComponent>
		);
	};

	return (
		<View style={styles.container}>
			<AdminHeader
				title="Admin Dashboard"
				subtitle="Analytics & Overview"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={onLogout} />
			
			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color="#4E87FF" />
					<Text style={styles.loadingText}>Loading analytics...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={
						<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
					}
				>
					{/* Stats Grid */}
					<View style={styles.statsGrid}>
						<StatCard
							icon="people-outline"
							label="Total Users"
							value={analytics.totalUsers}
							color="#4E87FF"
							onPress={() => (navigation as any).navigate('AdminUsersDetail')}
						/>
						<StatCard
							icon="cart-outline"
							label="Purchased"
							value={analytics.totalPurchased}
							color="#4E87FF"
							onPress={() => (navigation as any).navigate('AdminPurchasesDetail')}
						/>
						<StatCard
							icon="book-outline"
							label="Total Courses"
							value={analytics.totalCourses}
							color="#4E87FF"
						/>
						<StatCard
							icon="videocam-outline"
							label="Total Videos"
							value={analytics.totalVideos}
							color="#4E87FF"
						/>
						<StatCard
							icon="document-text-outline"
							label="Total PDFs"
							value={analytics.totalPDFs}
							color="#4E87FF"
						/>
						<StatCard
							icon="cash-outline"
							label="Net Revenue"
							value={`₹${(analytics.totalRevenue || 0).toLocaleString()}`}
							color="#10B981"
						/>
					</View>

					{/* Users by Standard Chart */}
					<View style={styles.sectionCard}>
						<Text style={styles.sectionTitle}>Users by Standard</Text>
						<Text style={styles.sectionSubtitle}>Tap on a bar to filter users</Text>
						<View style={styles.chartContainer}>
							{Object.entries(analytics.usersByStandard).length > 0 ? (
								<View style={styles.barChart}>
									{Object.entries(analytics.usersByStandard).map(([standard, count]) => {
										const maxCount = Math.max(...Object.values(analytics.usersByStandard));
										const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
										const isSelected = selectedStandard === standard;
										return (
											<TouchableOpacity
												key={standard}
												style={styles.barChartItem}
												onPress={() => {
													if (selectedStandard === standard) {
														setSelectedStandard(null);
													} else {
														setSelectedStandard(standard);
														(navigation as any).navigate('AdminUsersDetail', { standard });
													}
												}}
												activeOpacity={0.7}
											>
												<View style={styles.barChartBarContainer}>
													<View
														style={[
															styles.barChartBar,
															{ height: `${percentage}%` },
															isSelected && styles.barChartBarSelected,
														]}
													/>
												</View>
												<Text style={[styles.barChartLabel, isSelected && styles.barChartLabelSelected]}>
													Std {standard}
												</Text>
												<Text style={[styles.barChartValue, isSelected && styles.barChartValueSelected]}>
													{count}
												</Text>
											</TouchableOpacity>
										);
									})}
								</View>
							) : (
								<Text style={styles.emptyText}>No users by standard data available</Text>
							)}
						</View>
					</View>

					{/* Users by Standard List */}
					<View style={styles.sectionCard}>
						<Text style={styles.sectionTitle}>Standard Distribution</Text>
						<View style={styles.standardList}>
							{Object.entries(analytics.usersByStandard).map(([standard, count]) => (
								<View key={standard} style={styles.standardItem}>
									<Text style={styles.standardLabel}>Standard {standard}</Text>
									<Text style={styles.standardValue}>{count}</Text>
								</View>
							))}
							{Object.keys(analytics.usersByStandard).length === 0 && (
								<Text style={styles.emptyText}>No users by standard data available</Text>
							)}
						</View>
					</View>
				</ScrollView>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF',
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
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
		color: '#6B7280',
	},
	statsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 16,
		marginBottom: 24,
		justifyContent: 'space-between',
	},
	statCard: {
		width: '47%',
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		marginBottom: 16,
		position: 'relative',
	},
	viewMoreBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 8,
		paddingHorizontal: 8,
		paddingVertical: 4,
		backgroundColor: '#F0F7FF',
		borderRadius: 12,
	},
	viewMoreText: {
		fontSize: 11,
		fontWeight: '600',
		color: '#4E87FF',
		marginRight: 4,
	},
	statIconContainer: {
		width: 56,
		height: 56,
		borderRadius: 28,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 12,
	},
	statValue: {
		fontSize: 28,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4,
	},
	statLabel: {
		fontSize: 13,
		color: '#6B7280',
		fontWeight: '500',
		textAlign: 'center',
	},
	sectionCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 12,
	},
	sectionSubtitle: {
		fontSize: 12,
		color: '#6B7280',
		marginBottom: 32,
	},
	standardList: {
		gap: 12,
	},
	standardItem: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingVertical: 12,
		paddingHorizontal: 16,
		backgroundColor: '#F9FAFB',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	standardLabel: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
	},
	standardValue: {
		fontSize: 18,
		fontWeight: '700',
		color: '#4E87FF',
	},
	emptyText: {
		textAlign: 'center',
		color: '#6B7280',
		fontSize: 14,
		padding: 20,
	},
	chartContainer: {
		marginTop: 0,
	},
	barChart: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		justifyContent: 'space-around',
		height: 240,
		paddingHorizontal: 12,
		paddingTop: 20,
		paddingBottom: 20,
	},
	barChartItem: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'flex-end',
		marginHorizontal: 6,
		paddingBottom: 12,
	},
	barChartBarContainer: {
		width: '100%',
		height: 170,
		justifyContent: 'flex-end',
		alignItems: 'center',
		marginBottom: 16,
	},
	barChartBar: {
		width: '80%',
		backgroundColor: '#4E87FF',
		borderRadius: 8,
		minHeight: 8,
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.3,
		shadowRadius: 4,
		elevation: 3,
	},
	barChartBarSelected: {
		backgroundColor: '#2563EB',
		shadowOpacity: 0.5,
		transform: [{ scaleX: 1.1 }],
	},
	barChartLabelSelected: {
		color: '#2563EB',
		fontWeight: '700',
	},
	barChartValueSelected: {
		color: '#2563EB',
		fontSize: 16,
	},
	barChartLabel: {
		fontSize: 12,
		fontWeight: '600',
		color: '#6B7280',
		marginTop: 12,
		marginBottom: 6,
	},
	barChartValue: {
		fontSize: 14,
		fontWeight: '700',
		color: '#4E87FF',
		marginTop: 0,
	},
});
