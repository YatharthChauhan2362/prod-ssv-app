import React, { useState, useMemo } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Image,
	Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 60) / 2; // 2 columns with padding

const FILTER_TABS = ['All Notes', 'Chemistry', 'Physics', 'Mathematics', 'Recently Viewed', 'Downloaded'];

// Mock notes data - will be replaced with Supabase queries
const mockNotes = [
	{
		id: 'n1',
		title: 'Kinematics Fundamentals',
		subject: 'Physics',
		thumbnail: null,
		chapter: 'Motion in One Dimension',
		downloads: 1250,
		isDownloaded: false,
		lastViewed: null
	},
	{
		id: 'n2',
		title: 'Organic Chemistry Basics',
		subject: 'Chemistry',
		thumbnail: null,
		chapter: 'Hydrocarbons',
		downloads: 980,
		isDownloaded: true,
		lastViewed: '2 hours ago'
	},
	{
		id: 'n3',
		title: 'Differential Calculus',
		subject: 'Mathematics',
		thumbnail: null,
		chapter: 'Limits & Derivatives',
		downloads: 1450,
		isDownloaded: false,
		lastViewed: '1 day ago'
	},
	{
		id: 'n4',
		title: 'Thermodynamics',
		subject: 'Physics',
		thumbnail: null,
		chapter: 'Heat & Energy',
		downloads: 1100,
		isDownloaded: true,
		lastViewed: null
	},
	{
		id: 'n5',
		title: 'Chemical Bonding',
		subject: 'Chemistry',
		thumbnail: null,
		chapter: 'Ionic & Covalent Bonds',
		downloads: 890,
		isDownloaded: false,
		lastViewed: '3 hours ago'
	},
	{
		id: 'n6',
		title: 'Integration Techniques',
		subject: 'Mathematics',
		thumbnail: null,
		chapter: 'Calculus',
		downloads: 1320,
		isDownloaded: true,
		lastViewed: '5 hours ago'
	},
	{
		id: 'n7',
		title: 'Electromagnetic Waves',
		subject: 'Physics',
		thumbnail: null,
		chapter: 'Wave Optics',
		downloads: 750,
		isDownloaded: false,
		lastViewed: null
	},
	{
		id: 'n8',
		title: 'Equilibrium & Reactions',
		subject: 'Chemistry',
		thumbnail: null,
		chapter: 'Chemical Equilibrium',
		downloads: 1020,
		isDownloaded: false,
		lastViewed: null
	}
];

const subjectColors: Record<string, { bg: string; accent: string; icon: string }> = {
	Physics: { bg: '#FEE2E2', accent: '#EF4444', icon: '⚛️' },
	Chemistry: { bg: '#DCFCE7', accent: '#10B981', icon: '🧪' },
	Mathematics: { bg: '#E0E7FF', accent: '#4F46E5', icon: '📐' }
};

