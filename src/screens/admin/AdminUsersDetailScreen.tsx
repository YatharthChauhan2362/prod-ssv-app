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
	Image,
	Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';
const BG_LIGHT_BLUE = '#F0F7FF';

interface User {
	studentId: string;
	name: string;
	email: string;
	phone: string;
	state: string;
	district: string;
	standard: string;
	hasFreeAccess: boolean;
	registrationDate?: string;
	profileImage?: string;
}

type Props = {
	onBack: () => void;
};

export default function AdminUsersDetailScreen({ onBack }: Props) {
	const insets = useSafeAreaInsets();
	const navigation = useNavigation();
	const route = useRoute();
	const initialStandard = (route.params as any)?.standard || null;
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);
	const [users, setUsers] = useState<User[]>([]);
	const [searchQuery, setSearchQuery] = useState('');
	const [filterStandard, setFilterStandard] = useState<string | null>(initialStandard);
	const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

	useEffect(() => {
		loadUsers();
	}, []);

	const loadUsers = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_admin_users';

			// Load cached users immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedUsers: User[] = JSON.parse(cached);
					setUsers(cachedUsers);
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
								action: 'getAllUsers',
							}),
						});

						const data = await response.json();
						if (data.success && data.users) {
							// Cache the fresh data
							await AsyncStorage.setItem(cacheKey, JSON.stringify(data.users));
							// Update UI with fresh data
							setUsers(data.users);
						}
					} catch (error) {
						console.error('Error loading users:', error);
					} finally {
						setLoading(false);
						setRefreshing(false);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading users:', error);
			setLoading(false);
			setRefreshing(false);
		}
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadUsers();
	};

	const handleDeleteUser = (user: User) => {
		Alert.alert(
			'Delete User Account',
			`Are you sure you want to delete ${user.name}'s account? This action cannot be undone. All user data including progress, downloads, and profile will be permanently deleted.`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						await performDeleteUser(user.studentId);
					},
				},
			]
		);
	};

	const performDeleteUser = async (studentId: string) => {
		try {
			setDeletingUserId(studentId);

			// Get admin user info
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				Alert.alert('Error', 'Admin session not found');
				setDeletingUserId(null);
				return;
			}

			const adminUser = JSON.parse(authUser);
			const adminStudentId = adminUser.studentId || adminUser.email;

			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setDeletingUserId(null);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					action: 'deleteAccount',
					studentId: studentId,
					requestingStudentId: adminStudentId,
					isAdmin: true,
				}),
			});

			const data = await response.json();

			if (data.success) {
				Alert.alert('Success', 'User account deleted successfully.', [
					{
						text: 'OK',
						onPress: () => {
							loadUsers(); // Refresh the list
						},
					},
				]);
			} else {
				Alert.alert('Error', data.error || 'Failed to delete user account.');
			}
		} catch (error: any) {
			console.error('Error deleting user:', error);
			Alert.alert('Error', 'Failed to delete user account. Please try again.');
		} finally {
			setDeletingUserId(null);
		}
	};

	const filteredUsers = users.filter((user) => {
		const matchesSearch =
			user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
			user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
			user.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
			user.phone.includes(searchQuery);
		const matchesStandard = !filterStandard || user.standard === filterStandard;
		return matchesSearch && matchesStandard;
	});

	const standards = Array.from(new Set(users.map((u) => u.standard).filter(Boolean))).sort();

	return (
		<View style={[styles.container, { paddingTop: insets.top }]}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={onBack} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color={TEXT_PRIMARY} />
				</TouchableOpacity>
				<Text style={styles.title}>All Users</Text>
				<View style={{ width: 40 }} />
			</View>

			{/* Search and Filter */}
			<View style={styles.searchContainer}>
				<View style={styles.searchBox}>
					<Ionicons name="search-outline" size={20} color={TEXT_SECONDARY} />
					<TextInput
						style={styles.searchInput}
						placeholder="Search by name, email, ID, or phone..."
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
				{standards.length > 0 && (
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						style={styles.filterContainer}
						contentContainerStyle={styles.filterContent}
					>
						<TouchableOpacity
							style={[styles.filterChip, !filterStandard && styles.filterChipActive]}
							onPress={() => setFilterStandard(null)}
						>
							<Text style={[styles.filterChipText, !filterStandard && styles.filterChipTextActive]}>
								All
							</Text>
						</TouchableOpacity>
						{standards.map((std) => (
							<TouchableOpacity
								key={std}
								style={[styles.filterChip, filterStandard === std && styles.filterChipActive]}
								onPress={() => setFilterStandard(std)}
							>
								<Text
									style={[styles.filterChipText, filterStandard === std && styles.filterChipTextActive]}
								>
									Std {std}
								</Text>
							</TouchableOpacity>
						))}
					</ScrollView>
				)}
			</View>

			{/* Stats */}
			<View style={styles.statsContainer}>
				<View style={styles.statBox}>
					<Text style={styles.statValue}>{filteredUsers.length}</Text>
					<Text style={styles.statLabel}>Total Users</Text>
				</View>
				<View style={styles.statBox}>
					<Text style={styles.statValue}>{filteredUsers.filter((u) => u.hasFreeAccess).length}</Text>
					<Text style={styles.statLabel}>Free Access</Text>
				</View>
				<View style={styles.statBox}>
					<Text style={styles.statValue}>
						{filteredUsers.filter((u) => !u.hasFreeAccess).length}
					</Text>
					<Text style={styles.statLabel}>Paid Access</Text>
				</View>
			</View>

			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading users...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
				>
					{filteredUsers.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="people-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No users found</Text>
							<Text style={styles.emptySubtext}>
								{searchQuery || filterStandard ? 'Try adjusting your search or filter' : 'No users registered yet'}
							</Text>
						</View>
					) : (
						filteredUsers.map((user, index) => {
							const getInitials = (name: string) => {
								if (!name) return 'U';
								const parts = name.trim().split(' ');
								if (parts.length >= 2) {
									return (parts[0][0] + parts[1][0]).toUpperCase();
								}
								return name[0].toUpperCase();
							};

							return (
								<View key={user.studentId || index} style={styles.userCard}>
									<View style={styles.userHeader}>
										<View style={styles.userAvatar}>
											{user.profileImage ? (
												<Image
													source={{ uri: user.profileImage }}
													style={styles.userAvatarImage}
													resizeMode="cover"
												/>
											) : (
												<Text style={styles.userAvatarText}>
													{getInitials(user.name)}
												</Text>
											)}
										</View>
										<View style={styles.userInfo}>
											<Text style={styles.userName}>{user.name || 'N/A'}</Text>
											<Text style={styles.userId}>ID: {user.studentId || 'N/A'}</Text>
										</View>
										{user.hasFreeAccess && (
											<View style={styles.freeBadge}>
												<Text style={styles.freeBadgeText}>Free</Text>
											</View>
										)}
									</View>
									<View style={styles.userDetails}>
										<View style={styles.detailRow}>
											<Ionicons name="mail-outline" size={16} color={TEXT_SECONDARY} />
											<Text style={styles.detailText}>{user.email || 'N/A'}</Text>
										</View>
										<View style={styles.detailRow}>
											<Ionicons name="call-outline" size={16} color={TEXT_SECONDARY} />
											<Text style={styles.detailText}>{user.phone || 'N/A'}</Text>
										</View>
										<View style={styles.detailRow}>
											<Ionicons name="school-outline" size={16} color={TEXT_SECONDARY} />
											<Text style={styles.detailText}>Standard {user.standard || 'N/A'}</Text>
										</View>
										<View style={styles.detailRow}>
											<Ionicons name="location-outline" size={16} color={TEXT_SECONDARY} />
											<Text style={styles.detailText}>
												{user.district ? `${user.district}, ${user.state}` : user.state || 'N/A'}
											</Text>
										</View>
										<View style={styles.detailRow}>
											<Ionicons name="key-outline" size={16} color={TEXT_SECONDARY} />
											<Text style={styles.detailText}>
												{user.hasFreeAccess ? 'Free Access' : 'Standard Access (Non-Code User)'}
											</Text>
										</View>
									</View>
									<TouchableOpacity
										style={[
											styles.deleteButton,
											deletingUserId === user.studentId && styles.deleteButtonDisabled,
										]}
										onPress={() => handleDeleteUser(user)}
										disabled={deletingUserId === user.studentId}
										activeOpacity={0.7}
									>
										{deletingUserId === user.studentId ? (
											<ActivityIndicator size="small" color="#FFFFFF" />
										) : (
											<>
												<Ionicons name="trash-outline" size={18} color="#FFFFFF" />
												<Text style={styles.deleteButtonText}>Delete Account</Text>
											</>
										)}
									</TouchableOpacity>
								</View>
							);
						})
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
		fontSize: 24,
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
	userCard: {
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
	userHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 12,
	},
	userAvatar: {
		width: 48,
		height: 48,
		borderRadius: 24,
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
		overflow: 'hidden',
		borderWidth: 2,
		borderColor: WHITE,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 2,
	},
	userAvatarImage: {
		width: 48,
		height: 48,
		borderRadius: 24,
	},
	userAvatarText: {
		fontSize: 16,
		fontWeight: '700',
		color: WHITE,
	},
	userInfo: {
		flex: 1,
	},
	userName: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	userId: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	freeBadge: {
		backgroundColor: '#10B981',
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 12,
	},
	freeBadgeText: {
		fontSize: 11,
		fontWeight: '600',
		color: WHITE,
	},
	userDetails: {
		gap: 8,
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
	deleteButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#EF4444',
		paddingVertical: 12,
		paddingHorizontal: 16,
		borderRadius: 8,
		marginTop: 12,
		gap: 8,
	},
	deleteButtonDisabled: {
		opacity: 0.6,
	},
	deleteButtonText: {
		color: WHITE,
		fontSize: 14,
		fontWeight: '600',
	},
});
