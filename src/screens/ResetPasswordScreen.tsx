import React, { useState } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
	studentId: string;
	email: string;
	onBack: () => void;
	onPasswordReset: () => void;
};

export default function ResetPasswordScreen({ studentId, email, onBack, onPasswordReset }: Props) {
	const insets = useSafeAreaInsets();
	const [otp, setOtp] = useState(['', '', '', '', '', '']);
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const otpInputRefs = React.useRef<(TextInput | null)[]>([]);

	const handleOtpChange = (index: number, value: string) => {
		if (value.length > 1) return; // Only allow single digit
		
		const newOtp = [...otp];
		newOtp[index] = value;
		setOtp(newOtp);
		setError('');

		// Auto-focus next input
		if (value && index < 5) {
			otpInputRefs.current[index + 1]?.focus();
		}
	};

	const handleOtpKeyPress = (index: number, key: string) => {
		if (key === 'Backspace' && !otp[index] && index > 0) {
			otpInputRefs.current[index - 1]?.focus();
		}
	};

	const handleResetPassword = async () => {
		const otpCode = otp.join('');
		
		if (otpCode.length !== 6) {
			setError('Please enter the complete 6-digit OTP');
			return;
		}

		if (!newPassword.trim() || newPassword.length < 6) {
			setError('Password must be at least 6 characters long');
			return;
		}

		if (newPassword !== confirmPassword) {
			setError('Passwords do not match');
			return;
		}

		setLoading(true);
		setError('');

		try {
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				setError('API URL not configured');
				setLoading(false);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					action: 'resetPassword',
					studentId: studentId || undefined,
					email: email || undefined,
					otp: otpCode,
					newPassword: newPassword.trim(),
				}),
			});

			const data = await response.json();

			if (data.success) {
				Alert.alert(
					'Success',
					'Your password has been reset successfully. Please login with your new password.',
					[{ text: 'OK', onPress: onPasswordReset }]
				);
			} else {
				setError(data.error || 'Failed to reset password. Please check your OTP and try again.');
			}
		} catch (err: any) {
			console.error('Reset password error:', err);
			setError(err.message || 'An error occurred. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<KeyboardAvoidingView
			style={[styles.container, { paddingTop: insets.top + 12 }]}
			behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
			keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
		>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={onBack} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color="#111827" />
				</TouchableOpacity>
				<Text style={styles.title}>Reset Password</Text>
				<View style={{ width: 40 }} />
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.content}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				<Text style={styles.subtitle}>
					Enter the 6-digit OTP sent to your email/phone and set a new password
				</Text>

				{error ? <Text style={styles.errorText}>{error}</Text> : null}

				{/* OTP Input */}
				<View style={styles.otpContainer}>
					{otp.map((digit, index) => (
						<TextInput
							key={index}
							ref={(ref) => (otpInputRefs.current[index] = ref)}
							style={styles.otpInput}
							value={digit}
							onChangeText={(value) => handleOtpChange(index, value)}
							onKeyPress={({ nativeEvent }) => handleOtpKeyPress(index, nativeEvent.key)}
							keyboardType="number-pad"
							maxLength={1}
							editable={!loading}
							selectTextOnFocus
						/>
					))}
				</View>

				{/* New Password Input */}
				<View style={styles.inputContainer}>
					<Ionicons name="lock-closed-outline" size={20} color="#6B7280" style={styles.inputIcon} />
					<TextInput
						placeholder="New Password (min 6 characters)"
						style={styles.input}
						secureTextEntry={!showPassword}
						value={newPassword}
						onChangeText={(text) => {
							setNewPassword(text);
							setError('');
						}}
						editable={!loading}
					/>
					<TouchableOpacity
						onPress={() => setShowPassword(!showPassword)}
						style={styles.eyeIcon}
					>
						<Ionicons
							name={showPassword ? 'eye-outline' : 'eye-off-outline'}
							size={20}
							color="#6B7280"
						/>
					</TouchableOpacity>
				</View>

				{/* Confirm Password Input */}
				<View style={styles.inputContainer}>
					<Ionicons name="lock-closed-outline" size={20} color="#6B7280" style={styles.inputIcon} />
					<TextInput
						placeholder="Confirm New Password"
						style={styles.input}
						secureTextEntry={!showConfirmPassword}
						value={confirmPassword}
						onChangeText={(text) => {
							setConfirmPassword(text);
							setError('');
						}}
						editable={!loading}
					/>
					<TouchableOpacity
						onPress={() => setShowConfirmPassword(!showConfirmPassword)}
						style={styles.eyeIcon}
					>
						<Ionicons
							name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
							size={20}
							color="#6B7280"
						/>
					</TouchableOpacity>
				</View>

				<TouchableOpacity
					style={[
						styles.primaryBtn,
						(otp.join('').length !== 6 || !newPassword.trim() || !confirmPassword.trim() || loading) && styles.primaryBtnDisabled,
					]}
					onPress={handleResetPassword}
					disabled={otp.join('').length !== 6 || !newPassword.trim() || !confirmPassword.trim() || loading}
				>
					{loading ? (
						<ActivityIndicator color="#FFFFFF" />
					) : (
						<Text style={styles.primaryText}>Reset Password</Text>
					)}
				</TouchableOpacity>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingBottom: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	backButton: {
		padding: 4,
	},
	title: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
	},
	scrollView: {
		flex: 1,
	},
	content: {
		padding: 24,
		paddingBottom: 40,
	},
	subtitle: {
		fontSize: 16,
		color: '#6B7280',
		marginBottom: 24,
		textAlign: 'center',
	},
	otpContainer: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 24,
	},
	otpInput: {
		width: 50,
		height: 60,
		borderWidth: 2,
		borderColor: '#E5E7EB',
		borderRadius: 12,
		textAlign: 'center',
		fontSize: 24,
		fontWeight: '700',
		color: '#111827',
		backgroundColor: '#F9FAFB',
	},
	inputContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderRadius: 12,
		paddingHorizontal: 12,
		marginBottom: 16,
		backgroundColor: '#F9FAFB',
	},
	inputIcon: {
		marginRight: 8,
	},
	input: {
		flex: 1,
		paddingVertical: 14,
		fontSize: 16,
		color: '#111827',
	},
	eyeIcon: {
		padding: 4,
	},
	primaryBtn: {
		backgroundColor: '#4E87FF',
		paddingVertical: 16,
		borderRadius: 12,
		alignItems: 'center',
		marginTop: 8,
		marginBottom: 16,
	},
	primaryBtnDisabled: {
		opacity: 0.5,
	},
	primaryText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
	errorText: {
		color: '#EF4444',
		fontSize: 14,
		marginBottom: 16,
		textAlign: 'center',
	},
});
