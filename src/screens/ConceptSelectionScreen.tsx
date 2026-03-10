import React, { useState, useEffect } from 'react';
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
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchCoursesGrouped, fetchConceptsForChapter, fetchVideosForChapterConcept, type Course } from '../services/courseService';
import ModernLoading from '../components/ModernLoading';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';

const subjectIcons: Record<string, string> = {
	Physics: 'P',
	Chemistry: 'C',
	Mathematics: 'M'
};

const getSubjectColor = (subject: string) => {
	switch (subject) {
		case 'Physics': return { bg: '#FEF2F2', border: '#FCA5A5', text: '#EF4444' };
		case 'Chemistry': return { bg: '#E8F9FD', border: '#90E0EF', text: '#00B4D8' };
		case 'Mathematics': return { bg: '#F5F3FF', border: '#C4B5FD', text: '#8B5CF6' };
		default: return { bg: '#F0F7FF', border: 'rgba(78, 135, 255, 0.2)', text: '#4E87FF' };
	}
};

type RootStackParamList = {
	Course: {
		screen: string;
		params?: any;
	};
};

export default function ConceptSelectionScreen() {
	const navigation = useNavigation<NativeStackNavigationProp<any>>();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const params = (route.params as any) || {};
	const { chapterName, chapterNumber, subject, thumbnailUrl, course } = params;

	const [concepts, setConcepts] = useState<{ concept: string; courses: Course[]; pdfs: any[] }[]>([]);
	const [loading, setLoading] = useState(true);
	const [userProfile, setUserProfile] = useState<any>({});

	useEffect(() => {
		// Load user profile and concepts in parallel for faster loading
		const loadData = async () => {
			try {
				// Load user profile
				const authUser = await AsyncStorage.getItem('@auth_user');
				if (authUser) {
					const user = JSON.parse(authUser);
					setUserProfile(user);

					// Load concepts immediately if we have standard and chapterNumber
					if (user.standard && chapterNumber) {
						loadConcepts(user.standard);
					}
				} else {
					setLoading(false);
				}
			} catch (error) {
				console.error('Error loading user profile:', error);
				setLoading(false);
			}
		};

		loadData();
	}, [chapterNumber, subject]);

	// Refresh concepts when screen comes into focus (only if needed, don't clear cache)
	useFocusEffect(
		React.useCallback(() => {
			if (userProfile && userProfile.standard && chapterNumber) {
				// Just refresh in background, don't clear cache for immediate display
				loadConcepts(userProfile.standard, true);
			}
		}, [userProfile, chapterNumber, subject])
	);

	const loadConcepts = async (userStandard?: string, skipBackgroundRefresh = false) => {
		try {
			const standard = userStandard || userProfile?.standard || '';
			if (!standard || !chapterNumber) {
				console.error('User standard or chapter number not found');
				setLoading(false);
				return;
			}

			const cacheKey = `@cached_concepts_${subject}_${chapterNumber}_${standard}`;

			// Load cached data immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedConcepts: { concept: string; courses: Course[]; pdfs?: any[] }[] = JSON.parse(cached);
					// Ensure pdfs array exists for backward compatibility
					const conceptsWithPDFs = cachedConcepts.map(c => ({ ...c, pdfs: c.pdfs || [] }));
					setConcepts(conceptsWithPDFs);
					setLoading(false);
				} else {
					setLoading(true);
				}
			} catch (error) {
				setLoading(true);
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						// Fetch concepts for this chapter
						const conceptNames = await fetchConceptsForChapter(subject, chapterNumber, standard);

						// Determine API URL
						let apiUrl = '';
						if (subject === 'Physics') {
							apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
						} else if (subject === 'Chemistry') {
							apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
						} else if (subject === 'Mathematics') {
							apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
						}

						// For each concept, fetch both videos and PDFs
						const conceptsWithCourses = await Promise.all(
							conceptNames.map(async (conceptName) => {
								const videos = await fetchVideosForChapterConcept(subject, chapterNumber, conceptName, standard);

								// Also fetch PDFs for this concept
								let pdfs: any[] = [];
								if (apiUrl) {
									try {
										const pdfsResponse = await fetch(apiUrl, {
											method: 'POST',
											headers: { 'Content-Type': 'application/json' },
											body: JSON.stringify({
												action: 'listPDFs',
												chapterNumber: chapterNumber,
												concept: conceptName,
												standard: standard || '',
											}),
										});
										const pdfsData = await pdfsResponse.json();
										if (pdfsData.success && pdfsData.pdfs) {
											pdfs = pdfsData.pdfs.filter((pdf: any) => pdf.pdfUrl && pdf.pdfUrl.trim() !== '');
										}
									} catch (error) {
										console.error(`Error fetching PDFs for ${conceptName}:`, error);
									}
								}

								return {
									concept: conceptName,
									courses: videos,
									pdfs: pdfs,
								};
							})
						);

						// Filter out concepts with no videos AND no PDFs
						const filteredConcepts = conceptsWithCourses.filter(c => c.courses.length > 0 || c.pdfs.length > 0);

						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(filteredConcepts));

						setConcepts(filteredConcepts);
					} catch (error) {
						console.error('Error loading concepts:', error);
					} finally {
						setLoading(false);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading concepts:', error);
			setLoading(false);
		}
	};

	const handleConceptPress = (conceptName: string) => {
		navigation.navigate('Course', {
			screen: 'VideoList',
			params: {
				chapterName,
				chapterNumber, // Add chapterNumber which is required
				subject,
				concept: conceptName,
				course: course, // Pass course object for payment check
			},
		});
	};

	const WHITE = '#FFFFFF';
	const subjectIcon = subjectIcons[subject] || '📚';
	const colors = getSubjectColor(subject);

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.text }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => {
						if (navigation.canGoBack()) {
							navigation.goBack();
						} else {
							// Fallback: navigate to CourseList if can't go back
							(navigation as any).navigate('Course', { screen: 'CourseList' });
						}
					}}
					activeOpacity={0.7}
				>
					<View style={styles.backButtonContainer}>
						<Ionicons name="arrow-back" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
				<View style={styles.headerTitleContainer}>
					<Text style={styles.headerTitle}>Select Concept</Text>
				</View>
				<View style={styles.headerSpacer} />
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{loading ? (
					<View style={styles.loadingContainer}>
						<ModernLoading size="large" color={colors.text} />
						<Text style={styles.loadingText}>Loading concepts...</Text>
					</View>
				) : concepts.length === 0 ? (
					<View style={styles.emptyState}>
						<Ionicons name="book-outline" size={64} color="#D1D5DB" />
						<Text style={styles.emptyStateText}>No concepts available</Text>
					</View>
				) : (
					<View style={styles.conceptsContainer}>
						{concepts.map((conceptGroup) => (
							<TouchableOpacity
								key={conceptGroup.concept}
								style={[
									styles.conceptCard,
									{
										borderLeftColor: colors.text,
										borderColor: colors.border,
										backgroundColor: colors.bg,
										shadowColor: colors.text
									}
								]}
								onPress={() => handleConceptPress(conceptGroup.concept)}
								activeOpacity={0.8}
							>
								<View style={styles.conceptCardContent}>
									<View style={[styles.conceptIcon, { backgroundColor: colors.text }]}>
										<Text style={styles.conceptIconText}>{subjectIcon}</Text>
									</View>
									<View style={styles.conceptInfo}>
										<Text style={styles.conceptName}>{conceptGroup.concept}</Text>
										<Text style={styles.conceptCount}>
											{conceptGroup.courses.length > 0 && `${conceptGroup.courses.length} ${conceptGroup.courses.length === 1 ? 'video' : 'videos'}`}
											{conceptGroup.courses.length > 0 && conceptGroup.pdfs.length > 0 && ' • '}
											{conceptGroup.pdfs.length > 0 && `${conceptGroup.pdfs.length} ${conceptGroup.pdfs.length === 1 ? 'PDF' : 'PDFs'}`}
											{conceptGroup.courses.length === 0 && conceptGroup.pdfs.length === 0 && 'No content'}
										</Text>
									</View>
									<Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
								</View>
							</TouchableOpacity>
						))}
					</View>
				)}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF'
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 16,
		backgroundColor: '#4E87FF',
		borderTopLeftRadius: 0,
		borderTopRightRadius: 0,
		borderBottomLeftRadius: 32,
		borderBottomRightRadius: 32,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6,
	},
	backButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	backButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerTitleContainer: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
	headerTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#FFFFFF',
		textAlign: 'center',
	},
	headerSpacer: {
		width: 44
	},
	scrollView: {
		flex: 1
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 40
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 80
	},
	loadingText: {
		marginTop: 16,
		fontSize: 16,
		color: '#6B7280'
	},
	emptyState: {
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 80
	},
	emptyStateText: {
		marginTop: 16,
		fontSize: 16,
		color: '#6B7280'
	},
	conceptsContainer: {
		gap: 12
	},
	conceptCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		borderLeftWidth: 4,
		overflow: 'hidden',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3
	},
	conceptCardContent: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		gap: 16
	},
	conceptIcon: {
		width: 48,
		height: 48,
		borderRadius: 10,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: PRIMARY_BLUE,
		borderWidth: 0,
	},
	conceptIconText: {
		fontSize: 24,
		fontWeight: '700',
		color: WHITE,
	},
	conceptInfo: {
		flex: 1
	},
	conceptName: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4
	},
	conceptCount: {
		fontSize: 14,
		color: '#6B7280'
	}
});
