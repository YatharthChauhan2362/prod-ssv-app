import React, { useState, useEffect, useCallback } from "react";
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    RefreshControl
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideMenu from "../../components/AdminSideMenu";
import { supabase } from "../../lib/supabase";

type Course = {
    id: string;
    title: string;
    subject: string;
    level: string;
    description: string | null;
    thumbnail_url: string | null;
    is_published: boolean;
    free_for_institute?: boolean;
    price?: number | null;
    created_at: string;
    updated_at: string;
};

export default function AdminCourses() {
    const [menuVisible, setMenuVisible] = useState(false);
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchCourses = useCallback(async () => {
        try {
            const { data, error } = await supabase.from("courses").select("*").order("created_at", { ascending: false });
            if (error) throw error;
            setCourses(data || []);
        } catch (err: any) {
            console.error("Error fetching courses:", err);
            Alert.alert("Error", err?.message || "Failed to load courses");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);


    useEffect(() => {
        fetchCourses();
    }, [fetchCourses]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchCourses();
    }, [fetchCourses]);

    // Course statistics state
    const [courseStatsMap, setCourseStatsMap] = useState<Record<string, { videos: number; tests: number }>>({});

    const fetchCourseStats = useCallback(async () => {
        if (courses.length === 0) return;

        const stats: Record<string, { videos: number; tests: number }> = {};

        for (const course of courses) {
            try {
                // Get chapters for this course
                const { data: chapters } = await supabase
                    .from("chapters")
                    .select("id")
                    .eq("course_id", course.id);

                if (chapters && chapters.length > 0) {
                    const chapterIds = chapters.map((ch) => ch.id);

                    // Count topics with videos
                    const { count: videoCount } = await supabase
                        .from("topics")
                        .select("id", { count: "exact", head: true })
                        .in("chapter_id", chapterIds)
                        .not("youtube_link", "is", null);

                    stats[course.id] = {
                        videos: videoCount || 0,
                        tests: 0 // Tests in separate table
                    };
                } else {
                    stats[course.id] = { videos: 0, tests: 0 };
                }
            } catch (err) {
                console.error(`Error fetching stats for course ${course.id}:`, err);
                stats[course.id] = { videos: 0, tests: 0 };
            }
        }

        setCourseStatsMap(stats);
    }, [courses]);

    useEffect(() => {
        if (courses.length > 0 && !loading) {
            fetchCourseStats();
        }
    }, [courses, loading, fetchCourseStats]);

    return (
        <View style={styles.container}>
            <AdminHeader title="Courses Management" subtitle="Create courses, chapters & topics" onMenuPress={() => setMenuVisible(true)} />
            <AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                <View style={styles.headerRow}>
                    <Text style={styles.sectionTitle}>Courses ({courses.length})</Text>
                </View>

                {loading ? (
                    <View style={styles.loadingState}>
                        <ActivityIndicator size="large" color="#4E87FF" />
                        <Text style={styles.loadingText}>Loading courses...</Text>
                    </View>
                ) : courses.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="library-outline" size={64} color="#9CA3AF" />
                        <Text style={styles.emptyTitle}>No courses yet</Text>
                        <Text style={styles.emptyMeta}>Add courses manually from the database</Text>
                    </View>
                ) : (
                    <View style={styles.table}>
                        <View style={styles.tableHeader}>
                            <Text style={[styles.tableHeaderText, styles.colImage]}>Image</Text>
                            <Text style={[styles.tableHeaderText, styles.colTitle]}>Course Title</Text>
                            <Text style={[styles.tableHeaderText, styles.colSubject]}>Subject</Text>
                            <Text style={[styles.tableHeaderText, styles.colSmall]}>Videos</Text>
                            <Text style={[styles.tableHeaderText, styles.colStatus]}>Status</Text>
                        </View>
                        {courses.map((course) => {
                            const stats = courseStatsMap[course.id] || { videos: 0, tests: 0 };
                            return (
                                <View key={course.id} style={styles.tableRow}>
                                    <View style={styles.colImage}>
                                        {course.thumbnail_url ? (
                                            <Image 
                                                source={{ uri: course.thumbnail_url }} 
                                                style={styles.courseImage}
                                                contentFit="cover"
                                                cachePolicy="memory-disk"
                                                transition={200}
                                            />
                                        ) : (
                                            <View style={styles.courseImagePlaceholder}>
                                                <Ionicons name="image-outline" size={20} color="#9CA3AF" />
                                            </View>
                                        )}
                                    </View>
                                    <View style={[styles.colTitle, styles.courseTitleCell]}>
                                        <Text style={styles.courseTitle}>{course.title}</Text>
                                        <Text style={styles.courseSub}>{course.level}</Text>
                                    </View>
                                    <Text style={[styles.tableCellText, styles.colSubject]}>{course.subject}</Text>
                                    <Text style={[styles.tableCellText, styles.colSmall]}>{stats.videos}</Text>
                                    <View style={[styles.colStatus, styles.statusBadge, course.is_published ? styles.statusActive : styles.statusDraft]}>
                                        <Text style={[styles.statusText, course.is_published ? styles.statusTextActive : styles.statusTextDraft]}>
                                            {course.is_published ? "Published" : "Draft"}
                                        </Text>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F0F7FF"
    },
    scrollContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        paddingBottom: 32
    },
    headerRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: "#111827"
    },
    addButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: "#4E87FF",
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10
    },
    addButtonDisabled: {
        opacity: 0.6
    },
    addButtonText: {
        color: "#FFFFFF",
        fontWeight: "700"
    },
    loadingState: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 48,
        gap: 12
    },
    loadingText: {
        color: "#6B7280"
    },
    emptyState: {
        alignItems: "center",
        paddingVertical: 60,
        gap: 12
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#111827"
    },
    emptyMeta: {
        color: "#6B7280"
    },
    emptyButton: {
        marginTop: 8,
        backgroundColor: "#4E87FF",
        borderRadius: 12,
        paddingHorizontal: 20,
        paddingVertical: 12
    },
    emptyButtonText: {
        color: "#FFFFFF",
        fontWeight: "700"
    },
    table: {
        backgroundColor: "rgba(255, 255, 255, 0.85)",
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "rgba(78, 135, 255, 0.15)",
        shadowColor: "#4E87FF",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
        overflow: "hidden"
    },
    tableHeader: {
        flexDirection: "row",
        backgroundColor: "#F3F4F6",
        paddingVertical: 14,
        paddingHorizontal: 12
    },
    tableHeaderText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#6B7280"
    },
    tableRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: "#F3F4F6"
    },
    colImage: {
        width: 50,
        alignItems: "center"
    },
    colTitle: {
        flex: 1.8
    },
    colSubject: {
        flex: 1
    },
    colSmall: {
        flex: 0.7,
        alignItems: "center"
    },
    colStatus: {
        flex: 0.9
    },
    colActions: {
        flex: 1.2
    },
    courseImage: {
        width: 44,
        height: 44,
        borderRadius: 8
    },
    courseImagePlaceholder: {
        width: 44,
        height: 44,
        borderRadius: 8,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
        justifyContent: "center"
    },
    courseTitleCell: {
        paddingRight: 8
    },
    courseTitle: {
        fontWeight: "600",
        color: "#111827"
    },
    courseSub: {
        color: "#6B7280",
        fontSize: 12,
        marginTop: 2
    },
    tableCellText: {
        color: "#111827",
        fontSize: 13
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        alignSelf: "flex-start"
    },
    statusActive: {
        backgroundColor: "#D1FAE5"
    },
    statusDraft: {
        backgroundColor: "#FDE68A"
    },
    statusText: {
        fontSize: 12,
        fontWeight: "700"
    },
    statusTextActive: {
        color: "#047857"
    },
    statusTextDraft: {
        color: "#92400E"
    },
    actionGroup: {
        flexDirection: "row",
        gap: 8
    },
    actionButton: {
        padding: 6
    },
    modalContainer: {
        flex: 1,
        backgroundColor: "#FFFFFF"
    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB"
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: "#111827"
    },
    modalScroll: {
        paddingHorizontal: 20,
        paddingVertical: 20,
        paddingBottom: 40
    },
    modalSection: {
        marginBottom: 24
    },
    modalSectionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 12
    },
    input: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
        fontSize: 15,
        color: "#111827",
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        minHeight: 48
    },
    textArea: {
        minHeight: 90,
        textAlignVertical: "top"
    },
    row: {
        flexDirection: "row",
        gap: 12
    },
    dropdownContainer: {
        marginBottom: 12
    },
    dropdownLabel: {
        fontSize: 14,
        fontWeight: "600",
        color: "#111827",
        marginBottom: 8
    },
    dropdownRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8
    },
    dropdownOption: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFFFFF"
    },
    dropdownOptionActive: {
        backgroundColor: "#111827",
        borderColor: "#111827"
    },
    dropdownOptionText: {
        color: "#6B7280",
        fontWeight: "600"
    },
    dropdownOptionTextActive: {
        color: "#FFFFFF"
    },
    toggleRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12
    },
    toggleLabel: {
        flex: 1
    },
    toggleText: {
        fontWeight: "600",
        color: "#111827"
    },
    toggleSubtext: {
        color: "#6B7280",
        fontSize: 12,
        marginTop: 2
    },
    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12
    },
    addChapterButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#EFF6FF",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 8
    },
    addChapterText: {
        color: "#4E87FF",
        fontWeight: "600"
    },
    chapterCard: {
        backgroundColor: "#F9FAFB",
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB"
    },
    chapterHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginBottom: 12
    },
    chapterInput: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 14,
        color: "#111827",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        minHeight: 44
    },
    addTopicButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        alignSelf: "flex-start",
        backgroundColor: "#EEF2FF",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginBottom: 12
    },
    addTopicText: {
        color: "#4E87FF",
        fontWeight: "600",
        fontSize: 13
    },
    topicCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: "#E5E7EB"
    },
    topicInput: {
        backgroundColor: "#FFFFFF",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 14,
        color: "#111827",
        marginBottom: 8,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        minHeight: 44
    },
    topicFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },
    modalFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 12,
        marginTop: 20,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: "#E5E7EB"
    },
    cancelButton: {
        flex: 1,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center"
    },
    cancelText: {
        color: "#111827",
        fontWeight: "600"
    },
    saveButton: {
        flex: 1,
        backgroundColor: "#4E87FF",
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center"
    },
    saveText: {
        color: "#FFFFFF",
        fontWeight: "700"
    }
});
