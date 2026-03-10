import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Alert,
	Image,
	ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';
const BG_LIGHT_BLUE = '#F0F7FF';

interface UserProfile {
	name?: string;
	email?: string;
	phone?: string;
	studentId?: string;
	state?: string;
	district?: string;
	hasFreeAccess?: boolean;
	profileImage?: string;
}

export default function ProfileScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const [userProfile, setUserProfile] = useState<UserProfile>({});
	const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
	const [uploadingImage, setUploadingImage] = useState(false);
	const [deletingAccount, setDeletingAccount] = useState(false);

	useEffect(() => {
		loadUserProfile();
	}, []);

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
					state: user.state || '',
					district: user.district || '',
					hasFreeAccess: user.hasFreeAccess || false,
					profileImage: user.profileImage || '',
				});
				if (user.profileImage) {
					setProfileImageUri(user.profileImage);
				}
			}
		} catch (error) {
			console.error('Error loading user profile:', error);
		}
	};

	const getInitials = (name: string) => {
		if (!name) return 'U';
		const parts = name.trim().split(' ');
		if (parts.length >= 2) {
			const first = parts[0];
			const second = parts[1];
			if (first && second && first.length > 0 && second.length > 0) {
				return (first[0]! + second[0]!).toUpperCase();
			}
		}
		return name[0]?.toUpperCase() || 'U';
	};

	const handleDeleteAccount = () => {
		Alert.alert(
			'Delete Account',
			'Are you sure you want to delete your account? This action cannot be undone. All your data including progress, downloads, and profile will be permanently deleted.',
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						await performDeleteAccount();
					},
				},
			]
		);
	};

	const performDeleteAccount = async () => {
		try {
			setDeletingAccount(true);
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				Alert.alert('Error', 'User not found');
				setDeletingAccount(false);
				return;
			}

			const user = JSON.parse(authUser);
			const studentId = user.studentId;

			if (!studentId) {
				Alert.alert('Error', 'Student ID not found');
				setDeletingAccount(false);
				return;
			}

			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setDeletingAccount(false);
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
					requestingStudentId: studentId,
					isAdmin: false,
				}),
			});

			const data = await response.json();

			if (data.success) {
				// Clear all local storage
				await AsyncStorage.removeItem('@auth_user');
				await AsyncStorage.removeItem('@auth_session');
				await AsyncStorage.removeItem('@remember_me');
				await AsyncStorage.removeItem('@video_progress');
				await AsyncStorage.removeItem('@notifications');

				Alert.alert('Account Deleted', 'Your account has been successfully deleted.', [
					{
						text: 'OK',
						onPress: () => {
							// Navigate to login screen
							(navigation as any).reset({
								index: 0,
								routes: [{ name: 'Auth' }],
							});
						},
					},
				]);
			} else {
				Alert.alert('Error', data.error || 'Failed to delete account. Please try again.');
				setDeletingAccount(false);
			}
		} catch (error: any) {
			console.error('Error deleting account:', error);
			Alert.alert('Error', 'Failed to delete account. Please try again.');
			setDeletingAccount(false);
		}
	};

	const handleImagePicker = async () => {
		try {
			// Request permission
			const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
			if (status !== 'granted') {
				Alert.alert('Permission Required', 'Please grant permission to access your photos');
				return;
			}

			// Launch image picker
			const result = await ImagePicker.launchImageLibraryAsync({
				mediaTypes: ImagePicker.MediaTypeOptions.Images,
				allowsEditing: true,
				aspect: [1, 1],
				quality: 0.8,
			});

			if (!result.canceled && result.assets[0]) {
				const tempUri = result.assets[0].uri;
				const fileName = tempUri.split('/').pop() || 'profile.jpg';
				const permanentUri = FileSystem.documentDirectory + fileName;

				// Copy image to permanent app directory
				await FileSystem.copyAsync({
					from: tempUri,
					to: permanentUri
				});

				setProfileImageUri(permanentUri);

				// Save to AsyncStorage
				const authUser = await AsyncStorage.getItem('@auth_user');
				if (authUser) {
					const user = JSON.parse(authUser);
					const updatedUser = {
						...user,
						profileImage: permanentUri,
					};
					await AsyncStorage.setItem('@auth_user', JSON.stringify(updatedUser));
					setUserProfile({ ...userProfile, profileImage: permanentUri });
					Alert.alert('Success', 'Profile image updated');
				}
			}
		} catch (error: any) {
			console.error('Error picking image:', error);
			Alert.alert('Error', 'Failed to pick image: ' + error.message);
		}
	};

	const profileSections = [
		{
			title: 'Personal Information',
			items: [
				{ label: 'Full Name', value: userProfile.name || 'Not provided', icon: 'person-outline' },
				{ label: 'Email', value: userProfile.email || 'Not provided', icon: 'mail-outline' },
				{ label: 'Phone', value: userProfile.phone || 'Not provided', icon: 'call-outline' },
				{ label: 'Student ID', value: userProfile.studentId || 'Not provided', icon: 'id-card-outline' },
			],
		},
		{
			title: 'Location',
			items: [
				{ label: 'State', value: userProfile.state || 'Not provided', icon: 'location-outline' },
				{ label: 'District', value: userProfile.district || 'Not provided', icon: 'map-outline' },
			],
		},
		{
			title: 'Account',
			items: [
				{
					label: 'Access Type',
					value: userProfile.hasFreeAccess ? 'Paid Access' : 'Standard Access',
					icon: 'key-outline'
				},
			],
		},
	];

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
					activeOpacity={0.7}
				>
					<View style={styles.backButtonContainer}>
						<Ionicons name="arrow-back" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
				<Text style={styles.headerTitle}>Profile</Text>
				<TouchableOpacity
					style={styles.editButton}
					onPress={() => {
						(navigation as any).navigate('Course', { screen: 'EditProfile' });
					}}
					activeOpacity={0.7}
				>
					<View style={styles.editButtonContainer}>
						<Ionicons name="create-outline" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Profile Header */}
				<View style={styles.profileHeader}>
					<TouchableOpacity
						style={styles.avatarContainer}
						onPress={handleImagePicker}
						activeOpacity={0.8}
					>
						{profileImageUri ? (
							<Image
								source={{ uri: profileImageUri }}
								style={styles.avatarImage}
								resizeMode="cover"
							/>
						) : (
							<Text style={styles.avatarText}>
								{getInitials(userProfile.name || 'U')}
							</Text>
						)}
						<View style={styles.avatarEditBadge}>
							<Ionicons name="camera" size={16} color={WHITE} />
						</View>
					</TouchableOpacity>
					<Text style={styles.profileName}>
						{userProfile.name || 'Student'}
					</Text>
					{userProfile.email && (
						<Text style={styles.profileEmail}>{userProfile.email}</Text>
					)}
					<TouchableOpacity
						style={styles.uploadImageButton}
						onPress={handleImagePicker}
						activeOpacity={0.7}
					>
						<Ionicons name="image-outline" size={18} color={PRIMARY_BLUE} />
						<Text style={styles.uploadImageText}>Upload Profile Image</Text>
					</TouchableOpacity>
				</View>

				{/* Profile Sections */}
				{profileSections.map((section, sectionIndex) => (
					<View key={sectionIndex} style={styles.section}>
						<Text style={styles.sectionTitle}>{section.title}</Text>
						<View style={styles.sectionCard}>
							{section.items.map((item, itemIndex) => (
								<View key={itemIndex}>
									<View style={styles.infoRow}>
										<View style={styles.infoLeft}>
											<View style={styles.infoIconContainer}>
												<Ionicons name={item.icon as any} size={20} color={PRIMARY_BLUE} />
											</View>
											<View style={styles.infoTextContainer}>
												<Text style={styles.infoLabel}>{item.label}</Text>
												<Text style={styles.infoValue}>{item.value}</Text>
											</View>
										</View>
									</View>
									{itemIndex < section.items.length - 1 && (
										<View style={styles.infoDivider} />
									)}
								</View>
							))}
						</View>
					</View>
				))}

				{/* Action Buttons */}
				<View style={styles.actionsSection}>
					<TouchableOpacity
						style={styles.actionButton}
						onPress={() => {
							(navigation as any).navigate('Course', { screen: 'HelpSupport' });
						}}
						activeOpacity={0.7}
					>
						<Ionicons name="help-circle-outline" size={22} color={PRIMARY_BLUE} />
						<Text style={styles.actionButtonText}>Help & Support</Text>
						<Ionicons name="chevron-forward" size={20} color={TEXT_SECONDARY} />
					</TouchableOpacity>

					<TouchableOpacity
						style={[styles.actionButton, styles.deleteAccountButton]}
						onPress={handleDeleteAccount}
						activeOpacity={0.7}
						disabled={deletingAccount}
					>
						{deletingAccount ? (
							<ActivityIndicator size="small" color="#EF4444" />
						) : (
							<Ionicons name="trash-outline" size={22} color="#EF4444" />
						)}
						<Text style={[styles.actionButtonText, styles.deleteAccountText]}>
							{deletingAccount ? 'Deleting Account...' : 'Delete Account'}
						</Text>
					</TouchableOpacity>
				</View>
			</ScrollView>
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
	headerTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
	},
	editButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	editButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 100,
	},
	profileHeader: {
		alignItems: 'center',
		paddingVertical: 32,
		marginBottom: 24,
	},
	avatarContainer: {
		width: 100,
		height: 100,
		borderRadius: 50,
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 16,
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 6,
		position: 'relative',
		overflow: 'visible',
	},
	avatarImage: {
		width: 100,
		height: 100,
		borderRadius: 50,
	},
	avatarText: {
		fontSize: 40,
		fontWeight: '700',
		color: WHITE,
	},
	avatarEditBadge: {
		position: 'absolute',
		bottom: -4,
		right: -4,
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 3,
		borderColor: WHITE,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 4,
	},
	uploadImageButton: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 12,
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 12,
		backgroundColor: 'rgba(78, 135, 255, 0.1)',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.3)',
	},
	uploadImageText: {
		fontSize: 14,
		fontWeight: '600',
		color: PRIMARY_BLUE,
		marginLeft: 8,
	},
	profileName: {
		fontSize: 24,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	profileEmail: {
		fontSize: 14,
		color: TEXT_SECONDARY,
	},
	section: {
		marginBottom: 24,
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 12,
	},
	sectionCard: {
		backgroundColor: WHITE,
		borderRadius: 16,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.05,
		shadowRadius: 8,
		elevation: 2,
		overflow: 'hidden',
	},
	infoRow: {
		padding: 16,
	},
	infoLeft: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	infoIconContainer: {
		width: 40,
		height: 40,
		borderRadius: 10,
		backgroundColor: `${PRIMARY_BLUE}15`,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	infoTextContainer: {
		flex: 1,
	},
	infoLabel: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		fontWeight: '500',
		marginBottom: 4,
	},
	infoValue: {
		fontSize: 16,
		color: TEXT_PRIMARY,
		fontWeight: '600',
	},
	infoDivider: {
		height: 1,
		backgroundColor: '#E5E7EB',
		marginLeft: 68,
	},
	actionsSection: {
		marginTop: 8,
	},
	actionButton: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.05,
		shadowRadius: 8,
		elevation: 2,
	},
	actionButtonText: {
		flex: 1,
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginLeft: 12,
	},
	deleteAccountButton: {
		borderWidth: 1,
		borderColor: '#FEE2E2',
		backgroundColor: '#FEF2F2',
	},
	deleteAccountText: {
		color: '#EF4444',
	},
});
