import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchChapters } from '../services/courseService';
import type { Chapter } from '../services/courseService';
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

export default function ChapterSelectionScreen() {
	const navigation = useNavigation<NativeStackNavigationProp<any>>();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const params = (route.params as any) || {};
	const { subject, thumbnailUrl, course } = params;

	const [chapters, setChapters] = useState<Chapter[]>([]);
	const [loading, setLoading] = useState(true);
	const [userProfile, setUserProfile] = useState<any>({});

	useEffect(() => {
		loadUserProfile();
	}, []);

	useEffect(() => {
		if (userProfile && userProfile.standard) {
			loadChapters();
		}
	}, [userProfile]);

	const loadUserProfile = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setUserProfile(user);
			}
		} catch (error) {
			console.error('Error loading user profile:', error);
		}
	};

	const loadChapters = async (skipBackgroundRefresh = false) => {
		try {
			const userStandard = userProfile?.standard || '';
			if (!userStandard) {
				console.error('User standard not found');
				setLoading(false);
				return;
			}

			// Get course name from params to filter chapters (reduces data load)
			const courseName = course?.courseName || course?.chapterName || course?.title || '';

			// Include courseName in cache key to cache filtered results
			const cacheKey = courseName
				? `@cached_chapters_${subject}_${userStandard}_${courseName}`
				: `@cached_chapters_${subject}_${userStandard}`;

			// Load cached data immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedChapters: Chapter[] = JSON.parse(cached);
					setChapters(cachedChapters);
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
						// Pass courseName to filter chapters and reduce data load
						const data = await fetchChapters(subject, userStandard, courseName || undefined);

						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(data));

						setChapters(data);
					} catch (error) {
						console.error('Error loading chapters:', error);
					} finally {
						setLoading(false);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading chapters:', error);
			setLoading(false);
		}
	};

	const handleChapterPress = (chapter: Chapter) => {
		navigation.navigate('Course', {
			screen: 'ConceptSelection',
			params: {
				chapterName: chapter.name,
				chapterNumber: chapter.number,
				subject: subject,
				thumbnailUrl: thumbnailUrl,
				course: course, // Pass course object for payment check
			},
		});
	};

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
					<Text style={styles.headerTitle}>Select Chapter</Text>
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
						<Text style={styles.loadingText}>Loading chapters...</Text>
					</View>
				) : chapters.length === 0 ? (
					<View style={styles.emptyState}>
						<Ionicons name="book-outline" size={64} color="#D1D5DB" />
						<Text style={styles.emptyStateText}>No chapters available</Text>
					</View>
				) : (
					<View style={styles.chaptersContainer}>
						{chapters.map((chapter) => (
							<TouchableOpacity
								key={chapter.id}
								style={[
									styles.chapterCard,
									{
										borderLeftColor: colors.text,
										borderColor: colors.border,
										backgroundColor: colors.bg,
										shadowColor: colors.text
									}
								]}
								onPress={() => handleChapterPress(chapter)}
								activeOpacity={0.8}
							>
								<View style={styles.chapterCardContent}>
									<View style={[styles.chapterIcon, { backgroundColor: colors.text }]}>
										<Text style={styles.chapterIconText}>{subjectIcon}</Text>
									</View>
									<View style={styles.chapterInfo}>
										<Text style={styles.chapterName}>{chapter.name}</Text>
										<Text style={styles.chapterNumber}>Chapter {chapter.number}</Text>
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
		backgroundColor: PRIMARY_BLUE,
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
		color: WHITE,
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
	chaptersContainer: {
		gap: 12
	},
	chapterCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		borderLeftWidth: 4,
		overflow: 'hidden',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3
	},
	chapterCardContent: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		gap: 16
	},
	chapterIcon: {
		width: 48,
		height: 48,
		borderRadius: 10,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: PRIMARY_BLUE,
		borderWidth: 0,
	},
	chapterIconText: {
		fontSize: 24,
		fontWeight: '700',
		color: WHITE,
	},
	chapterInfo: {
		flex: 1
	},
	chapterName: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4
	},
	chapterNumber: {
		fontSize: 14,
		color: '#6B7280'
	}
});
