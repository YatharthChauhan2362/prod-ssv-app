import React, { useState, useRef, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SignupData = {
	name: string;
	email: string;
	phone: string;
	password: string;
	whatsappUpdates: boolean;
};

type Props = {
	phone: string;
	signupData?: SignupData;
	onBack: () => void;
	onVerified: () => void;
};

export default function OTPScreen({ phone, signupData, onBack, onVerified }: Props) {
	const [otp, setOtp] = useState(['', '', '', '', '', '']);
	const [loading, setLoading] = useState(false);
	const [resendTimer, setResendTimer] = useState(60);
	const [canResend, setCanResend] = useState(false);
	const inputRefs = useRef<(TextInput | null)[]>([]);

	useEffect(() => {
		// Start resend timer
		const timer = setInterval(() => {
			setResendTimer((prev) => {
				if (prev <= 1) {
					setCanResend(true);
					return 0;
				}
				return prev - 1;
			});
		}, 1000);

		return () => clearInterval(timer);
	}, []);

	const handleOtpChange = (index: number, value: string) => {
		// Only allow numbers
		if (value && !/^\d+$/.test(value)) return;

		const newOtp = [...otp];
		newOtp[index] = value.slice(-1); // Only take last character
		setOtp(newOtp);

		// Auto-focus next input
		if (value && index < 5) {
			inputRefs.current[index + 1]?.focus();
		}

		// Auto-submit when all fields filled
		if (newOtp.every((digit) => digit !== '') && newOtp.length === 6) {
			handleVerify(newOtp.join(''));
		}
	};

	const handleKeyPress = (index: number, key: string) => {
		if (key === 'Backspace' && !otp[index] && index > 0) {
			inputRefs.current[index - 1]?.focus();
		}
	};

	const handleVerify = async (otpCode?: string) => {
		const code = otpCode || otp.join('');
		if (code.length !== 6) {
			Alert.alert('Error', 'Please enter the complete 6-digit code');
			return;
		}

		setLoading(true);
		try {
			// Simulate API call
			await new Promise((resolve) => setTimeout(resolve, 1000));

			// For testing: Accept any 6-digit code (no validation)
			// In production, this would verify with actual OTP service
			if (code.length === 6 && /^\d+$/.test(code)) {
				// If signupData exists, create account after OTP verification
				if (signupData) {
					// Store user session in AsyncStorage (hardcoded for testing)
					const userData = {
						id: `user_${Date.now()}`,
						name: signupData.name,
						email: signupData.email,
								phone: signupData.phone,
						role: 'user',
						loggedInAt: new Date().toISOString(),
					};

					await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
					await AsyncStorage.setItem('@auth_session', 'active');
				}

				// Success - user is verified
				onVerified();
			} else {
				Alert.alert('Error', 'Invalid OTP. Please enter a 6-digit number.');
				setOtp(['', '', '', '', '', '']);
				inputRefs.current[0]?.focus();
			}
		} catch (err: any) {
			Alert.alert('Error', err.message || 'Verification failed. Please try again.');
			setOtp(['', '', '', '', '', '']);
			inputRefs.current[0]?.focus();
		} finally {
			setLoading(false);
		}
	};

	const handleResend = async () => {
		if (!canResend) return;

		setCanResend(false);
		setResendTimer(60);
		setOtp(['', '', '', '', '', '']);
		inputRefs.current[0]?.focus();

		try {
			// Resend OTP
			// In production: await supabase.auth.resend({ type: 'sms', phone })
			Alert.alert('Success', 'OTP has been resent to your phone');
		} catch (err: any) {
			Alert.alert('Error', 'Failed to resend OTP. Please try again.');
		}
	};

	const maskedPhone = phone.replace(/(\d{2})(\d{3})(\d{4})/, '+91-XXXXX-$3');

	return (
		<View style={styles.container}>
			<TouchableOpacity style={styles.backButton} onPress={onBack}>
				<Ionicons name="arrow-back" size={24} color="#111827" />
			</TouchableOpacity>

			<Text style={styles.title}>Verify Your Number</Text>
			<Text style={styles.subtitle}>
				Enter the 6-digit code sent to {maskedPhone}
			</Text>

			<View style={styles.otpContainer}>
				{otp.map((digit, index) => (
					<TextInput
						key={index}
						ref={(ref) => (inputRefs.current[index] = ref)}
						style={[styles.otpInput, digit !== '' && styles.otpInputFilled]}
						value={digit}
						onChangeText={(value) => handleOtpChange(index, value)}
						onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
						keyboardType="number-pad"
						maxLength={1}
						editable={!loading}
						selectTextOnFocus
					/>
				))}
			</View>

			<TouchableOpacity
				style={styles.resendContainer}
				onPress={handleResend}
				disabled={!canResend || loading}
			>
				<Text style={[styles.resendText, !canResend && styles.resendTextDisabled]}>
					Didn't receive code?{' '}
					{canResend ? (
						<Text style={styles.resendLink}>Resend</Text>
					) : (
						<Text style={styles.resendTimer}>Resend in {resendTimer}s</Text>
					)}
				</Text>
			</TouchableOpacity>

			<TouchableOpacity
				style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
				onPress={() => handleVerify()}
				disabled={loading || otp.some((digit) => digit === '')}
			>
				{loading ? (
					<ActivityIndicator color="#FFFFFF" />
				) : (
					<Text style={styles.primaryText}>Verify</Text>
				)}
			</TouchableOpacity>

			<TouchableOpacity style={styles.editPhoneButton} onPress={onBack}>
				<Text style={styles.editPhoneText}>Edit phone number</Text>
			</TouchableOpacity>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF',
		padding: 24,
		paddingTop: 60,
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
		marginBottom: 8,
	},
	subtitle: {
		fontSize: 16,
		color: '#6B7280',
		marginBottom: 40,
	},
	otpContainer: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 32,
		gap: 12,
	},
	otpInput: {
		flex: 1,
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
	otpInputFilled: {
		borderColor: '#4E87FF',
		backgroundColor: '#FFFFFF',
	},
	resendContainer: {
		alignItems: 'center',
		marginBottom: 32,
	},
	resendText: {
		fontSize: 14,
		color: '#6B7280',
	},
	resendTextDisabled: {
		opacity: 0.5,
	},
	resendLink: {
		color: '#4E87FF',
		fontWeight: '600',
	},
	resendTimer: {
		color: '#9CA3AF',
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
	primaryText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
	editPhoneButton: {
		alignItems: 'center',
		paddingVertical: 12,
	},
	editPhoneText: {
		color: '#4E87FF',
		fontSize: 14,
		fontWeight: '600',
	},
});

