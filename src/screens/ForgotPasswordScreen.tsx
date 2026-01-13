import React, { useState, useRef } from 'react';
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
	onBack: () => void;
	onOTPSent: (studentId: string, email: string) => void;
};

export default function ForgotPasswordScreen({ onBack, onOTPSent }: Props) {
	const insets = useSafeAreaInsets();
	const [studentId, setStudentId] = useState('');
	const [email, setEmail] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleSendOTP = async () => {
		if (!studentId.trim() && !email.trim()) {
			setError('Please enter either Student ID or Email');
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
					action: 'forgotPassword',
					studentId: studentId.trim() || undefined,
					email: email.trim() || undefined,
				}),
			});

			const data = await response.json();

			if (data.success) {
				// Navigate to OTP verification screen
				onOTPSent(studentId.trim() || email.trim(), email.trim() || '');
			} else {
				setError(data.error || 'Failed to send OTP. Please check your Student ID or Email.');
			}
		} catch (err: any) {
			console.error('Forgot password error:', err);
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
				<Text style={styles.title}>Forgot Password</Text>
				<View style={{ width: 40 }} />
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.content}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				<Text style={styles.subtitle}>
					Enter your Student ID or Email to receive an OTP for password reset
				</Text>

				{error ? <Text style={styles.errorText}>{error}</Text> : null}

				{/* Student ID Input */}
				<View style={styles.inputContainer}>
					<Ionicons name="person-outline" size={20} color="#6B7280" style={styles.inputIcon} />
					<TextInput
						placeholder="Student ID (optional if email provided)"
						style={styles.input}
						value={studentId}
						onChangeText={(text) => {
							setStudentId(text);
							setError('');
						}}
						editable={!loading}
						autoCapitalize="none"
					/>
				</View>

				<Text style={styles.orText}>OR</Text>

				{/* Email Input */}
				<View style={styles.inputContainer}>
					<Ionicons name="mail-outline" size={20} color="#6B7280" style={styles.inputIcon} />
					<TextInput
						placeholder="Email Address (optional if Student ID provided)"
						style={styles.input}
						value={email}
						onChangeText={(text) => {
							setEmail(text);
							setError('');
						}}
						editable={!loading}
						autoCapitalize="none"
						keyboardType="email-address"
					/>
				</View>

				<TouchableOpacity
					style={[
						styles.primaryBtn,
						((!studentId.trim() && !email.trim()) || loading) && styles.primaryBtnDisabled,
					]}
					onPress={handleSendOTP}
					disabled={(!studentId.trim() && !email.trim()) || loading}
				>
					{loading ? (
						<ActivityIndicator color="#FFFFFF" />
					) : (
						<Text style={styles.primaryText}>Send OTP</Text>
					)}
				</TouchableOpacity>

				<Text style={styles.infoText}>
					We'll send a 6-digit OTP to your registered email or phone number to reset your password.
				</Text>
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
	orText: {
		textAlign: 'center',
		color: '#9CA3AF',
		fontSize: 14,
		fontWeight: '600',
		marginBottom: 16,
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
	infoText: {
		color: '#6B7280',
		fontSize: 13,
		textAlign: 'center',
		lineHeight: 18,
	},
});
