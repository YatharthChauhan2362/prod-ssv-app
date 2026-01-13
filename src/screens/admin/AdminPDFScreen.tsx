import React, { useState, useEffect, useCallback } from 'react';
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
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';
import { useNavigation } from '@react-navigation/native';

const PRIMARY_BLUE = '#4E87FF';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const STANDARDS = ['11', '12'];
const CONCEPTS = [
	'THEORY GM',
	'PDF',
	'NEET DPP',
	'CONCEPT BOOSTER',
	'GHSEB PYQ',
	'GUJCET PYQ',
	'NEET PYQs',
];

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

interface PDF {
	id: string;
	subject: string;
	standard: string;
	pdfName: string;
	pdfUrl: string;
	fileName: string;
	createdAt: string;
	isFree?: boolean; // true for free, false for paid
}

type Props = {
	onLogout?: () => void;
};

export default function AdminPDFScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const [menuVisible, setMenuVisible] = useState(false);
	const [subject, setSubject] = useState('');
	const [standard, setStandard] = useState('');
	const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
	const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
	const [concept, setConcept] = useState('');
	const [pdfName, setPdfName] = useState('');
	const [pdfUri, setPdfUri] = useState<string | null>(null);
	const [pdfFileName, setPdfFileName] = useState('');
	const [loading, setLoading] = useState(false);
	const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [showCourseDropdown, setShowCourseDropdown] = useState(false);
	const [showChapterDropdown, setShowChapterDropdown] = useState(false);
	const [showConceptDropdown, setShowConceptDropdown] = useState(false);
	const [courses, setCourses] = useState<Course[]>([]);
	const [loadingCourses, setLoadingCourses] = useState(false);
	const [chapters, setChapters] = useState<Chapter[]>([]);
	const [loadingChapters, setLoadingChapters] = useState(false);
	const [pdfs, setPdfs] = useState<PDF[]>([]);
	const [loadingPDFs, setLoadingPDFs] = useState(false);
	const [showList, setShowList] = useState(false);
	const [editingPDF, setEditingPDF] = useState<PDF | null>(null);
	const [existingPdfUrl, setExistingPdfUrl] = useState<string | null>(null);
	const [pdfPrice, setPdfPrice] = useState<number>(0); // 0 = free, >0 = paid
	const [showPriceTypeDropdown, setShowPriceTypeDropdown] = useState(false);
	const [priceType, setPriceType] = useState<'free' | 'paid'>('free');

	// Check if form has unsaved changes
	const hasUnsavedChanges = () => {
		if (showList) return false; // No changes if viewing list
		if (editingPDF) {
			// Check if any field has changed from original
			return (
				subject !== editingPDF.subject ||
				standard !== editingPDF.standard ||
				pdfName !== editingPDF.pdfName ||
				pdfUri !== null ||
				selectedCourse !== null ||
				selectedChapter !== null ||
				concept !== '' ||
				pdfPrice !== (editingPDF.price || 0)
			);
		} else {
			// Check if any field is filled (new PDF)
			return !!(
				subject ||
				standard ||
				selectedCourse ||
				selectedChapter ||
				concept ||
				pdfName ||
				pdfUri ||
				pdfPrice > 0
			);
		}
	};

	// Handle navigation away with unsaved changes
	React.useEffect(() => {
		const unsubscribe = navigation.addListener('beforeRemove', (e) => {
			// Check if form has unsaved changes
			const hasChanges = showList ? false : (
				editingPDF ? (
					subject !== editingPDF.subject ||
					standard !== editingPDF.standard ||
					pdfName !== editingPDF.pdfName ||
					pdfUri !== null ||
					selectedCourse !== null ||
					selectedChapter !== null ||
					concept !== '' ||
					pdfPrice !== ((editingPDF as any).price || 0)
				) : (
					!!(subject || standard || selectedCourse || selectedChapter || concept || pdfName || pdfUri || pdfPrice > 0)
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
	}, [navigation, subject, standard, selectedCourse, selectedChapter, concept, pdfName, pdfUri, pdfPrice, editingPDF, showList]);

	useEffect(() => {
		if (subject && standard) {
			loadCourses();
			setSelectedCourse(null);
			setSelectedChapter(null);
			setChapters([]);
		}
	}, [subject, standard]);

	useEffect(() => {
		if (subject && standard && selectedCourse) {
			loadChapters();
			setSelectedChapter(null);
		}
	}, [subject, standard, selectedCourse]);

	const getApiUrl = (subj: string): string => {
		if (subj === 'Physics') return process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
		if (subj === 'Chemistry') return process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
		if (subj === 'Mathematics') return process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
		return '';
	};

	const loadCourses = async () => {
		setLoadingCourses(true);
		try {
			const apiUrl = getApiUrl(subject);
			if (!apiUrl) {
				setLoadingCourses(false);
				return;
			}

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
							id: `${subject}-${index}`,
							subject: subject,
							standard: course.standard || standard,
							courseName: courseName,
							price: course.price || 0,
							thumbnailUrl: course.thumbnailUrl || '',
							createdAt: course.createdAt || '',
						});
					}
				});
				setCourses(Array.from(uniqueCourses.values()));
			}
		} catch (error) {
			console.error('Error loading courses:', error);
		} finally {
			setLoadingCourses(false);
		}
	};

	const loadChapters = async () => {
		if (!selectedCourse) return;
		setLoadingChapters(true);
		try {
			const apiUrl = getApiUrl(subject);
			if (!apiUrl) {
				setLoadingChapters(false);
				return;
			}

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'listChapters',
					subject: subject,
					standard: standard,
					courseName: selectedCourse.courseName,
				}),
			});

			const data = await response.json();
			if (data.success && data.chapters) {
				setChapters(data.chapters);
			}
		} catch (error: any) {
			console.error('Error loading chapters:', error);
		} finally {
			setLoadingChapters(false);
		}
	};

	const loadPDFs = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_admin_pdfs';

			// Load cached PDFs immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedPDFs = JSON.parse(cached);
					setPdfs(cachedPDFs);
					setLoadingPDFs(false);
				} else {
					setLoadingPDFs(true);
				}
			} catch (error) {
				setLoadingPDFs(true);
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const apiUrl = process.env.EXPO_PUBLIC_PDFS_API_URL;
						if (!apiUrl) {
							console.error('API URL not configured');
							return;
						}

						// Load all subjects in parallel for faster loading
						const subjectPromises = SUBJECTS.map(async (subj) => {
							try {
								const response = await fetch(apiUrl, {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
									body: JSON.stringify({ action: 'listPDFs', subject: subj }),
								});
								const data = await response.json();
								if (data.success && data.pdfs) {
									return data.pdfs.map((pdf: any, index: number) => ({
										id: `${subj}-${index}`,
										subject: subj,
										standard: pdf.standard || '',
										pdfName: pdf.pdfName || '',
										pdfUrl: pdf.pdfUrl || '',
										fileName: pdf.fileName || '',
										createdAt: pdf.createdAt || '',
										isFree: pdf.isFree !== undefined ? pdf.isFree : true, // Default to free if not specified
									}));
								}
								return [];
							} catch (error) {
								console.error(`Error loading ${subj} PDFs:`, error);
								return [];
							}
						});

						const subjectResults = await Promise.all(subjectPromises);
						const allPDFs = subjectResults.flat();
						
						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(allPDFs));
						
						// Update UI with fresh data
						setPdfs(allPDFs);
					} catch (error) {
						console.error('Error loading PDFs:', error);
						Alert.alert('Error', 'Failed to load PDFs');
					} finally {
						setLoadingPDFs(false);
					}
				})();
			}
		} catch (error) {
			console.error('Error loading PDFs:', error);
			setLoadingPDFs(false);
		}
	};

	const deletePDF = async (pdf: PDF) => {
		Alert.alert(
			'Delete PDF',
			`Are you sure you want to delete "${pdf.pdfName}"?`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						try {
							const apiUrl = process.env.EXPO_PUBLIC_PDFS_API_URL;
							if (apiUrl) {
								const response = await fetch(apiUrl, {
									method: 'POST',
									headers: { 'Content-Type': 'application/json' },
									body: JSON.stringify({
										action: 'deletePDF',
										subject: pdf.subject,
										pdfName: pdf.pdfName,
									}),
								});
								const data = await response.json();
								if (data.success) {
									Alert.alert('Success', 'PDF deleted successfully');
									loadPDFs();
								} else {
									Alert.alert('Error', data.error || 'Failed to delete PDF');
								}
							}
						} catch (error) {
							Alert.alert('Error', 'Failed to delete PDF');
						}
					},
				},
			]
		);
	};

	const startEdit = (pdf: PDF) => {
		setEditingPDF(pdf);
		setSubject(pdf.subject);
		setStandard(pdf.standard);
		setPdfName(pdf.pdfName);
		const price = (pdf as any).price || 0;
		setPdfPrice(price);
		setPriceType(price === 0 ? 'free' : 'paid');
		// Set existing PDF URL for display
		setExistingPdfUrl(pdf.pdfUrl || null);
		// Clear new file selections
		setPdfUri(null);
		setPdfFileName('');
		setShowList(false);
	};

	const cancelEdit = () => {
		setEditingPDF(null);
		setSubject('');
		setStandard('');
		setSelectedCourse(null);
		setSelectedChapter(null);
		setConcept('');
		setPdfName('');
		setPdfUri(null);
		setPdfFileName('');
		setExistingPdfUrl(null);
		setCourses([]);
		setChapters([]);
		setPdfPrice(0);
		setPriceType('free');
	};

	const pickPDF = async () => {
		try {
			const result = await DocumentPicker.getDocumentAsync({
				type: 'application/pdf',
				copyToCacheDirectory: true,
			});

			if (!result.canceled && result.assets && result.assets.length > 0) {
				const asset = result.assets[0];
				if (asset.uri) {
					setPdfUri(asset.uri);
					setPdfFileName(asset.name || 'document.pdf');
				} else {
					Alert.alert('Error', 'Failed to get PDF file URI');
				}
			}
		} catch (error: any) {
			console.error('PDF picker error:', error);
			Alert.alert('Error', 'Failed to pick PDF: ' + (error.message || 'Unknown error'));
		}
	};

	const handleSubmit = async () => {
		if (!subject || !standard || !selectedCourse || !selectedChapter || !concept || !pdfName) {
			Alert.alert('Validation Error', 'Please fill in all required fields (Subject, Standard, Course, Chapter, Concept, and PDF Name)');
			return;
		}

		if (priceType === 'paid' && pdfPrice <= 0) {
			Alert.alert('Validation Error', 'Please enter a valid price for paid PDFs');
			return;
		}

		// For new PDFs, require file. For editing, file is optional.
		if (!editingPDF && !pdfUri) {
			Alert.alert('Validation Error', 'Please upload a PDF file');
			return;
		}

		// For editing, require at least existing file or new file
		if (editingPDF && !pdfUri && !existingPdfUrl) {
			Alert.alert('Validation Error', 'Please provide a PDF file (existing or new)');
			return;
		}

		setLoading(true);
		try {
			let pdfBase64: string = '';
			
			// Only read file if new file is selected
			if (pdfUri) {
				// Check if file exists
				const fileInfo = await FileSystem.getInfoAsync(pdfUri);
				if (!fileInfo.exists) {
					Alert.alert('Error', 'PDF file not found. Please select the file again.');
					setLoading(false);
					return;
				}

				// Read PDF as base64
				try {
					pdfBase64 = await FileSystem.readAsStringAsync(pdfUri, {
						encoding: FileSystem.EncodingType.Base64,
					});
				} catch (readError: any) {
					Alert.alert('Error', 'Failed to read PDF file: ' + readError.message);
					setLoading(false);
					return;
				}

				// Validate base64 was read
				if (!pdfBase64 || pdfBase64.length === 0) {
					Alert.alert('Error', 'Failed to read PDF file. The file may be corrupted or empty.');
					setLoading(false);
					return;
				}
			}

			// Get API URL from environment based on subject
			const apiUrl = getApiUrl(subject);
			if (!apiUrl) {
				Alert.alert('Error', `${subject} Courses API URL not configured`);
				setLoading(false);
				return;
			}

			// Prepare request body
			const requestBody: any = {
				action: editingPDF ? 'updatePDF' : 'createPDF',
				subject: subject,
				standard: standard,
				chapterNumber: selectedChapter.number,
				concept: concept,
				pdfName: pdfName,
				price: pdfPrice, // 0 = free, >0 = paid
			};

			// For new PDFs, always send file
			if (!editingPDF) {
				requestBody.pdfBase64 = pdfBase64;
				requestBody.pdfFileName = pdfFileName;
			} else {
				// For editing, only send new file if selected, otherwise use existing URL
				if (pdfUri) {
					requestBody.pdfBase64 = pdfBase64;
					requestBody.pdfFileName = pdfFileName;
				} else {
					requestBody.existingPdfUrl = existingPdfUrl;
				}
				// Include old PDF ID for finding the PDF to update
				requestBody.pdfId = editingPDF.id;
			}

			// Call Google Apps Script API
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
					editingPDF ? 'PDF updated successfully!' : 'PDF uploaded successfully!',
					[
						{
							text: 'OK',
							onPress: () => {
								// Reset form
								cancelEdit();
								loadPDFs();
							},
						},
					]
				);
			} else {
				Alert.alert('Error', data.error || (editingPDF ? 'Failed to update PDF' : 'Failed to upload PDF'));
			}
		} catch (error: any) {
			console.error('PDF upload error:', error);
			Alert.alert('Error', 'Failed to upload PDF: ' + (error.message || 'Unknown error'));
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
				title="Manage PDFs"
				subtitle="Upload, edit, and manage PDF documents"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={onLogout} />
			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				nestedScrollEnabled={Platform.OS === 'android'}
				scrollEnabled={Platform.OS === 'ios' ? (!showSubjectDropdown && !showStandardDropdown && !showCourseDropdown && !showChapterDropdown && !showConceptDropdown && !showPriceTypeDropdown) : true}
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
							{editingPDF ? 'Edit PDF' : 'Add New'}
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
												loadPDFs();
											},
										},
									]
								);
							} else {
								setShowList(true);
								cancelEdit();
								loadPDFs();
							}
						}}
					>
						<Ionicons name="list-outline" size={20} color={showList ? '#FFFFFF' : '#6B7280'} />
						<Text style={[styles.toggleButtonText, showList && styles.toggleButtonTextActive]}>
							View PDFs ({pdfs.length})
						</Text>
					</TouchableOpacity>
				</View>

				{showList ? (
					/* PDFs List */
					<View style={styles.listCard}>
						<View style={styles.listHeader}>
							<Text style={styles.listTitle}>All PDFs</Text>
							<TouchableOpacity onPress={loadPDFs} disabled={loadingPDFs}>
								<Ionicons name="refresh" size={20} color="#4E87FF" />
							</TouchableOpacity>
						</View>
						{loadingPDFs ? (
							<View style={styles.loader}>
								<ActivityIndicator size="large" color="#4E87FF" />
								<Text style={styles.loadingText}>Loading PDFs...</Text>
							</View>
						) : pdfs.length === 0 ? (
							<Text style={styles.emptyText}>No PDFs found</Text>
						) : (
							pdfs.map((pdf) => (
								<View key={pdf.id} style={styles.pdfItem}>
									<View style={styles.pdfItemContent}>
										<Text style={styles.pdfItemTitle}>{pdf.pdfName}</Text>
										<Text style={styles.pdfItemSubtitle}>
											{pdf.subject} • Standard {pdf.standard} • {((pdf as any).price || 0) === 0 ? 'Free' : `Paid (₹${((pdf as any).price || 0).toFixed(2)})`}
										</Text>
										<Text style={styles.pdfItemFile}>{pdf.fileName}</Text>
									</View>
									<View style={styles.pdfItemActions}>
										<TouchableOpacity
											style={styles.editButton}
											onPress={() => startEdit(pdf)}
										>
											<Ionicons name="pencil-outline" size={18} color="#4E87FF" />
										</TouchableOpacity>
										<TouchableOpacity
											style={styles.deleteButton}
											onPress={() => deletePDF(pdf)}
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
							{editingPDF ? 'Edit PDF' : 'Upload New PDF'}
						</Text>

					{/* Subject Dropdown */}
					<View style={[styles.inputGroup, showSubjectDropdown && styles.inputGroupDropdownOpen]}>
						<Text style={styles.label}>Subject *</Text>
						<Text style={styles.stepHint}>Select the subject for this PDF</Text>
						<TouchableOpacity
							style={styles.dropdown}
							onPress={() => {
								setShowSubjectDropdown(!showSubjectDropdown);
								setShowStandardDropdown(false);
								setShowCourseDropdown(false);
								setShowChapterDropdown(false);
								setShowConceptDropdown(false);
								setShowPriceTypeDropdown(false);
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
						<Text style={styles.stepHint}>Select the standard (class) for this PDF</Text>
						<TouchableOpacity
							style={styles.dropdown}
							onPress={() => {
								setShowStandardDropdown(!showStandardDropdown);
								setShowSubjectDropdown(false);
								setShowCourseDropdown(false);
								setShowChapterDropdown(false);
								setShowConceptDropdown(false);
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

					{/* Course Dropdown */}
					{subject && standard && (
						<View style={[styles.inputGroup, showCourseDropdown && styles.inputGroupDropdownOpen]}>
							<Text style={styles.label}>Step 1: Select Course *</Text>
							<Text style={styles.stepHint}>Choose the course where this PDF will be uploaded</Text>
							<TouchableOpacity
								style={styles.dropdown}
								onPress={() => {
									setShowCourseDropdown(!showCourseDropdown);
									setShowSubjectDropdown(false);
									setShowStandardDropdown(false);
									setShowChapterDropdown(false);
									setShowConceptDropdown(false);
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
					)}

					{/* Chapter Dropdown */}
					{subject && standard && selectedCourse && (
						<View style={[styles.inputGroup, showChapterDropdown && styles.inputGroupDropdownOpen]}>
							<Text style={styles.label}>Step 2: Select Chapter *</Text>
							<Text style={styles.stepHint}>Choose the chapter within {selectedCourse.courseName}</Text>
							<TouchableOpacity
								style={styles.dropdown}
								onPress={() => {
									setShowChapterDropdown(!showChapterDropdown);
									setShowSubjectDropdown(false);
									setShowStandardDropdown(false);
									setShowCourseDropdown(false);
									setShowConceptDropdown(false);
								}}
							>
								<Text style={[styles.dropdownText, !selectedChapter && styles.placeholder]}>
									{selectedChapter ? selectedChapter.name : 'Select Chapter'}
								</Text>
								<Ionicons
									name={showChapterDropdown ? 'chevron-up' : 'chevron-down'}
									size={20}
									color="#6B7280"
								/>
							</TouchableOpacity>
							{showChapterDropdown && (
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
									>
										{loadingChapters ? (
											<View style={styles.dropdownItem}>
												<ActivityIndicator size="small" color="#4E87FF" />
											</View>
										) : chapters.length === 0 ? (
											<View style={styles.dropdownItem}>
												<Text style={styles.emptyText}>No chapters found. Create chapters first.</Text>
											</View>
										) : (
											chapters.map((chapter) => (
												<TouchableOpacity
													key={chapter.id}
													style={styles.dropdownItem}
													onPress={() => {
														setSelectedChapter(chapter);
														setShowChapterDropdown(false);
													}}
													activeOpacity={0.7}
												>
													<Text style={styles.dropdownItemText}>
														Chapter {chapter.number}: {chapter.name}
													</Text>
												</TouchableOpacity>
											))
										)}
									</ScrollView>
								</View>
							)}
						</View>
					)}

					{/* Concept Dropdown */}
					{subject && standard && selectedCourse && selectedChapter && (
						<View style={[styles.inputGroup, showConceptDropdown && styles.inputGroupDropdownOpen]}>
							<Text style={styles.label}>Step 3: Select Concept *</Text>
							<Text style={styles.stepHint}>Choose the concept type where PDF will be uploaded</Text>
							<TouchableOpacity
								style={styles.dropdown}
								onPress={() => {
									setShowConceptDropdown(!showConceptDropdown);
									setShowSubjectDropdown(false);
									setShowStandardDropdown(false);
									setShowCourseDropdown(false);
									setShowChapterDropdown(false);
								}}
							>
								<Text style={[styles.dropdownText, !concept && styles.placeholder]}>
									{concept || 'Select Concept'}
								</Text>
								<Ionicons
									name={showConceptDropdown ? 'chevron-up' : 'chevron-down'}
									size={20}
									color="#6B7280"
								/>
							</TouchableOpacity>
							{showConceptDropdown && (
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
									>
										{CONCEPTS.map((conc) => (
											<TouchableOpacity
												key={conc}
												style={styles.dropdownItem}
												onPress={() => {
													setConcept(conc);
													setShowConceptDropdown(false);
												}}
												activeOpacity={0.7}
											>
												<Text style={styles.dropdownItemText}>{conc}</Text>
											</TouchableOpacity>
										))}
									</ScrollView>
								</View>
							)}
						</View>
					)}

					{/* Upload Location Summary */}
					{subject && standard && selectedCourse && selectedChapter && concept && (
						<View style={styles.uploadLocationCard}>
							<View style={styles.uploadLocationHeader}>
								<Ionicons name="location-outline" size={20} color={PRIMARY_BLUE} />
								<Text style={styles.uploadLocationTitle}>PDF Upload Location</Text>
							</View>
							<View style={styles.uploadLocationPath}>
								<View style={styles.pathItem}>
									<Text style={styles.pathLabel}>Subject:</Text>
									<Text style={styles.pathValue}>{subject}</Text>
								</View>
								<View style={styles.pathItem}>
									<Text style={styles.pathLabel}>Standard:</Text>
									<Text style={styles.pathValue}>{standard}</Text>
								</View>
								<View style={styles.pathItem}>
									<Text style={styles.pathLabel}>Course:</Text>
									<Text style={styles.pathValue}>{selectedCourse.courseName}</Text>
								</View>
								<View style={styles.pathItem}>
									<Text style={styles.pathLabel}>Chapter:</Text>
									<Text style={styles.pathValue}>Chapter {selectedChapter.number}: {selectedChapter.name}</Text>
								</View>
								<View style={styles.pathItem}>
									<Text style={styles.pathLabel}>Concept:</Text>
									<Text style={styles.pathValue}>{concept}</Text>
								</View>
							</View>
							<Text style={styles.uploadLocationHint}>
								PDF will be uploaded to: {subject} → {selectedCourse.courseName} → Chapter {selectedChapter.number} → {concept}
							</Text>
						</View>
					)}

					{/* PDF Name */}
					<View style={[styles.inputGroup, (showChapterDropdown || showConceptDropdown) && styles.inputGroupBehindDropdown]}>
						<Text style={styles.label}>PDF Name *</Text>
						<TextInput
							style={styles.input}
							placeholder="Enter PDF name"
							value={pdfName}
							onChangeText={setPdfName}
						/>
					</View>

					{/* PDF Price (Free/Paid) */}
					<View style={[styles.inputGroup, showPriceTypeDropdown && styles.inputGroupDropdownOpen]}>
						<Text style={styles.label}>PDF Access *</Text>
						<TouchableOpacity
							style={styles.dropdown}
							onPress={() => {
								setShowPriceTypeDropdown(!showPriceTypeDropdown);
								setShowSubjectDropdown(false);
								setShowStandardDropdown(false);
								setShowCourseDropdown(false);
								setShowChapterDropdown(false);
								setShowConceptDropdown(false);
							}}
						>
							<Text style={[styles.dropdownText, !priceType && styles.placeholder]}>
								{priceType === 'free' ? 'Free' : `Paid (₹${pdfPrice.toFixed(2)})`}
							</Text>
							<Ionicons
								name={showPriceTypeDropdown ? 'chevron-up' : 'chevron-down'}
								size={20}
								color="#6B7280"
							/>
						</TouchableOpacity>
						{showPriceTypeDropdown && (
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
								>
									<TouchableOpacity
										style={styles.dropdownItem}
										onPress={() => {
											setPriceType('free');
											setPdfPrice(0);
											setShowPriceTypeDropdown(false);
										}}
										activeOpacity={0.7}
									>
										<Text style={styles.dropdownItemText}>Free</Text>
									</TouchableOpacity>
									<TouchableOpacity
										style={styles.dropdownItem}
										onPress={() => {
											setPriceType('paid');
											if (pdfPrice === 0) {
												setPdfPrice(99); // Default paid price
											}
											setShowPriceTypeDropdown(false);
										}}
										activeOpacity={0.7}
									>
										<Text style={styles.dropdownItemText}>Paid</Text>
									</TouchableOpacity>
								</ScrollView>
							</View>
						)}
					</View>

					{/* Price Input (if Paid) */}
					{priceType === 'paid' && (
						<View style={styles.inputGroup}>
							<Text style={styles.label}>Price (₹) *</Text>
							<TextInput
								style={styles.input}
								placeholder="Enter price"
								value={pdfPrice > 0 ? pdfPrice.toString() : ''}
								onChangeText={(text) => {
									const num = parseFloat(text) || 0;
									setPdfPrice(num);
								}}
								keyboardType="numeric"
							/>
						</View>
					)}

					{/* PDF Upload */}
					<View style={styles.inputGroup}>
						<Text style={styles.label}>PDF File {!editingPDF ? '*' : ''}</Text>
						{editingPDF && existingPdfUrl && !pdfUri && (
							<View style={styles.existingFileContainer}>
								<Text style={styles.existingFileName}>{editingPDF.pdfName}</Text>
								<TouchableOpacity 
									style={styles.previewButton}
									onPress={() => {
										(navigation as any).navigate('PDFViewer', {
											pdfUrl: existingPdfUrl,
											pdfName: editingPDF.pdfName,
											fileName: editingPDF.fileName,
										});
									}}
								>
									<Ionicons name="eye-outline" size={20} color="#4E87FF" />
									<Text style={styles.previewButtonText}>Preview PDF</Text>
								</TouchableOpacity>
								<TouchableOpacity 
									style={styles.removeButton}
									onPress={() => {
										setExistingPdfUrl(null);
										setPdfUri(null);
										setPdfFileName('');
									}}
								>
									<Ionicons name="close-circle" size={20} color="#EF4444" />
									<Text style={styles.removeButtonText}>Remove & Upload New</Text>
								</TouchableOpacity>
							</View>
						)}
						{(!editingPDF || !existingPdfUrl || pdfUri) && (
							<TouchableOpacity style={styles.uploadButton} onPress={pickPDF}>
								<Ionicons name="document-text-outline" size={24} color="#4E87FF" />
								<Text style={styles.uploadButtonText}>
									{pdfFileName || (editingPDF ? 'Upload New PDF' : 'Upload PDF')}
								</Text>
							</TouchableOpacity>
						)}
						{pdfFileName && (
							<View style={styles.fileInfo}>
								<Ionicons name="document-text-outline" size={16} color="#10B981" />
								<Text style={styles.fileInfoText}>{pdfFileName}</Text>
							</View>
						)}
						{editingPDF && (
							<Text style={styles.hintText}>
								{existingPdfUrl && !pdfUri 
									? 'Current PDF will be kept. Upload a new file to replace it.'
									: 'Upload a new PDF to replace the existing one.'}
							</Text>
						)}
					</View>

					{/* Submit Button */}
					<View style={styles.formActions}>
						{editingPDF && (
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
									<Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
									<Text style={styles.submitButtonText}>
										{editingPDF ? 'Update PDF' : 'Upload PDF'}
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
		overflow: 'hidden',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: Platform.OS === 'android' ? 20 : 15,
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
		flex: 1,
	},
	dropdownItemContent: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	dropdownItemSubtext: {
		fontSize: 12,
		color: '#6B7280',
		marginLeft: 8,
	},
	inputGroupDropdownOpen: {
		marginBottom: 8,
		zIndex: 10001,
	},
	inputGroupBehindDropdown: {
		zIndex: 1,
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
	pdfItem: {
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
	pdfItemContent: {
		flex: 1,
	},
	pdfItemTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4,
	},
	pdfItemSubtitle: {
		fontSize: 13,
		color: '#6B7280',
		marginBottom: 4,
	},
	pdfItemFile: {
		fontSize: 12,
		color: '#9CA3AF',
	},
	pdfItemActions: {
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
	existingFileContainer: {
		marginBottom: 12,
		padding: 16,
		backgroundColor: '#F0F9FF',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#BAE6FD',
		alignItems: 'center',
		gap: 12,
	},
	existingFileName: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '600',
		textAlign: 'center',
	},
	previewButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		padding: 10,
		backgroundColor: '#EEF2FF',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#C7D2FE',
		width: '100%',
	},
	previewButtonText: {
		fontSize: 14,
		color: '#4E87FF',
		fontWeight: '600',
	},
	removeButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		padding: 10,
		backgroundColor: '#FEE2E2',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#FCA5A5',
		width: '100%',
	},
	removeButtonText: {
		fontSize: 14,
		color: '#DC2626',
		fontWeight: '600',
	},
	hintText: {
		fontSize: 12,
		color: '#6B7280',
		marginTop: 4,
		fontStyle: 'italic'
	},
	uploadLocationCard: {
		backgroundColor: '#F0F7FF',
		borderRadius: 12,
		padding: 16,
		marginBottom: 20,
		borderWidth: 1,
		borderColor: '#4E87FF',
	},
	uploadLocationHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 12,
	},
	uploadLocationTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#4E87FF',
	},
	uploadLocationPath: {
		gap: 8,
		marginBottom: 12,
	},
	pathItem: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 4,
	},
	pathLabel: {
		fontSize: 13,
		fontWeight: '600',
		color: '#6B7280',
		width: 80,
	},
	pathValue: {
		fontSize: 14,
		fontWeight: '600',
		color: '#111827',
		flex: 1,
	},
	uploadLocationHint: {
		fontSize: 12,
		color: '#4E87FF',
		fontStyle: 'italic',
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopColor: '#BAE6FD',
	},
	stepHint: {
		fontSize: 12,
		color: '#6B7280',
		marginBottom: 8,
		fontStyle: 'italic',
	},
});
