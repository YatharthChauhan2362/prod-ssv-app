import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

interface DownloadedFile {
	id: string;
	name: string;
	type: 'pdf' | 'video';
	uri: string;
	size?: number;
	dateDownloaded?: string;
}

export default function DownloadsScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [files, setFiles] = useState<DownloadedFile[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		loadDownloads();
	}, []);

	// Refresh downloads when screen comes into focus (real-time updates)
	useFocusEffect(
		React.useCallback(() => {
			loadDownloads();
		}, [])
	);

	const loadDownloads = async () => {
		setLoading(true);
		try {
			const documentDir = FileSystem.documentDirectory;
			if (!documentDir) {
				setFiles([]);
				return;
			}

			const allFiles: DownloadedFile[] = [];
			
			// Get all files in document directory
			const files = await FileSystem.readDirectoryAsync(documentDir);
			
			for (const file of files) {
				const fileUri = documentDir + file;
				const fileInfo = await FileSystem.getInfoAsync(fileUri);
				
				if (fileInfo.exists && !fileInfo.isDirectory) {
					const fileExt = file.split('.').pop()?.toLowerCase();
					const fileType = fileExt === 'pdf' ? 'pdf' : 'video';
					
					allFiles.push({
						id: file,
						name: file,
						type: fileType,
						uri: fileUri,
						size: fileInfo.size,
						dateDownloaded: fileInfo.modificationTime 
							? new Date(fileInfo.modificationTime * 1000).toISOString()
							: undefined,
					});
				}
			}

			// Sort by date (newest first)
			allFiles.sort((a, b) => {
				if (!a.dateDownloaded || !b.dateDownloaded) return 0;
				return new Date(b.dateDownloaded).getTime() - new Date(a.dateDownloaded).getTime();
			});

			setFiles(allFiles);
		} catch (error) {
			console.error('Error loading downloads:', error);
			Alert.alert('Error', 'Failed to load downloaded files');
		} finally {
			setLoading(false);
		}
	};

	const formatFileSize = (bytes?: number) => {
		if (!bytes) return 'Unknown size';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
	};

	const formatDate = (dateString?: string) => {
		if (!dateString) return 'Unknown date';
		try {
			const date = new Date(dateString);
			return date.toLocaleDateString('en-IN', {
				day: 'numeric',
				month: 'short',
				year: 'numeric',
			});
		} catch {
			return 'Unknown date';
		}
	};

	const handleDelete = async (file: DownloadedFile) => {
		Alert.alert(
			'Delete File',
			`Are you sure you want to delete "${file.name}"?`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						try {
							await FileSystem.deleteAsync(file.uri, { idempotent: true });
							loadDownloads();
							Alert.alert('Success', 'File deleted successfully');
						} catch (error: any) {
							Alert.alert('Error', 'Failed to delete file: ' + error.message);
						}
					},
				},
			]
		);
	};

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
				<Text style={styles.headerTitle}>Downloads</Text>
				<View style={styles.placeholder} />
			</View>

			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading downloads...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
				>
					{files.length === 0 ? (
						<View style={styles.emptyContainer}>
							<Ionicons name="download-outline" size={64} color={TEXT_SECONDARY} />
							<Text style={styles.emptyText}>No downloads yet</Text>
							<Text style={styles.emptySubtext}>
								Downloaded PDFs and videos will appear here
							</Text>
						</View>
					) : (
						<View style={styles.filesList}>
							{files.map((file) => (
								<View key={file.id} style={styles.fileItem}>
									<View style={styles.fileIconContainer}>
										<Ionicons
											name={file.type === 'pdf' ? 'document-text' : 'videocam'}
											size={24}
											color={PRIMARY_BLUE}
										/>
									</View>
									<View style={styles.fileInfo}>
										<Text style={styles.fileName} numberOfLines={1}>
											{file.name}
										</Text>
										<Text style={styles.fileMeta}>
											{formatFileSize(file.size)} • {formatDate(file.dateDownloaded)}
										</Text>
									</View>
									<View style={styles.fileActions}>
										<TouchableOpacity
											style={styles.actionButton}
											onPress={() => handleDelete(file)}
										>
											<Ionicons name="trash-outline" size={20} color="#EF4444" />
										</TouchableOpacity>
									</View>
								</View>
							))}
						</View>
					)}
				</ScrollView>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT_BLUE,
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
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
	},
	placeholder: {
		width: 40,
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
		padding: 20,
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
	filesList: {
		gap: 12,
	},
	fileItem: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 16,
		padding: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	fileIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 12,
		backgroundColor: 'rgba(78, 135, 255, 0.1)',
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	fileInfo: {
		flex: 1,
	},
	fileName: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	fileMeta: {
		fontSize: 12,
		color: TEXT_SECONDARY,
	},
	fileActions: {
		flexDirection: 'row',
		gap: 8,
	},
	actionButton: {
		padding: 8,
	},
});
