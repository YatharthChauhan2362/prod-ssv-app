import React, { useState, useEffect, useCallback } from 'react';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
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
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import DateTimePicker from '@react-native-community/datetimepicker';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';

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
	expiryDate?: string; // ISO date string - after this date, course requires payment even for code users
}

type Props = {
	onLogout?: () => void;
};

export default function AdminCoursesScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const [menuVisible, setMenuVisible] = useState(false);
	const [subject, setSubject] = useState('');
	const [standard, setStandard] = useState('');
	const [courseName, setCourseName] = useState('');
	const [price, setPrice] = useState('');
	const [expiryDate, setExpiryDate] = useState('');
	const [selectedExpiryDate, setSelectedExpiryDate] = useState<Date>(() => {
		// Set default to tomorrow to ensure it's always a future date
		const tomorrow = new Date();
		tomorrow.setDate(tomorrow.getDate() + 1);
		return tomorrow;
	});
	const [showExpiryDatePicker, setShowExpiryDatePicker] = useState(false);
	const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
	const [thumbnailFileName, setThumbnailFileName] = useState('');
	const [existingThumbnailUrl, setExistingThumbnailUrl] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [courses, setCourses] = useState<Course[]>([]);
	const [loadingCourses, setLoadingCourses] = useState(false);
	const [showList, setShowList] = useState(false);
	const [editingCourse, setEditingCourse] = useState<Course | null>(null);

	// Check if form has unsaved changes
	const hasUnsavedChanges = () => {
		if (showList) return false; // No changes if viewing list
		if (editingCourse) {
			// Check if any field has changed from original
			const currentExpiry = expiryDate || '';
			const originalExpiry = editingCourse.expiryDate ? editingCourse.expiryDate.split('T')[0] : '';
			return (
				subject !== editingCourse.subject ||
				standard !== editingCourse.standard ||
				courseName !== editingCourse.courseName ||
				price !== editingCourse.price.toString() ||
				currentExpiry !== originalExpiry ||
				thumbnailUri !== null
			);
		} else {
			// Check if any field is filled (new course)
			return !!(
				subject ||
				standard ||
				courseName ||
				price ||
				expiryDate ||
				thumbnailUri
			);
		}
	};

	// Handle navigation away with unsaved changes
	React.useEffect(() => {
		const unsubscribe = navigation.addListener('beforeRemove', (e) => {
			// Check if form has unsaved changes
			const hasChanges = showList ? false : (
				editingCourse ? (
					subject !== editingCourse.subject ||
					standard !== editingCourse.standard ||
					courseName !== editingCourse.courseName ||
					price !== editingCourse.price.toString() ||
					(expiryDate || '') !== (editingCourse.expiryDate ? editingCourse.expiryDate.split('T')[0] : '') ||
					thumbnailUri !== null
				) : (
					!!(subject || standard || courseName || price || expiryDate || thumbnailUri)
				)
			);

			if (!hasChanges) {
				// No unsaved changes, allow navigation
				return;
			}

			// Prevent default behavior of leaving the screen
			e.preventDefault();

			// Show alert
			Alert.alert(
				'Discard changes?',
				'You have unsaved changes. Are you sure you want to leave?',
				[
					{
						text: "Don't leave",
						style: 'cancel',
						onPress: () => {},
					},
					{
						text: 'Discard',
						style: 'destructive',
						onPress: () => {
							// Discard changes and navigate
							cancelEdit();
							navigation.dispatch(e.data.action);
						},
					},
				]
			);
		});

		return unsubscribe;
	}, [navigation, subject, standard, courseName, price, expiryDate, thumbnailUri, editingCourse, showList]);

	useEffect(() => {
		loadCourses();
	}, []);

	const loadCourses = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_admin_courses';

			// Load cached courses immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedCourses: Course[] = JSON.parse(cached);
					setCourses(cachedCourses);
					setLoadingCourses(false);
				} else {
					setLoadingCourses(true);
				}
			} catch (error) {
				setLoadingCourses(true);
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const allCourses: Course[] = [];
						
						// Load courses from all subjects in parallel for faster loading
						const subjectPromises = SUBJECTS.map(async (subj) => {
							let apiUrl = '';
							switch (subj) {
								case 'Physics':
									apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
									break;
								case 'Chemistry':
									apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
									break;
								case 'Mathematics':
									apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
									break;
							}

							if (!apiUrl) return [];

							// Load all courses for this subject (no concept filter)
							try {
								const response = await fetch(apiUrl, {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
									body: JSON.stringify({ action: 'listCourses', concept: '' }),
								});
								const data = await response.json();
								if (data.success && data.courses) {
									// Remove duplicates based on courseName
									const uniqueCourses = new Map();
									data.courses.forEach((course: any, index: number) => {
										const courseName = course.chapterName || course.courseName || '';
										if (courseName && !uniqueCourses.has(courseName)) {
											uniqueCourses.set(courseName, {
												id: `${subj}-${index}`,
												subject: subj,
												standard: course.standard || '',
												courseName: courseName,
												price: course.price || 0,
												thumbnailUrl: course.thumbnailUrl || '',
												createdAt: course.createdAt || '',
												expiryDate: course.expiryDate || '', // Include expiry date
											});
										}
									});
									return Array.from(uniqueCourses.values());
								}
								return [];
							} catch (error) {
								console.error(`Error loading ${subj} courses:`, error);
								return [];
							}
						});

						const subjectResults = await Promise.all(subjectPromises);
						const courses = subjectResults.flat();
						
						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(courses));
						
						// Update UI with fresh data
						setCourses(courses);
					} catch (error) {
						console.error('Error loading courses:', error);
						Alert.alert('Error', 'Failed to load courses');
					} finally {
						setLoadingCourses(false);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading courses:', error);
			setLoadingCourses(false);
		}
	};

	const deleteCourse = async (course: Course) => {
		Alert.alert(
			'Delete Course',
			`Are you sure you want to delete "${course.courseName}"?`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						try {
							let apiUrl = '';
							switch (course.subject) {
								case 'Physics':
									apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
									break;
								case 'Chemistry':
									apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
									break;
								case 'Mathematics':
									apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
									break;
							}

							if (apiUrl) {
								const response = await fetch(apiUrl, {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify({
									action: 'deleteCourse',
									subject: course.subject,
									courseName: course.courseName,
								}),
								});
								const data = await response.json();
								if (data.success) {
									Alert.alert('Success', 'Course deleted successfully');
									loadCourses();
								} else {
									Alert.alert('Error', data.error || 'Failed to delete course');
								}
							}
						} catch (error) {
							Alert.alert('Error', 'Failed to delete course');
						}
					},
				},
			]
		);
	};

	const startEdit = (course: Course) => {
		setEditingCourse(course);
		setSubject(course.subject);
		setStandard(course.standard);
		setCourseName(course.courseName);
		setPrice(course.price.toString());
		if (course.expiryDate) {
			const date = new Date(course.expiryDate);
			setExpiryDate(formatDateToYYYYMMDD(date));
			setSelectedExpiryDate(date);
		} else {
			const tomorrow = new Date();
			tomorrow.setDate(tomorrow.getDate() + 1);
			setExpiryDate('');
			setSelectedExpiryDate(tomorrow);
		}
		// Set existing URLs for display
		const thumbnailUrl = course.thumbnailUrl || '';
		setExistingThumbnailUrl(thumbnailUrl || null);
		// Clear new file selections
		setThumbnailUri(null);
		setThumbnailFileName('');
		setShowList(false);
	};

	const formatDateToYYYYMMDD = (date: Date): string => {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	};

	const onExpiryDateChange = (event: any, date?: Date) => {
		if (Platform.OS === 'android') {
			setShowExpiryDatePicker(false);
			if (event.type === 'set' && date) {
				setSelectedExpiryDate(date);
				setExpiryDate(formatDateToYYYYMMDD(date));
			}
		} else {
			// iOS
			if (date) {
				setSelectedExpiryDate(date);
				setExpiryDate(formatDateToYYYYMMDD(date));
			}
		}
	};

	const cancelEdit = () => {
		setEditingCourse(null);
		setSubject('');
		setStandard('');
		setCourseName('');
		setPrice('');
		setExpiryDate('');
		const tomorrow = new Date();
		tomorrow.setDate(tomorrow.getDate() + 1);
		setSelectedExpiryDate(tomorrow);
		setThumbnailUri(null);
		setThumbnailFileName('');
		setExistingThumbnailUrl(null);
	};

	const pickThumbnail = async () => {
		try {
			const result = await ImagePicker.launchImageLibraryAsync({
				mediaTypes: ImagePicker.MediaTypeOptions.Images,
				allowsEditing: true,
				aspect: [16, 9],
				quality: 0.8,
			});

			if (!result.canceled && result.assets[0]) {
				setThumbnailUri(result.assets[0].uri);
				setThumbnailFileName(result.assets[0].fileName || 'thumbnail.jpg');
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to pick image: ' + error.message);
		}
	};

	const handleSubmit = async () => {
		if (!subject || !standard || !courseName) {
			Alert.alert('Validation Error', 'Please fill in all required fields (Subject, Standard, and Course Name)');
			return;
		}

		if (!expiryDate) {
			Alert.alert('Validation Error', 'Please set a course expiry date');
			return;
		}

		// Validate expiry date is in the future
		const expiryDateObj = new Date(expiryDate);
		if (isNaN(expiryDateObj.getTime())) {
			Alert.alert('Validation Error', 'Please select a valid expiry date');
			return;
		}

		const today = new Date();
		today.setHours(0, 0, 0, 0);
		expiryDateObj.setHours(0, 0, 0, 0);
		if (expiryDateObj <= today) {
			Alert.alert('Validation Error', 'Expiry date must be a future date');
			return;
		}

		// For new courses, require thumbnail. For editing, thumbnail is optional if existing one exists.
		if (!editingCourse && !thumbnailUri) {
			Alert.alert('Validation Error', 'Please upload a thumbnail image');
			return;
		}

		// For editing, require at least existing thumbnail or new thumbnail
		if (editingCourse && !thumbnailUri && !existingThumbnailUrl) {
			Alert.alert('Validation Error', 'Please provide a thumbnail (existing or new)');
			return;
		}

		setLoading(true);
		
		try {
			let thumbnailBase64 = '';
			
			// Read thumbnail as base64 only if new file is selected
			if (thumbnailUri) {
				thumbnailBase64 = await FileSystem.readAsStringAsync(thumbnailUri, {
					encoding: FileSystem.EncodingType.Base64,
				});
			}

			// Get API URL from environment based on subject
			let apiUrl = '';
			switch (subject) {
				case 'Physics':
					apiUrl = process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
					break;
				case 'Chemistry':
					apiUrl = process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
					break;
				case 'Mathematics':
					apiUrl = process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
					break;
			}

			if (!apiUrl) {
				Alert.alert(
					'Error',
					`${subject} Courses API URL not configured. Please add EXPO_PUBLIC_${subject.toUpperCase()}_COURSES_API_URL to .env`
				);
				setLoading(false);
				return;
			}

			// Call Google Apps Script API
			// Note: Backend still expects chapterName and concept, so we'll use courseName as chapterName
			// and use a default concept for now. Backend can be updated later to support simplified structure.
			// Convert expiry date to ISO string for backend
			const expiryDateISO = new Date(expiryDate).toISOString();

			const requestBody: any = {
				action: editingCourse ? 'updateCourse' : 'createCourse',
				chapterName: courseName, // Backend expects chapterName
				courseName: courseName, // Also send courseName for future compatibility
				subject: subject,
				standard: standard,
				price: parseFloat(price) || 0,
				expiryDate: expiryDateISO, // Course expiry date
				concept: 'THEORY GM', // Default concept - can be changed later
				videoName: courseName, // Backend expects videoName
			};

			// For new courses, always send thumbnail
			if (!editingCourse) {
				requestBody.thumbnailBase64 = thumbnailBase64;
				requestBody.thumbnailFileName = thumbnailFileName;
				// Backend expects videoBase64, but we don't have video anymore
				// So we'll send empty or a placeholder
				requestBody.videoBase64 = '';
				requestBody.videoFileName = '';
			} else {
				// For editing, only send new thumbnail if selected, otherwise use existing URL
				if (thumbnailUri) {
					requestBody.thumbnailBase64 = thumbnailBase64;
					requestBody.thumbnailFileName = thumbnailFileName;
				} else {
					requestBody.existingThumbnailUrl = existingThumbnailUrl;
				}
				
				// Backend expects oldChapterName
				requestBody.oldChapterName = editingCourse.courseName;
				requestBody.existingVideoUrl = ''; // No video in simplified structure
			}
			
			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(requestBody),
			});

			const data = await response.json();

			if (data.success) {
				// Note: Notifications are created automatically on user devices
				// when they check for new content. No need to create here.
				
				Alert.alert(
					'Success',
					editingCourse ? 'Course updated successfully!' : 'Course submitted successfully!',
					[
						{
							text: 'OK',
							onPress: () => {
								// Reset form
								cancelEdit();
								loadCourses();
							},
						},
					]
				);
			} else {
				Alert.alert('Error', data.error || (editingCourse ? 'Failed to update course' : 'Failed to submit course'));
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to submit course: ' + error.message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
		>
			<AdminHeader
				title="Manage Courses"
				subtitle="Add, edit, and manage courses"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={onLogout} />
			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				showsVerticalScrollIndicator={false}
				keyboardShouldPersistTaps="handled"
				nestedScrollEnabled={Platform.OS === 'android'}
				scrollEnabled={Platform.OS === 'ios' ? (!showSubjectDropdown && !showStandardDropdown) : true}
			>
				{/* Toggle Buttons */}
				<View style={styles.toggleContainer}>
					<TouchableOpacity
						style={[styles.toggleButton, !showList && styles.toggleButtonActive]}
						onPress={() => {
							// Always allow switching to form view (no changes to lose)
							setShowList(false);
							cancelEdit();
						}}
					>
						<Ionicons name="add-circle-outline" size={20} color={!showList ? '#FFFFFF' : '#6B7280'} />
						<Text style={[styles.toggleButtonText, !showList && styles.toggleButtonTextActive]}>
							{editingCourse ? 'Edit Course' : 'Add New'}
						</Text>
					</TouchableOpacity>
					<TouchableOpacity
						style={[styles.toggleButton, showList && styles.toggleButtonActive]}
						onPress={() => {
							if (!showList && hasUnsavedChanges()) {
								Alert.alert(
									'Discard changes?',
									'You have unsaved changes. Are you sure you want to switch?',
									[
										{
											text: 'Cancel',
											style: 'cancel',
										},
										{
											text: 'Discard',
											style: 'destructive',
											onPress: () => {
												setShowList(true);
												cancelEdit();
												loadCourses();
											},
										},
									]
								);
							} else {
								setShowList(true);
								cancelEdit();
								loadCourses();
							}
						}}
					>
						<Ionicons name="list-outline" size={20} color={showList ? '#FFFFFF' : '#6B7280'} />
						<Text style={[styles.toggleButtonText, showList && styles.toggleButtonTextActive]}>
							View Courses ({courses.length})
						</Text>
					</TouchableOpacity>
				</View>

				{showList ? (
					/* Courses List */
					<View style={styles.listCard}>
						<View style={styles.listHeader}>
							<Text style={styles.listTitle}>All Courses</Text>
							<TouchableOpacity onPress={loadCourses} disabled={loadingCourses}>
								<Ionicons name="refresh" size={20} color="#4E87FF" />
							</TouchableOpacity>
						</View>
						{loadingCourses ? (
							<ActivityIndicator size="large" color="#4E87FF" style={styles.loader} />
						) : courses.length === 0 ? (
							<Text style={styles.emptyText}>No courses found</Text>
						) : (
							courses.map((course) => (
								<View key={course.id} style={styles.courseItem}>
									<View style={styles.courseItemContent}>
										<Text style={styles.courseItemTitle}>{course.courseName}</Text>
										<Text style={styles.courseItemSubtitle}>
											{course.subject} • Standard {course.standard}
										</Text>
										<Text style={styles.courseItemPrice}>₹{course.price.toFixed(2)}</Text>
										{course.expiryDate && (
											<Text style={styles.courseItemExpiry}>
												Expires: {new Date(course.expiryDate).toLocaleDateString()}
											</Text>
										)}
									</View>
									<View style={styles.courseItemActions}>
										<TouchableOpacity
											style={styles.editButton}
											onPress={() => startEdit(course)}
										>
											<Ionicons name="pencil-outline" size={18} color="#4E87FF" />
										</TouchableOpacity>
										<TouchableOpacity
											style={styles.deleteButton}
											onPress={() => deleteCourse(course)}
										>
											<Ionicons name="trash-outline" size={18} color="#EF4444" />
										</TouchableOpacity>
									</View>
								</View>
							))
						)}
					</View>
				) : (
					/* Add/Edit Form */
					<View style={styles.formCard}>
						<Text style={styles.sectionTitle}>
							{editingCourse ? 'Edit Course' : 'Add New Course'}
						</Text>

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
							<Text style={[styles.dropdownText, !subject && styles.placeholder]}>
								{subject || 'Select Subject'}
							</Text>
							<Ionicons
								name={showSubjectDropdown ? 'chevron-up' : 'chevron-down'}
								size={20}
								color="#6B7280"
							/>
						</TouchableOpacity>
						{showSubjectDropdown && (
							<View 
								style={styles.dropdownList}
								onStartShouldSetResponder={() => true}
								onMoveShouldSetResponder={() => true}
							>
								<ScrollView 
									style={styles.dropdownScrollView}
									contentContainerStyle={styles.dropdownScrollContent}
									nestedScrollEnabled={Platform.OS === 'android'}
									showsVerticalScrollIndicator={true}
									keyboardShouldPersistTaps="handled"
									bounces={Platform.OS === 'ios'}
									onStartShouldSetResponder={() => true}
									onMoveShouldSetResponder={() => true}
									onStartShouldSetResponderCapture={() => true}
									onMoveShouldSetResponderCapture={() => true}
								>
									{SUBJECTS.map((sub) => (
										<TouchableOpacity
											key={sub}
											style={styles.dropdownItem}
											onPress={() => {
												setSubject(sub);
												setShowSubjectDropdown(false);
											}}
											activeOpacity={0.7}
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
							<Text style={[styles.dropdownText, !standard && styles.placeholder]}>
								{standard || 'Select Standard'}
							</Text>
							<Ionicons
								name={showStandardDropdown ? 'chevron-up' : 'chevron-down'}
								size={20}
								color="#6B7280"
							/>
						</TouchableOpacity>
						{showStandardDropdown && (
							<View 
								style={styles.dropdownList}
								onStartShouldSetResponder={() => true}
								onMoveShouldSetResponder={() => true}
							>
								<ScrollView 
									style={styles.dropdownScrollView}
									contentContainerStyle={styles.dropdownScrollContent}
									nestedScrollEnabled={Platform.OS === 'android'}
									showsVerticalScrollIndicator={true}
									keyboardShouldPersistTaps="handled"
									bounces={Platform.OS === 'ios'}
									onStartShouldSetResponder={() => true}
									onMoveShouldSetResponder={() => true}
									onStartShouldSetResponderCapture={() => true}
									onMoveShouldSetResponderCapture={() => true}
								>
									{STANDARDS.map((std) => (
										<TouchableOpacity
											key={std}
											style={styles.dropdownItem}
											onPress={() => {
												setStandard(std);
												setShowStandardDropdown(false);
											}}
											activeOpacity={0.7}
										>
											<Text style={styles.dropdownItemText}>{std}</Text>
										</TouchableOpacity>
									))}
								</ScrollView>
							</View>
						)}
					</View>

					{/* Course Name */}
					<View style={[styles.inputGroup, showStandardDropdown && styles.inputGroupBehindDropdown]}>
						<Text style={styles.label}>Course Name *</Text>
						<Text style={styles.hintText}>This name will show in the main course screen</Text>
						<TextInput
							style={styles.input}
							placeholder="Enter course name (e.g., Motion in 1D)"
							value={courseName}
							onChangeText={setCourseName}
						/>
					</View>

					{/* Price Input */}
					<View style={styles.inputGroup}>
						<Text style={styles.label}>Price (₹) *</Text>
						<TextInput
							style={styles.input}
							placeholder="Enter course price (0 for free)"
							value={price}
							onChangeText={setPrice}
							keyboardType="numeric"
						/>
						<Text style={styles.hintText}>Set price in Indian Rupees. Enter 0 for free courses. This price unlocks the full course (all chapters, concepts, videos, PDFs) for non-code users.</Text>
					</View>

					{/* Expiry Date Input */}
					<View style={styles.inputGroup}>
						<Text style={styles.label}>Course Expiry Date *</Text>
						<TouchableOpacity
							style={styles.input}
							onPress={() => setShowExpiryDatePicker(true)}
							disabled={loading}
						>
							<View style={styles.dateInputContainer}>
								<Text style={[styles.dateInputText, !expiryDate && styles.dateInputPlaceholder]}>
									{expiryDate || 'Select expiry date'}
								</Text>
								<Ionicons name="calendar-outline" size={20} color="#4E87FF" />
							</View>
						</TouchableOpacity>
						{showExpiryDatePicker && (
							<>
								{Platform.OS === 'ios' && (
									<View style={styles.iosDatePickerContainer}>
										<TouchableOpacity
											style={styles.iosDatePickerButton}
											onPress={() => setShowExpiryDatePicker(false)}
										>
											<Text style={styles.iosDatePickerButtonText}>Done</Text>
										</TouchableOpacity>
									</View>
								)}
								<DateTimePicker
									value={selectedExpiryDate}
									mode="date"
									display={Platform.OS === 'ios' ? 'spinner' : 'default'}
									onChange={onExpiryDateChange}
									minimumDate={new Date()} // Only allow future dates
								/>
							</>
						)}
						<Text style={styles.hintText}>After this date, the course will require payment even for code users. Only future dates are allowed.</Text>
					</View>

					{/* Thumbnail Upload */}
					<View style={styles.inputGroup}>
						<Text style={styles.label}>Course Thumbnail {!editingCourse ? '*' : ''}</Text>
						{editingCourse && existingThumbnailUrl && (
							<View style={styles.existingFileContainer}>
								<Text style={styles.previewLabel}>Current Thumbnail Preview:</Text>
								{existingThumbnailUrl ? (
									<Image 
										source={{ uri: existingThumbnailUrl }} 
										style={styles.thumbnailPreview}
										contentFit="cover"
										cachePolicy="memory-disk"
										transition={200}
										onError={(error) => {
											console.error('Error loading thumbnail:', error);
										}}
									/>
								) : (
									<View style={styles.thumbnailPlaceholder}>
										<Ionicons name="image-outline" size={48} color="#9CA3AF" />
										<Text style={styles.placeholderText}>No thumbnail available</Text>
									</View>
								)}
								<Text style={styles.existingFileText}>Current thumbnail (leave as is or replace below)</Text>
								{!thumbnailUri && (
									<TouchableOpacity 
										style={styles.removeButton}
										onPress={() => {
											setExistingThumbnailUrl(null);
											setThumbnailUri(null);
											setThumbnailFileName('');
										}}
									>
										<Ionicons name="close-circle" size={20} color="#EF4444" />
										<Text style={styles.removeButtonText}>Remove & Upload New</Text>
									</TouchableOpacity>
								)}
							</View>
						)}
						{(!editingCourse || !existingThumbnailUrl || thumbnailUri) && (
							<TouchableOpacity style={styles.uploadButton} onPress={pickThumbnail}>
								<Ionicons name="image-outline" size={24} color="#4E87FF" />
								<Text style={styles.uploadButtonText}>
									{thumbnailFileName || (editingCourse ? 'Upload New Thumbnail' : 'Upload Thumbnail')}
								</Text>
							</TouchableOpacity>
						)}
						{thumbnailUri && (
							<View style={styles.newFileContainer}>
								<Text style={styles.previewLabel}>New Thumbnail Preview:</Text>
								<Image 
									source={{ uri: thumbnailUri }} 
									style={styles.thumbnailPreview}
									contentFit="cover"
									cachePolicy="memory-disk"
									transition={200}
									onError={(error) => {
										console.error('Error loading new thumbnail:', error);
									}}
								/>
								<Text style={styles.existingFileText}>New thumbnail (will replace current)</Text>
							</View>
						)}
						{editingCourse && (
							<Text style={styles.hintText}>
								{existingThumbnailUrl && !thumbnailUri 
									? 'Current thumbnail will be kept. Upload a new thumbnail to replace it.'
									: existingThumbnailUrl && thumbnailUri
									? 'New thumbnail will replace the current one.'
									: 'Upload a new thumbnail to replace the existing one.'}
							</Text>
						)}
					</View>


					{/* Submit Button */}
					<View style={styles.formActions}>
						{editingCourse && (
							<TouchableOpacity
								style={styles.cancelButton}
								onPress={cancelEdit}
								disabled={loading}
							>
								<Text style={styles.cancelButtonText}>Cancel</Text>
							</TouchableOpacity>
						)}
						<TouchableOpacity
							style={[styles.submitButton, loading && styles.submitButtonDisabled]}
							onPress={handleSubmit}
							disabled={loading}
						>
							{loading ? (
								<ActivityIndicator color="#FFFFFF" />
							) : (
								<>
									<Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
									<Text style={styles.submitButtonText}>
										{editingCourse ? 'Update Course' : 'Submit Course'}
									</Text>
								</>
							)}
						</TouchableOpacity>
					</View>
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
		paddingBottom: 32,
	},
	formCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		overflow: 'hidden',
	},
	sectionTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 24,
	},
	inputGroup: {
		marginBottom: 20,
		position: 'relative',
		zIndex: 10,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	input: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		fontSize: 16,
		backgroundColor: '#F9FAFB',
		color: '#111827',
	},
	dropdown: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		backgroundColor: '#F9FAFB',
	},
	dropdownText: {
		fontSize: 16,
		color: '#111827',
	},
	placeholder: {
		color: '#9CA3AF',
	},
	inputGroupDropdownOpen: {
		marginBottom: 8,
		zIndex: 10001,
	},
	inputGroupBehindDropdown: {
		zIndex: 1,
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
	},
	dropdownScrollContent: {
		flexGrow: 0,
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
	dropdownItemText: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '500',
		lineHeight: 20,
	},
	uploadButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		borderWidth: 2,
		borderColor: '#4E87FF',
		borderStyle: 'dashed',
		borderRadius: 8,
		padding: 16,
		backgroundColor: '#F0F7FF',
	},
	uploadButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#4E87FF',
	},
	thumbnailPreview: {
		width: '100%',
		height: 200,
		borderRadius: 8,
		marginTop: 8,
		marginBottom: 8,
		backgroundColor: '#F3F4F6',
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	thumbnailPlaceholder: {
		width: '100%',
		height: 200,
		borderRadius: 8,
		marginTop: 8,
		marginBottom: 8,
		backgroundColor: '#F3F4F6',
		borderWidth: 1,
		borderColor: '#E5E7EB',
		borderStyle: 'dashed',
		justifyContent: 'center',
		alignItems: 'center',
	},
	placeholderText: {
		marginTop: 8,
		fontSize: 14,
		color: '#9CA3AF',
		fontWeight: '500',
	},
	previewLabel: {
		fontSize: 14,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 8,
	},
	fileInfo: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginTop: 12,
		padding: 12,
		backgroundColor: '#F0FDF4',
		borderRadius: 8,
	},
	fileInfoText: {
		fontSize: 14,
		color: '#059669',
		flex: 1,
	},
	submitButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: '#4E87FF',
		borderRadius: 8,
		padding: 16,
		marginTop: 8,
	},
	submitButtonDisabled: {
		opacity: 0.5,
	},
	submitButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#FFFFFF',
	},
	hintText: {
		fontSize: 12,
		color: '#6B7280',
		marginTop: 4,
		fontStyle: 'italic'
	},
	formActions: {
		flexDirection: 'row',
		gap: 12,
		marginTop: 8,
	},
	cancelButton: {
		flex: 1,
		backgroundColor: '#F3F4F6',
		padding: 14,
		borderRadius: 8,
		alignItems: 'center',
	},
	cancelButtonText: {
		color: '#6B7280',
		fontSize: 16,
		fontWeight: '600',
	},
	toggleContainer: {
		flexDirection: 'row',
		gap: 12,
		marginBottom: 20,
	},
	toggleButton: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		padding: 14,
		borderRadius: 12,
		backgroundColor: '#FFFFFF',
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	toggleButtonActive: {
		backgroundColor: '#4E87FF',
		borderColor: '#4E87FF',
	},
	toggleButtonText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#6B7280',
	},
	toggleButtonTextActive: {
		color: '#FFFFFF',
	},
	listCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		overflow: 'hidden',
	},
	listHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16,
	},
	listTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
	},
	loader: {
		padding: 40,
		alignItems: 'center',
		justifyContent: 'center',
	},
	loadingText: {
		marginTop: 12,
		fontSize: 14,
		color: '#6B7280',
	},
	emptyText: {
		textAlign: 'center',
		color: '#6B7280',
		padding: 40,
		fontSize: 14,
	},
	courseItem: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 16,
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	courseItemContent: {
		flex: 1,
	},
	courseItemTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4,
	},
	courseItemSubtitle: {
		fontSize: 13,
		color: '#6B7280',
		marginBottom: 4,
	},
	courseItemPrice: {
		fontSize: 14,
		fontWeight: '600',
		color: '#4E87FF',
	},
	courseItemExpiry: {
		fontSize: 12,
		color: '#EF4444',
		marginTop: 4,
		fontWeight: '500',
	},
	courseItemActions: {
		flexDirection: 'row',
		gap: 8,
	},
	editButton: {
		padding: 8,
		backgroundColor: '#EEF2FF',
		borderRadius: 8,
	},
	deleteButton: {
		padding: 8,
		backgroundColor: '#FEE2E2',
		borderRadius: 8,
	},
	progressContainer: {
		marginTop: 16,
		marginBottom: 8,
		padding: 16,
		backgroundColor: '#F9FAFB',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#E5E7EB'
	},
	existingFileContainer: {
		marginBottom: 12,
		padding: 12,
		backgroundColor: '#F0F9FF',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#BAE6FD',
	},
	existingFileText: {
		fontSize: 13,
		color: '#0369A1',
		marginTop: 8,
		textAlign: 'center',
		fontWeight: '500',
	},
	existingFileUrl: {
		fontSize: 11,
		color: '#0284C7',
		marginTop: 4,
		textAlign: 'center',
	},
	removeButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		marginTop: 12,
		padding: 10,
		backgroundColor: '#FEE2E2',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#FCA5A5',
	},
	removeButtonText: {
		fontSize: 14,
		color: '#DC2626',
		fontWeight: '600',
	},
	newFileContainer: {
		marginTop: 12,
		padding: 12,
		backgroundColor: '#F0FDF4',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#86EFAC',
	},
	dateInputContainer: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	dateInputText: {
		fontSize: 16,
		color: '#111827',
	},
	dateInputPlaceholder: {
		color: '#9CA3AF',
	},
	iosDatePickerContainer: {
		marginTop: 12,
		alignItems: 'flex-end',
	},
	iosDatePickerButton: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		backgroundColor: '#4E87FF',
		borderRadius: 6,
	},
	iosDatePickerButtonText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
});
