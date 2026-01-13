import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AdminHeader from "../../components/AdminHeader";
import AdminSideMenu from "../../components/AdminSideMenu";
import { supabase } from "../../lib/supabase";

type Video = {
    id: string;
    course: string;
    chapter: string;
    title: string;
    youtube_link: string;
    status: string;
    uploaded_at: string;
};

const VIDEO_LIBRARY: Video[] = [
    {
        id: "vid-1",
        course: "Physics Complete",
        chapter: "Motion in 1D",
        title: "Live problem solving",
        youtube_link: "https://youtube.com/watch?v=...",
        status: "Published",
        uploaded_at: "Nov 20, 18:10"
    },
    {
        id: "vid-2",
        course: "Chemistry Crash",
        chapter: "Organic Basics",
        title: "Reaction mechanism",
        youtube_link: "https://youtube.com/watch?v=...",
        status: "Draft",
        uploaded_at: "Nov 19, 09:05"
    }
];

export default function AdminVideos() {
    const [menuVisible, setMenuVisible] = useState(false);
    const [videos, setVideos] = useState<Video[]>(VIDEO_LIBRARY);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [courseName, setCourseName] = useState("");
    const [chapter, setChapter] = useState("");
    const [videoTitle, setVideoTitle] = useState("");
    const [youtubeLink, setYoutubeLink] = useState("");
    const [duration, setDuration] = useState("");
    const [order, setOrder] = useState("");

    const fetchVideos = useCallback(async () => {
        try {
            setLoading(true);
            // TODO: Replace with actual Supabase query
            // const { data, error } = await supabase.from("course_videos").select("*").order("uploaded_at", { ascending: false });
            // if (error) throw error;
            // setVideos(data || []);
        } catch (err: any) {
            console.error("Error fetching videos:", err);
            Alert.alert("Error", err?.message || "Failed to load videos");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchVideos();
    }, [fetchVideos]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchVideos();
    }, [fetchVideos]);

    const handleAddVideo = async () => {
        if (!courseName.trim() || !chapter.trim() || !videoTitle.trim() || !youtubeLink.trim()) {
            Alert.alert("Validation", "Course, Chapter, Title and YouTube link are required");
            return;
        }

        try {
            // TODO: Save to Supabase
            // const { error } = await supabase.from("course_videos").insert({...});
            Alert.alert("Success", "Video added successfully");
            setCourseName("");
            setChapter("");
            setVideoTitle("");
            setYoutubeLink("");
            setDuration("");
            setOrder("");
            fetchVideos();
        } catch (err: any) {
            console.error("Error adding video:", err);
            Alert.alert("Error", err?.message || "Failed to add video");
        }
    };

    const handleCheckLink = (link: string) => {
        Alert.alert("Link Check", `Validating: ${link}\n\nThis will verify the YouTube link is accessible.`);
    };

    const handleToggleStatus = async (videoId: string, currentStatus: string) => {
        try {
            // TODO: Update in Supabase
            // const { error } = await supabase.from("course_videos").update({ status: currentStatus === "Published" ? "Draft" : "Published" }).eq("id", videoId);
            Alert.alert("Success", "Video status updated");
            fetchVideos();
        } catch (err: any) {
            console.error("Error updating status:", err);
            Alert.alert("Error", "Failed to update status");
        }
    };

    return (
        <View style={styles.container}>
            <AdminHeader title="Videos Management" subtitle="Add YouTube unlisted links → instantly visible in app" onMenuPress={() => setMenuVisible(true)} />
            <AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Video Library ({videos.length})</Text>
                        <Text style={styles.sectionMeta}>All uploaded videos</Text>
                    </View>
                    {loading ? (
                        <View style={styles.loadingState}>
                            <ActivityIndicator size="large" color="#4E87FF" />
                            <Text style={styles.loadingText}>Loading videos...</Text>
                        </View>
                    ) : videos.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="videocam-outline" size={64} color="#9CA3AF" />
                            <Text style={styles.emptyTitle}>No videos yet</Text>
                            <Text style={styles.emptyMeta}>Add your first video below</Text>
                        </View>
                    ) : (
                        <View style={styles.table}>
                            <View style={styles.tableHeader}>
                                <Text style={[styles.tableHeaderText, styles.colCourse]}>Course</Text>
                                <Text style={[styles.tableHeaderText, styles.colChapter]}>Chapter</Text>
                                <Text style={[styles.tableHeaderText, styles.colTitle]}>Video Title</Text>
                                <Text style={[styles.tableHeaderText, styles.colStatus]}>Status</Text>
                                <Text style={[styles.tableHeaderText, styles.colTime]}>Uploaded</Text>
                                <Text style={[styles.tableHeaderText, styles.colActions]}>Actions</Text>
                            </View>
                            {videos.map((video) => (
                                <View key={video.id} style={styles.tableRow}>
                                    <Text style={[styles.tableCellText, styles.colCourse]}>{video.course}</Text>
                                    <Text style={[styles.tableCellText, styles.colChapter]}>{video.chapter}</Text>
                                    <Text style={[styles.tableCellText, styles.colTitle]}>{video.title}</Text>
                                    <View style={[styles.colStatus, styles.statusBadge, video.status === "Published" ? styles.statusPublished : styles.statusDraft]}>
                                        <Text style={[styles.statusText, video.status === "Published" ? styles.statusTextPublished : styles.statusTextDraft]}>{video.status}</Text>
                                    </View>
                                    <Text style={[styles.tableCellText, styles.colTime]}>{video.uploaded_at}</Text>
                                    <View style={[styles.colActions, styles.actionGroup]}>
                                        <TouchableOpacity style={styles.actionButton} onPress={() => handleCheckLink(video.youtube_link)}>
                                            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.actionButton} onPress={() => handleToggleStatus(video.id, video.status)}>
                                            <Ionicons name={video.status === "Published" ? "eye-off" : "eye"} size={16} color="#4E87FF" />
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.actionButton}>
                                            <Ionicons name="pencil" size={16} color="#F59E0B" />
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.actionButton}>
                                            <Ionicons name="trash" size={16} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Add New Video</Text>
                    <View style={styles.formCard}>
                        <TextInput placeholder="Course name *" style={styles.input} value={courseName} onChangeText={setCourseName} />
                        <TextInput placeholder="Chapter / Module *" style={styles.input} value={chapter} onChangeText={setChapter} />
                        <TextInput placeholder="Video title *" style={styles.input} value={videoTitle} onChangeText={setVideoTitle} />
                        <TextInput placeholder="YouTube unlisted link *" style={styles.input} value={youtubeLink} onChangeText={setYoutubeLink} />
                        <View style={styles.row}>
                            <TextInput placeholder="Duration (e.g. 18 min)" style={[styles.input, styles.rowInput]} value={duration} onChangeText={setDuration} />
                            <TextInput placeholder="Order #" style={[styles.input, styles.rowInput]} value={order} onChangeText={setOrder} keyboardType="numeric" />
                        </View>
                        <View style={styles.formFooter}>
                            <TouchableOpacity style={styles.outlineButton} onPress={() => handleCheckLink(youtubeLink)}>
                                <Ionicons name="checkmark-circle" size={18} color="#111827" />
                                <Text style={styles.outlineText}>Check Link Health</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.primaryButton} onPress={handleAddVideo}>
                                <Text style={styles.primaryText}>Add Video</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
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
    section: {
        marginBottom: 24
    },
    sectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#111827"
    },
    sectionMeta: {
        color: "#6B7280",
        fontSize: 13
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
        paddingVertical: 40,
        gap: 8,
        backgroundColor: "rgba(255, 255, 255, 0.85)",
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "rgba(78, 135, 255, 0.15)",
        shadowColor: "#4E87FF",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#111827"
    },
    emptyMeta: {
        color: "#6B7280"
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
        paddingVertical: 12,
        paddingHorizontal: 14
    },
    tableHeaderText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#6B7280"
    },
    tableRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: "#F3F4F6"
    },
    tableCellText: {
        color: "#111827",
        fontSize: 13
    },
    colCourse: {
        flex: 1.2
    },
    colChapter: {
        flex: 1
    },
    colTitle: {
        flex: 1.3
    },
    colStatus: {
        flex: 0.9
    },
    colTime: {
        flex: 0.9
    },
    colActions: {
        flex: 1.2
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        alignSelf: "flex-start"
    },
    statusPublished: {
        backgroundColor: "#D1FAE5"
    },
    statusDraft: {
        backgroundColor: "#FDE68A"
    },
    statusText: {
        fontSize: 12,
        fontWeight: "700"
    },
    statusTextPublished: {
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
    formCard: {
        backgroundColor: "rgba(255, 255, 255, 0.85)",
        borderRadius: 20,
        padding: 16,
        gap: 12,
        borderWidth: 1,
        borderColor: "rgba(78, 135, 255, 0.15)",
        shadowColor: "#4E87FF",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    input: {
        backgroundColor: "#F3F4F6",
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: "#111827"
    },
    row: {
        flexDirection: "row",
        gap: 12
    },
    rowInput: {
        flex: 1
    },
    formFooter: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 4
    },
    outlineButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderWidth: 1,
        borderColor: "#D1D5DB",
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10
    },
    outlineText: {
        color: "#111827",
        fontWeight: "600"
    },
    primaryButton: {
        backgroundColor: "#4E87FF",
        borderRadius: 12,
        paddingHorizontal: 18,
        paddingVertical: 12
    },
    primaryText: {
        color: "#FFFFFF",
        fontWeight: "700"
    }
});
