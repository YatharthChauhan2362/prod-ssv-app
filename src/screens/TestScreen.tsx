import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const SUBJECT_FILTERS = ["All", "Physics", "Chemistry", "Maths"];
const TEST_TABS = ["Chapter Tests", "Full Syllabus", "Previous Year", "Practice Sets"];

const subjectColors: Record<string, { bg: string; accent: string }> = {
    Physics: { bg: "#FEE2E2", accent: "#EF4444" },
    Chemistry: { bg: "#DCFCE7", accent: "#10B981" },
    Maths: { bg: "#E0E7FF", accent: "#4F46E5" }
};

const scheduledTests = [
    {
        id: "sch1",
        subject: "Physics",
        title: "Motion Dynamics Test",
        date: "Nov 22",
        time: "6:00 PM",
        duration: 60
    },
    {
        id: "sch2",
        subject: "Chemistry",
        title: "Organic Chemistry Mega Quiz",
        date: "Nov 23",
        time: "11:00 AM",
        duration: 45
    }
];

const practiceLibrary = [
    {
        id: "lib1",
        subject: "Physics",
        title: "Gravitation Concept Test",
        chapter: "Newton''s Gravitation",
        questions: 25,
        difficulty: "Medium",
        tag: "Chapter Tests"
    },
    {
        id: "lib2",
        subject: "Chemistry",
        title: "Chemical Bonding Drill",
        chapter: "Chemical Bonding",
        questions: 30,
        difficulty: "Hard",
        tag: "Chapter Tests"
    },
    {
        id: "lib3",
        subject: "Maths",
        title: "Full Maths Mock 03",
        chapter: "Complete Maths",
        questions: 60,
        difficulty: "Mixed",
        tag: "Full Syllabus"
    },
    {
        id: "lib4",
        subject: "Physics",
        title: "JEE PYQ Marathon",
        chapter: "PYQ Set",
        questions: 45,
        difficulty: "Medium",
        tag: "Previous Year"
    }
];

const continueTests = [
    {
        id: "ct1",
        subject: "Maths",
        title: "Trigonometry Booster",
        chapter: "Inverse Trigonometry",
        progress: 68
    }
];

const completedTests = [
    {
        id: "cp1",
        subject: "Physics",
        title: "Kinematics Challenger",
        score: "22/30",
        accuracy: "74%",
        rank: 41
    },
    {
        id: "cp2",
        subject: "Chemistry",
        title: "Thermodynamics Pulse",
        score: "18/25",
        accuracy: "72%",
        rank: 67
    }
];

