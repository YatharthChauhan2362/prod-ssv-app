import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	TextInput,
	Alert,
	ActivityIndicator,
	KeyboardAvoidingView,
	Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

interface UserProfile {
	name?: string;
	email?: string;
	phone?: string;
	studentId?: string;
	state?: string;
	district?: string;
	standard?: string;
	hasFreeAccess?: boolean;
}

const STANDARDS = ['11', '12'];

export default function EditProfileScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [loading, setLoading] = useState(false);
	const [saving, setSaving] = useState(false);
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [profile, setProfile] = useState<UserProfile>({
		name: '',
		email: '',
		phone: '',
		studentId: '',
		state: '',
		district: '',
		standard: '',
	});

	useEffect(() => {
		loadProfile();
	}, []);

	const loadProfile = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setProfile({
					name: user.name || '',
					email: user.email || '',
					phone: user.phone || '',
					studentId: user.studentId || '',
					state: user.state || '',
					district: user.district || '',
					standard: user.standard || '',
					hasFreeAccess: user.hasFreeAccess || false,
				});
			}
		} catch (error) {
			console.error('Error loading profile:', error);
			Alert.alert('Error', 'Failed to load profile');
		}
	};

	const handleSave = async () => {
		if (!profile.name?.trim() || !profile.email?.trim() || !profile.phone?.trim()) {
			Alert.alert('Validation Error', 'Please fill in all required fields');
			return;
		}

		setSaving(true);
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				Alert.alert('Error', 'Not authenticated');
				return;
			}

			const user = JSON.parse(authUser);
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				return;
			}

			// Update profile via API
			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					action: 'updateProfile',
					studentId: user.studentId || user.email,
					name: profile.name.trim(),
					email: profile.email.trim(),
					phone: profile.phone.trim(),
					state: profile.state?.trim() || '',
					district: profile.district?.trim() || '',
					standard: profile.standard?.trim() || '',
				}),
			});

			const data = await response.json();
			if (data.success) {
				// Update local storage
				const updatedUser = {
					...user,
					name: profile.name.trim(),
					email: profile.email.trim(),
					phone: profile.phone.trim(),
					state: profile.state?.trim() || '',
					district: profile.district?.trim() || '',
					standard: profile.standard?.trim() || '',
				};
				await AsyncStorage.setItem('@auth_user', JSON.stringify(updatedUser));
				Alert.alert('Success', 'Profile updated successfully', [
					{ text: 'OK', onPress: () => navigation.goBack() },
				]);
			} else {
				Alert.alert('Error', data.error || 'Failed to update profile');
			}
		} catch (error: any) {
			console.error('Error updating profile:', error);
			Alert.alert('Error', 'Failed to update profile: ' + error.message);
		} finally {
			setSaving(false);
		}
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
				<Text style={styles.headerTitle}>Edit Profile</Text>
				<TouchableOpacity
					style={styles.saveButton}
					onPress={handleSave}
					disabled={saving}
				>
					{saving ? (
						<ActivityIndicator size="small" color={WHITE} />
					) : (
						<Text style={styles.saveButtonText}>Save</Text>
					)}
				</TouchableOpacity>
			</View>

			<KeyboardAvoidingView
				style={styles.keyboardView}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
			>
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					showsVerticalScrollIndicator={false}
					keyboardShouldPersistTaps="handled"
				>
				{/* Personal Information */}
				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Personal Information</Text>
					<View style={styles.sectionCard}>
						<View style={styles.inputGroup}>
							<Text style={styles.label}>Full Name *</Text>
							<TextInput
								style={styles.input}
								placeholder="Enter your full name"
								value={profile.name}
								onChangeText={(text) => setProfile({ ...profile, name: text })}
								editable={!saving}
							/>
						</View>

						<View style={styles.inputGroup}>
							<Text style={styles.label}>Email *</Text>
							<TextInput
								style={styles.input}
								placeholder="Enter your email"
								value={profile.email}
								onChangeText={(text) => setProfile({ ...profile, email: text })}
								keyboardType="email-address"
								autoCapitalize="none"
								editable={!saving}
							/>
						</View>

						<View style={styles.inputGroup}>
							<Text style={styles.label}>Phone *</Text>
							<TextInput
								style={styles.input}
								placeholder="Enter your phone number"
								value={profile.phone}
								onChangeText={(text) => setProfile({ ...profile, phone: text })}
								keyboardType="phone-pad"
								editable={!saving}
							/>
						</View>

						<View style={styles.inputGroup}>
							<Text style={styles.label}>Student ID</Text>
							<TextInput
								style={[styles.input, styles.disabledInput]}
								value={profile.studentId}
								editable={false}
							/>
							<Text style={styles.hintText}>Student ID cannot be changed</Text>
						</View>
					</View>
				</View>

				{/* Location */}
				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Location</Text>
					<View style={styles.sectionCard}>
						<View style={styles.inputGroup}>
							<Text style={styles.label}>State</Text>
							<TextInput
								style={styles.input}
								placeholder="Enter your state"
								value={profile.state}
								onChangeText={(text) => setProfile({ ...profile, state: text })}
								editable={!saving}
							/>
						</View>

						<View style={styles.inputGroup}>
							<Text style={styles.label}>District</Text>
							<TextInput
								style={styles.input}
								placeholder="Enter your district"
								value={profile.district}
								onChangeText={(text) => setProfile({ ...profile, district: text })}
								editable={!saving}
							/>
						</View>

						<View style={[styles.inputGroup, showStandardDropdown && styles.inputGroupDropdownOpen]}>
							<Text style={styles.label}>Standard</Text>
							<TouchableOpacity
								style={styles.dropdown}
								onPress={() => {
									if (!saving) {
										setShowStandardDropdown(!showStandardDropdown);
									}
								}}
								disabled={saving}
							>
								<Text style={[styles.dropdownText, !profile.standard && styles.placeholder]}>
									{profile.standard || 'Select Standard'}
								</Text>
								<Ionicons
									name={showStandardDropdown ? 'chevron-up' : 'chevron-down'}
									size={20}
									color={TEXT_SECONDARY}
								/>
							</TouchableOpacity>
							{showStandardDropdown && (
								<View style={styles.dropdownList}>
									<ScrollView
										style={styles.dropdownScrollView}
										contentContainerStyle={styles.dropdownScrollContent}
										nestedScrollEnabled={Platform.OS === 'android'}
										showsVerticalScrollIndicator={true}
										keyboardShouldPersistTaps="handled"
										bounces={Platform.OS === 'ios'}
									>
										{STANDARDS.map((std) => (
											<TouchableOpacity
												key={std}
												style={styles.dropdownItem}
												onPress={() => {
													setProfile({ ...profile, standard: std });
													setShowStandardDropdown(false);
												}}
												activeOpacity={0.7}
											>
												<Text style={styles.dropdownItemText}>{std}</Text>
											</TouchableOpacity>
										))}
									</ScrollView>
								</View>
							)}
						</View>
					</View>
				</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT_BLUE,
	},
	keyboardView: {
		flex: 1,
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
	saveButton: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 8,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
	},
	saveButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: WHITE,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 32,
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
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 16,
		padding: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	inputGroup: {
		marginBottom: 20,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 8,
	},
	input: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 12,
		padding: 14,
		fontSize: 16,
		backgroundColor: '#FFFFFF',
		color: TEXT_PRIMARY,
	},
	disabledInput: {
		backgroundColor: '#F3F4F6',
		color: TEXT_SECONDARY,
	},
	hintText: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		marginTop: 4,
		fontStyle: 'italic',
	},
	dropdown: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 12,
		padding: 14,
		backgroundColor: '#FFFFFF',
	},
	dropdownText: {
		fontSize: 16,
		color: TEXT_PRIMARY,
	},
	placeholder: {
		color: TEXT_SECONDARY,
	},
	inputGroupDropdownOpen: {
		marginBottom: 8,
		zIndex: 10001,
	},
	dropdownList: {
		position: 'absolute',
		top: '100%',
		left: 0,
		right: 0,
		zIndex: 10000,
		marginTop: 4,
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 12,
		backgroundColor: '#FFFFFF',
		maxHeight: 200,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: Platform.OS === 'android' ? 20 : 15,
		overflow: 'hidden',
	},
	dropdownScrollView: {
		maxHeight: 200,
	},
	dropdownScrollContent: {
		flexGrow: 0,
		paddingVertical: 4,
	},
	dropdownItem: {
		paddingVertical: 14,
		paddingHorizontal: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#F3F4F6',
		minHeight: 48,
		justifyContent: 'center',
	},
	dropdownItemText: {
		fontSize: 16,
		color: TEXT_PRIMARY,
		fontWeight: '500',
		lineHeight: 20,
	},
});
