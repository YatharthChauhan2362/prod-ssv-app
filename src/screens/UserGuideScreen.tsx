import React, { useState } from 'react';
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

const guideSections = [
	{
		id: 'getting-started',
		title: 'Getting Started',
		icon: 'rocket-outline',
		content: [
			{ type: 'heading', text: 'Creating an Account' },
			{ type: 'text', text: '1. Open the app and tap "Login / Sign Up"' },
			{ type: 'text', text: '2. Tap "Create an account"' },
			{ type: 'text', text: '3. Fill in your details: Name, Email, Phone, State, District, Standard, and Password' },
			{ type: 'text', text: '4. If you have a registration code, enter it to get free access' },
			{ type: 'text', text: '5. Complete OTP verification' },
			{ type: 'text', text: '6. You\'re all set!' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Logging In' },
			{ type: 'text', text: '1. Enter your Student ID or Email' },
			{ type: 'text', text: '2. Enter your Password' },
			{ type: 'text', text: '3. Optionally check "Remember me" to stay logged in' },
			{ type: 'text', text: '4. Tap "Login"' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Forgot Password?' },
			{ type: 'text', text: '1. Tap "Forgot Password?" on the login screen' },
			{ type: 'text', text: '2. Enter your Student ID or Email' },
			{ type: 'text', text: '3. Check your email for an OTP' },
			{ type: 'text', text: '4. Enter the OTP and set a new password' },
		],
	},
	{
		id: 'home',
		title: 'Home Screen',
		icon: 'home-outline',
		content: [
			{ type: 'text', text: 'The Home screen is your main dashboard where you can:' },
			{ type: 'bullet', text: 'Quick Access: Jump to Courses, Notes, Live Sessions, and Tests' },
			{ type: 'bullet', text: 'View Notifications: See updates about new courses, PDFs, and progress reports' },
			{ type: 'bullet', text: 'Access Profile: Tap your name at the top to view/edit your profile' },
			{ type: 'bullet', text: 'Side Menu: Tap the menu icon (☰) to access Downloads, Purchases, Progress Report, Edit Profile, Help & Support, and Notifications' },
		],
	},
	{
		id: 'courses',
		title: 'Courses',
		icon: 'book-outline',
		content: [
			{ type: 'heading', text: 'Browsing Courses' },
			{ type: 'text', text: '1. Tap "Course" in the bottom navigation' },
			{ type: 'text', text: '2. Select a Subject (Physics, Chemistry, or Mathematics)' },
			{ type: 'text', text: '3. Choose a Concept (e.g., THEORY GM, PDF, NEET DPP)' },
			{ type: 'text', text: '4. Browse available courses for your standard' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Watching Videos' },
			{ type: 'text', text: '1. Tap on any course to view details' },
			{ type: 'text', text: '2. Tap "Watch Video" to start' },
			{ type: 'text', text: '3. Use video controls to play/pause, adjust volume, seek, and view in fullscreen' },
			{ type: 'text', text: '4. Your progress is automatically saved' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Course Features' },
			{ type: 'bullet', text: 'Free Courses: Marked with a "Free" badge' },
			{ type: 'bullet', text: 'Paid Courses: Show the price - tap to purchase' },
			{ type: 'bullet', text: 'Progress Tracking: See how much you\'ve watched' },
			{ type: 'bullet', text: 'Standard Filtering: Only see courses for your standard' },
		],
	},
	{
		id: 'notes',
		title: 'Notes (PDFs)',
		icon: 'document-text-outline',
		content: [
			{ type: 'heading', text: 'Accessing Notes' },
			{ type: 'text', text: '1. Tap "Notes" in the bottom navigation' },
			{ type: 'text', text: '2. Select a Subject (Physics, Chemistry, or Mathematics)' },
			{ type: 'text', text: '3. Browse available PDFs for your standard' },
			{ type: 'text', text: '4. Tap any PDF to open and read' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'PDF Features' },
			{ type: 'bullet', text: 'Download: Save PDFs for offline reading' },
			{ type: 'bullet', text: 'View Online: Read directly in the app' },
			{ type: 'bullet', text: 'Standard Filtering: Only see PDFs for your standard' },
		],
	},
	{
		id: 'downloads',
		title: 'Downloads',
		icon: 'download-outline',
		content: [
			{ type: 'heading', text: 'Viewing Downloads' },
			{ type: 'text', text: '1. Open the side menu (☰)' },
			{ type: 'text', text: '2. Tap "Downloads"' },
			{ type: 'text', text: '3. See all your downloaded files (videos and PDFs)' },
			{ type: 'text', text: '4. Tap any file to open it' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Managing Downloads' },
			{ type: 'bullet', text: 'Files are stored locally on your device' },
			{ type: 'bullet', text: 'Download progress is tracked automatically' },
			{ type: 'bullet', text: 'You can view download history' },
		],
	},
	{
		id: 'purchases',
		title: 'Purchases',
		icon: 'card-outline',
		content: [
			{ type: 'heading', text: 'Viewing Purchases' },
			{ type: 'text', text: '1. Open the side menu (☰)' },
			{ type: 'text', text: '2. Tap "Purchases"' },
			{ type: 'text', text: '3. See all courses you\'ve purchased' },
			{ type: 'text', text: '4. Access purchased courses anytime' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Free Access' },
			{ type: 'text', text: 'If you registered with a code, you\'ll see:' },
			{ type: 'bullet', text: '"Already have paid plan" message' },
			{ type: 'bullet', text: 'Free access to all courses until the expiry date' },
			{ type: 'bullet', text: 'No need to purchase individual courses' },
		],
	},
	{
		id: 'progress',
		title: 'Progress Report',
		icon: 'stats-chart-outline',
		content: [
			{ type: 'heading', text: 'Tracking Your Progress' },
			{ type: 'text', text: '1. Open the side menu (☰)' },
			{ type: 'text', text: '2. Tap "Progress Report"' },
			{ type: 'text', text: '3. View videos watched, total watch time, completion percentage, and last watched dates' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Features' },
			{ type: 'bullet', text: 'Automatic progress tracking' },
			{ type: 'bullet', text: 'Detailed statistics per video' },
			{ type: 'bullet', text: 'Completion status for each course' },
		],
	},
	{
		id: 'profile',
		title: 'Profile Management',
		icon: 'person-outline',
		content: [
			{ type: 'heading', text: 'Viewing Profile' },
			{ type: 'text', text: '1. Tap your name at the top of Home screen, OR' },
			{ type: 'text', text: '2. Open side menu → Tap "Profile"' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Editing Profile' },
			{ type: 'text', text: '1. Open side menu → Tap "Edit Profile"' },
			{ type: 'text', text: '2. Update Name, Email, Phone, State, District, or Standard' },
			{ type: 'text', text: '3. Tap "Save" to update' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Profile Picture' },
			{ type: 'bullet', text: 'Tap your profile picture to upload a new one' },
			{ type: 'bullet', text: 'Choose from your device\'s photo library' },
			{ type: 'bullet', text: 'Picture is stored locally' },
		],
	},
	{
		id: 'notifications',
		title: 'Notifications',
		icon: 'notifications-outline',
		content: [
			{ type: 'heading', text: 'Viewing Notifications' },
			{ type: 'text', text: '1. Tap the notification icon (🔔) in the header' },
			{ type: 'text', text: '2. See all your notifications: new courses, PDFs, progress reports, downloads, and other updates' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Notification Features' },
			{ type: 'bullet', text: 'Mark as Read: Tap a notification to mark it read' },
			{ type: 'bullet', text: 'Mark All Read: Button at the top' },
			{ type: 'bullet', text: 'Delete: Swipe or tap delete icon' },
			{ type: 'bullet', text: 'Navigate: Tap to go to related content' },
		],
	},
	{
		id: 'help',
		title: 'Help & Support',
		icon: 'help-circle-outline',
		content: [
			{ type: 'heading', text: 'Getting Help' },
			{ type: 'text', text: '1. Open side menu → Tap "Help & Support"' },
			{ type: 'text', text: '2. Contact us via Email, Phone, or WhatsApp' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Contact Information' },
			{ type: 'bullet', text: 'Email: info@ssv.com' },
			{ type: 'bullet', text: 'Phone: +91 98765 43210' },
			{ type: 'bullet', text: 'WhatsApp: Available in Help & Support screen' },
		],
	},
	{
		id: 'tips',
		title: 'Tips & Best Practices',
		icon: 'bulb-outline',
		content: [
			{ type: 'heading', text: 'For Better Learning' },
			{ type: 'bullet', text: 'Download for Offline: Download videos and PDFs when on WiFi' },
			{ type: 'bullet', text: 'Track Progress: Regularly check your progress report' },
			{ type: 'bullet', text: 'Stay Updated: Enable notifications for new content' },
			{ type: 'bullet', text: 'Organize: Use the standard filter to focus on your level' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Performance Tips' },
			{ type: 'bullet', text: 'Clear Cache: If app is slow, restart it' },
			{ type: 'bullet', text: 'Update App: Keep the app updated for best performance' },
			{ type: 'bullet', text: 'Stable Connection: Use WiFi for video streaming' },
		],
	},
];

export default function UserGuideScreen({ onBack }: Props) {
	const insets = useSafeAreaInsets();
	const [expandedSection, setExpandedSection] = useState<string | null>('getting-started');

	const toggleSection = (sectionId: string) => {
		setExpandedSection(expandedSection === sectionId ? null : sectionId);
	};

	const renderContent = (content: any[]) => {
		return content.map((item, index) => {
			if (item.type === 'heading') {
				return (
					<Text key={index} style={styles.contentHeading}>
						{item.text}
					</Text>
				);
			} else if (item.type === 'text') {
				return (
					<Text key={index} style={styles.contentText}>
						{item.text}
					</Text>
				);
			} else if (item.type === 'bullet') {
				return (
					<View key={index} style={styles.bulletRow}>
						<Text style={styles.bullet}>•</Text>
						<Text style={styles.bulletText}>{item.text}</Text>
					</View>
				);
			} else if (item.type === 'spacer') {
				return <View key={index} style={styles.spacer} />;
			}
			return null;
		});
	};

	return (
		<View style={[styles.container, { paddingTop: insets.top }]}>
			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={onBack} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color="#111827" />
				</TouchableOpacity>
				<Text style={styles.title}>User Guide</Text>
				<View style={{ width: 40 }} />
			</View>

			<ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
				<View style={styles.introSection}>
					<Ionicons name="book-outline" size={48} color="#4E87FF" />
					<Text style={styles.introTitle}>Welcome to SSV Classes!</Text>
					<Text style={styles.introText}>
						This comprehensive guide will help you get the most out of the app. Tap on any section to learn more.
					</Text>
				</View>

				{guideSections.map((section) => {
					const isExpanded = expandedSection === section.id;
					return (
						<View key={section.id} style={styles.sectionCard}>
							<TouchableOpacity
								style={styles.sectionHeader}
								onPress={() => toggleSection(section.id)}
								activeOpacity={0.7}
							>
								<View style={styles.sectionHeaderLeft}>
									<View style={styles.iconContainer}>
										<Ionicons name={section.icon as any} size={24} color="#4E87FF" />
									</View>
									<Text style={styles.sectionTitle}>{section.title}</Text>
								</View>
								<Ionicons
									name={isExpanded ? 'chevron-up' : 'chevron-down'}
									size={24}
									color="#6B7280"
								/>
							</TouchableOpacity>

							{isExpanded && (
								<View style={styles.sectionContent}>
									{renderContent(section.content)}
								</View>
							)}
						</View>
					);
				})}

				<View style={styles.footer}>
					<Text style={styles.footerText}>
						Need more help? Contact us at info@ssv.com
					</Text>
				</View>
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
		backgroundColor: '#FFFFFF',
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
	scrollContent: {
		padding: 20,
		paddingBottom: 40,
	},
	introSection: {
		alignItems: 'center',
		paddingVertical: 32,
		paddingHorizontal: 20,
		marginBottom: 24,
		backgroundColor: '#F0F7FF',
		borderRadius: 16,
	},
	introTitle: {
		fontSize: 24,
		fontWeight: '700',
		color: '#111827',
		marginTop: 16,
		marginBottom: 8,
		textAlign: 'center',
	},
	introText: {
		fontSize: 16,
		color: '#6B7280',
		textAlign: 'center',
		lineHeight: 24,
	},
	sectionCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 12,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		overflow: 'hidden',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.05,
		shadowRadius: 2,
		elevation: 2,
	},
	sectionHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		padding: 16,
	},
	sectionHeaderLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		flex: 1,
	},
	iconContainer: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: '#F0F7FF',
		alignItems: 'center',
		justifyContent: 'center',
		marginRight: 12,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '600',
		color: '#111827',
		flex: 1,
	},
	sectionContent: {
		paddingHorizontal: 16,
		paddingBottom: 16,
		borderTopWidth: 1,
		borderTopColor: '#F3F4F6',
	},
	contentHeading: {
		fontSize: 16,
		fontWeight: '700',
		color: '#111827',
		marginTop: 16,
		marginBottom: 8,
	},
	contentText: {
		fontSize: 14,
		color: '#374151',
		lineHeight: 22,
		marginBottom: 8,
	},
	bulletRow: {
		flexDirection: 'row',
		marginBottom: 8,
		paddingLeft: 8,
	},
	bullet: {
		fontSize: 16,
		color: '#4E87FF',
		marginRight: 8,
		fontWeight: '700',
	},
	bulletText: {
		fontSize: 14,
		color: '#374151',
		lineHeight: 22,
		flex: 1,
	},
	spacer: {
		height: 16,
	},
	footer: {
		marginTop: 24,
		padding: 20,
		backgroundColor: '#F9FAFB',
		borderRadius: 12,
		alignItems: 'center',
	},
	footerText: {
		fontSize: 14,
		color: '#6B7280',
		textAlign: 'center',
	},
});
