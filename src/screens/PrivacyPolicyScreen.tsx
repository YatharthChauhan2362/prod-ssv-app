import React from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
	onBack: () => void;
};

export default function PrivacyPolicyScreen({ onBack }: Props) {
	const insets = useSafeAreaInsets();

	return (
		<View style={[styles.container, { paddingTop: insets.top }]}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={onBack} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color="#111827" />
				</TouchableOpacity>
				<Text style={styles.title}>Privacy Policy</Text>
				<View style={{ width: 24 }} />
			</View>

			{/* Content */}
			<ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
				<Text style={styles.sectionTitle}>1. Information We Collect</Text>
				<Text style={styles.paragraph}>
					We collect information that you provide directly to us, including:
				</Text>
				<Text style={styles.bulletPoint}>• Personal information (name, email, phone number, student ID)</Text>
				<Text style={styles.bulletPoint}>• Account credentials (password - stored securely)</Text>
				<Text style={styles.bulletPoint}>• Educational information (standard, state, district)</Text>
				<Text style={styles.bulletPoint}>• Usage data (courses accessed, progress, downloads)</Text>

				<Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
				<Text style={styles.paragraph}>
					We use the information we collect to:
				</Text>
				<Text style={styles.bulletPoint}>• Provide and maintain our educational services</Text>
				<Text style={styles.bulletPoint}>• Process payments and manage course access</Text>
				<Text style={styles.bulletPoint}>• Track your learning progress and provide reports</Text>
				<Text style={styles.bulletPoint}>• Send you notifications about new courses and updates</Text>
				<Text style={styles.bulletPoint}>• Respond to your inquiries and provide customer support</Text>

				<Text style={styles.sectionTitle}>3. Data Storage and Security</Text>
				<Text style={styles.paragraph}>
					Your data is stored securely in Google Sheets and Google Drive. We implement appropriate security measures to protect your personal information. However, no method of transmission over the internet is 100% secure.
				</Text>

				<Text style={styles.sectionTitle}>4. Data Sharing</Text>
				<Text style={styles.paragraph}>
					We do not sell, trade, or rent your personal information to third parties. Your data is only used for:
				</Text>
				<Text style={styles.bulletPoint}>• Providing educational services</Text>
				<Text style={styles.bulletPoint}>• Administrative purposes (by authorized SSV staff)</Text>
				<Text style={styles.bulletPoint}>• Legal compliance when required</Text>

				<Text style={styles.sectionTitle}>5. Your Rights</Text>
				<Text style={styles.paragraph}>
					You have the right to:
				</Text>
				<Text style={styles.bulletPoint}>• Access your personal information</Text>
				<Text style={styles.bulletPoint}>• Update or correct your information</Text>
				<Text style={styles.bulletPoint}>• Request deletion of your account</Text>
				<Text style={styles.bulletPoint}>• Opt-out of certain communications</Text>

				<Text style={styles.sectionTitle}>6. Cookies and Tracking</Text>
				<Text style={styles.paragraph}>
					We use local storage to maintain your session and preferences. This helps us provide a better user experience and remember your settings.
				</Text>

				<Text style={styles.sectionTitle}>7. Children's Privacy</Text>
				<Text style={styles.paragraph}>
					Our services are designed for students in standards 11-12. We take special care to protect the privacy of minors and comply with applicable privacy laws.
				</Text>

				<Text style={styles.sectionTitle}>8. Changes to This Policy</Text>
				<Text style={styles.paragraph}>
					We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date.
				</Text>

				<Text style={styles.sectionTitle}>9. Contact Us</Text>
				<Text style={styles.paragraph}>
					If you have any questions about this Privacy Policy, please contact us at info@ssv.com or call +91 98765 43210.
				</Text>

				<Text style={styles.lastUpdated}>Last Updated: {new Date().toLocaleDateString()}</Text>
			</ScrollView>
		</View>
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
		paddingVertical: 16,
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
		padding: 20,
		paddingBottom: 40,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginTop: 24,
		marginBottom: 12,
	},
	paragraph: {
		fontSize: 14,
		lineHeight: 22,
		color: '#374151',
		marginBottom: 16,
	},
	bulletPoint: {
		fontSize: 14,
		lineHeight: 22,
		color: '#374151',
		marginLeft: 16,
		marginBottom: 8,
	},
	lastUpdated: {
		fontSize: 12,
		color: '#6B7280',
		fontStyle: 'italic',
		marginTop: 32,
		textAlign: 'center',
	},
});
