import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';

type Props = {
	onLoggedIn: () => void;
	onBack: () => void;
	onCreateAccount?: () => void;
};

export default function LoginScreen({ onLoggedIn, onBack, onCreateAccount }: Props) {
	const navigation = useNavigation();
	const [studentId, setStudentId] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [rememberMe, setRememberMe] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	// Hardcoded credentials for testing (no Supabase required)
	const HARDCODED_USERS: Record<string, { password: string; name: string; role: 'user' | 'admin'; email: string; phone: string }> = {
		'ssv001': {
			password: 'Test1234',
			name: 'Test SSV Student',
			role: 'user',
			email: 'ssv001@ssv.local',
			phone: '+919876543210',
		},
		'ssv002': {
			password: 'Test1234',
			name: 'Test SSV Student 2',
			role: 'user',
			email: 'ssv002@ssv.local',
			phone: '+919876543211',
		},
	};

	const validateStudentId = (id: string) => {
		// Basic validation - can be enhanced
		return id.trim().length >= 3;
	};

	const handleLogin = async () => {
		if (!studentId.trim() || !password.trim()) {
			setError('Please fill in all fields');
			return;
		}

		// Allow email format for admin login (info@ssv.com)
		const isEmail = studentId.includes('@');
		if (!isEmail && !validateStudentId(studentId)) {
			setError('Please enter a valid Student ID or Email');
			return;
		}

		setLoading(true);
		setError('');

		try {
			// Use API for authentication
			let apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				setError('API URL not configured');
				setLoading(false);
				return;
			}

			// For web development: Try /dev endpoint first (better CORS support)
			// The /dev endpoint has better CORS handling for localhost development
			if (typeof window !== 'undefined' && apiUrl.includes('/exec')) {
				// Use /dev endpoint for web development to avoid CORS issues
				apiUrl = apiUrl.replace('/exec', '/dev');
			}

			// Add timeout for web requests (30 seconds)
			const controller = new AbortController();
			const timeoutId = setTimeout(() => controller.abort(), 30000);

			try {
				// Use simple fetch - avoid headers that trigger preflight
				const response = await fetch(apiUrl, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						action: 'login',
						studentId: studentId.trim(),
						email: isEmail ? studentId.trim() : undefined,
						password: password,
					}),
					signal: controller.signal,
				});

				clearTimeout(timeoutId);

				// Check if response is ok
				if (!response.ok) {
					throw new Error(`HTTP error! status: ${response.status}`);
				}

				const data = await response.json();

				if (data.success && data.user) {
					// Store session info in AsyncStorage
					await AsyncStorage.setItem('@auth_user', JSON.stringify(data.user));
					await AsyncStorage.setItem('@auth_session', 'active');

					if (rememberMe) {
						await AsyncStorage.setItem('@remember_me', 'true');
					}

					onLoggedIn();
				} else {
					setError(data.error || 'Invalid Student ID/Email or Password');
				}
			} catch (fetchError: any) {
				clearTimeout(timeoutId);

				// Handle specific error types
				if (fetchError.name === 'AbortError') {
					setError('Request timeout. Please check your internet connection and try again.');
				} else if (fetchError.message?.includes('Failed to fetch') || fetchError.message?.includes('NetworkError') || fetchError.message?.includes('CORS')) {
					// CORS error - provide helpful message
					if (typeof window !== 'undefined') {
						setError('CORS error: For web development, please use the /dev endpoint URL in your .env file, or ensure the Google Apps Script Web App is deployed with "Anyone" access. The /dev endpoint URL can be found in Apps Script under Deploy > Test deployments.');
					} else {
						setError('Network error. Please check your internet connection.');
					}
				} else {
					throw fetchError; // Re-throw to be caught by outer catch
				}
			}
		} catch (err: any) {
			console.error('Login error:', err);
			// Only show generic error if not already handled
			if (!error) {
				setError(err.message || 'An error occurred. Please try again.');
			}
		} finally {
			setLoading(false);
		}
	};

	const handleForgotPassword = () => {
		(navigation as any).navigate('ForgotPassword');
	};

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
			keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
		>
			<ScrollView
				contentContainerStyle={styles.scrollContent}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				<TouchableOpacity style={styles.backButton} onPress={onBack}>
					<Ionicons name="arrow-back" size={24} color="#111827" />
				</TouchableOpacity>

				<Text style={styles.title}>SSV Student Login</Text>
				<Text style={styles.subtitle}>
					Enter your Student ID or Email and password
				</Text>

				{error ? <Text style={styles.errorText}>{error}</Text> : null}

				<View style={styles.inputContainer}>
					<Ionicons name="person-outline" size={20} color="#6B7280" style={styles.inputIcon} />
					<TextInput
						placeholder="Student ID or Email"
						placeholderTextColor="#9CA3AF"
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

				<View style={styles.inputContainer}>
					<Ionicons name="lock-closed-outline" size={20} color="#6B7280" style={styles.inputIcon} />
					<TextInput
						placeholder="Password"
						placeholderTextColor="#9CA3AF"
						style={styles.input}
						secureTextEntry={!showPassword}
						value={password}
						onChangeText={(text) => {
							setPassword(text);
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

				<View style={styles.optionsRow}>
					<TouchableOpacity
						style={styles.checkboxContainer}
						onPress={() => setRememberMe(!rememberMe)}
						disabled={loading}
					>
						<View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
							{rememberMe && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
						</View>
						<Text style={styles.checkboxLabel}>Remember me</Text>
					</TouchableOpacity>

					<TouchableOpacity onPress={handleForgotPassword} disabled={loading}>
						<Text style={styles.forgotText}>Forgot Password?</Text>
					</TouchableOpacity>
				</View>

				<TouchableOpacity
					style={[
						styles.primaryBtn,
						(!studentId.trim() || !password.trim() || loading) && styles.primaryBtnDisabled,
					]}
					onPress={handleLogin}
					disabled={!studentId.trim() || !password.trim() || loading}
				>
					{loading ? (
						<ActivityIndicator color="#FFFFFF" />
					) : (
						<Text style={styles.primaryText}>Login</Text>
					)}
				</TouchableOpacity>

				{onCreateAccount ? (
					<TouchableOpacity
						style={styles.createAccountButton}
						onPress={onCreateAccount}
						disabled={loading}
					>
						<Text style={styles.createAccountText}>
							Don't have an account? <Text style={styles.createAccountLink}>Create an account</Text>
						</Text>
					</TouchableOpacity>
				) : (
					<Text style={styles.footerText}>
						Don't have credentials? Contact your admin
					</Text>
				)}

				{/* Terms and Policy Links */}
				<View style={styles.termsContainer}>
					<TouchableOpacity
						onPress={() => (navigation as any).navigate('Terms')}
						disabled={loading}
					>
						<Text style={styles.termsLink}>Terms & Conditions</Text>
					</TouchableOpacity>
					<Text style={styles.termsSeparator}> • </Text>
					<TouchableOpacity
						onPress={() => (navigation as any).navigate('Privacy')}
						disabled={loading}
					>
						<Text style={styles.termsLink}>Privacy Policy					</Text>
					</TouchableOpacity>
				</View>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	scrollContent: {
		padding: 24,
		paddingTop: 60,
		paddingBottom: 40,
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
		marginBottom: 32,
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
	optionsRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 24,
	},
	checkboxContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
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
	},
	forgotText: {
		color: '#4E87FF',
		fontSize: 14,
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
	footerText: {
		color: '#9CA3AF',
		fontSize: 13,
		textAlign: 'center',
	},
	createAccountButton: {
		marginTop: 8,
		paddingVertical: 12,
	},
	createAccountText: {
		color: '#6B7280',
		fontSize: 14,
		textAlign: 'center',
	},
	createAccountLink: {
		color: '#4E87FF',
		fontWeight: '600',
	},
	termsContainer: {
		flexDirection: 'row',
		justifyContent: 'center',
		alignItems: 'center',
		marginTop: 24,
		paddingTop: 16,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	termsLink: {
		color: '#4E87FF',
		fontSize: 13,
		fontWeight: '600',
	},
	termsSeparator: {
		color: '#9CA3AF',
		fontSize: 13,
	},
});


