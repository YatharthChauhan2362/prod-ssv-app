import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
	RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const STANDARDS = ['11', '12'];

interface Course {
	id: string;
	subject: string;
	standard: string;
	courseName: string;
	price: number;
	thumbnailUrl: string;
	createdAt: string;
	expiryDate?: string;
	concept?: string;
	chapterNumber?: number;
}

interface Video {
	id: string;
	videoId?: string; // The actual videoId from API
	subject: string;
	standard: string;
	chapterNumber: number;
	concept: string;
	videoUrl: string;
	videoName: string;
	createdAt?: string;
}

interface PDF {
	id: string;
	subject: string;
	standard: string;
	pdfName: string;
	pdfUrl: string;
	fileName: string;
	createdAt: string;
	chapterNumber?: number;
	concept?: string;
	price?: number;
}

type ContentType = 'all' | 'course' | 'video' | 'pdf';
type ContentItem = (Course & { type: 'course' }) | (Video & { type: 'video' }) | (PDF & { type: 'pdf' });

type Props = {
	onLogout?: () => void;
};

export default function AdminUpdateScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const [menuVisible, setMenuVisible] = useState(false);
	const [contentType, setContentType] = useState<ContentType>('all');
	const [selectedSubject, setSelectedSubject] = useState<string>('');
	const [selectedStandard, setSelectedStandard] = useState<string>('');
	const [allContent, setAllContent] = useState<ContentItem[]>([]);
	const [filteredContent, setFilteredContent] = useState<ContentItem[]>([]);
	const [loading, setLoading] = useState(true); // Start with true to show loading initially
	const [refreshing, setRefreshing] = useState(false);

	useEffect(() => {
		loadAllContent();
	}, []);

	useEffect(() => {
		filterContent();
	}, [contentType, selectedSubject, selectedStandard, allContent]);

	const getApiUrl = (subject: string): string => {
		switch (subject) {
			case 'Physics':
				return process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
			case 'Chemistry':
				return process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
			case 'Mathematics':
				return process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
			default:
				return '';
		}
	};

	// Helper function to fetch with timeout
	const fetchWithTimeout = async (url: string, options: RequestInit, timeout = 10000): Promise<Response> => {
		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), timeout);

		try {
			const response = await fetch(url, {
				...options,
				signal: controller.signal,
			});
			clearTimeout(timeoutId);
			return response;
		} catch (error: any) {
			clearTimeout(timeoutId);
			if (error.name === 'AbortError') {
				throw new Error('Request timeout');
			}
			throw error;
		}
	};

	const loadAllContent = async (skipBackgroundRefresh = false) => {
		if (loading && !skipBackgroundRefresh) return;

		setLoading(true);
		setRefreshing(true);
		try {
			const contentItems: ContentItem[] = [];

			// Load courses from all subjects in parallel
			const coursePromises = SUBJECTS.map(async (subject) => {
				const apiUrl = getApiUrl(subject);
				if (!apiUrl) {
					console.warn(`No API URL configured for ${subject}`);
					return [];
				}

				try {
					const response = await fetchWithTimeout(apiUrl, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ action: 'listCourses', concept: '' }),
					}, 8000);
					const data = await response.json();
					if (data.success && data.courses && Array.isArray(data.courses)) {
						return data.courses.map((course: any, index: number) => {
							const courseName = course.chapterName || course.courseName || '';
							if (courseName) {
								return {
									type: 'course' as const,
									id: `${subject}-course-${index}-${Date.now()}`,
									subject: subject,
									standard: course.standard || '',
									courseName: courseName,
									price: course.price || 0,
									thumbnailUrl: course.thumbnailUrl || '',
									createdAt: course.createdAt || new Date().toISOString(),
									expiryDate: course.expiryDate || '',
									concept: course.concept || '',
									chapterNumber: course.chapterNumber,
								} as ContentItem;
							}
							return null;
						}).filter((item): item is ContentItem => item !== null);
					}
					return [];
				} catch (error) {
					console.error(`Error loading ${subject} courses:`, error);
					return [];
				}
			});

			const courseResults = await Promise.all(coursePromises);
			courseResults.forEach(items => contentItems.push(...items));

			// Update state with courses first so user sees progress
			setAllContent([...contentItems]);
			console.log(`Loaded ${contentItems.length} courses`);

			// Load videos - limit to avoid too many API calls
			const videoPromises: Promise<ContentItem[]>[] = [];
			for (const subject of SUBJECTS) {
				const apiUrl = getApiUrl(subject);
				if (!apiUrl) continue;

				for (const standard of STANDARDS) {
					videoPromises.push(
						(async () => {
							try {
								// Get chapters first
								const chaptersResponse = await fetchWithTimeout(apiUrl, {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
									body: JSON.stringify({
										action: 'listChapters',
										subject: subject,
										standard: standard,
									}),
								}, 8000);
								const chaptersData = await chaptersResponse.json();
								if (!chaptersData.success || !chaptersData.chapters) return [];

								// Load videos for all chapters in parallel
								const chapterVideoPromises = chaptersData.chapters.map(async (chapter: any) => {
									try {
										const videosResponse = await fetchWithTimeout(apiUrl, {
											method: 'POST',
											headers: { 'Content-Type': 'application/json' },
											body: JSON.stringify({
												action: 'listVideos',
												chapterNumber: chapter.number,
												concept: '',
												standard: standard,
											}),
										}, 8000);
										const videosData = await videosResponse.json();
										if (videosData.success && videosData.videos && Array.isArray(videosData.videos)) {
											return videosData.videos.map((video: any, index: number) => {
												const videoName = video.videoName || '';
												const videoUrl = video.videoUrl || '';
												if (videoName && videoUrl) {
													return {
														type: 'video' as const,
														id: `${subject}-video-${chapter.number}-${index}-${Date.now()}`,
														videoId: video.id || video.videoId || `video-${index + 2}`,
														subject: subject,
														standard: standard,
														chapterNumber: chapter.number,
														concept: video.concept || '',
														videoUrl: videoUrl,
														videoName: videoName,
														createdAt: video.createdAt || new Date().toISOString(),
													} as ContentItem;
												}
												return null;
											}).filter((item): item is ContentItem => item !== null);
										}
										return [];
									} catch (error) {
										console.error(`Error loading videos for ${subject} chapter ${chapter.number}:`, error);
										return [];
									}
								});

								const chapterResults = await Promise.all(chapterVideoPromises);
								return chapterResults.flat();
							} catch (error) {
								console.error(`Error loading ${subject} chapters:`, error);
								return [];
							}
						})()
					);
				}
			}

			const videoResults = await Promise.all(videoPromises);
			videoResults.forEach(items => contentItems.push(...items));

			// Update state with courses + videos
			setAllContent([...contentItems]);
			console.log(`Loaded ${contentItems.length} items (courses + videos)`);

			// Load PDFs in parallel
			const pdfsApiUrl = process.env.EXPO_PUBLIC_PDFS_API_URL;
			if (pdfsApiUrl) {
				const pdfPromises: Promise<ContentItem[]>[] = [];
				for (const subject of SUBJECTS) {
					for (const standard of STANDARDS) {
						pdfPromises.push(
							(async () => {
								try {
									const response = await fetchWithTimeout(pdfsApiUrl, {
										method: 'POST',
										headers: { 'Content-Type': 'application/json' },
										body: JSON.stringify({
											action: 'listPDFs',
											subject: subject,
											standard: standard,
										}),
									}, 8000);
									const data = await response.json();
									if (data.success && data.pdfs && Array.isArray(data.pdfs)) {
										return data.pdfs.map((pdf: any, index: number) => {
											const pdfName = pdf.pdfName || pdf.fileName || '';
											const pdfUrl = pdf.pdfUrl || '';
											if (pdfName && pdfUrl) {
												return {
													type: 'pdf' as const,
													id: `${subject}-pdf-${index}-${Date.now()}`,
													subject: subject,
													standard: standard,
													pdfName: pdfName,
													pdfUrl: pdfUrl,
													fileName: pdf.fileName || pdf.pdfName || '',
													createdAt: pdf.createdAt || new Date().toISOString(),
													chapterNumber: pdf.chapterNumber,
													concept: pdf.concept || '',
													price: pdf.price || 0,
												} as ContentItem;
											}
											return null;
										}).filter((item): item is ContentItem => item !== null);
									}
									return [];
								} catch (error) {
									console.error(`Error loading ${subject} PDFs:`, error);
									return [];
								}
							})()
						);
					}
				}
				const pdfResults = await Promise.all(pdfPromises);
				pdfResults.forEach(items => contentItems.push(...items));
			}

			// Sort by creation date (newest first)
			contentItems.sort((a, b) => {
				const dateA = new Date(a.createdAt || 0).getTime();
				const dateB = new Date(b.createdAt || 0).getTime();
				return dateB - dateA;
			});

			console.log(`Loaded ${contentItems.length} total items:`, {
				courses: contentItems.filter(i => i.type === 'course').length,
				videos: contentItems.filter(i => i.type === 'video').length,
				pdfs: contentItems.filter(i => i.type === 'pdf').length,
			});

			setAllContent(contentItems);
		} catch (error) {
			console.error('Error loading all content:', error);
			Alert.alert('Error', 'Failed to load content: ' + (error as Error).message);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	};

	const filterContent = () => {
		let filtered = [...allContent];

		// Filter by type
		if (contentType !== 'all') {
			filtered = filtered.filter(item => item.type === contentType);
		}

		// Filter by subject
		if (selectedSubject) {
			filtered = filtered.filter(item => item.subject === selectedSubject);
		}

		// Filter by standard
		if (selectedStandard) {
			filtered = filtered.filter(item => item.standard === selectedStandard);
		}

		setFilteredContent(filtered);
	};

	const handleEdit = (item: ContentItem) => {
		// Navigate to the appropriate screen where user can find and edit the item
		if (item.type === 'course') {
			Alert.alert(
				'Edit Course',
				`Navigate to Courses screen to edit "${item.courseName}". Use the list view to find and edit this course.`,
				[
					{ text: 'Cancel', style: 'cancel' },
					{
						text: 'Go to Courses',
						onPress: () => {
							(navigation as any).navigate('AdminCourses');
						},
					},
				]
			);
		} else if (item.type === 'video') {
			Alert.alert(
				'Edit Video',
				`Navigate to Videos screen to edit "${item.videoName}". Select the subject, standard, chapter, and concept to find this video.`,
				[
					{ text: 'Cancel', style: 'cancel' },
					{
						text: 'Go to Videos',
						onPress: () => {
							(navigation as any).navigate('AdminVideos');
						},
					},
				]
			);
		} else if (item.type === 'pdf') {
			Alert.alert(
				'Edit PDF',
				`Navigate to PDF screen to edit "${item.pdfName}". Use the list view to find and edit this PDF.`,
				[
					{ text: 'Cancel', style: 'cancel' },
					{
						text: 'Go to PDFs',
						onPress: () => {
							(navigation as any).navigate('AdminPDF');
						},
					},
				]
			);
		}
	};

	const handleDelete = (item: ContentItem) => {
		Alert.alert(
			'Delete Item',
			`Are you sure you want to delete this ${item.type}? This action cannot be undone.`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						try {
							let apiUrl = '';
							if (item.type === 'pdf') {
								apiUrl = process.env.EXPO_PUBLIC_PDFS_API_URL || '';
							} else {
								apiUrl = getApiUrl(item.subject);
							}

							if (!apiUrl) {
								Alert.alert('Error', 'API URL not configured');
								return;
							}

							let requestBody: any = {};
							if (item.type === 'course') {
								requestBody = {
									action: 'deleteCourse',
									subject: item.subject,
									courseName: item.courseName,
								};
							} else if (item.type === 'video') {
								// The API expects videoId and chapterNumber
								const videoId = (item as Video).videoId || `video-${item.chapterNumber}`;
								requestBody = {
									action: 'deleteVideo',
									videoId: videoId,
									chapterNumber: item.chapterNumber,
								};
							} else if (item.type === 'pdf') {
								requestBody = {
									action: 'deletePDF',
									subject: item.subject,
									pdfName: item.pdfName,
								};
							}

							const response = await fetch(apiUrl, {
								method: 'POST',
								headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify(requestBody),
							});

							const data = await response.json();
							if (data.success) {
								Alert.alert('Success', `${item.type} deleted successfully`);
								loadAllContent(true);
							} else {
								Alert.alert('Error', data.error || 'Failed to delete item');
							}
						} catch (error: any) {
							console.error('Delete error:', error);
							Alert.alert('Error', 'Failed to delete item: ' + (error.message || 'Unknown error'));
						}
					},
				},
			]
		);
	};

	const getContentIcon = (type: string) => {
		switch (type) {
			case 'course':
				return 'book';
			case 'video':
				return 'videocam';
			case 'pdf':
				return 'document-text';
			default:
				return 'cube';
		}
	};

	const formatDate = (dateString: string) => {
		if (!dateString) return 'Unknown';
		try {
			const date = new Date(dateString);
			return date.toLocaleDateString('en-IN', {
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		} catch {
			return 'Unknown';
		}
	};

	const onRefresh = () => {
		loadAllContent(true);
	};

	// Get latest courses for quick access
	const latestCourses = allContent
		.filter(item => item.type === 'course')
		.sort((a, b) => {
			const dateA = new Date(a.createdAt || 0).getTime();
			const dateB = new Date(b.createdAt || 0).getTime();
			return dateB - dateA;
		})
		.slice(0, 10) as (Course & { type: 'course' })[];

	const handleQuickAccessCoursePress = (course: Course & { type: 'course' }) => {
		Alert.alert(
			'Edit Course',
			`Navigate to Courses screen to edit "${course.courseName}". Use the list view to find and edit this course.`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Go to Courses',
					onPress: () => {
						(navigation as any).navigate('AdminCourses');
					},
				},
			]
		);
	};

	return (
		<View style={styles.container}>
			<AdminHeader
				title="Update Content"
				subtitle="Manage all uploaded courses, videos, and PDFs"
				onMenuPress={() => setMenuVisible(true)}
			/>

			{/* Quick Access - Latest Courses */}
			{latestCourses.length > 0 && (
				<View style={styles.quickAccessContainer}>
					<View style={styles.quickAccessHeader}>
						<Text style={styles.quickAccessTitle}>Quick Access - Latest Courses</Text>
						<Text style={styles.quickAccessSubtitle}>Swipe right to see more</Text>
					</View>
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={styles.quickAccessScrollContent}
						style={styles.quickAccessScroll}
					>
						{latestCourses.map((course, index) => (
							<TouchableOpacity
								key={`quick-${course.id}-${index}`}
								style={styles.quickAccessCard}
								onPress={() => handleQuickAccessCoursePress(course)}
								activeOpacity={0.7}
							>
								<View style={styles.quickAccessThumbnailContainer}>
									{course.thumbnailUrl ? (
										<Image
											source={{ uri: course.thumbnailUrl }}
											style={styles.quickAccessThumbnail}
											contentFit="cover"
											placeholderContentFit="cover"
										/>
									) : (
										<View style={styles.quickAccessThumbnailPlaceholder}>
											<Ionicons name="book" size={32} color={PRIMARY_BLUE} />
										</View>
									)}
								</View>
								<View style={styles.quickAccessCardContent}>
									<Text style={styles.quickAccessCardTitle} numberOfLines={2}>
										{course.courseName}
									</Text>
									<View style={styles.quickAccessCardMeta}>
										<Text style={styles.quickAccessCardMetaText}>
											{course.subject}
										</Text>
										<Text style={styles.quickAccessCardMetaText}>
											• Std {course.standard}
										</Text>
									</View>
									{course.concept && (
										<Text style={styles.quickAccessCardConcept} numberOfLines={1}>
											{course.concept}
										</Text>
									)}
									<Text style={styles.quickAccessCardDate}>
										{formatDate(course.createdAt || '')}
									</Text>
								</View>
								<View style={styles.quickAccessCardActions}>
									<TouchableOpacity
										style={styles.quickAccessEditButton}
										onPress={() => handleQuickAccessCoursePress(course)}
									>
										<Ionicons name="create-outline" size={18} color={PRIMARY_BLUE} />
									</TouchableOpacity>
								</View>
							</TouchableOpacity>
						))}
					</ScrollView>
				</View>
			)}

			{/* Filters */}
			<View style={styles.filtersContainer}>
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					style={styles.filtersScroll}
					keyboardShouldPersistTaps="handled"
					nestedScrollEnabled
				>
					{/* Type Filter */}
					<View style={styles.filterGroup}>
						<Text style={styles.filterLabel}>Type:</Text>
						{['all', 'course', 'video', 'pdf'].map((type) => (
							<TouchableOpacity
								key={type}
								style={[
									styles.filterChip,
									contentType === type && styles.filterChipActive,
								]}
								onPress={() => setContentType(type as ContentType)}
								activeOpacity={0.7}
								delayPressIn={0}
								hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
							>
								<Text
									style={[
										styles.filterChipText,
										contentType === type && styles.filterChipTextActive,
									]}
								>
									{type.charAt(0).toUpperCase() + type.slice(1)}
								</Text>
							</TouchableOpacity>
						))}
					</View>

					{/* Subject Filter */}
					<View style={styles.filterGroup}>
						<Text style={styles.filterLabel}>Subject:</Text>
						<TouchableOpacity
							style={[
								styles.filterChip,
								!selectedSubject && styles.filterChipActive,
							]}
							onPress={() => setSelectedSubject('')}
							activeOpacity={0.7}
							delayPressIn={0}
							hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
						>
							<Text
								style={[
									styles.filterChipText,
									!selectedSubject && styles.filterChipTextActive,
								]}
							>
								All
							</Text>
						</TouchableOpacity>
						{SUBJECTS.map((subject) => (
							<TouchableOpacity
								key={subject}
								style={[
									styles.filterChip,
									selectedSubject === subject && styles.filterChipActive,
								]}
								onPress={() => setSelectedSubject(subject)}
								activeOpacity={0.7}
								delayPressIn={0}
								hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
							>
								<Text
									style={[
										styles.filterChipText,
										selectedSubject === subject && styles.filterChipTextActive,
									]}
								>
									{subject}
								</Text>
							</TouchableOpacity>
						))}
					</View>

					{/* Standard Filter */}
					<View style={styles.filterGroup}>
						<Text style={styles.filterLabel}>Standard:</Text>
						<TouchableOpacity
							style={[
								styles.filterChip,
								!selectedStandard && styles.filterChipActive,
							]}
							onPress={() => setSelectedStandard('')}
							activeOpacity={0.7}
							delayPressIn={0}
							hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
						>
							<Text
								style={[
									styles.filterChipText,
									!selectedStandard && styles.filterChipTextActive,
								]}
							>
								All
							</Text>
						</TouchableOpacity>
						{STANDARDS.map((standard) => (
							<TouchableOpacity
								key={standard}
								style={[
									styles.filterChip,
									selectedStandard === standard && styles.filterChipActive,
								]}
								onPress={() => setSelectedStandard(standard)}
								activeOpacity={0.7}
								delayPressIn={0}
								hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
							>
								<Text
									style={[
										styles.filterChipText,
										selectedStandard === standard && styles.filterChipTextActive,
									]}
								>
									{standard}
								</Text>
							</TouchableOpacity>
						))}
					</View>
				</ScrollView>
			</View>


			{/* Content List */}
			{loading && !refreshing ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading content...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={
						<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
					}
				>
					{filteredContent.length === 0 && allContent.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="cube-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No content found</Text>
							<Text style={styles.emptySubtext}>
								No courses, videos, or PDFs have been uploaded yet. Upload content from the respective admin screens.
							</Text>
						</View>
					) : filteredContent.length === 0 && allContent.length > 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="filter-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No content matches your filters</Text>
							<Text style={styles.emptySubtext}>
								Try adjusting your filters to see more content
							</Text>
						</View>
					) : (
						<View style={styles.contentList}>
							{filteredContent.map((item, index) => (
								<View key={`${item.type}-${index}`} style={styles.contentItem}>
									<View style={styles.contentItemHeader}>
										<View style={styles.contentItemIcon}>
											<Ionicons
												name={getContentIcon(item.type) as any}
												size={24}
												color={PRIMARY_BLUE}
											/>
										</View>
										<View style={styles.contentItemInfo}>
											<Text style={styles.contentItemTitle} numberOfLines={1}>
												{item.type === 'course'
													? item.courseName
													: item.type === 'video'
														? item.videoName
														: item.pdfName}
											</Text>
											<View style={styles.contentItemMeta}>
												<Text style={styles.contentItemMetaText}>
													{item.subject} • Std {item.standard}
												</Text>
												{item.type === 'course' && item.concept && (
													<Text style={styles.contentItemMetaText}>
														• {item.concept}
													</Text>
												)}
												{item.type === 'video' && item.chapterNumber && (
													<Text style={styles.contentItemMetaText}>
														• Ch {item.chapterNumber}
													</Text>
												)}
												{item.type === 'video' && item.concept && (
													<Text style={styles.contentItemMetaText}>
														• {item.concept}
													</Text>
												)}
											</View>
											<Text style={styles.contentItemDate}>
												Created: {formatDate(item.createdAt || '')}
											</Text>
										</View>
									</View>
									<View style={styles.contentItemActions}>
										<TouchableOpacity
											style={styles.actionButton}
											onPress={() => handleEdit(item)}
										>
											<Ionicons name="create-outline" size={20} color={PRIMARY_BLUE} />
											<Text style={styles.actionButtonText}>Edit</Text>
										</TouchableOpacity>
										<TouchableOpacity
											style={[styles.actionButton, styles.deleteButton]}
											onPress={() => handleDelete(item)}
										>
											<Ionicons name="trash-outline" size={20} color="#EF4444" />
											<Text style={[styles.actionButtonText, styles.deleteButtonText]}>
												Delete
											</Text>
										</TouchableOpacity>
									</View>
								</View>
							))}
						</View>
					)}
				</ScrollView>
			)}

			<AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={onLogout} />
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT_BLUE,
	},
	filtersContainer: {
		backgroundColor: WHITE,
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	filtersScroll: {
		paddingHorizontal: 16,
	},
	filterGroup: {
		flexDirection: 'row',
		alignItems: 'center',
		marginRight: 16,
	},
	filterLabel: {
		fontSize: 14,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginRight: 8,
	},
	filterChip: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 16,
		backgroundColor: '#F3F4F6',
		marginRight: 8,
	},
	filterChipActive: {
		backgroundColor: PRIMARY_BLUE,
	},
	filterChipText: {
		fontSize: 13,
		fontWeight: '600',
		color: TEXT_SECONDARY,
	},
	filterChipTextActive: {
		color: WHITE,
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
	},
	loadingText: {
		marginTop: 12,
		fontSize: 14,
		color: TEXT_SECONDARY,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 16,
	},
	emptyContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 80,
	},
	emptyText: {
		fontSize: 18,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginTop: 16,
	},
	emptySubtext: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginTop: 8,
		textAlign: 'center',
	},
	contentList: {
		gap: 12,
	},
	contentItem: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	contentItemHeader: {
		flexDirection: 'row',
		marginBottom: 12,
	},
	contentItemIcon: {
		width: 48,
		height: 48,
		borderRadius: 12,
		backgroundColor: `${PRIMARY_BLUE}15`,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	contentItemInfo: {
		flex: 1,
	},
	contentItemTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	contentItemMeta: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		marginBottom: 4,
	},
	contentItemMetaText: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	contentItemDate: {
		fontSize: 11,
		color: TEXT_SECONDARY,
	},
	contentItemActions: {
		flexDirection: 'row',
		gap: 8,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	actionButton: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 10,
		borderRadius: 12,
		backgroundColor: `${PRIMARY_BLUE}15`,
		gap: 6,
	},
	deleteButton: {
		backgroundColor: '#FEE2E2',
	},
	actionButtonText: {
		fontSize: 14,
		fontWeight: '600',
		color: PRIMARY_BLUE,
	},
	deleteButtonText: {
		color: '#EF4444',
	},
	quickAccessContainer: {
		backgroundColor: WHITE,
		paddingVertical: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	quickAccessHeader: {
		paddingHorizontal: 16,
		marginBottom: 12,
	},
	quickAccessTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	quickAccessSubtitle: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	quickAccessScroll: {
		flexGrow: 0,
	},
	quickAccessScrollContent: {
		paddingHorizontal: 16,
		paddingRight: 16,
	},
	quickAccessCard: {
		width: 200,
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		marginRight: 12,
		overflow: 'hidden',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	quickAccessThumbnailContainer: {
		width: '100%',
		height: 120,
		backgroundColor: '#F3F4F6',
	},
	quickAccessThumbnail: {
		width: '100%',
		height: '100%',
	},
	quickAccessThumbnailPlaceholder: {
		width: '100%',
		height: '100%',
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: `${PRIMARY_BLUE}15`,
	},
	quickAccessCardContent: {
		padding: 12,
	},
	quickAccessCardTitle: {
		fontSize: 14,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 6,
		minHeight: 36,
	},
	quickAccessCardMeta: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		marginBottom: 4,
	},
	quickAccessCardMetaText: {
		fontSize: 11,
		color: TEXT_SECONDARY,
		fontWeight: '500',
	},
	quickAccessCardConcept: {
		fontSize: 10,
		color: PRIMARY_BLUE,
		fontWeight: '600',
		marginTop: 4,
		marginBottom: 4,
	},
	quickAccessCardDate: {
		fontSize: 10,
		color: TEXT_SECONDARY,
	},
	quickAccessCardActions: {
		paddingHorizontal: 12,
		paddingBottom: 12,
		flexDirection: 'row',
		justifyContent: 'flex-end',
	},
	quickAccessEditButton: {
		width: 32,
		height: 32,
		borderRadius: 8,
		backgroundColor: `${PRIMARY_BLUE}15`,
		justifyContent: 'center',
		alignItems: 'center',
	},
});
