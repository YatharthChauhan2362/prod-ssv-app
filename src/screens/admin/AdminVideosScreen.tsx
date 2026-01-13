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

interface Chapter {
	id: string;
	name: string;
	number: number;
	standard: string;
}

interface Video {
	id: string;
	concept: string;
	videoUrl: string;
	videoName: string;
}

interface PDF {
	id: string;
	concept: string;
	pdfUrl: string;
	pdfName: string;
}

type Props = {
	onLogout?: () => void;
};

export default function AdminVideosScreen({ onLogout }: Props) {
	const navigation = useNavigation();
	const [menuVisible, setMenuVisible] = useState(false);
	const [subject, setSubject] = useState('');
	const [standard, setStandard] = useState('');
	const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
	const [concept, setConcept] = useState('');
	const [videoName, setVideoName] = useState('');
	const [videoUrl, setVideoUrl] = useState('');
	const [videoUri, setVideoUri] = useState<string | null>(null);
	const [videoFileName, setVideoFileName] = useState('');
	const [videoUris, setVideoUris] = useState<Array<{ uri: string; name: string }>>([]);
	const [pdfName, setPdfName] = useState('');
	const [pdfUri, setPdfUri] = useState<string | null>(null);
	const [pdfFileName, setPdfFileName] = useState('');
	const [pdfUris, setPdfUris] = useState<Array<{ uri: string; name: string }>>([]);
	const [loading, setLoading] = useState(false);
	const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [showConceptDropdown, setShowConceptDropdown] = useState(false);
	const [chapters, setChapters] = useState<Chapter[]>([]);
	const [loadingChapters, setLoadingChapters] = useState(false);
	const [viewMode, setViewMode] = useState<'chapters' | 'content'>('chapters');
	const [videos, setVideos] = useState<Video[]>([]);
	const [pdfs, setPdfs] = useState<PDF[]>([]);
	const [loadingContent, setLoadingContent] = useState(false);
	const [contentType, setContentType] = useState<'video' | 'pdf'>('video');

	useEffect(() => {
		if (subject && standard) {
			loadChapters();
		}
	}, [subject, standard]);

	useEffect(() => {
		if (selectedChapter) {
			loadContent();
		}
	}, [selectedChapter, concept]);

	const loadChapters = async () => {
		setLoadingChapters(true);
		try {
			const apiUrl = getApiUrl(subject);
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
					subject: subject,
					standard: standard,
				}),
			});

			const data = await response.json();
			if (data.success && data.chapters) {
				setChapters(data.chapters);
			}
		} catch (error: any) {
			console.error('Error loading chapters:', error);
			Alert.alert('Error', 'Failed to load chapters');
		} finally {
			setLoadingChapters(false);
		}
	};

	const loadContent = async () => {
		if (!selectedChapter) return;
		setLoadingContent(true);
		try {
			const apiUrl = getApiUrl(subject);
			if (!apiUrl) return;

			// Load all videos for the chapter (filter by concept if selected)
			const videosResponse = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'listVideos',
					chapterNumber: selectedChapter.number,
					concept: concept || '', // Empty string to get all concepts when no concept selected
					standard: standard,
				}),
			});

			const videosData = await videosResponse.json();
			if (videosData.success) {
				// Filter out videos with empty or invalid URLs
				const validVideos = (videosData.videos || []).filter((video: Video) => 
					video.videoUrl && video.videoUrl.trim() !== ''
				);
				setVideos(validVideos);
			}

			// Load all PDFs for the chapter (filter by concept if selected)
			const pdfsResponse = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'listPDFs',
					chapterNumber: selectedChapter.number,
					concept: concept || '', // Empty string to get all concepts
					standard: standard,
				}),
			});

			const pdfsData = await pdfsResponse.json();
			if (pdfsData.success) {
				// Filter out PDFs with empty or invalid URLs
				const validPDFs = (pdfsData.pdfs || []).filter((pdf: PDF) => 
					pdf.pdfUrl && pdf.pdfUrl.trim() !== ''
				);
				setPdfs(validPDFs);
			}
		} catch (error: any) {
			console.error('Error loading content:', error);
		} finally {
			setLoadingContent(false);
		}
	};

	const getApiUrl = (subj: string): string => {
		if (subj === 'Physics') return process.env.EXPO_PUBLIC_PHYSICS_COURSES_API_URL || '';
		if (subj === 'Chemistry') return process.env.EXPO_PUBLIC_CHEMISTRY_COURSES_API_URL || '';
		if (subj === 'Mathematics') return process.env.EXPO_PUBLIC_MATHEMATICS_COURSES_API_URL || '';
		return '';
	};

	const handleCreateVideo = async () => {
		if (!selectedChapter) {
			Alert.alert('Validation Error', 'Please select a chapter');
			return;
		}
		if (!concept) {
			Alert.alert('Validation Error', 'Please select a concept type');
			return;
		}

		// Check if we have multiple videos or single video
		const videosToUpload = videoUris.length > 0 ? videoUris : (videoUri ? [{ uri: videoUri, name: videoFileName }] : []);
		
		if (videosToUpload.length === 0 && !videoUrl) {
			Alert.alert('Validation Error', 'Please provide video URL or select video file(s)');
			return;
		}

		setLoading(true);
		try {
			const apiUrl = getApiUrl(subject);
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setLoading(false);
				return;
			}

			// If multiple videos, upload them one by one
			if (videosToUpload.length > 0) {
				let successCount = 0;
				let failCount = 0;

				for (const video of videosToUpload) {
					try {
						const videoBase64 = await FileSystem.readAsStringAsync(video.uri, {
							encoding: FileSystem.EncodingType.Base64,
						});

						const response = await fetch(apiUrl, {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify({
								action: 'createVideo',
								chapterNumber: selectedChapter.number,
								concept: concept,
								videoName: video.name.replace(/\.[^/.]+$/, '') || `Video ${selectedChapter.number}`,
								videoUrl: '',
								videoBase64: videoBase64,
								videoFileName: video.name,
							}),
						});

						const data = await response.json();
						if (data.success) {
							successCount++;
						} else {
							failCount++;
						}
					} catch (error: any) {
						failCount++;
					}
				}

				if (successCount > 0) {
					Alert.alert('Success', `${successCount} video(s) uploaded successfully${failCount > 0 ? `, ${failCount} failed` : ''}`);
					resetVideoForm();
					loadContent();
				} else {
					Alert.alert('Error', 'Failed to upload videos');
				}
			} else if (videoUrl) {
				// Single video URL
				const response = await fetch(apiUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						action: 'createVideo',
						chapterNumber: selectedChapter.number,
						concept: concept,
						videoName: videoName || `Video ${selectedChapter.number}`,
						videoUrl: videoUrl,
						videoBase64: '',
						videoFileName: '',
					}),
				});

				const data = await response.json();
				if (data.success) {
					Alert.alert('Success', 'Video created successfully');
					resetVideoForm();
					loadContent();
				} else {
					Alert.alert('Error', data.error || 'Failed to create video');
				}
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to create video: ' + error.message);
		} finally {
			setLoading(false);
		}
	};

	const handleCreatePDF = async () => {
		if (!selectedChapter) {
			Alert.alert('Validation Error', 'Please select a chapter');
			return;
		}
		if (!concept) {
			Alert.alert('Validation Error', 'Please select a concept type');
			return;
		}

		// Check if we have multiple PDFs or single PDF
		const pdfsToUpload = pdfUris.length > 0 ? pdfUris : (pdfUri ? [{ uri: pdfUri, name: pdfFileName }] : []);
		
		if (pdfsToUpload.length === 0) {
			Alert.alert('Validation Error', 'Please select PDF file(s)');
			return;
		}

		setLoading(true);
		try {
			const apiUrl = getApiUrl(subject);
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setLoading(false);
				return;
			}

			// Upload multiple PDFs
			let successCount = 0;
			let failCount = 0;

			for (const pdf of pdfsToUpload) {
				try {
					const pdfBase64 = await FileSystem.readAsStringAsync(pdf.uri, {
						encoding: FileSystem.EncodingType.Base64,
					});

					const response = await fetch(apiUrl, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							action: 'createPDF',
							chapterNumber: selectedChapter.number,
							concept: concept,
							pdfName: pdf.name.replace(/\.[^/.]+$/, '') || pdfName || 'document',
							pdfBase64: pdfBase64,
							pdfFileName: pdf.name,
							price: 0, // Default to free
						}),
					});

					const data = await response.json();
					if (data.success) {
						successCount++;
					} else {
						failCount++;
					}
				} catch (error: any) {
					failCount++;
				}
			}

			if (successCount > 0) {
				Alert.alert('Success', `${successCount} PDF(s) uploaded successfully${failCount > 0 ? `, ${failCount} failed` : ''}`);
				resetPDFForm();
				loadContent();
			} else {
				Alert.alert('Error', 'Failed to upload PDFs');
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to create PDF: ' + error.message);
		} finally {
			setLoading(false);
		}
	};

	const pickVideo = async () => {
		try {
			const result = await DocumentPicker.getDocumentAsync({
				type: 'video/*',
				copyToCacheDirectory: true,
				multiple: true,
			});

			if (!result.canceled && result.assets && result.assets.length > 0) {
				const newVideos = result.assets.map(asset => ({
					uri: asset.uri,
					name: asset.name || 'video.mp4',
				}));
				setVideoUris([...videoUris, ...newVideos]);
				// Keep single file selection for backward compatibility
				if (result.assets[0].uri) {
					setVideoUri(result.assets[0].uri);
					setVideoFileName(result.assets[0].name || 'video.mp4');
				}
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to pick video: ' + error.message);
		}
	};

	const pickPDF = async () => {
		try {
			const result = await DocumentPicker.getDocumentAsync({
				type: 'application/pdf',
				copyToCacheDirectory: true,
				multiple: true,
			});

			if (!result.canceled && result.assets && result.assets.length > 0) {
				const newPDFs = result.assets.map(asset => ({
					uri: asset.uri,
					name: asset.name || 'document.pdf',
				}));
				setPdfUris([...pdfUris, ...newPDFs]);
				// Keep single file selection for backward compatibility
				if (result.assets[0].uri) {
					setPdfUri(result.assets[0].uri);
					setPdfFileName(result.assets[0].name || 'document.pdf');
				}
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to pick PDF: ' + error.message);
		}
	};

	const resetVideoForm = () => {
		setVideoName('');
		setVideoUrl('');
		setVideoUri(null);
		setVideoFileName('');
		setVideoUris([]);
	};

	const resetPDFForm = () => {
		setPdfName('');
		setPdfUri(null);
		setPdfFileName('');
		setPdfUris([]);
	};

	const handleChapterSelect = (chapter: Chapter) => {
		setSelectedChapter(chapter);
		setViewMode('content');
	};

	const handleBackToChapters = () => {
		setSelectedChapter(null);
		setViewMode('chapters');
		setConcept('');
		setVideos([]);
		setPdfs([]);
	};

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
		>
			<AdminHeader
				title="Manage Videos & PDFs"
				subtitle="Manage chapters, concepts, videos, and PDFs"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={onLogout} />
			
			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				keyboardShouldPersistTaps="handled"
			>
				{viewMode === 'chapters' ? (
					<>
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
						</View>

						{/* Chapters List */}
						{subject && standard && (
							<View style={styles.formCard}>
								<Text style={styles.sectionTitle}>Select Chapter</Text>
								{loadingChapters ? (
									<ActivityIndicator size="large" color="#4E87FF" style={styles.loader} />
								) : chapters.length === 0 ? (
									<Text style={styles.emptyText}>No chapters found. Create chapters in the Chapters menu first.</Text>
								) : (
									<View style={styles.listContainer}>
										{chapters.map((chapter) => (
											<TouchableOpacity
												key={chapter.id}
												style={styles.chapterItem}
												onPress={() => handleChapterSelect(chapter)}
											>
												<View style={styles.chapterItemContent}>
													<Text style={styles.chapterItemTitle}>{chapter.name}</Text>
													<Text style={styles.chapterItemSubtitle}>
														Chapter {chapter.number} • Standard {chapter.standard}
													</Text>
												</View>
												<Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
											</TouchableOpacity>
										))}
									</View>
								)}
							</View>
						)}
					</>
				) : (
				<ScrollView
					contentContainerStyle={styles.scrollContainer}
					keyboardShouldPersistTaps="handled"
				>
					{/* Back to Chapters */}
					<TouchableOpacity
						style={styles.backButton}
						onPress={handleBackToChapters}
					>
						<Ionicons name="arrow-back" size={20} color="#4E87FF" />
						<Text style={styles.backButtonText}>Back to Chapters</Text>
					</TouchableOpacity>

					{/* Chapter Info */}
					<View style={styles.formCard}>
						<View style={styles.chapterInfoHeader}>
							<View style={styles.chapterInfoIcon}>
								<Ionicons name="layers" size={24} color="#4E87FF" />
							</View>
							<View style={styles.chapterInfoContent}>
								<Text style={styles.chapterInfoTitle}>{selectedChapter?.name}</Text>
								<Text style={styles.chapterInfoSubtitle}>
									Chapter {selectedChapter?.number} • {subject} • Standard {standard}
								</Text>
							</View>
						</View>
					</View>

					{/* Concept Selection */}
					<View style={[styles.formCard, { zIndex: showConceptDropdown ? 1000 : 1 }]}>
						<Text style={styles.sectionTitle}>Select Concept Type</Text>
						<View style={[styles.inputGroup, showConceptDropdown && styles.inputGroupDropdownOpen]}>
							<Text style={styles.label}>Concept *</Text>
							<TouchableOpacity
								style={styles.dropdown}
								onPress={() => {
									setShowConceptDropdown(!showConceptDropdown);
									setShowSubjectDropdown(false);
									setShowStandardDropdown(false);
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
										onStartShouldSetResponder={() => true}
										onMoveShouldSetResponder={() => true}
										onStartShouldSetResponderCapture={() => true}
										onMoveShouldSetResponderCapture={() => true}
									>
										{CONCEPTS.map((con) => (
											<TouchableOpacity
												key={con}
												style={styles.dropdownItem}
												onPress={() => {
													setConcept(con);
													setShowConceptDropdown(false);
													loadContent();
												}}
												activeOpacity={0.7}
											>
												<Text style={styles.dropdownItemText}>{con}</Text>
											</TouchableOpacity>
										))}
									</ScrollView>
								</View>
							)}
						</View>
					</View>

					{/* Content Type Toggle - Always Visible */}
					{selectedChapter && (
						<View style={styles.formCard}>
							<View style={styles.toggleContainer}>
								<TouchableOpacity
									style={[
										styles.toggleButton,
										contentType === 'video' && styles.toggleButtonActive,
									]}
									onPress={() => setContentType('video')}
								>
									<Ionicons name="videocam-outline" size={20} color={contentType === 'video' ? '#FFFFFF' : '#6B7280'} />
									<Text style={[styles.toggleButtonText, contentType === 'video' && styles.toggleButtonTextActive]}>
										Videos ({videos.filter(v => v.videoUrl && v.videoUrl.trim() !== '').length})
									</Text>
								</TouchableOpacity>
								<TouchableOpacity
									style={[
										styles.toggleButton,
										contentType === 'pdf' && styles.toggleButtonActive,
									]}
									onPress={() => setContentType('pdf')}
								>
									<Ionicons name="document-text-outline" size={20} color={contentType === 'pdf' ? '#FFFFFF' : '#6B7280'} />
									<Text style={[styles.toggleButtonText, contentType === 'pdf' && styles.toggleButtonTextActive]}>
										PDFs ({pdfs.filter(p => p.pdfUrl && p.pdfUrl.trim() !== '').length})
									</Text>
								</TouchableOpacity>
							</View>

							{contentType === 'video' ? (
								<>
									<Text style={styles.sectionTitle}>Add Video</Text>
									<TextInput
										style={styles.input}
										placeholder="Video Name (optional)"
										value={videoName}
										onChangeText={setVideoName}
									/>
									<TextInput
										style={styles.input}
										placeholder="Video URL (YouTube or direct link)"
										value={videoUrl}
										onChangeText={setVideoUrl}
									/>
									<Text style={styles.label}>Or Upload Video File(s)</Text>
									<TouchableOpacity style={styles.uploadButton} onPress={pickVideo}>
										<Ionicons name="cloud-upload-outline" size={20} color="#4E87FF" />
										<Text style={styles.uploadButtonText}>
											{videoUris.length > 0 ? `${videoUris.length} video(s) selected` : videoFileName || 'Select Video File(s)'}
										</Text>
									</TouchableOpacity>
									{videoUris.length > 0 && (
										<View style={styles.fileList}>
											{videoUris.map((video, index) => (
												<View key={index} style={styles.fileItem}>
													<Ionicons name="videocam" size={16} color="#4E87FF" />
													<Text style={styles.fileItemText} numberOfLines={1}>{video.name}</Text>
													<TouchableOpacity
														onPress={() => {
															const newVideos = videoUris.filter((_, i) => i !== index);
															setVideoUris(newVideos);
														}}
													>
														<Ionicons name="close-circle" size={18} color="#EF4444" />
													</TouchableOpacity>
												</View>
											))}
										</View>
									)}
									<TouchableOpacity
										style={styles.submitButton}
										onPress={handleCreateVideo}
										disabled={loading}
									>
										{loading ? (
											<ActivityIndicator size="small" color="#FFFFFF" />
										) : (
											<Text style={styles.submitButtonText}>Add Video</Text>
										)}
									</TouchableOpacity>

									{/* Videos List */}
									{loadingContent ? (
										<ActivityIndicator size="large" color="#4E87FF" style={styles.loader} />
									) : videos.filter(v => v.videoUrl && v.videoUrl.trim() !== '').length > 0 ? (
										<View style={styles.contentList}>
											<Text style={styles.listTitle}>
												{concept ? `Videos in ${concept}` : 'All Videos'} ({videos.filter(v => v.videoUrl && v.videoUrl.trim() !== '').length})
											</Text>
											{videos.filter(v => v.videoUrl && v.videoUrl.trim() !== '').map((video) => (
												<View key={video.id} style={styles.contentItem}>
													<View style={styles.contentItemHeader}>
														<Ionicons name="videocam" size={20} color="#4E87FF" />
														<View style={styles.contentItemInfo}>
															<Text style={styles.contentItemTitle}>{video.videoName || 'Untitled Video'}</Text>
															<Text style={styles.contentItemSubtitle}>
																{selectedChapter?.name} • {video.concept}
															</Text>
															{video.videoUrl && (
																<Text style={styles.contentItemUrl} numberOfLines={1}>
																	{video.videoUrl.length > 50 ? video.videoUrl.substring(0, 50) + '...' : video.videoUrl}
																</Text>
															)}
														</View>
													</View>
													<View style={styles.contentItemActions}>
														<TouchableOpacity
															style={styles.actionButton}
															onPress={() => {
																// TODO: Implement edit functionality
																Alert.alert('Edit Video', 'Edit functionality coming soon');
															}}
														>
															<Ionicons name="pencil-outline" size={18} color="#4E87FF" />
														</TouchableOpacity>
														<TouchableOpacity
															style={styles.actionButton}
															onPress={() => {
																Alert.alert(
																	'Delete Video',
																	'Are you sure you want to delete this video?',
																	[
																		{ text: 'Cancel', style: 'cancel' },
																		{
																			text: 'Delete',
																			style: 'destructive',
																			onPress: async () => {
																				try {
																					const apiUrl = getApiUrl(subject);
																					if (!apiUrl) return;

																					const response = await fetch(apiUrl, {
																						method: 'POST',
																						headers: { 'Content-Type': 'application/json' },
																						body: JSON.stringify({
																							action: 'deleteVideo',
																							videoId: video.id,
																							chapterNumber: selectedChapter?.number,
																						}),
																					});

																					const data = await response.json();
																					if (data.success) {
																						Alert.alert('Success', 'Video deleted successfully');
																						loadContent();
																					} else {
																						Alert.alert('Error', data.error || 'Failed to delete video');
																					}
																				} catch (error: any) {
																					Alert.alert('Error', 'Failed to delete video: ' + error.message);
																				}
																			},
																		},
																	]
																);
															}}
														>
															<Ionicons name="trash-outline" size={18} color="#EF4444" />
														</TouchableOpacity>
													</View>
												</View>
											))}
										</View>
									) : (
										<Text style={styles.emptyText}>
											{concept ? `No videos found for ${concept}` : 'No videos found'}
										</Text>
									)}
								</>
							) : (
								<>
									<Text style={styles.sectionTitle}>Add PDF</Text>
									<TextInput
										style={styles.input}
										placeholder="PDF Name"
										value={pdfName}
										onChangeText={setPdfName}
									/>
									<TouchableOpacity style={styles.uploadButton} onPress={pickPDF}>
										<Ionicons name="document-attach-outline" size={20} color="#4E87FF" />
										<Text style={styles.uploadButtonText}>
											{pdfUris.length > 0 ? `${pdfUris.length} PDF(s) selected` : pdfFileName || 'Select PDF File(s)'}
										</Text>
									</TouchableOpacity>
									{pdfUris.length > 0 && (
										<View style={styles.fileList}>
											{pdfUris.map((pdf, index) => (
												<View key={index} style={styles.fileItem}>
													<Ionicons name="document-text" size={16} color="#4E87FF" />
													<Text style={styles.fileItemText} numberOfLines={1}>{pdf.name}</Text>
													<TouchableOpacity
														onPress={() => {
															const newPDFs = pdfUris.filter((_, i) => i !== index);
															setPdfUris(newPDFs);
														}}
													>
														<Ionicons name="close-circle" size={18} color="#EF4444" />
													</TouchableOpacity>
												</View>
											))}
										</View>
									)}
									<TouchableOpacity
										style={styles.submitButton}
										onPress={handleCreatePDF}
										disabled={loading}
									>
										{loading ? (
											<ActivityIndicator size="small" color="#FFFFFF" />
										) : (
											<Text style={styles.submitButtonText}>Add PDF</Text>
										)}
									</TouchableOpacity>

									{/* PDFs List */}
									{loadingContent ? (
										<ActivityIndicator size="large" color="#4E87FF" style={styles.loader} />
									) : pdfs.filter(p => p.pdfUrl && p.pdfUrl.trim() !== '').length > 0 ? (
										<View style={styles.contentList}>
											<Text style={styles.listTitle}>
												{concept ? `PDFs in ${concept}` : 'All PDFs'} ({pdfs.filter(p => p.pdfUrl && p.pdfUrl.trim() !== '').length})
											</Text>
											{pdfs.filter(p => p.pdfUrl && p.pdfUrl.trim() !== '').map((pdf) => (
												<View key={pdf.id} style={styles.contentItem}>
													<View style={styles.contentItemHeader}>
														<Ionicons name="document-text" size={20} color="#4E87FF" />
														<View style={styles.contentItemInfo}>
															<Text style={styles.contentItemTitle}>{pdf.pdfName || 'Untitled PDF'}</Text>
															<Text style={styles.contentItemSubtitle}>
																{selectedChapter?.name} • {pdf.concept}
															</Text>
															{pdf.pdfUrl && (
																<Text style={styles.contentItemUrl} numberOfLines={1}>
																	{pdf.pdfUrl.length > 50 ? pdf.pdfUrl.substring(0, 50) + '...' : pdf.pdfUrl}
																</Text>
															)}
														</View>
													</View>
													<View style={styles.contentItemActions}>
														<TouchableOpacity
															style={styles.actionButton}
															onPress={() => {
																// TODO: Implement edit functionality
																Alert.alert('Edit PDF', 'Edit functionality coming soon');
															}}
														>
															<Ionicons name="pencil-outline" size={18} color="#4E87FF" />
														</TouchableOpacity>
														<TouchableOpacity
															style={styles.actionButton}
															onPress={() => {
																Alert.alert(
																	'Delete PDF',
																	'Are you sure you want to delete this PDF?',
																	[
																		{ text: 'Cancel', style: 'cancel' },
																		{
																			text: 'Delete',
																			style: 'destructive',
																			onPress: async () => {
																				try {
																					const apiUrl = getApiUrl(subject);
																					if (!apiUrl) return;

																					const response = await fetch(apiUrl, {
																						method: 'POST',
																						headers: { 'Content-Type': 'application/json' },
																						body: JSON.stringify({
																							action: 'deletePDF',
																							pdfId: pdf.id,
																							chapterNumber: selectedChapter?.number,
																						}),
																					});

																					const data = await response.json();
																					if (data.success) {
																						Alert.alert('Success', 'PDF deleted successfully');
																						loadContent();
																					} else {
																						Alert.alert('Error', data.error || 'Failed to delete PDF');
																					}
																				} catch (error: any) {
																					Alert.alert('Error', 'Failed to delete PDF: ' + error.message);
																				}
																			},
																		},
																	]
																);
															}}
														>
															<Ionicons name="trash-outline" size={18} color="#EF4444" />
														</TouchableOpacity>
													</View>
												</View>
											))}
										</View>
									) : (
										<Text style={styles.emptyText}>
											{concept ? `No PDFs found for ${concept}` : 'No PDFs found'}
										</Text>
									)}
								</>
							)}
						</View>
					)}
				</ScrollView>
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
		zIndex: 1000,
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
		backgroundColor: '#FFFFFF',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
		marginTop: 4,
		maxHeight: 200,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 5,
		zIndex: 1000,
	},
	dropdownScrollView: {
		maxHeight: 200,
	},
	dropdownScrollContent: {
		paddingVertical: 4,
	},
	dropdownItem: {
		padding: 14,
		borderBottomWidth: 1,
		borderBottomColor: '#F3F4F6',
	},
	dropdownItemText: {
		fontSize: 16,
		color: '#111827',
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
		backgroundColor: '#F3F4F6',
	},
	toggleButtonActive: {
		backgroundColor: '#4E87FF',
	},
	toggleButtonText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#6B7280',
	},
	toggleButtonTextActive: {
		color: '#FFFFFF',
	},
	submitButton: {
		backgroundColor: '#4E87FF',
		borderRadius: 12,
		padding: 16,
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 8,
	},
	submitButtonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
	uploadButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: '#F0F7FF',
		borderWidth: 2,
		borderColor: '#4E87FF',
		borderStyle: 'dashed',
		borderRadius: 12,
		padding: 16,
		marginBottom: 16,
	},
	uploadButtonText: {
		color: '#4E87FF',
		fontSize: 16,
		fontWeight: '600',
	},
	listContainer: {
		marginTop: 16,
	},
	chapterItem: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		backgroundColor: '#F9FAFB',
		borderRadius: 12,
		padding: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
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
	backButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 16,
		padding: 12,
	},
	backButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#4E87FF',
	},
	contentList: {
		marginTop: 20,
	},
	listTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 12,
	},
	contentItem: {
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
	contentItemHeader: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 12,
		marginBottom: 12,
	},
	contentItemInfo: {
		flex: 1,
	},
	contentItemTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4,
	},
	contentItemSubtitle: {
		fontSize: 14,
		color: '#6B7280',
		marginBottom: 4,
	},
	contentItemUrl: {
		fontSize: 12,
		color: '#9CA3AF',
		fontStyle: 'italic',
	},
	contentItemActions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	actionButton: {
		padding: 8,
	},
	emptyText: {
		textAlign: 'center',
		color: '#6B7280',
		padding: 20,
	},
	loader: {
		marginVertical: 20,
	},
	chapterInfoHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 16,
	},
	chapterInfoIcon: {
		width: 48,
		height: 48,
		borderRadius: 24,
		backgroundColor: '#F0F7FF',
		justifyContent: 'center',
		alignItems: 'center',
	},
	chapterInfoContent: {
		flex: 1,
	},
	chapterInfoTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4,
	},
	chapterInfoSubtitle: {
		fontSize: 14,
		color: '#6B7280',
	},
	fileList: {
		marginTop: 12,
		marginBottom: 16,
		gap: 8,
	},
	fileItem: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: '#F9FAFB',
		borderRadius: 8,
		padding: 10,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	fileItemText: {
		flex: 1,
		fontSize: 14,
		color: '#111827',
	},
});
