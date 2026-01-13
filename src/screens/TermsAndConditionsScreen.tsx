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

export default function TermsAndConditionsScreen({ onBack }: Props) {
	const insets = useSafeAreaInsets();

	return (
		<View style={[styles.container, { paddingTop: insets.top }]}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={onBack} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color="#111827" />
				</TouchableOpacity>
				<Text style={styles.title}>Terms & Conditions</Text>
				<View style={{ width: 24 }} />
			</View>

			{/* Content */}
			<ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
				<Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
				<Text style={styles.paragraph}>
					By accessing and using the SSV Learning application, you accept and agree to be bound by the terms and provision of this agreement.
				</Text>

				<Text style={styles.sectionTitle}>2. Use License</Text>
				<Text style={styles.paragraph}>
					Permission is granted to temporarily access the materials on SSV Learning's application for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
				</Text>
				<Text style={styles.bulletPoint}>• Modify or copy the materials</Text>
				<Text style={styles.bulletPoint}>• Use the materials for any commercial purpose</Text>
				<Text style={styles.bulletPoint}>• Attempt to decompile or reverse engineer any software</Text>
				<Text style={styles.bulletPoint}>• Remove any copyright or other proprietary notations</Text>

				<Text style={styles.sectionTitle}>3. Account Registration</Text>
				<Text style={styles.paragraph}>
					You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account.
				</Text>

				<Text style={styles.sectionTitle}>4. Course Access and Payments</Text>
				<Text style={styles.paragraph}>
					Access to paid courses requires successful payment. Free courses are available to all registered users. Users with registration codes may receive free access to all courses as determined by the administrator. Course access is filtered by standard (11 or 12) - students only see content matching their standard.
				</Text>

				<Text style={styles.sectionTitle}>5. Intellectual Property</Text>
				<Text style={styles.paragraph}>
					All course materials, including videos, PDFs, and other content, are the property of SSV Learning and are protected by copyright laws. You may not reproduce, distribute, or share these materials without explicit permission.
				</Text>

				<Text style={styles.sectionTitle}>6. Prohibited Activities</Text>
				<Text style={styles.paragraph}>You agree not to:</Text>
				<Text style={styles.bulletPoint}>• Record, screenshot, or share course content</Text>
				<Text style={styles.bulletPoint}>• Use automated systems to access the platform</Text>
				<Text style={styles.bulletPoint}>• Interfere with the security or functionality of the application</Text>
				<Text style={styles.bulletPoint}>• Share your account credentials with others</Text>

				<Text style={styles.sectionTitle}>7. Refund Policy</Text>
				<Text style={styles.paragraph}>
					All course purchases are final. Refunds may be considered on a case-by-case basis at the discretion of SSV Learning administration.
				</Text>

				<Text style={styles.sectionTitle}>8. Limitation of Liability</Text>
				<Text style={styles.paragraph}>
					SSV Learning shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use or inability to use the service.
				</Text>

				<Text style={styles.sectionTitle}>9. Modifications</Text>
				<Text style={styles.paragraph}>
					SSV Learning reserves the right to revise these terms at any time without notice. By using this application, you are agreeing to be bound by the then current version of these Terms and Conditions.
				</Text>

				<Text style={styles.sectionTitle}>10. Contact Information</Text>
				<Text style={styles.paragraph}>
					For questions regarding these Terms and Conditions, please contact us at info@ssv.com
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
