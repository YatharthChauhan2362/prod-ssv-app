import React, { useState } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	ActivityIndicator,
	ScrollView,
	Modal,
	KeyboardAvoidingView,
	Platform,
	Image,
	Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TermsAndConditionsScreen from './TermsAndConditionsScreen';

type SignupData = {
	name: string;
	email: string;
	phone: string;
	password: string;
	state: string;
	district: string;
	standard: string;
};

type Props = {
	onSignedUp: (phone: string, signupData: SignupData) => void;
	onBack: () => void;
	onLoggedIn?: () => void; // Optional callback to log in directly after registration
	requiresCode?: boolean; // If true, registration code is required (for SSV students)
};

export default function SignupScreen({ onSignedUp, onBack, onLoggedIn, requiresCode = false }: Props) {
	const insets = useSafeAreaInsets();
	const [registrationCode, setRegistrationCode] = useState('');
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [phone, setPhone] = useState('');
	const [password, setPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [state, setState] = useState('');
	const [district, setDistrict] = useState('');
	const [standard, setStandard] = useState('');
	const [agreeToTerms, setAgreeToTerms] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');
	const [validatingCode, setValidatingCode] = useState(false);
	const [codeValid, setCodeValid] = useState<boolean | null>(null);
	const [states, setStates] = useState<Array<{ id: number; name: string; code: string }>>([]);
	const [loadingStates, setLoadingStates] = useState(false);
	const [showStateDropdown, setShowStateDropdown] = useState(false);
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [showTermsModal, setShowTermsModal] = useState(false);
	const [profileImageUri, setProfileImageUri] = useState<string | null>(null);

	const STANDARDS = ['11', '12'];

	const validateEmail = (email: string) => {
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return emailRegex.test(email);
	};

	const validatePhone = (phone: string) => {
		const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/;
		return phoneRegex.test(phone.replace(/\s/g, ''));
	};

	const getPasswordStrength = (pwd: string) => {
		if (pwd.length === 0) return { strength: 0, label: '' };
		if (pwd.length < 8) return { strength: 1, label: 'Weak' };
		const hasUpper = /[A-Z]/.test(pwd);
		const hasLower = /[a-z]/.test(pwd);
		const hasNumber = /[0-9]/.test(pwd);
		const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
		const score = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
		if (score <= 2) return { strength: 2, label: 'Medium' };
		return { strength: 3, label: 'Strong' };
	};

	const passwordStrength = getPasswordStrength(password);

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
				const imageUri = result.assets[0].uri;
				setProfileImageUri(imageUri);
			}
		} catch (error: any) {
			console.error('Error picking image:', error);
			Alert.alert('Error', 'Failed to pick image: ' + error.message);
		}
	};

	// Fetch Indian states on component mount
	React.useEffect(() => {
		fetchIndianStates();
	}, []);

	const fetchIndianStates = async () => {
		setLoadingStates(true);
		try {
			// Using a free API for Indian states with timeout
			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
			
			const response = await fetch('https://india-location-hub.in/api/locations/states', {
				method: 'GET',
				headers: {
					'Accept': 'application/json',
				},
				signal: controller.signal,
			});

			clearTimeout(timeoutId);

			// Check if response is OK
			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}

			// Check content type before parsing
			const contentType = response.headers.get('content-type');
			if (!contentType || !contentType.includes('application/json')) {
				throw new Error('Response is not JSON');
			}

			// Get response text first to check if it's valid JSON
			const responseText = await response.text();
			if (!responseText || responseText.trim().length === 0) {
				throw new Error('Empty response');
			}

			// Try to parse JSON
			let data;
			try {
				data = JSON.parse(responseText);
			} catch (parseError) {
				console.error('JSON parse error. Response text:', responseText.substring(0, 100));
				throw new Error('Invalid JSON response');
			}
			
			if (data.success && data.data && data.data.states) {
				setStates(data.data.states);
				setLoadingStates(false);
				return;
			} else {
				// Fallback: Use a hardcoded list of major Indian states
				throw new Error('API response format not as expected');
			}
		} catch (error: any) {
			// Silently fallback to hardcoded list - don't show error to user
			console.error('Error fetching states (using fallback):', error?.message || error);
			// Fallback to comprehensive hardcoded list of all Indian states
			setStates([
				{ id: 1, name: 'Andhra Pradesh', code: 'AP' },
				{ id: 2, name: 'Arunachal Pradesh', code: 'AR' },
				{ id: 3, name: 'Assam', code: 'AS' },
				{ id: 4, name: 'Bihar', code: 'BR' },
				{ id: 5, name: 'Chhattisgarh', code: 'CG' },
				{ id: 6, name: 'Goa', code: 'GA' },
				{ id: 7, name: 'Gujarat', code: 'GJ' },
				{ id: 8, name: 'Haryana', code: 'HR' },
				{ id: 9, name: 'Himachal Pradesh', code: 'HP' },
				{ id: 10, name: 'Jharkhand', code: 'JH' },
				{ id: 11, name: 'Karnataka', code: 'KA' },
				{ id: 12, name: 'Kerala', code: 'KL' },
				{ id: 13, name: 'Madhya Pradesh', code: 'MP' },
				{ id: 14, name: 'Maharashtra', code: 'MH' },
				{ id: 15, name: 'Manipur', code: 'MN' },
				{ id: 16, name: 'Meghalaya', code: 'ML' },
				{ id: 17, name: 'Mizoram', code: 'MZ' },
				{ id: 18, name: 'Nagaland', code: 'NL' },
				{ id: 19, name: 'Odisha', code: 'OD' },
				{ id: 20, name: 'Punjab', code: 'PB' },
				{ id: 21, name: 'Rajasthan', code: 'RJ' },
				{ id: 22, name: 'Sikkim', code: 'SK' },
				{ id: 23, name: 'Tamil Nadu', code: 'TN' },
				{ id: 24, name: 'Telangana', code: 'TG' },
				{ id: 25, name: 'Tripura', code: 'TR' },
				{ id: 26, name: 'Uttar Pradesh', code: 'UP' },
				{ id: 27, name: 'Uttarakhand', code: 'UK' },
				{ id: 28, name: 'West Bengal', code: 'WB' },
				{ id: 29, name: 'Delhi', code: 'DL' },
				{ id: 30, name: 'Jammu and Kashmir', code: 'JK' },
				{ id: 31, name: 'Ladakh', code: 'LA' },
				{ id: 32, name: 'Puducherry', code: 'PY' },
			]);
		} finally {
			setLoadingStates(false);
		}
	};

	const validateRegistrationCode = async (code: string) => {
		if (!code.trim()) {
			setCodeValid(null);
			return;
		}

		setValidatingCode(true);
		try {
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				setError('API URL not configured');
				setValidatingCode(false);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					action: 'validateCode',
					code: code.trim().toUpperCase(),
				}),
			});

			const data = await response.json();
			const isValid = data.valid === true || (data.success === true && data.valid === true);
			setCodeValid(isValid);
			if (!isValid) {
				setError(data.error || 'Invalid registration code');
			} else {
				setError('');
			}
		} catch (err: any) {
			setCodeValid(false);
			setError('Failed to validate code. Please try again.');
		} finally {
			setValidatingCode(false);
		}
	};

	const handleContinue = async () => {
		// Check required fields
		const requiredFields = [name, email, phone, password, confirmPassword, state, district, standard];
		
		if (requiredFields.some(field => !field.trim())) {
			setError('Please fill in all fields');
			return;
		}

		// Code is optional - if provided, it must be valid
		if (registrationCode.trim() && codeValid === false) {
			setError('Please enter a valid registration code or leave it blank');
			return;
		}

		if (!validateEmail(email.trim())) {
			setError('Please enter a valid email address');
			return;
		}

		if (!validatePhone(phone.trim())) {
			setError('Please enter a valid phone number');
			return;
		}

		if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
			setError('Password must be at least 8 characters with 1 uppercase letter and 1 number');
			return;
		}

		if (password !== confirmPassword) {
			setError('Passwords do not match');
			return;
		}

		if (!agreeToTerms) {
			setError('Please agree to Terms & Conditions');
			return;
		}

		setError('');
		setLoading(true);

		try {
			// Always use SSV API (code is now optional for all users)
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			
			if (!apiUrl) {
				setError('API URL not configured');
				setLoading(false);
				return;
			}

			// Build request body - code is now optional for all users
			const requestBody: any = {
				action: 'register',
				name: name.trim(),
				email: email.trim(),
				phone: phone.trim(),
				password: password,
				state: state.trim(),
				district: district.trim(),
				standard: standard.trim(),
			};

			// Include code if provided (optional)
			if (registrationCode && registrationCode.trim()) {
				requestBody.code = registrationCode.trim().toUpperCase();
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(requestBody),
			});

			const data = await response.json();
			
			if (data.success) {
				// Save profile image to AsyncStorage if provided
				if (profileImageUri) {
					try {
						const authUser = await AsyncStorage.getItem('@auth_user');
						if (authUser) {
							const user = JSON.parse(authUser);
							const updatedUser = {
								...user,
								profileImage: profileImageUri,
							};
							await AsyncStorage.setItem('@auth_user', JSON.stringify(updatedUser));
						}
					} catch (error) {
						console.error('Error saving profile image:', error);
					}
				}

				// After successful registration, log in the user directly (both SSV and external)
				try {
					// Login with the newly created credentials
					const loginResponse = await fetch(apiUrl, {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
						},
						body: JSON.stringify({
							action: 'login',
							studentId: data.studentId,
							password: password,
						}),
					});

					const loginData = await loginResponse.json();
					
					if (loginData.success && loginData.user) {
						// Store session info in AsyncStorage with profile image if provided
						const userWithImage = {
							...loginData.user,
							profileImage: profileImageUri || loginData.user.profileImage || '',
						};
						await AsyncStorage.setItem('@auth_user', JSON.stringify(userWithImage));
						await AsyncStorage.setItem('@auth_session', 'active');
						
						// Call onLoggedIn if provided (for SSV), otherwise use onSignedUp (for external - but should also log in)
						if (onLoggedIn) {
							onLoggedIn();
						} else {
							// For external students without onLoggedIn, still log them in via callback
							// But since we removed OTP, we should handle this differently
							// For now, just call onSignedUp which will be handled by App.tsx
							const signupData: SignupData = {
								name: name.trim(),
								email: email.trim(),
								phone: phone.trim(),
								password: password,
								state: state.trim(),
								district: district.trim(),
								standard: standard.trim(),
							};
							onSignedUp(phone.trim(), signupData);
						}
					} else {
						setError('Registration successful but login failed. Please login manually.');
					}
				} catch (loginErr: any) {
					console.error('Login after registration error:', loginErr);
					setError('Registration successful but login failed. Please login manually.');
				}
			} else {
				setError(data.error || 'Registration failed. Please try again.');
			}
		} catch (err: any) {
			setError('Registration failed. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<>
			{/* Terms and Conditions Modal */}
			<Modal
				visible={showTermsModal}
				animationType="slide"
				presentationStyle="pageSheet"
				onRequestClose={() => setShowTermsModal(false)}
			>
				<TermsAndConditionsScreen onBack={() => setShowTermsModal(false)} />
			</Modal>

			<KeyboardAvoidingView
				style={styles.container}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
			>
				<ScrollView 
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={Platform.OS === 'android'}
					nestedScrollEnabled={Platform.OS === 'android'}
					scrollEnabled={Platform.OS === 'ios' ? (!showStateDropdown && !showStandardDropdown) : true}
				>
					<TouchableOpacity style={styles.backButton} onPress={onBack}>
				<Ionicons name="arrow-back" size={24} color="#111827" />
			</TouchableOpacity>

					<Text style={styles.title}>Create Your Account</Text>

					{/* Profile Image Upload */}
					<View style={styles.profileImageSection}>
						<TouchableOpacity
							style={styles.profileImageContainer}
							onPress={handleImagePicker}
							activeOpacity={0.8}
						>
							{profileImageUri ? (
								<Image
									source={{ uri: profileImageUri }}
									style={styles.profileImage}
									resizeMode="cover"
								/>
							) : (
								<View style={styles.profileImagePlaceholder}>
									<Ionicons name="person" size={40} color="#4E87FF" />
									<Text style={styles.profileImagePlaceholderText}>Add Photo</Text>
								</View>
							)}
							<View style={styles.profileImageEditBadge}>
								<Ionicons name="camera" size={16} color="#FFFFFF" />
							</View>
						</TouchableOpacity>
						<Text style={styles.profileImageLabel}>Profile Picture</Text>
					</View>
			<View style={styles.progressContainer}>
				<Text style={styles.progressText}>Step 1 of 2</Text>
				<View style={styles.progressBar}>
					<View style={[styles.progressFill, { width: '50%' }]} />
				</View>
			</View>

			{error ? <Text key="error" style={styles.errorText}>{error}</Text> : null}

			{/* Registration Code (Optional) */}
			<View style={styles.codeContainer}>
				<Text style={styles.label}>Registration Code (Optional)</Text>
				<TextInput
					placeholder="Enter code for free access (optional)"
					style={[
						styles.input,
						codeValid === true && styles.inputValid,
						codeValid === false && styles.inputInvalid,
					]}
					value={registrationCode}
					onChangeText={(text) => {
						const upperText = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
						setRegistrationCode(upperText);
						setError('');
						setCodeValid(null);
						if (upperText.length === 8) {
							validateRegistrationCode(upperText);
						} else if (upperText.length === 0) {
							setCodeValid(null);
						}
					}}
					editable={!loading && !validatingCode}
					autoCapitalize="characters"
					maxLength={8}
				/>
				{validatingCode && (
					<ActivityIndicator key="validating" size="small" color="#4E87FF" style={styles.codeIndicator} />
				)}
				{codeValid === true && (
					<Ionicons key="valid" name="checkmark-circle" size={24} color="#10B981" style={styles.codeIndicator} />
				)}
				{codeValid === false && (
					<Ionicons key="invalid" name="close-circle" size={24} color="#EF4444" style={styles.codeIndicator} />
				)}
			</View>
			<Text style={styles.codeHint}>
				Enter registration code for free access to all courses
			</Text>

			<TextInput
				placeholder="Full Name"
				style={styles.input}
				value={name}
				onChangeText={(text) => {
					setName(text);
					setError('');
				}}
				editable={!loading}
				autoCapitalize="words"
			/>

			<TextInput
				placeholder="Email Address"
				style={styles.input}
				keyboardType="email-address"
				autoCapitalize="none"
				value={email}
				onChangeText={(text) => {
					setEmail(text);
					setError('');
				}}
				editable={!loading}
			/>

			<View style={styles.phoneContainer}>
				<View style={styles.countryCode}>
					<Text style={styles.countryCodeText}>+91</Text>
				</View>
				<TextInput
					placeholder="Phone Number"
					style={[styles.input, styles.phoneInput]}
					keyboardType="phone-pad"
					value={phone}
					onChangeText={(text) => {
						setPhone(text);
						setError('');
					}}
					editable={!loading}
					maxLength={10}
				/>
			</View>

			<View style={styles.passwordContainer}>
				<TextInput
					placeholder="Password"
					style={styles.input}
					secureTextEntry
					value={password}
					onChangeText={(text) => {
						setPassword(text);
						setError('');
					}}
					editable={!loading}
				/>
				{password.length > 0 && (
					<View key="passwordStrength" style={styles.passwordStrengthContainer}>
						<View style={styles.strengthBar}>
							<View
								style={[
									styles.strengthFill,
									{
										width: `${(passwordStrength.strength / 3) * 100}%`,
										backgroundColor:
											passwordStrength.strength === 1
												? '#EF4444'
												: passwordStrength.strength === 2
												? '#F59E0B'
												: '#10B981',
									},
								]}
							/>
						</View>
						<Text style={styles.strengthText}>{passwordStrength.label}</Text>
					</View>
				)}
			</View>

			<TextInput
				placeholder="Confirm Password"
				style={styles.input}
				secureTextEntry
				value={confirmPassword}
				onChangeText={(text) => {
					setConfirmPassword(text);
					setError('');
				}}
				editable={!loading}
			/>

			{/* State Dropdown */}
			<View style={[styles.inputGroup, showStateDropdown && styles.inputGroupDropdownOpen]}>
				<Text style={styles.label}>State *</Text>
				<TouchableOpacity
					style={styles.dropdown}
					onPress={() => {
						setShowStateDropdown(!showStateDropdown);
						setShowStandardDropdown(false);
					}}
					disabled={loading || loadingStates}
				>
					<Text style={[styles.dropdownText, !state && styles.placeholder]}>
						{state || (loadingStates ? 'Loading states...' : 'Select State')}
					</Text>
					{loadingStates ? (
						<ActivityIndicator size="small" color="#6B7280" />
					) : (
						<Ionicons
							name={showStateDropdown ? 'chevron-up' : 'chevron-down'}
							size={20}
							color="#6B7280"
						/>
					)}
				</TouchableOpacity>
				{showStateDropdown && (
					<View 
						style={styles.dropdownList}
						onStartShouldSetResponder={() => true}
						onMoveShouldSetResponder={() => true}
					>
						<ScrollView 
							style={styles.dropdownScrollView}
							contentContainerStyle={styles.dropdownScrollContent}
							nestedScrollEnabled={Platform.OS === 'android'}
							showsVerticalScrollIndicator={true}
							keyboardShouldPersistTaps="handled"
							bounces={Platform.OS === 'ios'}
							onStartShouldSetResponder={() => true}
							onMoveShouldSetResponder={() => true}
							onStartShouldSetResponderCapture={() => true}
							onMoveShouldSetResponderCapture={() => true}
						>
							{states.map((stateItem, index) => (
								<TouchableOpacity
									key={`state-${stateItem.id || index}`}
									style={styles.dropdownItem}
									onPress={() => {
										setState(stateItem.name);
										setShowStateDropdown(false);
									}}
									activeOpacity={0.7}
								>
									<Text style={styles.dropdownItemText}>{stateItem.name}</Text>
								</TouchableOpacity>
							))}
						</ScrollView>
					</View>
				)}
			</View>

			{/* District Input */}
			<TextInput
				placeholder="District *"
				style={styles.input}
				value={district}
				onChangeText={(text) => {
					setDistrict(text);
					setError('');
				}}
				editable={!loading}
				autoCapitalize="words"
			/>

			{/* Standard Dropdown */}
			<View style={[styles.inputGroup, showStandardDropdown && styles.inputGroupDropdownOpen]}>
				<Text style={styles.label}>Standard *</Text>
				<TouchableOpacity
					style={styles.dropdown}
					onPress={() => {
						setShowStandardDropdown(!showStandardDropdown);
						setShowStateDropdown(false);
					}}
					disabled={loading}
				>
					<Text style={[styles.dropdownText, !standard && styles.placeholder]}>
						{standard || 'Select Standard'}
					</Text>
					<Ionicons
						name={showStandardDropdown ? 'chevron-up' : 'chevron-down'}
						size={20}
						color="#6B7280"
					/>
				</TouchableOpacity>
				{showStandardDropdown && (
					<View 
						style={styles.dropdownList}
						onStartShouldSetResponder={() => true}
						onMoveShouldSetResponder={() => true}
					>
						<ScrollView 
							style={styles.dropdownScrollView}
							contentContainerStyle={styles.dropdownScrollContent}
							nestedScrollEnabled={Platform.OS === 'android'}
							showsVerticalScrollIndicator={true}
							keyboardShouldPersistTaps="handled"
							bounces={Platform.OS === 'ios'}
							onStartShouldSetResponder={() => true}
							onMoveShouldSetResponder={() => true}
							onStartShouldSetResponderCapture={() => true}
							onMoveShouldSetResponderCapture={() => true}
						>
							{STANDARDS.map((std) => (
								<TouchableOpacity
									key={std}
									style={styles.dropdownItem}
									onPress={() => {
										setStandard(std);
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

			{/* Terms and Conditions */}
			<View style={styles.checkboxContainer}>
				<TouchableOpacity
					style={styles.checkboxRow}
					onPress={() => setAgreeToTerms(!agreeToTerms)}
					disabled={loading}
				>
					<View style={[styles.checkbox, agreeToTerms && styles.checkboxChecked]}>
						{agreeToTerms && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
					</View>
					<View style={styles.checkboxLabelContainer}>
						<Text style={styles.checkboxLabel}>
							I agree to{' '}
						</Text>
						<TouchableOpacity onPress={() => setShowTermsModal(true)}>
							<Text style={styles.checkboxLink}>
								Terms & Conditions
							</Text>
						</TouchableOpacity>
					</View>
				</TouchableOpacity>
			</View>

			<TouchableOpacity
				style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
				onPress={handleContinue}
				disabled={loading}
			>
				{loading ? (
					<ActivityIndicator color="#FFFFFF" />
				) : (
					<Text style={styles.primaryText}>Continue</Text>
				)}
			</TouchableOpacity>
				</ScrollView>
			</KeyboardAvoidingView>
		</>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 24,
		paddingTop: 60,
		paddingBottom: 120,
		flexGrow: 1,
	},
	backButton: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: '#F3F4F6',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 24,
	},
	title: {
		fontSize: 28,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 16,
	},
	progressContainer: {
		marginBottom: 32,
	},
	progressText: {
		fontSize: 14,
		color: '#6B7280',
		marginBottom: 8,
	},
	progressBar: {
		height: 4,
		backgroundColor: '#E5E7EB',
		borderRadius: 2,
		overflow: 'hidden',
	},
	progressFill: {
		height: '100%',
		backgroundColor: '#4E87FF',
		borderRadius: 2,
	},
	input: {
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderRadius: 12,
		paddingHorizontal: 16,
		paddingVertical: 14,
		marginBottom: 16,
		fontSize: 16,
		backgroundColor: '#F9FAFB',
	},
	phoneContainer: {
		flexDirection: 'row',
		marginBottom: 16,
		gap: 8,
	},
	countryCode: {
		width: 60,
		height: 50,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderRadius: 12,
		backgroundColor: '#F9FAFB',
		justifyContent: 'center',
		alignItems: 'center',
	},
	countryCodeText: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '600',
	},
	phoneInput: {
		flex: 1,
	},
	passwordContainer: {
		marginBottom: 16,
	},
	passwordStrengthContainer: {
		marginTop: 8,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	strengthBar: {
		flex: 1,
		height: 4,
		backgroundColor: '#E5E7EB',
		borderRadius: 2,
		overflow: 'hidden',
	},
	strengthFill: {
		height: '100%',
		borderRadius: 2,
	},
	strengthText: {
		fontSize: 12,
		color: '#6B7280',
		fontWeight: '600',
	},
	checkboxContainer: {
		marginBottom: 24,
		gap: 12,
	},
	checkboxRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	checkbox: {
		width: 20,
		height: 20,
		borderWidth: 2,
		borderColor: '#D1D5DB',
		borderRadius: 4,
		alignItems: 'center',
		justifyContent: 'center',
	},
	checkboxChecked: {
		backgroundColor: '#4E87FF',
		borderColor: '#4E87FF',
	},
	checkboxLabel: {
		fontSize: 14,
		color: '#6B7280',
		flex: 1,
	},
	checkboxLink: {
		color: '#4E87FF',
		fontWeight: '600',
	},
	primaryBtn: {
		backgroundColor: '#4E87FF',
		paddingVertical: 16,
		borderRadius: 12,
		alignItems: 'center',
		marginBottom: 16,
	},
	primaryBtnDisabled: {
		opacity: 0.5,
	},
	errorText: {
		color: '#EF4444',
		fontSize: 14,
		marginBottom: 16,
		textAlign: 'center',
	},
	primaryText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
	profileImageSection: {
		alignItems: 'center',
		marginBottom: 24,
	},
	profileImageContainer: {
		width: 100,
		height: 100,
		borderRadius: 50,
		backgroundColor: '#F0F7FF',
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 8,
		position: 'relative',
		overflow: 'visible',
		borderWidth: 2,
		borderColor: '#E5E7EB',
	},
	profileImage: {
		width: 100,
		height: 100,
		borderRadius: 50,
	},
	profileImagePlaceholder: {
		alignItems: 'center',
		justifyContent: 'center',
	},
	profileImagePlaceholderText: {
		fontSize: 12,
		color: '#4E87FF',
		fontWeight: '600',
		marginTop: 4,
	},
	profileImageEditBadge: {
		position: 'absolute',
		bottom: -4,
		right: -4,
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: '#4E87FF',
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 3,
		borderColor: '#FFFFFF',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 4,
	},
	profileImageLabel: {
		fontSize: 12,
		color: '#6B7280',
		fontWeight: '500',
	},
	codeContainer: {
		position: 'relative',
		marginBottom: 8,
	},
	codeIndicator: {
		position: 'absolute',
		right: 16,
		top: 13,
	},
	inputValid: {
		borderColor: '#10B981',
		backgroundColor: '#F0FDF4',
	},
	inputInvalid: {
		borderColor: '#EF4444',
		backgroundColor: '#FEF2F2',
	},
	codeHint: {
		fontSize: 12,
		color: '#6B7280',
		marginBottom: 16,
		marginTop: -8,
	},
	inputGroup: {
		marginBottom: 20,
		position: 'relative',
		zIndex: 10,
	},
	inputGroupDropdownOpen: {
		marginBottom: 220,
		zIndex: 10001,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	dropdown: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 12,
		paddingHorizontal: 16,
		paddingVertical: 14,
		backgroundColor: '#F9FAFB',
	},
	dropdownText: {
		fontSize: 16,
		color: '#111827',
		flex: 1,
	},
	placeholder: {
		color: '#9CA3AF',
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
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 8,
		elevation: Platform.OS === 'android' ? 20 : 15,
		overflow: 'hidden',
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
		color: '#111827',
		fontWeight: '500',
		lineHeight: 20,
	},
	dropdownScrollView: {
		maxHeight: 200,
	},
	dropdownScrollContent: {
		paddingVertical: 4,
		flexGrow: 0,
	},
	checkboxLabelContainer: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		alignItems: 'center',
		flex: 1,
	},
});
