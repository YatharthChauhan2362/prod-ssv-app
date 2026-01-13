import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

type Props = {
	onSSVStudent: () => void;
};

export default function AuthChoiceScreen({ onSSVStudent }: Props) {
	const navigation = useNavigation();

	return (
		<View style={styles.container}>
			{/* Logo */}
			<View style={styles.logoContainer}>
				<Image
					source={require('../../assets/ssv.jpg')}
					style={styles.logo}
					resizeMode="contain"
				/>
			</View>

			{/* Welcome Message */}
			<Text style={styles.welcomeText}>Welcome to SSV Classes</Text>
			<Text style={styles.subtitleText}>Choose your account type to continue</Text>

			{/* Buttons */}
			<View style={styles.buttonsContainer}>
				<TouchableOpacity style={styles.primaryButton} onPress={onSSVStudent} activeOpacity={0.8}>
					<View style={styles.buttonContent}>
						<Ionicons name="school" size={24} color="#FFFFFF" />
						<Text style={styles.primaryButtonText}>Login / Sign Up</Text>
					</View>
					<Text style={styles.buttonSubtext}>Login with your credentials or create a new account</Text>
				</TouchableOpacity>
			</View>

			{/* Footer */}
			<View style={styles.footerContainer}>
				<Text style={styles.footerText}>
					By continuing, you agree to our{' '}
					<Text 
						style={styles.footerLink}
						onPress={() => (navigation as any).navigate('Terms')}
					>
						Terms & Conditions
					</Text>
					{' '}and{' '}
					<Text 
						style={styles.footerLink}
						onPress={() => (navigation as any).navigate('Privacy')}
					>
						Privacy Policy
					</Text>
				</Text>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF',
		paddingHorizontal: 24,
		paddingTop: 60,
		paddingBottom: 40,
		justifyContent: 'center',
	},
	logoContainer: {
		alignItems: 'center',
		marginBottom: 32,
	},
	logo: {
		width: 100,
		height: 100,
		borderRadius: 50,
	},
	welcomeText: {
		fontSize: 28,
		fontWeight: '700',
		color: '#111827',
		textAlign: 'center',
		marginBottom: 8,
	},
	subtitleText: {
		fontSize: 16,
		color: '#6B7280',
		textAlign: 'center',
		marginBottom: 48,
	},
	buttonsContainer: {
		gap: 16,
		marginBottom: 32,
	},
	primaryButton: {
		backgroundColor: '#4E87FF',
		borderRadius: 16,
		padding: 20,
		elevation: 2,
		shadowColor: '#000',
		shadowOpacity: 0.1,
		shadowRadius: 8,
		shadowOffset: { width: 0, height: 2 },
	},
	buttonContent: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		marginBottom: 8,
	},
	primaryButtonText: {
		color: '#FFFFFF',
		fontSize: 18,
		fontWeight: '700',
	},
	buttonSubtext: {
		color: '#E0ECFF',
		fontSize: 13,
		textAlign: 'center',
	},
	secondaryButton: {
		backgroundColor: '#FFFFFF',
		borderWidth: 2,
		borderColor: '#4E87FF',
		borderRadius: 16,
		padding: 20,
	},
	secondaryButtonText: {
		color: '#4E87FF',
		fontSize: 18,
		fontWeight: '700',
	},
	buttonSubtextSecondary: {
		color: '#6B7280',
		fontSize: 13,
		textAlign: 'center',
	},
	footerContainer: {
		marginTop: 24,
		paddingTop: 16,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	footerText: {
		fontSize: 12,
		color: '#9CA3AF',
		textAlign: 'center',
		lineHeight: 18,
	},
	footerLink: {
		color: '#4E87FF',
		fontWeight: '600',
		textDecorationLine: 'underline',
	},
});


