import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	ActivityIndicator,
	RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

interface VideoProgress {
	videoId: string;
	videoName: string;
	subject: string;
	watchedDuration: number;
	totalDuration: number;
	lastWatched: string;
	completed: boolean;
}

interface ProgressStats {
	totalVideosWatched: number;
	totalTimeWatched: number; // in minutes
	totalVideosCompleted: number;
	recentActivity: VideoProgress[];
}

export default function ProgressReportScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [stats, setStats] = useState<ProgressStats>({
		totalVideosWatched: 0,
		totalTimeWatched: 0,
		totalVideosCompleted: 0,
		recentActivity: [],
	});
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);

	useEffect(() => {
		loadProgress();
	}, []);

	const loadProgress = async () => {
		try {
			setLoading(true);
			
			// Load video progress from AsyncStorage
			const progressData = await AsyncStorage.getItem('@video_progress');
			const progress: Record<string, any> = progressData ? JSON.parse(progressData) : {};

			// Calculate stats
			const videos: VideoProgress[] = [];
			let totalTime = 0;
			let completedCount = 0;

			for (const [videoId, data] of Object.entries(progress)) {
				const videoData = data as any;
				const watchedDuration = videoData.watchedDuration || 0;
				const totalDuration = videoData.totalDuration || 0;
				const completed = watchedDuration >= totalDuration * 0.9; // 90% watched = completed

				if (watchedDuration > 0) {
					videos.push({
						videoId,
						videoName: videoData.videoName || videoId,
						subject: videoData.subject || 'Unknown',
						watchedDuration,
						totalDuration,
						lastWatched: videoData.lastWatched || new Date().toISOString(),
						completed,
					});

					totalTime += watchedDuration;
					if (completed) completedCount++;
				}
			}

			// Sort by last watched (most recent first)
			videos.sort((a, b) => {
				return new Date(b.lastWatched).getTime() - new Date(a.lastWatched).getTime();
			});

			setStats({
				totalVideosWatched: videos.length,
				totalTimeWatched: Math.round(totalTime / 60), // Convert to minutes
				totalVideosCompleted: completedCount,
				recentActivity: videos.slice(0, 20), // Show last 20 videos
			});
		} catch (error) {
			console.error('Error loading progress:', error);
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	};

	const onRefresh = () => {
		setRefreshing(true);
		loadProgress();
	};

	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = Math.floor(seconds % 60);
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	};

	const formatDate = (dateString: string) => {
		try {
			const date = new Date(dateString);
			const now = new Date();
			const diffMs = now.getTime() - date.getTime();
			const diffMins = Math.floor(diffMs / 60000);
			const diffHours = Math.floor(diffMs / 3600000);
			const diffDays = Math.floor(diffMs / 86400000);

			if (diffMins < 1) return 'Just now';
			if (diffMins < 60) return `${diffMins}m ago`;
			if (diffHours < 24) return `${diffHours}h ago`;
			if (diffDays < 7) return `${diffDays}d ago`;
			return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
		} catch {
			return 'Unknown';
		}
	};

	const getProgressPercentage = (watched: number, total: number) => {
		if (total === 0) return 0;
		return Math.min(100, Math.round((watched / total) * 100));
	};

	const StatCard = ({ icon, label, value, color }: { icon: string; label: string; value: number | string; color: string }) => (
		<View style={styles.statCard}>
			<View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
				<Ionicons name={icon as any} size={24} color={color} />
			</View>
			<Text style={styles.statValue}>{value}</Text>
			<Text style={styles.statLabel}>{label}</Text>
		</View>
	);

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
				<Text style={styles.headerTitle}>Progress Report</Text>
				<View style={styles.placeholder} />
			</View>

			{loading ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color={PRIMARY_BLUE} />
					<Text style={styles.loadingText}>Loading progress...</Text>
				</View>
			) : (
				<ScrollView
					style={styles.scrollView}
					contentContainerStyle={styles.scrollContent}
					refreshControl={
						<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
					}
				>
					{/* Stats Grid */}
					<View style={styles.statsGrid}>
						<StatCard
							icon="videocam-outline"
							label="Videos Watched"
							value={stats.totalVideosWatched}
							color={PRIMARY_BLUE}
						/>
						<StatCard
							icon="time-outline"
							label="Time Watched"
							value={`${stats.totalTimeWatched}m`}
							color={PRIMARY_BLUE}
						/>
						<StatCard
							icon="checkmark-circle-outline"
							label="Completed"
							value={stats.totalVideosCompleted}
							color={PRIMARY_BLUE}
						/>
					</View>

					{/* Recent Activity */}
					<View style={styles.sectionCard}>
						<Text style={styles.sectionTitle}>Recent Activity</Text>
						{stats.recentActivity.length === 0 ? (
							<View style={styles.emptyActivity}>
								<Ionicons name="play-circle-outline" size={48} color={TEXT_SECONDARY} />
								<Text style={styles.emptyActivityText}>No videos watched yet</Text>
								<Text style={styles.emptyActivitySubtext}>
									Start watching videos to track your progress
								</Text>
							</View>
						) : (
							<View style={styles.activityList}>
								{stats.recentActivity.map((video) => {
									const progress = getProgressPercentage(video.watchedDuration, video.totalDuration);
									return (
										<View key={video.videoId} style={styles.activityItem}>
											<View style={styles.activityIconContainer}>
												<Ionicons
													name={video.completed ? 'checkmark-circle' : 'play-circle'}
													size={24}
													color={video.completed ? '#10B981' : PRIMARY_BLUE}
												/>
											</View>
											<View style={styles.activityInfo}>
												<Text style={styles.activityTitle} numberOfLines={1}>
													{video.videoName}
												</Text>
												<Text style={styles.activitySubtitle}>
													{video.subject} • {formatTime(video.watchedDuration)} / {formatTime(video.totalDuration)}
												</Text>
												<View style={styles.progressBarContainer}>
													<View style={styles.progressBar}>
														<View
															style={[
																styles.progressBarFill,
																{ width: `${progress}%` },
															]}
														/>
													</View>
													<Text style={styles.progressText}>{progress}%</Text>
												</View>
												<Text style={styles.activityMeta}>
													{formatDate(video.lastWatched)}
												</Text>
											</View>
										</View>
									);
								})}
							</View>
						)}
					</View>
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
		paddingBottom: 32,
	},
	statsGrid: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 24,
	},
	statCard: {
		flex: 1,
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 16,
		padding: 16,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		marginHorizontal: 4,
	},
	statIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 24,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 8,
	},
	statValue: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	statLabel: {
		fontSize: 11,
		color: TEXT_SECONDARY,
		fontWeight: '500',
		textAlign: 'center',
	},
	sectionCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: PRIMARY_BLUE,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 16,
	},
	emptyActivity: {
		alignItems: 'center',
		paddingVertical: 40,
	},
	emptyActivityText: {
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginTop: 12,
	},
	emptyActivitySubtext: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		marginTop: 4,
		textAlign: 'center',
	},
	activityList: {
		gap: 12,
	},
	activityItem: {
		flexDirection: 'row',
		backgroundColor: '#F9FAFB',
		borderRadius: 12,
		padding: 12,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	activityIconContainer: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	activityInfo: {
		flex: 1,
	},
	activityTitle: {
		fontSize: 15,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	activitySubtitle: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		marginBottom: 8,
	},
	progressBarContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 4,
	},
	progressBar: {
		flex: 1,
		height: 6,
		backgroundColor: '#E5E7EB',
		borderRadius: 3,
		overflow: 'hidden',
	},
	progressBarFill: {
		height: '100%',
		backgroundColor: PRIMARY_BLUE,
		borderRadius: 3,
	},
	progressText: {
		fontSize: 11,
		fontWeight: '600',
		color: TEXT_SECONDARY,
		minWidth: 35,
	},
	activityMeta: {
		fontSize: 11,
		color: TEXT_SECONDARY,
	},
});
