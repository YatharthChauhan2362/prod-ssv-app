import React, { useMemo, useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
	Platform,
	Image,
	Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchAllLiveStreams } from '../services/liveService';
import ModernLoading from '../components/ModernLoading';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SUBJECT_FILTERS = ['All', 'Physics', 'Chemistry', 'Mathematics'];

const formatDateLabel = (isoString: string) => {
    const date = new Date(isoString);
	return date.toLocaleDateString('en-IN', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
    });
};

const formatTimeLabel = (isoString: string) => {
    const date = new Date(isoString);
	return date.toLocaleTimeString('en-IN', {
		hour: 'numeric',
		minute: '2-digit'
    });
};

const subjectColors: Record<string, { bg: string; accent: string }> = {
	Physics: { bg: '#FEE2E2', accent: '#EF4444' },
	Chemistry: { bg: '#DCFCE7', accent: '#10B981' },
	Mathematics: { bg: '#E0E7FF', accent: '#4F46E5' }
};

export default function LiveScreen() {
	const insets = useSafeAreaInsets();
	const [subjectFilter, setSubjectFilter] = useState('All');
	const [currentLive, setCurrentLive] = useState<any>(null);
	const [upcomingSessions, setUpcomingSessions] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		loadLiveStreams();
		// Refresh every 2 minutes
		const interval = setInterval(loadLiveStreams, 2 * 60 * 1000);
		return () => clearInterval(interval);
	}, []);

	const loadLiveStreams = async () => {
		try {
			// Load from database only
			const { current, upcoming } = await fetchAllLiveStreams();
			
			if (current.length > 0) {
				setCurrentLive({
					id: current[0].youtube_video_id,
					subject: current[0].subject || 'General',
					chapter: current[0].title,
					topic: current[0].description || current[0].title,
					teacher: current[0].teacher_name || 'Live Now',
					startTime: current[0].actual_start_time || new Date().toISOString()
				});
			} else {
				setCurrentLive(null);
			}
			
			setUpcomingSessions(upcoming.map(stream => ({
				id: stream.youtube_video_id,
				subject: stream.subject || 'General',
				chapter: stream.title,
				teacher: stream.teacher_name || 'Scheduled',
				startTime: stream.scheduled_start_time || '',
				duration: stream.duration_minutes || 60
			})));
		} catch (error) {
			console.error('Error loading live streams:', error);
		} finally {
			setLoading(false);
		}
	};

	const extractSubject = (title: string): string => {
		if (title.toLowerCase().includes('physics')) return 'Physics';
		if (title.toLowerCase().includes('chemistry')) return 'Chemistry';
		if (title.toLowerCase().includes('math')) return 'Mathematics';
		return 'General';
	};

    const filteredUpcomingSessions = useMemo(() => {
		if (subjectFilter === 'All') {
			return upcomingSessions;
		}
		return upcomingSessions.filter((session) => session.subject === subjectFilter);
	}, [upcomingSessions, subjectFilter]);

    const hasLive = Boolean(currentLive);

	return (
		<View style={styles.container}>
			<ScrollView
				contentContainerStyle={[
					styles.scrollContainer,
					{ paddingTop: Platform.OS === 'ios' ? insets.top + 20 : 20 }
				]}
				showsVerticalScrollIndicator={false}
			>
				{/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Live Classes</Text>
                </View>

				{/* Current Live Session */}
				{hasLive && currentLive && (
                    <View style={styles.liveBanner}>
                        <View style={styles.liveImageContainer}>
                            <Image
                                source={{
                                    uri: 'https://github.com/YatharthChauhan2362/test/blob/main/Salesforce%20Certified%20Agentforce%20Specialist.png?raw=true'
                                }}
                                style={styles.liveImage}
                                resizeMode="cover"
                            />
                            <View style={styles.liveImageOverlay} />
                            <View style={styles.liveBadge}>
                                <View style={styles.liveDot} />
                                <Text style={styles.liveBadgeText}>LIVE NOW</Text>
                            </View>
                        </View>
                        <View style={styles.liveContent}>
                            <Text style={styles.liveSubject}>
                                {currentLive.subject} • {currentLive.chapter}
                            </Text>
                            <Text style={styles.liveTopic}>{currentLive.topic}</Text>
                            <Text style={styles.liveTeacher}>Teacher: {currentLive.teacher}</Text>
                            <TouchableOpacity style={styles.joinButton}>
                                <Ionicons name="play" size={18} color="#FFFFFF" />
                                <Text style={styles.joinButtonText}>Join Live Class</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
				)}

				{/* Subject Filters */}
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.subjectFilters}
				>
                    {SUBJECT_FILTERS.map((subject) => {
                        const isActive = subjectFilter === subject;
                        return (
                            <TouchableOpacity
                                key={subject}
								style={[styles.filterChip, isActive && styles.filterChipActive]}
                                onPress={() => setSubjectFilter(subject)}
								activeOpacity={0.7}
                            >
								<Text
									style={[
										styles.filterChipText,
										isActive && styles.filterChipTextActive
									]}
								>
                                    {subject}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
				</ScrollView>

				{/* Upcoming Sessions */}
                <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Upcoming Classes</Text>
                    {loading ? (
                        <View style={styles.emptyState}>
                            <ModernLoading size="large" color="#4E87FF" />
                            <Text style={styles.emptyStateTitle}>Loading live streams...</Text>
                        </View>
                    ) : filteredUpcomingSessions.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="radio-outline" size={56} color="#D1D5DB" />
                            <Text style={styles.emptyStateTitle}>No live classes scheduled</Text>
                            <Text style={styles.emptyStateSubtitle}>
                                Schedule a live stream on YouTube to see it here
                            </Text>
                        </View>
                    ) : (
                        filteredUpcomingSessions.map((session) => {
							const colors = subjectColors[session.subject] || {
								bg: '#F3F4F6',
								accent: '#6B7280'
							};
                            return (
								<TouchableOpacity
									key={session.id}
									style={styles.sessionCard}
									activeOpacity={0.8}
								>
									<Image
										source={{
											uri: 'https://github.com/YatharthChauhan2362/test/blob/main/Salesforce%20Certified%20Agentforce%20Specialist.png?raw=true'
										}}
										style={styles.sessionImage}
										resizeMode="cover"
									/>
									<View style={styles.sessionInfo}>
										<View style={styles.sessionHeader}>
											<View style={styles.subjectBadge}>
                                        <View
                                            style={[
														styles.subjectDot,
														{ backgroundColor: colors.accent }
                                            ]}
												/>
												<Text
													style={[styles.subjectText, { color: colors.accent }]}
                                        >
													{session.subject}
												</Text>
                                        </View>
											<Text style={styles.sessionTime}>
                                                {formatDateLabel(session.startTime)} • {formatTimeLabel(session.startTime)}
                                            </Text>
                                        </View>
										<Text style={styles.sessionChapter}>{session.chapter}</Text>
										<Text style={styles.sessionTeacher}>Teacher: {session.teacher}</Text>
										<Text style={styles.sessionDuration}>{session.duration} mins</Text>
                                    </View>
                                        </TouchableOpacity>
                            );
                        })
                    )}
                </View>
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
		paddingBottom: 100,
		backgroundColor: '#F0F7FF'
    },
    header: {
		marginBottom: 20
	},
	title: {
		fontSize: 28,
		fontWeight: '700',
		color: '#1E3A8A'
    },
    liveBanner: {
		backgroundColor: '#EF4444',
		borderRadius: 20,
        overflow: 'hidden',
        marginBottom: 20,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.2,
		shadowRadius: 12,
		elevation: 6
    },
	liveImageContainer: {
		width: '100%',
		height: 200,
		position: 'relative'
	},
	liveImage: {
		width: '100%',
		height: '100%',
		backgroundColor: '#1E40AF'
	},
	liveImageOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: 'rgba(239, 68, 68, 0.7)'
	},
    liveBadge: {
		flexDirection: 'row',
		alignItems: 'center',
        gap: 8,
		backgroundColor: 'rgba(255,255,255,0.25)',
		alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        marginBottom: 12,
		position: 'absolute',
		top: 16,
		left: 16,
		zIndex: 1
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
		backgroundColor: '#FFFFFF'
    },
    liveBadgeText: {
		color: '#FFFFFF',
		fontWeight: '700',
        fontSize: 12
    },
	liveContent: {
		padding: 20
	},
    liveSubject: {
        fontSize: 18,
		fontWeight: '700',
		color: '#FFFFFF',
        marginBottom: 4
    },
    liveTopic: {
		color: 'rgba(255,255,255,0.9)',
		marginBottom: 6,
		fontSize: 15,
		fontWeight: '600'
    },
    liveTeacher: {
		color: 'rgba(255,255,255,0.85)',
		marginBottom: 16,
		fontSize: 14
    },
    joinButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
        gap: 8,
		backgroundColor: '#111827',
		borderRadius: 12,
		paddingVertical: 14
    },
    joinButtonText: {
		color: '#FFFFFF',
		fontWeight: '700',
		fontSize: 15
    },
	subjectFilters: {
		paddingVertical: 12,
		gap: 10
    },
	filterChip: {
		paddingHorizontal: 18,
		paddingVertical: 10,
		borderRadius: 20,
		backgroundColor: '#FFFFFF',
		borderWidth: 1,
		borderColor: '#DBEAFE',
		marginRight: 8
	},
	filterChipActive: {
		backgroundColor: '#2563EB',
		borderColor: '#2563EB'
    },
	filterChipText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#2563EB'
	},
	filterChipTextActive: {
		color: '#FFFFFF'
    },
    section: {
		marginTop: 8
    },
    sectionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#1E3A8A',
		marginBottom: 16
    },
	sessionCard: {
		flexDirection: 'row',
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		overflow: 'hidden',
		marginBottom: 12,
        borderWidth: 1,
		borderColor: '#E5E7EB',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.12,
		shadowRadius: 12,
		elevation: 4
    },
	sessionImage: {
		width: 120,
		height: '100%',
		backgroundColor: '#1E40AF'
    },
	sessionInfo: {
        flex: 1,
		padding: 14
    },
	sessionHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 6
	},
	subjectBadge: {
		flexDirection: 'row',
		alignItems: 'center'
	},
	subjectDot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		marginRight: 6
	},
	subjectText: {
		fontSize: 11,
		fontWeight: '700',
		textTransform: 'uppercase',
        letterSpacing: 0.5
    },
	sessionTime: {
        fontSize: 12,
		color: '#6B7280'
	},
	sessionChapter: {
		fontSize: 15,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4
	},
	sessionTeacher: {
		fontSize: 13,
		color: '#6B7280',
		marginBottom: 4
	},
	sessionDuration: {
        fontSize: 12,
		color: '#9CA3AF'
    },
    emptyState: {
		alignItems: 'center',
        paddingVertical: 40,
        gap: 12
    },
    emptyStateTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#6B7280',
		marginTop: 12
	},
	emptyStateSubtitle: {
		fontSize: 14,
		color: '#9CA3AF',
		marginTop: 8,
		textAlign: 'center',
		paddingHorizontal: 40
	}
});