export default function TestScreen() {
    const [selectedSubject, setSelectedSubject] = useState("All");
    const [selectedTab, setSelectedTab] = useState(TEST_TABS[0]);

    const filteredLibrary = useMemo(() => {
        return practiceLibrary.filter((test) => {
            const matchSubject = selectedSubject === "All" || test.subject === selectedSubject;
            let matchTab = false;
            switch (selectedTab) {
                case "Chapter Tests":
                    matchTab = test.tag === "Chapter Tests";
                    break;
                case "Full Syllabus":
                    matchTab = test.tag === "Full Syllabus";
                    break;
                case "Previous Year":
                    matchTab = test.tag === "Previous Year";
                    break;
                case "Practice Sets":
                    matchTab = true;
                    break;
                default:
                    matchTab = true;
            }
            return matchSubject && matchTab;
        });
    }, [selectedSubject, selectedTab]);

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                <View style={styles.heroCard}>
                    <View>
                        <Text style={styles.heroTitle}>Tests & Practice</Text>
                        <Text style={styles.heroSubtitle}>Practice regularly and track your progress.</Text>
                    </View>
                    <View style={styles.heroStatsRow}>
                        <View style={styles.heroStatBox}>
                            <Text style={styles.heroStatLabel}>Tests completed</Text>
                            <Text style={styles.heroStatValue}>18</Text>
                        </View>
                        <View style={styles.heroStatBox}>
                            <Text style={styles.heroStatLabel}>Avg. score</Text>
                            <Text style={styles.heroStatValue}>76%</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.chipRow}>
                    {SUBJECT_FILTERS.map((subject) => {
                        const active = selectedSubject === subject;
                        return (
                            <TouchableOpacity
                                key={subject}
                                style={[styles.subjectChip, active && styles.subjectChipActive]}
                                onPress={() => setSelectedSubject(subject)}
                            >
                                <Text style={[styles.subjectChipText, active && styles.subjectChipTextActive]}>
                                    {subject}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroller}>
                    <View style={styles.tabRow}>
                        {TEST_TABS.map((tab) => {
                            const active = selectedTab === tab;
                            return (
                                <TouchableOpacity
                                    key={tab}
                                    style={[styles.tabPill, active && styles.tabPillActive]}
                                    onPress={() => setSelectedTab(tab)}
                                >
                                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </ScrollView>

                {scheduledTests.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Scheduled Tests</Text>
                            <Text style={styles.sectionMeta}>{scheduledTests.length} upcoming</Text>
                        </View>
                        {scheduledTests.map((test) => {
                            const colors = subjectColors[test.subject];
                            return (
                                <View key={test.id} style={styles.scheduledCard}>
                                    <View>
                                        <Text style={[styles.scheduledSubject, { color: colors?.accent || "#111" }]}>
                                            {test.subject}
                                        </Text>
                                        <Text style={styles.scheduledTitle}>{test.title}</Text>
                                        <Text style={styles.scheduledMeta}>
                                            🗓 {test.date} • {test.time} | ⏱ {test.duration} mins
                                        </Text>
                                    </View>
                                    <TouchableOpacity style={styles.reminderBtn}>
                                        <Ionicons name="notifications" size={16} color="#4E87FF" />
                                        <Text style={styles.reminderText}>Set Reminder</Text>
                                    </TouchableOpacity>
                                </View>
                            );
                        })}
                    </View>
                )}

                {continueTests.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Continue Practicing</Text>
                        {continueTests.map((test) => (
                            <View key={test.id} style={styles.continueCard}>
                                <View style={styles.continueInfo}>
                                    <Text style={styles.continueLabel}>{test.subject}</Text>
                                    <Text style={styles.continueTitle}>{test.title}</Text>
                                    <Text style={styles.continueMeta}>{test.chapter}</Text>
                                    <View style={styles.progressTrack}>
                                        <View style={[styles.progressFill, { width: `${test.progress}%` }]} />
                                    </View>
                                    <Text style={styles.progressText}>{test.progress}% complete</Text>
                                </View>
                                <TouchableOpacity style={styles.resumeBtn}>
                                    <Text style={styles.resumeText}>Resume</Text>
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>
                )}

                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Practice Library</Text>
                        <Text style={styles.sectionMeta}>{filteredLibrary.length} tests</Text>
                    </View>
                    {filteredLibrary.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="document-text" size={52} color="#D1D5DB" />
                            <Text style={styles.emptyTitle}>No tests available</Text>
                            <Text style={styles.emptySubtitle}>Adjust filters or check back later.</Text>
                        </View>
                    ) : (
                        filteredLibrary.map((test) => {
                            const colors = subjectColors[test.subject];
                            return (
                                <View key={test.id} style={styles.libraryCard}>
                                    <View style={[styles.iconBadge, { backgroundColor: colors?.bg || "#EEF2FF" }]}>
                                        <Text style={[styles.iconBadgeText, { color: colors?.accent || "#4E87FF" }]}>
                                            {test.subject.charAt(0)}
                                        </Text>
                                    </View>
                                    <View style={styles.libraryInfo}>
                                        <Text style={styles.libraryTitle}>{test.title}</Text>
                                        <Text style={styles.libraryMeta}>{test.chapter}</Text>
                                        <Text style={styles.libraryStats}>
                                            {test.questions} questions • {test.difficulty}
                                        </Text>
                                    </View>
                                    <TouchableOpacity style={styles.startBtn}>
                                        <Text style={styles.startBtnText}>Start</Text>
                                    </TouchableOpacity>
                                </View>
                            );
                        })
                    )}
                </View>

                {completedTests.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Completed Tests</Text>
                        {completedTests.map((test) => (
                            <View key={test.id} style={styles.completedCard}>
                                <View>
                                    <Text style={styles.completedTitle}>{test.title}</Text>
                                    <Text style={styles.completedMeta}>
                                        Score {test.score} • Accuracy {test.accuracy} • Rank #{test.rank}
                                    </Text>
                                </View>
                                <TouchableOpacity style={styles.analysisBtn}>
                                    <Text style={styles.analysisText}>View analysis</Text>
                                    <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
                                </TouchableOpacity>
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
        backgroundColor: "#FFFFFF"
    },
    scroll: {
        paddingHorizontal: 20,
        paddingBottom: 120,
        paddingTop: 16
    },
    heroCard: {
        backgroundColor: "#111827",
        borderRadius: 24,
        padding: 20,
        marginTop: 20,
        marginBottom: 20
    },
    heroTitle: {
        fontSize: 22,
        fontWeight: "700",
        color: "#FFFFFF"
    },
    heroSubtitle: {
        color: "rgba(255,255,255,0.8)",
        marginTop: 6
    },
    heroStatsRow: {
        flexDirection: "row",
        gap: 16,
        marginTop: 16
    },
    heroStatBox: {
        flex: 1,
        backgroundColor: "#1F2937",
        borderRadius: 16,
        padding: 14
    },
    heroStatLabel: {
        color: "#9CA3AF",
        fontSize: 12
    },
    heroStatValue: {
        color: "#FBBF24",
        fontSize: 20,
        fontWeight: "700",
        marginTop: 4
    },
    chipRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
        marginBottom: 16
    },
    subjectChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFFFFF"
    },
    subjectChipActive: {
        backgroundColor: "#4E87FF",
        borderColor: "#4E87FF"
    },
    subjectChipText: {
        color: "#6B7280",
        fontWeight: "600"
    },
    subjectChipTextActive: {
        color: "#FFFFFF"
    },
    tabsScroller: {
        marginBottom: 16
    },
    tabRow: {
        flexDirection: "row",
        gap: 10
    },
    tabPill: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: "#F3F4F6"
    },
    tabPillActive: {
        backgroundColor: "#111827"
    },
    tabText: {
        color: "#6B7280",
        fontWeight: "600"
    },
    tabTextActive: {
        color: "#FFFFFF"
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
        color: "#6B7280"
    },
    scheduledCard: {
        backgroundColor: "#F9FAFB",
        borderRadius: 18,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    scheduledSubject: {
        fontWeight: "700",
        textTransform: "uppercase",
        fontSize: 12
    },
    scheduledTitle: {
        fontSize: 16,
        fontWeight: "700",
        marginTop: 4
    },
    scheduledMeta: {
        color: "#4B5563",
        marginTop: 4
    },
    reminderBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#E0ECFF",
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10
    },
    reminderText: {
        color: "#1D4ED8",
        fontWeight: "600"
    },
    continueCard: {
        backgroundColor: "#EEF2FF",
        borderRadius: 18,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12
    },
    continueInfo: {
        flex: 1,
        marginRight: 16
    },
    continueLabel: {
        color: "#6B7280",
        fontSize: 12
    },
    continueTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#111827"
    },
    continueMeta: {
        color: "#4B5563",
        marginVertical: 4
    },
    progressTrack: {
        height: 6,
        backgroundColor: "#D1D5DB",
        borderRadius: 999,
        overflow: "hidden"
    },
    progressFill: {
        height: "100%",
        backgroundColor: "#4E87FF"
    },
    progressText: {
        color: "#4E87FF",
        fontSize: 12,
        marginTop: 4
    },
    resumeBtn: {
        backgroundColor: "#111827",
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingVertical: 10
    },
    resumeText: {
        color: "#FFFFFF",
        fontWeight: "700"
    },
    emptyState: {
        alignItems: "center",
        gap: 8,
        paddingVertical: 40
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: "700"
    },
    emptySubtitle: {
        color: "#6B7280",
        textAlign: "center"
    },
    libraryCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        marginBottom: 12
    },
    iconBadge: {
        width: 48,
        height: 48,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 12
    },
    iconBadgeText: {
        fontSize: 20,
        fontWeight: "700"
    },
    libraryInfo: {
        flex: 1
    },
    libraryTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#111827"
    },
    libraryMeta: {
        color: "#6B7280",
        marginTop: 2
    },
    libraryStats: {
        color: "#4B5563",
        marginTop: 4
    },
    startBtn: {
        backgroundColor: "#4E87FF",
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingVertical: 10
    },
    startBtnText: {
        color: "#FFFFFF",
        fontWeight: "700"
    },
    completedCard: {
        backgroundColor: "#111827",
        borderRadius: 16,
        padding: 16,
        marginBottom: 12
    },
    completedTitle: {
        color: "#FFFFFF",
        fontWeight: "700",
        fontSize: 15
    },
    completedMeta: {
        color: "#9CA3AF",
        marginTop: 4
    },
    analysisBtn: {
        marginTop: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    analysisText: {
        color: "#4E87FF",
        fontWeight: "700"
    }
});
