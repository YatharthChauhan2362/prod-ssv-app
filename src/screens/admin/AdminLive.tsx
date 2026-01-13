import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';
import { supabase } from '../../lib/supabase';

export default function AdminLive() {
	const [menuVisible, setMenuVisible] = useState(false);
	const [scheduledSessions, setScheduledSessions] = useState<any[]>([]);
	const [refreshing, setRefreshing] = useState(false);
	const [syncing, setSyncing] = useState(false);

	const fetchScheduledSessions = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_admin_live_sessions';

			// Load cached sessions immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedSessions = JSON.parse(cached);
					setScheduledSessions(cachedSessions);
					setRefreshing(false);
				}
			} catch (error) {
				// Ignore cache errors
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const { data, error } = await supabase
							.from('live_streams')
							.select('*')
							.order('scheduled_start_time', { ascending: true });
						if (error) throw error;
						
						// Cache the fresh data
						await AsyncStorage.setItem(cacheKey, JSON.stringify(data || []));
						
						// Update UI with fresh data
						setScheduledSessions(data || []);
					} catch (err: any) {
						console.error('Error fetching sessions:', err);
					} finally {
						setRefreshing(false);
					}
				})();
			}
		} catch (err: any) {
			console.error('Error fetching sessions:', err);
			setRefreshing(false);
		}
	};

	useEffect(() => {
		fetchScheduledSessions();
	}, []);

	const handleSaveSchedule = async () => {
		if (!sessionTitle.trim() || !subject.trim() || !date.trim() || !startTime.trim()) {
			Alert.alert("Validation", "Please fill in all required fields (Title, Subject, Date, Start Time)");
			return;
		}

		try {
			setLoading(true);
			
			// Combine date and time
			const dateTimeString = `${date} ${startTime}`;
			const scheduledStart = new Date(dateTimeString).toISOString();

			// Generate a unique ID for manual sessions (not from YouTube)
			// Since youtube_video_id is NOT NULL, we use a unique manual identifier
			const manualSessionId = `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

			const { data, error } = await supabase
				.from('live_streams')
				.insert({
					youtube_video_id: manualSessionId, // Required field - use unique manual ID
					title: sessionTitle.trim(),
					subject: subject.trim(),
					scheduled_start_time: scheduledStart,
					description: meetingLink.trim() || null,
					status: 'upcoming',
					teacher_name: null
				})
				.select()
				.single();

			if (error) throw error;

			Alert.alert(
				"Success!",
				"Live session scheduled successfully!",
				[
					{
						text: "OK",
						onPress: () => {
							// Reset form
							setSessionTitle('');
							setSubject('');
							setDate('');
							setStartTime('');
							setMeetingLink('');
							fetchScheduledSessions();
						}
					}
				]
			);

			if (error) throw error;

			Alert.alert(
				"Success!",
				"Live session scheduled successfully!",
				[
					{
						text: "OK",
						onPress: () => {
							// Reset form
							setSessionTitle('');
							setSubject('');
							setDate('');
							setStartTime('');
							setMeetingLink('');
							fetchScheduledSessions();
						}
					}
				]
			);
		} catch (err: any) {
			console.error('Error saving session:', err);
			Alert.alert("Error", err?.message || "Failed to schedule live session");
		} finally {
			setLoading(false);
		}
	};

	return (
		<View style={styles.container}>
			<AdminHeader
				title="Manage Live Sessions"
				subtitle="Schedule and manage live classes"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu
				visible={menuVisible}
				onClose={() => setMenuVisible(false)}
			/>
			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				showsVerticalScrollIndicator={false}
				refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchScheduledSessions(); }} />}
			>
				<View style={styles.headerRow}>
					<Text style={styles.sectionTitle}>Live Streams from YouTube ({scheduledSessions.length})</Text>
					<TouchableOpacity 
						style={[styles.syncButton, syncing && styles.syncButtonDisabled]} 
						onPress={handleSyncYouTube}
						disabled={syncing}
					>
						{syncing ? (
							<ActivityIndicator size="small" color="#FFFFFF" />
						) : (
							<>
								<Ionicons name="refresh" size={18} color="#FFFFFF" />
								<Text style={styles.syncButtonText}>Sync from YouTube</Text>
							</>
						)}
					</TouchableOpacity>
				</View>

				{scheduledSessions.length === 0 ? (
					<View style={styles.emptyState}>
						<Ionicons name="videocam-outline" size={64} color="#9CA3AF" />
						<Text style={styles.emptyTitle}>No live streams yet</Text>
						<Text style={styles.emptyMeta}>Sync from YouTube to see scheduled live sessions</Text>
					</View>
				) : (
					<View style={styles.sessionsList}>
						{scheduledSessions.map((session) => (
							<View key={session.id} style={styles.sessionCard}>
								{session.thumbnail_url && (
									<Image 
										source={{ uri: session.thumbnail_url }} 
										style={styles.sessionThumbnail}
										contentFit="cover"
										cachePolicy="memory-disk"
										transition={200}
									/>
								)}
								<View style={styles.sessionContent}>
									<View style={styles.sessionHeader}>
										<Text style={styles.sessionTitle} numberOfLines={2}>{session.title}</Text>
										<View style={[styles.statusBadge, 
											session.status === 'live' ? styles.statusLive : 
											session.status === 'completed' ? styles.statusCompleted : 
											styles.statusUpcoming]}>
											<Text style={[styles.statusText,
												session.status === 'live' ? styles.statusTextLive :
												session.status === 'completed' ? styles.statusTextCompleted :
												styles.statusTextUpcoming]}>
												{session.status}
											</Text>
										</View>
									</View>
									<View style={styles.sessionInfo}>
										{session.subject && (
											<View style={styles.sessionRow}>
												<Ionicons name="book-outline" size={16} color="#6B7280" />
												<Text style={styles.sessionMeta}>{session.subject}</Text>
											</View>
										)}
										{session.scheduled_start_time && (
											<View style={styles.sessionRow}>
												<Ionicons name="time-outline" size={16} color="#6B7280" />
												<Text style={styles.sessionMeta}>
													{new Date(session.scheduled_start_time).toLocaleString()}
												</Text>
											</View>
										)}
										{session.description && (
											<Text style={styles.sessionDescription} numberOfLines={2}>
												{session.description}
											</Text>
										)}
									</View>
								</View>
							</View>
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
	scrollContainer: {
		paddingHorizontal: 20,
		paddingVertical: 16,
		paddingBottom: 32
	},
	headerRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16
	},
	sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		flex: 1
	},
	syncButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: '#4E87FF',
		borderRadius: 12,
		paddingHorizontal: 16,
		paddingVertical: 10
	},
	syncButtonDisabled: {
		opacity: 0.6
	},
	syncButtonText: {
		color: '#FFFFFF',
		fontWeight: '700',
		fontSize: 14
	},
	emptyState: {
		alignItems: 'center',
		paddingVertical: 60,
		gap: 12
	},
	emptyTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827'
	},
	emptyMeta: {
		color: '#6B7280',
		fontSize: 14,
		textAlign: 'center'
	},
	sessionsList: {
		gap: 12
	},
	sessionCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		overflow: 'hidden',
		marginBottom: 12
	},
	sessionThumbnail: {
		width: '100%',
		height: 180,
		backgroundColor: '#F3F4F6'
	},
	sessionContent: {
		padding: 16
	},
	sessionHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 12
	},
	sessionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#111827',
		flex: 1
	},
	statusBadge: {
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 999
	},
	statusLive: {
		backgroundColor: '#FEE2E2'
	},
	statusUpcoming: {
		backgroundColor: '#DBEAFE'
	},
	statusCompleted: {
		backgroundColor: '#F3F4F6'
	},
	statusText: {
		fontSize: 12,
		fontWeight: '700'
	},
	statusTextLive: {
		color: '#DC2626'
	},
	statusTextUpcoming: {
		color: '#1E40AF'
	},
	statusTextCompleted: {
		color: '#6B7280'
	},
	sessionDescription: {
		color: '#6B7280',
		fontSize: 13,
		marginTop: 8,
		lineHeight: 18
	},
	sessionInfo: {
		gap: 8
	},
	sessionRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8
	},
	sessionMeta: {
		color: '#6B7280',
		fontSize: 14
	},
	row: {
		flexDirection: 'row',
		gap: 12
	},
	rowInput: {
		flex: 1
	},
	formFooter: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	outlineButton: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 12,
		paddingHorizontal: 16,
		paddingVertical: 10
	},
	outlineText: {
		color: '#111827',
		fontWeight: '600'
	},
	primaryButton: {
		backgroundColor: '#4E87FF',
		borderRadius: 12,
		paddingHorizontal: 18,
		paddingVertical: 12
	},
	primaryText: {
		color: '#FFFFFF',
		fontWeight: '700'
	}
});

