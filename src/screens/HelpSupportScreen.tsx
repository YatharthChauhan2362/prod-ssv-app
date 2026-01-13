import React from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

const SUPPORT_EMAIL = 'info@ssv.com';
const SUPPORT_PHONE = '+91 98765 43210';

export default function HelpSupportScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();

	const handleEmailPress = () => {
		Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Support Request`);
	};

	const handlePhonePress = () => {
		Linking.openURL(`tel:${SUPPORT_PHONE.replace(/\s/g, '')}`);
	};

	const handleWhatsAppPress = () => {
		const phoneNumber = SUPPORT_PHONE.replace(/\s/g, '').replace('+', '');
		Linking.openURL(`https://wa.me/${phoneNumber}`);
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
				<Text style={styles.headerTitle}>Help & Support</Text>
				<View style={styles.placeholder} />
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
			>
				{/* Contact Information */}
				<View style={styles.sectionCard}>
					<Text style={styles.sectionTitle}>Contact Us</Text>
					<Text style={styles.sectionDescription}>
						Get in touch with us for any questions or support
					</Text>

					{/* Email */}
					<TouchableOpacity
						style={styles.contactItem}
						onPress={handleEmailPress}
						activeOpacity={0.7}
					>
						<View style={styles.contactIconContainer}>
							<Ionicons name="mail" size={24} color={PRIMARY_BLUE} />
						</View>
						<View style={styles.contactInfo}>
							<Text style={styles.contactLabel}>Email</Text>
							<Text style={styles.contactValue}>{SUPPORT_EMAIL}</Text>
						</View>
						<Ionicons name="chevron-forward" size={20} color={TEXT_SECONDARY} />
					</TouchableOpacity>

					<View style={styles.divider} />

					{/* Phone */}
					<TouchableOpacity
						style={styles.contactItem}
						onPress={handlePhonePress}
						activeOpacity={0.7}
					>
						<View style={styles.contactIconContainer}>
							<Ionicons name="call" size={24} color={PRIMARY_BLUE} />
						</View>
						<View style={styles.contactInfo}>
							<Text style={styles.contactLabel}>Phone</Text>
							<Text style={styles.contactValue}>{SUPPORT_PHONE}</Text>
						</View>
						<Ionicons name="chevron-forward" size={20} color={TEXT_SECONDARY} />
					</TouchableOpacity>

					<View style={styles.divider} />

					{/* WhatsApp */}
					<TouchableOpacity
						style={styles.contactItem}
						onPress={handleWhatsAppPress}
						activeOpacity={0.7}
					>
						<View style={styles.contactIconContainer}>
							<Ionicons name="logo-whatsapp" size={24} color="#25D366" />
						</View>
						<View style={styles.contactInfo}>
							<Text style={styles.contactLabel}>WhatsApp</Text>
							<Text style={styles.contactValue}>{SUPPORT_PHONE}</Text>
						</View>
						<Ionicons name="chevron-forward" size={20} color={TEXT_SECONDARY} />
					</TouchableOpacity>
				</View>

				{/* FAQ Section */}
				<View style={styles.sectionCard}>
					<Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
					
					<View style={styles.faqItem}>
						<Text style={styles.faqQuestion}>How do I access courses?</Text>
						<Text style={styles.faqAnswer}>
							Navigate to the Courses tab and select a subject. Choose a course and concept to view available videos.
						</Text>
					</View>

					<View style={styles.faqItem}>
						<Text style={styles.faqQuestion}>How do I download PDFs?</Text>
						<Text style={styles.faqAnswer}>
							Go to Notes tab, select a PDF, and tap the download button. Downloaded files will appear in Downloads section.
						</Text>
					</View>

					<View style={styles.faqItem}>
						<Text style={styles.faqQuestion}>How do I purchase courses?</Text>
						<Text style={styles.faqAnswer}>
							Tap on a course that requires payment. You'll be redirected to the payment gateway to complete the purchase.
						</Text>
					</View>

					<View style={styles.faqItem}>
						<Text style={styles.faqQuestion}>How do I track my progress?</Text>
						<Text style={styles.faqAnswer}>
							Go to Progress Report from the side menu to view your video watching statistics and completion rates.
						</Text>
					</View>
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
	placeholder: {
		width: 40,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 32,
	},
	sectionCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		marginBottom: 20,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 8,
	},
	sectionDescription: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginBottom: 20,
	},
	contactItem: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
	},
	contactIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 12,
		backgroundColor: 'rgba(78, 135, 255, 0.1)',
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	contactInfo: {
		flex: 1,
	},
	contactLabel: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		marginBottom: 4,
	},
	contactValue: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
	},
	divider: {
		height: 1,
		backgroundColor: '#E5E7EB',
		marginVertical: 8,
		marginLeft: 60,
	},
	faqItem: {
		marginBottom: 20,
		paddingBottom: 20,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	faqItemLast: {
		borderBottomWidth: 0,
		marginBottom: 0,
		paddingBottom: 0,
	},
	faqQuestion: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 8,
	},
	faqAnswer: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		lineHeight: 20,
	},
});
