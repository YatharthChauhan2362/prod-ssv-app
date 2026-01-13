import React, { useState, useRef } from 'react';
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
		id: 'dashboard',
		title: 'Admin Dashboard',
		icon: 'home-outline',
		content: [
			{ type: 'text', text: 'The Admin Dashboard provides a comprehensive overview of your platform:' },
			{ type: 'bullet', text: 'Total Users: See the number of registered students' },
			{ type: 'bullet', text: 'Purchased: Number of users who have made purchases' },
			{ type: 'bullet', text: 'Total Courses: Count of all available courses' },
			{ type: 'bullet', text: 'Total Videos: Number of video lectures' },
			{ type: 'bullet', text: 'Total PDFs: Number of study materials' },
			{ type: 'bullet', text: 'Growth Rate: Percentage of users who have purchased' },
			{ type: 'bullet', text: 'Users by Standard: Visual chart showing distribution across standards 11-12' },
		],
	},
	{
		id: 'generate-code',
		title: 'Generate Registration Code',
		icon: 'key-outline',
		content: [
			{ type: 'heading', text: 'Creating Codes' },
			{ type: 'text', text: '1. Navigate to "Generate Code" from the side menu' },
			{ type: 'text', text: '2. Select expiry type: Date or Duration' },
			{ type: 'text', text: '3. Set code expiry date/time' },
			{ type: 'text', text: '4. Set free access expiry date (when user\'s free access ends)' },
			{ type: 'text', text: '5. Select standard (11 or 12)' },
			{ type: 'text', text: '6. Tap "Generate" to create the code' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Code Features' },
			{ type: 'bullet', text: 'Codes are automatically copied to clipboard' },
			{ type: 'bullet', text: 'Codes are reusable until expiry' },
			{ type: 'bullet', text: 'Each code is linked to a specific standard' },
			{ type: 'bullet', text: 'View all generated codes in the Recent section' },
			{ type: 'bullet', text: 'Delete expired or unused codes' },
		],
	},
	{
		id: 'courses',
		title: 'Course Management',
		icon: 'book-outline',
		content: [
			{ type: 'heading', text: 'Creating Courses' },
			{ type: 'text', text: '1. Go to "Courses" from the side menu' },
			{ type: 'text', text: '2. Select subject: Physics, Chemistry, or Mathematics' },
			{ type: 'text', text: '3. Choose concept type (e.g., THEORY GM, PDF, NEET DPP)' },
			{ type: 'text', text: '4. Fill in course details:' },
			{ type: 'bullet', text: 'Chapter Name: Shown in course listings' },
			{ type: 'bullet', text: 'Video Name: Shown in video player' },
			{ type: 'bullet', text: 'Thumbnail URL: Google Drive URL for thumbnail' },
			{ type: 'bullet', text: 'Video URL: Google Drive URL for video' },
			{ type: 'bullet', text: 'Price: Course price (0 for free courses)' },
			{ type: 'bullet', text: 'Standard: Target standard (11 or 12)' },
			{ type: 'text', text: '5. Tap "Create" to add the course' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Managing Courses' },
			{ type: 'bullet', text: 'View all courses by subject and concept' },
			{ type: 'bullet', text: 'Edit existing courses' },
			{ type: 'bullet', text: 'Delete courses with confirmation' },
			{ type: 'bullet', text: 'Courses are automatically filtered by standard for students' },
		],
	},
	{
		id: 'pdfs',
		title: 'PDF Management',
		icon: 'document-text-outline',
		content: [
			{ type: 'heading', text: 'Uploading PDFs' },
			{ type: 'text', text: '1. Go to "PDF" from the side menu' },
			{ type: 'text', text: '2. Select subject: Physics, Chemistry, or Mathematics' },
			{ type: 'text', text: '3. Fill in PDF details:' },
			{ type: 'bullet', text: 'PDF Name: Display name for the PDF' },
			{ type: 'bullet', text: 'PDF URL: Google Drive URL for the PDF file' },
			{ type: 'bullet', text: 'File Name: Original file name' },
			{ type: 'bullet', text: 'Standard: Target standard (11 or 12)' },
			{ type: 'text', text: '4. Tap "Upload" to add the PDF' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Managing PDFs' },
			{ type: 'bullet', text: 'View all PDFs by subject' },
			{ type: 'bullet', text: 'Edit existing PDFs' },
			{ type: 'bullet', text: 'Delete PDFs with confirmation' },
			{ type: 'bullet', text: 'PDFs are automatically filtered by standard for students' },
		],
	},
	{
		id: 'security',
		title: 'Security Settings',
		icon: 'shield-outline',
		content: [
			{ type: 'heading', text: 'Security Features' },
			{ type: 'bullet', text: 'Change admin password' },
			{ type: 'bullet', text: 'Manage access controls' },
			{ type: 'bullet', text: 'View security logs' },
			{ type: 'bullet', text: 'Configure security settings' },
		],
	},
	{
		id: 'analytics',
		title: 'Analytics & Reports',
		icon: 'stats-chart-outline',
		content: [
			{ type: 'heading', text: 'Available Analytics' },
			{ type: 'bullet', text: 'User statistics by standard' },
			{ type: 'bullet', text: 'Purchase analytics' },
			{ type: 'bullet', text: 'Course and PDF counts' },
			{ type: 'bullet', text: 'Growth metrics' },
			{ type: 'bullet', text: 'Visual charts for data representation' },
		],
	},
	{
		id: 'tips',
		title: 'Best Practices',
		icon: 'bulb-outline',
		content: [
			{ type: 'heading', text: 'Content Management' },
			{ type: 'bullet', text: 'Use clear, descriptive course names' },
			{ type: 'bullet', text: 'Ensure Google Drive files are publicly accessible' },
			{ type: 'bullet', text: 'Set appropriate prices for paid courses' },
			{ type: 'bullet', text: 'Organize content by standard for better filtering' },
			{ type: 'spacer' },
			{ type: 'heading', text: 'Code Management' },
			{ type: 'bullet', text: 'Set reasonable expiry dates for codes' },
			{ type: 'bullet', text: 'Monitor code usage regularly' },
			{ type: 'bullet', text: 'Delete expired codes to keep the list clean' },
			{ type: 'bullet', text: 'Use standard-specific codes for targeted access' },
		],
	},
];

export default function AdminGuideScreen({ onBack }: Props) {
	const insets = useSafeAreaInsets();
	const scrollViewRef = useRef<ScrollView>(null);
	const sectionPositions = useRef<{ [key: string]: number }>({});
	const [expandedSection, setExpandedSection] = useState<string | null>('dashboard');

	const handleSectionLayout = (sectionId: string, event: any) => {
		const { y } = event.nativeEvent.layout;
		sectionPositions.current[sectionId] = y;
	};

	const toggleSection = (sectionId: string) => {
		const wasExpanded = expandedSection === sectionId;
		setExpandedSection(wasExpanded ? null : sectionId);
		
		// Scroll to the section after a brief delay to allow state update
		if (!wasExpanded) {
			setTimeout(() => {
				const position = sectionPositions.current[sectionId];
				if (position !== undefined && scrollViewRef.current) {
					scrollViewRef.current.scrollTo({ y: position - 20, animated: true });
				}
			}, 150);
		}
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
				<Text style={styles.title}>Admin Guide</Text>
				<View style={{ width: 40 }} />
			</View>

			<ScrollView 
				ref={scrollViewRef}
				style={styles.scrollView} 
				contentContainerStyle={styles.scrollContent}
			>
				<View style={styles.introSection}>
					<Ionicons name="shield-checkmark-outline" size={48} color="#4E87FF" />
					<Text style={styles.introTitle}>Admin Guide</Text>
					<Text style={styles.introText}>
						Learn how to manage courses, PDFs, registration codes, and view analytics. Tap on any section to learn more.
					</Text>
				</View>

				{guideSections.map((section) => {
					const isExpanded = expandedSection === section.id;
					return (
						<View 
							key={section.id} 
							style={styles.sectionCard}
							onLayout={(event) => handleSectionLayout(section.id, event)}
						>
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
						Need help? Contact support for assistance.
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
