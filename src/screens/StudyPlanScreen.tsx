/**
 * AI Study Plan Generator Screen
 * Creates personalized study schedules based on exam dates and user progress
 */

import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	TextInput,
	ActivityIndicator,
	Alert,
	Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { generateStudyPlan } from '../services/aiService';
import { getUserProgress, type VideoProgress } from '../services/userDataService';
import { fetchCourses, type Course } from '../services/courseService';
import MarkdownText from '../components/MarkdownText';
import { getUnreadCount } from '../services/notificationService';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';

interface StudyPlan {
	plan: string;
	weeklySchedule?: string;
	dailySchedule?: string;
	recommendedCourses?: string[];
	examDate?: string;
	examType?: string;
}

export default function StudyPlanScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [examType, setExamType] = useState<string>('');
	const [examDate, setExamDate] = useState<string>('');
	const [selectedDate, setSelectedDate] = useState<Date>(new Date());
	const [showDatePicker, setShowDatePicker] = useState(false);
	const [additionalDetails, setAdditionalDetails] = useState<string>('');
	const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);
	const [userStandard, setUserStandard] = useState<string>('');
	const [userProgress, setUserProgress] = useState<VideoProgress[]>([]);
	const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
	const [notificationCount, setNotificationCount] = useState(0);

	useEffect(() => {
		loadUserData();
	}, []);

	useFocusEffect(
		React.useCallback(() => {
			loadNotificationCount();
		}, [])
	);

	const loadNotificationCount = async () => {
		try {
			const count = await getUnreadCount();
			setNotificationCount(count);
		} catch (error) {
			console.error('Error loading notification count:', error);
		}
	};

	const loadUserData = async () => {
		try {
			// Load user profile
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setUserStandard(user.standard || '');
			}

			// Load user progress
			if (authUser) {
				const user = JSON.parse(authUser);
				const progress = await getUserProgress(user.studentId || '');
				setUserProgress(progress);
			}

			// Load available courses
			const courses = await fetchCourses();
			setAvailableCourses(courses);
		} catch (error) {
			console.error('Error loading user data:', error);
		}
	};

	const handleDateChange = (event: any, date?: Date) => {
		if (Platform.OS === 'android') {
			setShowDatePicker(false);
		}
		if (date) {
			setSelectedDate(date);
			// Format date as YYYY-MM-DD
			const year = date.getFullYear();
			const month = String(date.getMonth() + 1).padStart(2, '0');
			const day = String(date.getDate()).padStart(2, '0');
			setExamDate(`${year}-${month}-${day}`);
		}
	};

	const formatDateForDisplay = (dateString: string): string => {
		if (!dateString) return '';
		try {
			const date = new Date(dateString);
			const year = date.getFullYear();
			const month = String(date.getMonth() + 1).padStart(2, '0');
			const day = String(date.getDate()).padStart(2, '0');
			return `${year}-${month}-${day}`;
		} catch {
			return dateString;
		}
	};

	const handleGeneratePlan = async () => {
		if (!examType.trim()) {
			Alert.alert('Required', 'Please enter the exam type (e.g., NEET, GUJCET, GHSEB)');
			return;
		}

		if (!examDate.trim()) {
			Alert.alert('Required', 'Please select the exam date');
			return;
		}

		// Check if date is in the future
		const examDateObj = new Date(examDate);
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		if (examDateObj <= today) {
			Alert.alert('Invalid Date', 'Exam date must be in the future');
			return;
		}

		setIsGenerating(true);
		try {
			// Calculate days until exam
			const daysUntilExam = Math.ceil((examDateObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

			// Prepare progress summary
			const progressSummary = {
				totalVideos: userProgress.length,
				completedVideos: userProgress.filter(p => p.completed).length,
				subjects: [...new Set(userProgress.map(p => p.subject))],
				totalWatchTime: userProgress.reduce((sum, p) => sum + p.watchedDuration, 0),
			};

			// Get course list for context
			const courseList = availableCourses
				.slice(0, 20)
				.map(c => `${c.subject} - ${c.chapterName}`)
				.join(', ');

			// Generate study plan
			const plan = await generateStudyPlan({
				examType: examType.trim(),
				examDate: examDate.trim(),
				daysUntilExam,
				standard: userStandard,
				progressSummary,
				courseList,
				additionalDetails: additionalDetails.trim(),
			});

			setStudyPlan({
				plan: plan,
				examDate: examDate.trim(),
				examType: examType.trim(),
			});

			// Save plan to AsyncStorage
			await AsyncStorage.setItem('@study_plan', JSON.stringify({
				plan: plan,
				examDate: examDate.trim(),
				examType: examType.trim(),
				additionalDetails: additionalDetails.trim(),
				generatedAt: new Date().toISOString(),
			}));
		} catch (error: any) {
			console.error('Error generating study plan:', error);
			Alert.alert(
				'Error',
				error.message || 'Failed to generate study plan. Please try again.'
			);
		} finally {
			setIsGenerating(false);
		}
	};

	const handleLoadSavedPlan = async () => {
		try {
			const saved = await AsyncStorage.getItem('@study_plan');
			if (saved) {
				const planData = JSON.parse(saved);
				setStudyPlan({
					plan: planData.plan,
					examDate: planData.examDate,
					examType: planData.examType,
				});
				setExamType(planData.examType || '');
				setAdditionalDetails(planData.additionalDetails || '');
				if (planData.examDate) {
					setExamDate(planData.examDate);
					const date = new Date(planData.examDate);
					if (!isNaN(date.getTime())) {
						setSelectedDate(date);
					}
				}
			}
		} catch (error) {
			console.error('Error loading saved plan:', error);
		}
	};

	useEffect(() => {
		handleLoadSavedPlan();
	}, []);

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
				<Text style={styles.headerTitle}>Study Plan Generator</Text>
				<TouchableOpacity
					style={styles.notificationButton}
					onPress={() => {
						(navigation as any).navigate('Course', { screen: 'Notifications' });
					}}
				>
					<Ionicons name="notifications-outline" size={20} color={WHITE} />
					{notificationCount > 0 && (
						<View style={styles.notificationBadge}>
							<Text style={styles.notificationBadgeText}>
								{notificationCount > 99 ? '99+' : notificationCount.toString()}
							</Text>
						</View>
					)}
				</TouchableOpacity>
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Input Section */}
				<View style={styles.inputSection}>
					<Text style={styles.sectionTitle}>Exam Details</Text>
					<Text style={styles.sectionDescription}>
						Enter your exam information to generate a personalized study plan
					</Text>

					<View style={styles.inputGroup}>
						<Text style={styles.label}>Exam Type *</Text>
						<TextInput
							style={styles.input}
							value={examType}
							onChangeText={setExamType}
							placeholder="e.g., NEET, GUJCET, GHSEB"
							placeholderTextColor={TEXT_SECONDARY}
							editable={!isGenerating}
						/>
					</View>

					<View style={styles.inputGroup}>
						<Text style={styles.label}>Exam Date *</Text>
						<TouchableOpacity
							style={styles.input}
							onPress={() => setShowDatePicker(true)}
							disabled={isGenerating}
						>
							<View style={styles.dateInputContainer}>
								<Text style={[styles.dateInputText, !examDate && styles.dateInputPlaceholder]}>
									{examDate ? formatDateForDisplay(examDate) : 'Select exam date'}
								</Text>
								<Ionicons name="calendar-outline" size={20} color={PRIMARY_BLUE} />
							</View>
						</TouchableOpacity>
						{showDatePicker && (
							<>
								{Platform.OS === 'ios' && (
									<View style={styles.iosDatePickerContainer}>
										<TouchableOpacity
											style={styles.iosDatePickerButton}
											onPress={() => setShowDatePicker(false)}
										>
											<Text style={styles.iosDatePickerButtonText}>Done</Text>
										</TouchableOpacity>
									</View>
								)}
								<DateTimePicker
									value={selectedDate}
									mode="date"
									display={Platform.OS === 'ios' ? 'spinner' : 'default'}
									onChange={handleDateChange}
									minimumDate={new Date()} // Only allow future dates
								/>
							</>
						)}
					</View>

					<View style={styles.inputGroup}>
						<Text style={styles.label}>Additional Details (Optional)</Text>
						<TextInput
							style={[styles.input, styles.textArea]}
							value={additionalDetails}
							onChangeText={setAdditionalDetails}
							placeholder="Tell us more about your study preferences, weak areas, or specific goals..."
							placeholderTextColor={TEXT_SECONDARY}
							editable={!isGenerating}
							multiline
							numberOfLines={4}
							textAlignVertical="top"
							maxLength={500}
						/>
						<Text style={styles.hint}>
							{additionalDetails.length}/500 characters
						</Text>
					</View>

					<TouchableOpacity
						style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
						onPress={handleGeneratePlan}
						disabled={isGenerating}
					>
						{isGenerating ? (
							<>
								<ActivityIndicator size="small" color={WHITE} style={{ marginRight: 8 }} />
								<Text style={styles.generateButtonText}>Generating Plan...</Text>
							</>
						) : (
							<>
								<Ionicons name="sparkles" size={20} color={WHITE} style={{ marginRight: 8 }} />
								<Text style={styles.generateButtonText}>Generate Study Plan</Text>
							</>
						)}
					</TouchableOpacity>
				</View>

				{/* Study Plan Display */}
				{studyPlan && (
					<View style={styles.planSection}>
						<View style={styles.planHeader}>
							<View style={styles.planHeaderContent}>
								<Ionicons name="document-text" size={24} color={PRIMARY_BLUE} />
								<View style={styles.planHeaderText}>
									<Text style={styles.planTitle}>Your Study Plan</Text>
									<Text style={styles.planSubtitle}>
										{studyPlan.examType} - {studyPlan.examDate}
									</Text>
								</View>
							</View>
							<TouchableOpacity
								style={styles.refreshButton}
								onPress={handleGeneratePlan}
								disabled={isGenerating}
							>
								<Ionicons name="refresh" size={20} color={PRIMARY_BLUE} />
							</TouchableOpacity>
						</View>

						<View style={styles.planContent}>
							<MarkdownText style={styles.planText}>
								{studyPlan.plan}
							</MarkdownText>
						</View>
					</View>
				)}

				{/* Info Section */}
				{!studyPlan && (
					<View style={styles.infoSection}>
						<Ionicons name="information-circle" size={48} color={PRIMARY_BLUE} />
						<Text style={styles.infoTitle}>AI-Powered Study Planning</Text>
						<Text style={styles.infoText}>
							Get a personalized study schedule tailored to your exam date, current progress, and available courses.
						</Text>
						<View style={styles.featuresList}>
							<View style={styles.featureItem}>
								<Ionicons name="checkmark-circle" size={20} color="#10B981" />
								<Text style={styles.featureText}>Daily & weekly schedules</Text>
							</View>
							<View style={styles.featureItem}>
								<Ionicons name="checkmark-circle" size={20} color="#10B981" />
								<Text style={styles.featureText}>Course recommendations</Text>
							</View>
							<View style={styles.featureItem}>
								<Ionicons name="checkmark-circle" size={20} color="#10B981" />
								<Text style={styles.featureText}>Progress-based adjustments</Text>
							</View>
							<View style={styles.featureItem}>
								<Ionicons name="checkmark-circle" size={20} color="#10B981" />
								<Text style={styles.featureText}>Exam-focused preparation</Text>
							</View>
						</View>
					</View>
				)}
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT,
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
		fontSize: 18,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
	},
	notificationButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
		position: 'relative',
	},
	notificationBadge: {
		position: 'absolute',
		top: 4,
		right: 4,
		width: 18,
		height: 18,
		borderRadius: 9,
		backgroundColor: '#EF4444',
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 2,
		borderColor: WHITE,
	},
	notificationBadgeText: {
		fontSize: 9,
		fontWeight: '700',
		color: WHITE,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 40,
	},
	inputSection: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 20,
		marginBottom: 20,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 3,
	},
	sectionTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 8,
	},
	sectionDescription: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginBottom: 20,
		lineHeight: 20,
	},
	inputGroup: {
		marginBottom: 20,
	},
	label: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 8,
	},
	input: {
		backgroundColor: BG_LIGHT,
		borderRadius: 12,
		padding: 16,
		fontSize: 16,
		color: TEXT_PRIMARY,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	dateInputContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	dateInputText: {
		fontSize: 16,
		color: TEXT_PRIMARY,
	},
	dateInputPlaceholder: {
		color: TEXT_SECONDARY,
	},
	iosDatePickerContainer: {
		backgroundColor: WHITE,
		borderTopLeftRadius: 12,
		borderTopRightRadius: 12,
		padding: 16,
		flexDirection: 'row',
		justifyContent: 'flex-end',
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	iosDatePickerButton: {
		paddingHorizontal: 20,
		paddingVertical: 8,
		backgroundColor: PRIMARY_BLUE,
		borderRadius: 8,
	},
	iosDatePickerButtonText: {
		color: WHITE,
		fontSize: 16,
		fontWeight: '600',
	},
	hint: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		marginTop: 6,
	},
	generateButton: {
		backgroundColor: PRIMARY_BLUE,
		borderRadius: 12,
		padding: 16,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 10,
	},
	generateButtonDisabled: {
		opacity: 0.6,
	},
	generateButtonText: {
		color: WHITE,
		fontSize: 16,
		fontWeight: '600',
	},
	planSection: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 20,
		marginBottom: 20,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 3,
	},
	planHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16,
		paddingBottom: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	planHeaderContent: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		flex: 1,
	},
	planHeaderText: {
		flex: 1,
	},
	planTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: TEXT_PRIMARY,
	},
	planSubtitle: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		marginTop: 4,
	},
	refreshButton: {
		padding: 8,
	},
	planContent: {
		marginTop: 8,
	},
	planText: {
		fontSize: 15,
		color: TEXT_PRIMARY,
		lineHeight: 24,
	},
	infoSection: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 30,
		alignItems: 'center',
		marginTop: 20,
	},
	infoTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginTop: 16,
		marginBottom: 12,
	},
	infoText: {
		fontSize: 15,
		color: TEXT_SECONDARY,
		textAlign: 'center',
		lineHeight: 22,
		marginBottom: 24,
	},
	featuresList: {
		width: '100%',
		gap: 12,
	},
	featureItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	featureText: {
		fontSize: 15,
		color: TEXT_PRIMARY,
	},
});