export default function NotesScreen() {
	const [selectedFilter, setSelectedFilter] = useState('All Notes');

	const filteredNotes = useMemo(() => {
		if (selectedFilter === 'All Notes') {
			return mockNotes;
		}
		if (selectedFilter === 'Recently Viewed') {
			return mockNotes.filter(note => note.lastViewed !== null);
		}
		if (selectedFilter === 'Downloaded') {
			return mockNotes.filter(note => note.isDownloaded);
		}
		return mockNotes.filter(note => note.subject === selectedFilter);
	}, [selectedFilter]);

	return (
		<View style={styles.container}>
			<ScrollView
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Header */}
				<View style={styles.header}>
					<Text style={styles.headerTitle}>Notes</Text>
					<Text style={styles.headerSubtitle}>Study materials and resources</Text>
				</View>

				{/* Filter Tabs */}
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.filterContainer}
				>
					{FILTER_TABS.map((filter) => {
						const isActive = selectedFilter === filter;
						return (
							<TouchableOpacity
								key={filter}
								style={[styles.filterTab, isActive && styles.filterTabActive]}
								onPress={() => setSelectedFilter(filter)}
							>
								<Text style={[styles.filterText, isActive && styles.filterTextActive]}>
									{filter}
								</Text>
							</TouchableOpacity>
						);
					})}
				</ScrollView>

				{/* Notes Grid */}
				<View style={styles.notesGrid}>
					{filteredNotes.length === 0 ? (
						<View style={styles.emptyState}>
							<Ionicons name="document-text-outline" size={64} color="#D1D5DB" />
							<Text style={styles.emptyTitle}>No notes found</Text>
							<Text style={styles.emptySubtitle}>
								{selectedFilter === 'Recently Viewed'
									? 'You haven\'t viewed any notes yet'
									: selectedFilter === 'Downloaded'
									? 'No downloaded notes'
									: 'No notes available for this subject'}
							</Text>
						</View>
					) : (
						filteredNotes.map((note) => {
							const colors = subjectColors[note.subject] || {
								bg: '#F3F4F6',
								accent: '#6B7280',
								icon: '📄'
							};
							return (
								<TouchableOpacity
									key={note.id}
									style={styles.noteCard}
									activeOpacity={0.8}
								>
									{/* Thumbnail Preview */}
									<View style={[styles.thumbnailContainer, { backgroundColor: colors.bg }]}>
										{note.thumbnail ? (
											<Image
												source={{ uri: note.thumbnail }}
												style={styles.thumbnail}
												resizeMode="cover"
											/>
										) : (
											<View style={styles.thumbnailPlaceholder}>
												<Text style={styles.thumbnailIcon}>{colors.icon}</Text>
												<Ionicons
													name="document-text"
													size={32}
													color={colors.accent}
													style={styles.thumbnailIconSvg}
												/>
											</View>
										)}
										{note.isDownloaded && (
											<View style={styles.downloadedBadge}>
												<Ionicons name="checkmark-circle" size={16} color="#10B981" />
											</View>
										)}
									</View>

									{/* Note Info */}
									<View style={styles.noteInfo}>
										<View style={styles.subjectBadge}>
											<View
												style={[
													styles.subjectDot,
													{ backgroundColor: colors.accent }
												]}
											/>
											<Text
												style={[styles.subjectText, { color: colors.accent }]}
											>
												{note.subject}
											</Text>
										</View>
										<Text style={styles.noteTitle} numberOfLines={2}>
											{note.title}
										</Text>
										<Text style={styles.noteChapter} numberOfLines={1}>
											{note.chapter}
										</Text>
										<View style={styles.noteFooter}>
											<View style={styles.downloadInfo}>
												<Ionicons name="download-outline" size={14} color="#6B7280" />
												<Text style={styles.downloadCount}>{note.downloads}</Text>
											</View>
											{note.lastViewed && (
												<Text style={styles.lastViewed}>{note.lastViewed}</Text>
											)}
										</View>
									</View>

									{/* Action Button */}
									<TouchableOpacity
										style={[styles.actionButton, { backgroundColor: colors.accent }]}
									>
										<Ionicons name="arrow-down" size={18} color="#FFFFFF" />
									</TouchableOpacity>
								</TouchableOpacity>
							);
						})
					)}
				</View>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF'
	},
	scrollContent: {
		paddingBottom: 100
	},
	header: {
		paddingHorizontal: 20,
		paddingTop: 20,
		paddingBottom: 16
	},
	headerTitle: {
		fontSize: 28,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4
	},
	headerSubtitle: {
		fontSize: 14,
		color: '#6B7280'
	},
	filterContainer: {
		paddingHorizontal: 20,
		paddingVertical: 12,
		gap: 10
	},
	filterTab: {
		paddingHorizontal: 18,
		paddingVertical: 10,
		borderRadius: 20,
		backgroundColor: '#F3F4F6',
		marginRight: 8
	},
	filterTabActive: {
		backgroundColor: '#111827'
	},
	filterText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#6B7280'
	},
	filterTextActive: {
		color: '#FFFFFF'
	},
	notesGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		paddingHorizontal: 20,
		gap: 16
	},
	noteCard: {
		width: CARD_WIDTH,
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		overflow: 'hidden',
		borderWidth: 1,
		borderColor: '#E5E7EB',
		marginBottom: 8,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.05,
		shadowRadius: 8,
		elevation: 2
	},
	thumbnailContainer: {
		width: '100%',
		height: 140,
		position: 'relative',
		justifyContent: 'center',
		alignItems: 'center'
	},
	thumbnail: {
		width: '100%',
		height: '100%'
	},
	thumbnailPlaceholder: {
		width: '100%',
		height: '100%',
		justifyContent: 'center',
		alignItems: 'center',
		position: 'relative'
	},
	thumbnailIcon: {
		fontSize: 48,
		position: 'absolute'
	},
	thumbnailIconSvg: {
		opacity: 0.3
	},
	downloadedBadge: {
		position: 'absolute',
		top: 8,
		right: 8,
		backgroundColor: '#FFFFFF',
		borderRadius: 12,
		padding: 4,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.1,
		shadowRadius: 2,
		elevation: 2
	},
	noteInfo: {
		padding: 12
	},
	subjectBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 8
	},
	subjectDot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		marginRight: 6
	},
	subjectText: {
		fontSize: 11,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5
	},
	noteTitle: {
		fontSize: 15,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4,
		lineHeight: 20
	},
	noteChapter: {
		fontSize: 12,
		color: '#6B7280',
		marginBottom: 8
	},
	noteFooter: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	downloadInfo: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4
	},
	downloadCount: {
		fontSize: 11,
		color: '#6B7280',
		fontWeight: '500'
	},
	lastViewed: {
		fontSize: 10,
		color: '#9CA3AF'
	},
	actionButton: {
		position: 'absolute',
		bottom: 12,
		right: 12,
		width: 36,
		height: 36,
		borderRadius: 18,
		justifyContent: 'center',
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 4
	},
	emptyState: {
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 80,
		paddingHorizontal: 40
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginTop: 16,
		marginBottom: 8
	},
	emptySubtitle: {
		fontSize: 14,
		color: '#6B7280',
		textAlign: 'center'
	}
});

