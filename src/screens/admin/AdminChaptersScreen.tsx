import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TextInput,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';
import { useNavigation } from '@react-navigation/native';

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
}

interface Chapter {
	id: string;
	name: string;
	number: number;
	standard: string;
}

type Props = {
	onLogout?: () => void;
};

export default function AdminChaptersScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const [menuVisible, setMenuVisible] = useState(false);
	const [selectedSubject, setSelectedSubject] = useState<string>('');
	const [selectedStandard, setSelectedStandard] = useState<string>('');
	const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
	const [courses, setCourses] = useState<Course[]>([]);
	const [loadingCourses, setLoadingCourses] = useState(false);
	const [chapters, setChapters] = useState<Chapter[]>([]);
	const [loadingChapters, setLoadingChapters] = useState(false);
	const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [showCourseDropdown, setShowCourseDropdown] = useState(false);
	const [showList, setShowList] = useState(false);

	// Chapter form fields
	const [chapterName, setChapterName] = useState('');
	const [chapterNumber, setChapterNumber] = useState('');
	const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (selectedSubject && selectedStandard) {
			loadCourses();
			setSelectedCourse(null);
			setChapters([]);
		}
	}, [selectedSubject, selectedStandard]);

	useEffect(() => {
		if (selectedSubject && selectedStandard && selectedCourse) {
			loadChapters();
		}
	}, [selectedSubject, selectedStandard, selectedCourse]);

	const loadCourses = async () => {
		setLoadingCourses(true);
		try {
			const cacheKey = `@cached_admin_courses_${selectedSubject}_${selectedStandard}`;

			// Load cached courses immediately
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedCourses = JSON.parse(cached);
					setCourses(cachedCourses);
					setLoadingCourses(false);
				} else {
					setLoadingCourses(true);
				}
			} catch (error) {
				setLoadingCourses(true);
			}

			// Fetch fresh data in background
			(async () => {
				try {
					const apiUrl = getApiUrl(selectedSubject);
					if (!apiUrl) {
						Alert.alert('Error', 'API URL not configured for this subject');
						setLoadingCourses(false);
						return;
					}

					const CONCEPTS = [
						'THEORY GM',
						'PDF',
						'NEET DPP',
						'CONCEPT BOOSTER',
						'GHSEB PYQ',
						'GUJCET PYQ',
						'NEET PYQs',
					];

					// Load all concepts in parallel
					const conceptPromises = CONCEPTS.map(async (conc) => {
						try {
							const response = await fetch(apiUrl, {
								method: 'POST',
								headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify({
									action: 'listCourses',
									concept: conc,
									standard: selectedStandard,
								}),
							});
							const data = await response.json();
							if (data.success && data.courses) {
								return data.courses.map((course: any, index: number) => ({
									id: `${selectedSubject}-${conc}-${index}`,
									subject: selectedSubject,
									standard: course.standard || selectedStandard,
									chapterName: course.chapterName || '',
									price: course.price || 0,
									thumbnailUrl: course.thumbnailUrl || '',
									createdAt: course.createdAt || '',
								}));
							}
							return [];
						} catch (error) {
							console.error(`Error loading ${selectedSubject} ${conc} courses:`, error);
							return [];
						}
					});

					const conceptResults = await Promise.all(conceptPromises);
					const allCourses = conceptResults.flat();

					// Remove duplicates based on courseName (using chapterName as courseName for now)
					const uniqueCourses = Array.from(
						new Map(allCourses.map(course => {
							const courseName = course.chapterName || course.courseName || '';
							return [courseName, {
								...course,
								courseName: courseName,
							}];
						})).values()
					);

					await AsyncStorage.setItem(cacheKey, JSON.stringify(uniqueCourses));
					setCourses(uniqueCourses);
				} catch (error) {
					console.error('Error loading courses:', error);
					Alert.alert('Error', 'Failed to load courses');
				} finally {
					setLoadingCourses(false);
				}
			})();
		} catch (error) {
			console.error('Error loading courses:', error);
			setLoadingCourses(false);
		}
	};

	const loadChapters = async () => {
		if (!selectedCourse) return;

		setLoadingChapters(true);
		try {
			const apiUrl = getApiUrl(selectedSubject);
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured for this subject');
				setLoadingChapters(false);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'listChapters',
					subject: selectedSubject,
					standard: selectedStandard,
					courseName: selectedCourse.courseName,
				}),
			});

			const data = await response.json();
			if (data.success && data.chapters) {
				// Filter chapters by course if backend doesn't filter
				const filteredChapters = data.chapters.filter((ch: any) =>
					!ch.courseId || ch.courseId === selectedCourse.id || ch.courseName === selectedCourse.courseName
				);
				setChapters(filteredChapters);
			}
		} catch (error: any) {
			console.error('Error loading chapters:', error);
			Alert.alert('Error', 'Failed to load chapters');
		} finally {
			setLoadingChapters(false);
		}
	};

	const getApiUrl = (subj: string): string => {
		if (subj === 'Physics') return process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
		if (subj === 'Chemistry') return process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
		if (subj === 'Mathematics') return process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
		return '';
	};

	const handleCreateChapter = async () => {
		if (!selectedSubject || !selectedStandard || !selectedCourse || !chapterName || !chapterNumber) {
			Alert.alert('Validation Error', 'Please select a course and fill in all required fields');
			return;
		}

		setLoading(true);
		try {
			const apiUrl = getApiUrl(selectedSubject);
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setLoading(false);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: editingChapter ? 'updateChapter' : 'createChapter',
					chapterId: editingChapter?.id,
					chapterName: chapterName,
					chapterNumber: parseInt(chapterNumber),
					standard: selectedStandard,
					courseId: selectedCourse.id,
					courseName: selectedCourse.courseName,
				}),
			});

			const data = await response.json();
			if (data.success) {
				Alert.alert('Success', editingChapter ? 'Chapter updated successfully' : 'Chapter created successfully');
				resetForm();
				loadChapters();
			} else {
				Alert.alert('Error', data.error || 'Failed to create chapter');
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to create chapter: ' + error.message);
		} finally {
			setLoading(false);
		}
	};

	const handleDeleteChapter = async (chapter: Chapter) => {
		Alert.alert(
			'Delete Chapter',
			`Are you sure you want to delete "${chapter.name}"? This will also delete all videos and PDFs in this chapter.`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						try {
							const apiUrl = getApiUrl(selectedSubject);
							if (!apiUrl) return;

							const response = await fetch(apiUrl, {
								method: 'POST',
								headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify({
									action: 'deleteChapter',
									chapterId: chapter.id,
								}),
							});

							const data = await response.json();
							if (data.success) {
								Alert.alert('Success', 'Chapter deleted successfully');
								loadChapters();
							} else {
								Alert.alert('Error', data.error || 'Failed to delete chapter');
							}
						} catch (error: any) {
							Alert.alert('Error', 'Failed to delete chapter: ' + error.message);
						}
					},
				},
			]
		);
	};

	const resetForm = () => {
		setChapterName('');
		setChapterNumber('');
		setEditingChapter(null);
		setShowList(false);
	};

	const startEdit = (chapter: Chapter) => {
		setEditingChapter(chapter);
		setChapterName(chapter.name);
		setChapterNumber(chapter.number.toString());
		setShowList(false);
	};

	const cancelEdit = () => {
		setEditingChapter(null);
		resetForm();
	};

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
		>
			<AdminHeader
				title="Manage Chapters"
				subtitle="Create and manage chapters for courses"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={onLogout} />

			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				keyboardShouldPersistTaps="handled"
			>
				{/* Subject and Standard Selection */}
				<View style={styles.formCard}>
					<Text style={styles.sectionTitle}>Select Subject & Standard</Text>

					{/* Subject Dropdown */}
					<View style={[styles.inputGroup, showSubjectDropdown && styles.inputGroupDropdownOpen]}>
						<Text style={styles.label}>Subject *</Text>
						<TouchableOpacity
							style={styles.dropdown}
							onPress={() => {
								setShowSubjectDropdown(!showSubjectDropdown);
								setShowStandardDropdown(false);
							}}
						>
							<Text style={[styles.dropdownText, !selectedSubject && styles.placeholder]}>
								{selectedSubject || 'Select Subject'}
							</Text>
							<Ionicons
								name={showSubjectDropdown ? 'chevron-up' : 'chevron-down'}
								size={20}
								color="#6B7280"
							/>
						</TouchableOpacity>
						{showSubjectDropdown && (
							<View style={styles.dropdownList}>
								<ScrollView
									style={styles.dropdownScrollView}
									contentContainerStyle={styles.dropdownScrollContent}
									nestedScrollEnabled={true}
									showsVerticalScrollIndicator={true}
									keyboardShouldPersistTaps="always"
									bounces={false}
									scrollEnabled={true}
								>
									{SUBJECTS.map((sub) => (
										<TouchableOpacity
											key={sub}
											style={styles.dropdownItem}
											onPress={() => {
												setSelectedSubject(sub);
												setShowSubjectDropdown(false);
												setSelectedStandard('');
												setSelectedCourse(null);
												setCourses([]);
												setChapters([]);
											}}
											activeOpacity={0.7}
											delayPressIn={0}
										>
											<Text style={styles.dropdownItemText}>{sub}</Text>
										</TouchableOpacity>
									))}
								</ScrollView>
							</View>
						)}
					</View>

					{/* Standard Dropdown */}
					<View style={[styles.inputGroup, showStandardDropdown && styles.inputGroupDropdownOpen]}>
						<Text style={styles.label}>Standard *</Text>
						<TouchableOpacity
							style={styles.dropdown}
							onPress={() => {
								setShowStandardDropdown(!showStandardDropdown);
								setShowSubjectDropdown(false);
							}}
						>
							<Text style={[styles.dropdownText, !selectedStandard && styles.placeholder]}>
								{selectedStandard || 'Select Standard'}
							</Text>
							<Ionicons
								name={showStandardDropdown ? 'chevron-up' : 'chevron-down'}
								size={20}
								color="#6B7280"
							/>
						</TouchableOpacity>
						{showStandardDropdown && (
							<View style={styles.dropdownList}>
								<ScrollView
									style={styles.dropdownScrollView}
									contentContainerStyle={styles.dropdownScrollContent}
									nestedScrollEnabled={true}
									showsVerticalScrollIndicator={true}
									keyboardShouldPersistTaps="always"
									bounces={false}
									scrollEnabled={true}
								>
									{STANDARDS.map((std) => (
										<TouchableOpacity
											key={std}
											style={styles.dropdownItem}
											onPress={() => {
												setSelectedStandard(std);
												setShowStandardDropdown(false);
												setSelectedCourse(null);
												setChapters([]);
											}}
											activeOpacity={0.7}
											delayPressIn={0}
										>
											<Text style={styles.dropdownItemText}>{std}</Text>
										</TouchableOpacity>
									))}
								</ScrollView>
							</View>
						)}
					</View>
				</View>

				{/* Course Selection Dropdown */}
				{selectedSubject && selectedStandard && !selectedCourse && (
					<View style={styles.formCard}>
						<Text style={styles.sectionTitle}>Select Course</Text>

						<View style={[styles.inputGroup, showCourseDropdown && styles.inputGroupDropdownOpen]}>
							<Text style={styles.label}>Course *</Text>
							<TouchableOpacity
								style={styles.dropdown}
								onPress={() => {
									setShowCourseDropdown(!showCourseDropdown);
									setShowSubjectDropdown(false);
									setShowStandardDropdown(false);
								}}
							>
								<Text style={[styles.dropdownText, !selectedCourse && styles.placeholder]}>
									{selectedCourse ? selectedCourse.courseName : 'Select Course'}
								</Text>
								<Ionicons
									name={showCourseDropdown ? 'chevron-up' : 'chevron-down'}
									size={20}
									color="#6B7280"
								/>
							</TouchableOpacity>
							{showCourseDropdown && (
								<View style={styles.dropdownList}>
									<ScrollView
										style={styles.dropdownScrollView}
										contentContainerStyle={styles.dropdownScrollContent}
										nestedScrollEnabled={true}
										showsVerticalScrollIndicator={true}
										keyboardShouldPersistTaps="always"
										bounces={false}
										scrollEnabled={true}
									>
										{loadingCourses ? (
											<View style={styles.dropdownItem}>
												<ActivityIndicator size="small" color="#4E87FF" />
											</View>
										) : courses.length === 0 ? (
											<View style={styles.dropdownItem}>
												<Text style={styles.emptyText}>No courses found</Text>
											</View>
										) : (
											courses.map((course) => (
												<TouchableOpacity
													key={course.id}
													style={styles.dropdownItem}
													onPress={() => {
														setSelectedCourse(course);
														setShowCourseDropdown(false);
													}}
													activeOpacity={0.7}
													delayPressIn={0}
												>
													<View style={styles.dropdownItemContent}>
														<Text style={styles.dropdownItemText}>{course.courseName}</Text>
														<Text style={styles.dropdownItemSubtext}>
															₹{course.price.toFixed(2)}
														</Text>
													</View>
												</TouchableOpacity>
											))
										)}
									</ScrollView>
								</View>
							)}
						</View>
					</View>
				)}

				{/* Chapters Management */}
				{selectedSubject && selectedStandard && selectedCourse && (
					<View style={styles.formCard}>
						<View style={styles.sectionHeader}>
							<Text style={styles.sectionTitle}>
								{editingChapter ? 'Edit Chapter' : 'Add New Chapter'}
							</Text>
							<TouchableOpacity
								style={styles.toggleButton}
								onPress={() => {
									setSelectedCourse(null);
									cancelEdit();
								}}
							>
								<Ionicons name="arrow-back" size={20} color="#4E87FF" />
								<Text style={styles.toggleButtonText}>Change Course</Text>
							</TouchableOpacity>
						</View>

						<View style={styles.selectedCourseInfo}>
							<Text style={styles.selectedCourseLabel}>Selected Course:</Text>
							<Text style={styles.selectedCourseName}>{selectedCourse.courseName}</Text>
						</View>

						{showList ? (
							<View style={styles.listContainer}>
								{loadingChapters ? (
									<ActivityIndicator size="large" color="#4E87FF" />
								) : chapters.length === 0 ? (
									<Text style={styles.emptyText}>No chapters found</Text>
								) : (
									chapters.map((chapter) => (
										<View key={chapter.id} style={styles.chapterItem}>
											<View style={styles.chapterItemContent}>
												<Text style={styles.chapterItemTitle}>{chapter.name}</Text>
												<Text style={styles.chapterItemSubtitle}>
													Chapter {chapter.number} • Standard {chapter.standard}
												</Text>
											</View>
											<View style={styles.chapterItemActions}>
												<TouchableOpacity
													style={styles.editButton}
													onPress={() => startEdit(chapter)}
												>
													<Ionicons name="pencil-outline" size={18} color="#4E87FF" />
												</TouchableOpacity>
												<TouchableOpacity
													style={styles.deleteButton}
													onPress={() => handleDeleteChapter(chapter)}
												>
													<Ionicons name="trash-outline" size={18} color="#EF4444" />
												</TouchableOpacity>
											</View>
										</View>
									))
								)}
							</View>
						) : (
							<>
								<TextInput
									style={styles.input}
									placeholder="Chapter Number (e.g., 1, 2, 3)"
									value={chapterNumber}
									onChangeText={setChapterNumber}
									keyboardType="numeric"
								/>
								<TextInput
									style={styles.input}
									placeholder="Chapter Name"
									value={chapterName}
									onChangeText={setChapterName}
								/>
								<View style={styles.buttonRow}>
									<TouchableOpacity
										style={[styles.button, styles.cancelButton]}
										onPress={() => {
											if (editingChapter) {
												cancelEdit();
											} else {
												setShowList(true);
											}
										}}
									>
										<Text style={styles.cancelButtonText}>
											{editingChapter ? 'Cancel' : 'View Chapters'}
										</Text>
									</TouchableOpacity>
									<TouchableOpacity
										style={[styles.button, styles.submitButton]}
										onPress={handleCreateChapter}
										disabled={loading}
									>
										{loading ? (
											<ActivityIndicator size="small" color="#FFFFFF" />
										) : (
											<Text style={styles.submitButtonText}>
												{editingChapter ? 'Update' : 'Create'}
											</Text>
										)}
									</TouchableOpacity>
								</View>
							</>
						)}
					</View>
				)}
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF',
	},
	scrollContainer: {
		padding: 20,
		paddingBottom: 40,
	},
	formCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	sectionHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 16,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	input: {
		backgroundColor: '#F9FAFB',
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderRadius: 12,
		padding: 14,
		fontSize: 16,
		color: '#111827',
		marginBottom: 16,
	},
	inputGroup: {
		marginBottom: 16,
		position: 'relative',
		zIndex: 1,
	},
	inputGroupDropdownOpen: {
		zIndex: 10,
	},
	dropdown: {
		backgroundColor: '#F9FAFB',
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderRadius: 12,
		padding: 14,
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	dropdownText: {
		fontSize: 16,
		color: '#111827',
	},
	placeholder: {
		color: '#9CA3AF',
	},
	dropdownList: {
		position: 'absolute',
		top: '100%',
		left: 0,
		right: 0,
		zIndex: 10000,
		marginTop: 4,
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		backgroundColor: '#FFFFFF',
		maxHeight: 200,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: Platform.OS === 'android' ? 20 : 15,
		overflow: 'hidden',
	},
	dropdownScrollView: {
		maxHeight: 200,
		flexGrow: 0,
	},
	dropdownScrollContent: {
		paddingVertical: 4,
	},
	dropdownItem: {
		paddingVertical: 14,
		paddingHorizontal: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#F3F4F6',
		minHeight: 48,
		justifyContent: 'center',
	},
	dropdownItemContent: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	dropdownItemText: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '500',
		lineHeight: 20,
		flex: 1,
	},
	dropdownItemSubtext: {
		fontSize: 12,
		color: '#6B7280',
		marginLeft: 8,
	},
	selectedCourseInfo: {
		backgroundColor: '#F0F7FF',
		borderRadius: 8,
		padding: 12,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: '#BAE6FD',
	},
	selectedCourseLabel: {
		fontSize: 12,
		color: '#6B7280',
		marginBottom: 4,
	},
	selectedCourseName: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
	},
	toggleButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		padding: 10,
		borderRadius: 8,
		backgroundColor: '#F0F7FF',
	},
	toggleButtonText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#4E87FF',
	},
	listContainer: {
		marginTop: 16,
	},
	courseItem: {
		backgroundColor: '#F9FAFB',
		borderRadius: 12,
		padding: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	courseItemContent: {
		flex: 1,
	},
	courseItemTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4,
	},
	courseItemSubtitle: {
		fontSize: 14,
		color: '#6B7280',
	},
	chapterItem: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 16,
		padding: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	chapterItemContent: {
		flex: 1,
	},
	chapterItemTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4,
	},
	chapterItemSubtitle: {
		fontSize: 14,
		color: '#6B7280',
	},
	chapterItemActions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	editButton: {
		padding: 8,
	},
	deleteButton: {
		padding: 8,
	},
	buttonRow: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 8,
	},
	button: {
		flex: 1,
		borderRadius: 12,
		padding: 16,
		alignItems: 'center',
		justifyContent: 'center',
	},
	cancelButton: {
		backgroundColor: '#F3F4F6',
	},
	cancelButtonText: {
		color: '#6B7280',
		fontSize: 16,
		fontWeight: '600',
	},
	submitButton: {
		backgroundColor: '#4E87FF',
	},
	submitButtonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
	emptyText: {
		textAlign: 'center',
		color: '#6B7280',
		padding: 20,
	},
	loader: {
		marginVertical: 20,
	},
});
