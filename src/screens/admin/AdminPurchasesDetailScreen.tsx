import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	ActivityIndicator,
	RefreshControl,
	TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';
const BG_LIGHT_BLUE = '#F0F7FF';

interface Purchase {
	orderId: string;
	studentId: string;
	studentName: string;
	email: string;
	courseId: string;
	courseName: string;
	amount: number;
	netAmount?: number; // Net amount after 2% deduction
	transactionFee?: number; // Transaction fee (2%)
	status: string;
	paymentDate: string;
	subject?: string;
}

type Props = {
	onBack: () => void;
};

export default function AdminPurchasesDetailScreen({ onBack }: Props) {
	const insets = useSafeAreaInsets();
	const navigation = useNavigation();
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [purchases, setPurchases] = useState<Purchase[]>([]);
	const [searchQuery, setSearchQuery] = useState('');
	const [filterStatus, setFilterStatus] = useState<string | null>(null);

	useEffect(() => {
		loadPurchases();
	}, []);

	const loadPurchases = async () => {
		try {
			setLoading(true);
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				console.error('API URL not configured');
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					action: 'getAllPurchases',
				}),
			});

			const data = await response.json();
			if (data.success && data.purchases) {
				setPurchases(data.purchases);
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

	const filteredPurchases = purchases.filter((purchase) => {
		// Only show successful payments (exclude pending and failed)
		const isSuccessful = purchase.status === 'success' || 
		                     purchase.status === 'completed' || 
		                     purchase.status === 'paid';
		if (!isSuccessful) {
			return false;
		}
		
		const matchesSearch =
			purchase.studentName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
			purchase.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
			purchase.courseName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
			purchase.orderId?.toLowerCase().includes(searchQuery.toLowerCase());
		const matchesStatus = !filterStatus || purchase.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	// Calculate total revenue: only successful payments, after 2% deduction
	const totalRevenue = filteredPurchases.reduce((sum, p) => {
		// Use netAmount if available (after 2% deduction), otherwise calculate it
		if (p.netAmount !== undefined) {
			return sum + p.netAmount;
		}
		// Fallback: calculate net amount (2% deduction)
		return sum + ((p.amount || 0) * 0.98);
	}, 0);
	
	// Calculate total transaction fees
	const totalFees = filteredPurchases.reduce((sum, p) => {
		if (p.transactionFee !== undefined) {
			return sum + p.transactionFee;
		}
		// Fallback: calculate 2% fee
		return sum + ((p.amount || 0) * 0.02);
	}, 0);
	
	// Only show successful statuses in filter (exclude pending and failed)
	const statuses = Array.from(
		new Set(
			purchases
				.filter((p) => {
					const status = p.status?.toLowerCase();
					return status === 'success' || status === 'completed' || status === 'paid';
				})
				.map((p) => p.status)
				.filter(Boolean)
		)
	);

	return (
		<View style={[styles.container, { paddingTop: insets.top }]}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={onBack} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color={TEXT_PRIMARY} />
				</TouchableOpacity>
				<Text style={styles.title}>All Purchases</Text>
				<View style={{ width: 40 }} />
			</View>

			{/* Search and Filter */}
			<View style={styles.searchContainer}>
				<View style={styles.searchBox}>
					<Ionicons name="search-outline" size={20} color={TEXT_SECONDARY} />
					<TextInput
						style={styles.searchInput}
						placeholder="Search by name, email, course, or order ID..."
						value={searchQuery}
						onChangeText={setSearchQuery}
						placeholderTextColor={TEXT_SECONDARY}
					/>
					{searchQuery.length > 0 && (
						<TouchableOpacity onPress={() => setSearchQuery('')}>
							<Ionicons name="close-circle" size={20} color={TEXT_SECONDARY} />
						</TouchableOpacity>
					)}
				</View>
				{statuses.length > 0 && (
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						style={styles.filterContainer}
						contentContainerStyle={styles.filterContent}
					>
						<TouchableOpacity
							style={[styles.filterChip, !filterStatus && styles.filterChipActive]}
							onPress={() => setFilterStatus(null)}
						>
							<Text style={[styles.filterChipText, !filterStatus && styles.filterChipTextActive]}>
								All
							</Text>
						</TouchableOpacity>
						{statuses.map((status) => (
							<TouchableOpacity
								key={status}
								style={[styles.filterChip, filterStatus === status && styles.filterChipActive]}
								onPress={() => setFilterStatus(status)}
							>
								<Text
									style={[styles.filterChipText, filterStatus === status && styles.filterChipTextActive]}
								>
									{status}
								</Text>
							</TouchableOpacity>
						))}
					</ScrollView>
				)}
			</View>

			{/* Stats */}
			<View style={styles.statsContainer}>
				<View style={styles.statBox}>
					<Text style={styles.statValue}>{filteredPurchases.length}</Text>
					<Text style={styles.statLabel}>Successful Orders</Text>
				</View>
				<View style={styles.statBox}>
					<Text style={styles.statValue}>₹{Math.round(totalRevenue).toLocaleString()}</Text>
					<Text style={styles.statLabel}>Net Revenue (After 2% Fee)</Text>
				</View>
				<View style={styles.statBox}>
					<Text style={styles.statValue}>₹{Math.round(totalFees).toLocaleString()}</Text>
					<Text style={styles.statLabel}>Transaction Fees</Text>
				</View>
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
					refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
				>
					{filteredPurchases.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="cart-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No purchases found</Text>
							<Text style={styles.emptySubtext}>
								{searchQuery || filterStatus ? 'Try adjusting your search or filter' : 'No purchases yet'}
							</Text>
						</View>
					) : (
						filteredPurchases.map((purchase, index) => (
							<View key={purchase.orderId || index} style={styles.purchaseCard}>
								<View style={styles.purchaseHeader}>
									<View style={styles.purchaseInfo}>
										<Text style={styles.courseName}>{purchase.courseName || 'N/A'}</Text>
										<Text style={styles.orderId}>Order ID: {purchase.orderId || 'N/A'}</Text>
									</View>
									<View
										style={[
											styles.statusBadge,
											purchase.status === 'completed' && styles.statusBadgeSuccess,
											purchase.status === 'pending' && styles.statusBadgePending,
											purchase.status === 'failed' && styles.statusBadgeFailed,
										]}
									>
										<Text
											style={[
												styles.statusText,
												purchase.status === 'completed' && styles.statusTextSuccess,
											]}
										>
											{purchase.status?.toUpperCase() || 'N/A'}
										</Text>
									</View>
								</View>
								<View style={styles.purchaseDetails}>
									<View style={styles.detailRow}>
										<Ionicons name="person-outline" size={16} color={TEXT_SECONDARY} />
										<Text style={styles.detailText}>{purchase.studentName || 'N/A'}</Text>
									</View>
									<View style={styles.detailRow}>
										<Ionicons name="mail-outline" size={16} color={TEXT_SECONDARY} />
										<Text style={styles.detailText}>{purchase.email || 'N/A'}</Text>
									</View>
									<View style={styles.detailRow}>
										<Ionicons name="id-card-outline" size={16} color={TEXT_SECONDARY} />
										<Text style={styles.detailText}>ID: {purchase.studentId || 'N/A'}</Text>
									</View>
									{purchase.subject && (
										<View style={styles.detailRow}>
											<Ionicons name="book-outline" size={16} color={TEXT_SECONDARY} />
											<Text style={styles.detailText}>{purchase.subject}</Text>
										</View>
									)}
									<View style={styles.detailRow}>
										<Ionicons name="calendar-outline" size={16} color={TEXT_SECONDARY} />
										<Text style={styles.detailText}>
											{purchase.paymentDate
												? new Date(purchase.paymentDate).toLocaleDateString('en-IN', {
														year: 'numeric',
														month: 'short',
														day: 'numeric',
												  })
												: 'N/A'}
										</Text>
									</View>
								</View>
								<View style={styles.amountContainer}>
									<View style={styles.amountRow}>
										<Text style={styles.amountLabel}>Gross Amount</Text>
										<Text style={styles.amountValue}>₹{purchase.amount?.toLocaleString() || '0'}</Text>
									</View>
									{purchase.transactionFee !== undefined && purchase.transactionFee > 0 && (
										<View style={styles.amountRow}>
											<Text style={styles.feeLabel}>Transaction Fee (2%)</Text>
											<Text style={styles.feeValue}>-₹{Math.round(purchase.transactionFee).toLocaleString()}</Text>
										</View>
									)}
									<View style={[styles.amountRow, styles.netAmountRow]}>
										<Text style={styles.netAmountLabel}>Net Revenue</Text>
										<Text style={styles.netAmountValue}>
											₹{Math.round(purchase.netAmount !== undefined ? purchase.netAmount : (purchase.amount || 0) * 0.98).toLocaleString()}
										</Text>
									</View>
								</View>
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
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingVertical: 16,
		backgroundColor: WHITE,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	backButton: {
		padding: 4,
	},
	title: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
	},
	searchContainer: {
		backgroundColor: WHITE,
		paddingHorizontal: 16,
		paddingTop: 16,
		paddingBottom: 8,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	searchBox: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: BG_LIGHT,
		borderRadius: 12,
		paddingHorizontal: 12,
		paddingVertical: 10,
		marginBottom: 12,
	},
	searchInput: {
		flex: 1,
		marginLeft: 8,
		fontSize: 14,
		color: TEXT_PRIMARY,
	},
	filterContainer: {
		marginBottom: 8,
	},
	filterContent: {
		paddingRight: 16,
	},
	filterChip: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 20,
		backgroundColor: BG_LIGHT,
		marginRight: 8,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	filterChipActive: {
		backgroundColor: PRIMARY_BLUE,
		borderColor: PRIMARY_BLUE,
	},
	filterChipText: {
		fontSize: 14,
		fontWeight: '600',
		color: TEXT_SECONDARY,
	},
	filterChipTextActive: {
		color: WHITE,
	},
	statsContainer: {
		flexDirection: 'row',
		paddingHorizontal: 16,
		paddingVertical: 16,
		backgroundColor: WHITE,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
		gap: 12,
	},
	statBox: {
		flex: 1,
		backgroundColor: BG_LIGHT_BLUE,
		borderRadius: 12,
		padding: 12,
		alignItems: 'center',
	},
	statValue: {
		fontSize: 20,
		fontWeight: '700',
		color: PRIMARY_BLUE,
		marginBottom: 4,
	},
	statLabel: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		fontWeight: '500',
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
	},
	emptySubtext: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginTop: 8,
		textAlign: 'center',
	},
	purchaseCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	purchaseHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		marginBottom: 12,
	},
	purchaseInfo: {
		flex: 1,
	},
	courseName: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	orderId: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	statusBadge: {
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 12,
		backgroundColor: '#F3F4F6',
	},
	statusBadgeSuccess: {
		backgroundColor: '#D1FAE5',
	},
	statusBadgePending: {
		backgroundColor: '#FEF3C7',
	},
	statusBadgeFailed: {
		backgroundColor: '#FEE2E2',
	},
	statusText: {
		fontSize: 11,
		fontWeight: '700',
		color: TEXT_SECONDARY,
	},
	statusTextSuccess: {
		color: '#059669',
	},
	purchaseDetails: {
		gap: 8,
		marginBottom: 12,
	},
	detailRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 4,
	},
	detailText: {
		fontSize: 14,
		color: TEXT_PRIMARY,
		marginLeft: 8,
		flex: 1,
	},
	amountContainer: {
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
		gap: 8,
	},
	amountRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	amountLabel: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		fontWeight: '500',
	},
	amountValue: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
	},
	feeLabel: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		fontWeight: '400',
	},
	feeValue: {
		fontSize: 14,
		fontWeight: '500',
		color: '#EF4444',
	},
	netAmountRow: {
		marginTop: 4,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	netAmountLabel: {
		fontSize: 15,
		color: TEXT_PRIMARY,
		fontWeight: '600',
	},
	netAmountValue: {
		fontSize: 18,
		fontWeight: '700',
		color: PRIMARY_BLUE,
	},
});
