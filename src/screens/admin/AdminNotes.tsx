import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';

export default function AdminNotes() {
	const [menuVisible, setMenuVisible] = useState(false);
	const [course, setCourse] = useState('');
	const [topic, setTopic] = useState('');

	const handleUpload = () => {
		// TODO: Upload to Supabase Storage
		console.log('Upload notes:', { course, topic });
	};

	return (
		<View style={styles.container}>
			<AdminHeader
				title="Manage Notes"
				subtitle="Upload PDF notes and study materials"
				onMenuPress={() => setMenuVisible(true)}
			/>
			<AdminSideMenu
				visible={menuVisible}
				onClose={() => setMenuVisible(false)}
			/>
			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				showsVerticalScrollIndicator={false}
			>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Upload notes / PDF</Text>
					<View style={styles.uploadCard}>
						<Ionicons name="cloud-upload" size={36} color="#111827" />
						<Text style={styles.uploadTitle}>Drop files here or browse</Text>
						<Text style={styles.uploadSubtitle}>PDF, DOCX up to 40 MB</Text>
						<View style={styles.row}>
							<TextInput
								placeholder="Course"
								style={[styles.input, styles.rowInput, styles.uploadInput]}
								value={course}
								onChangeText={setCourse}
							/>
							<TextInput
								placeholder="Topic"
								style={[styles.input, styles.rowInput, styles.uploadInput]}
								value={topic}
								onChangeText={setTopic}
							/>
						</View>
						<TouchableOpacity style={styles.outlineButton} onPress={handleUpload}>
							<Text style={styles.outlineText}>Upload to Supabase Storage</Text>
						</TouchableOpacity>
					</View>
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
		paddingVertical: 16,
		paddingBottom: 32
	},
	section: {
		marginBottom: 20
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 10
	},
	uploadCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		alignItems: 'center',
		gap: 10,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	uploadTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827'
	},
	uploadSubtitle: {
		color: '#6B7280'
	},
	row: {
		flexDirection: 'row',
		gap: 12,
		width: '100%',
		marginTop: 12
	},
	rowInput: {
		flex: 1
	},
	input: {
		backgroundColor: '#F3F4F6',
		borderRadius: 12,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: '#111827'
	},
	uploadInput: {
		backgroundColor: '#F9FAFB'
	},
	outlineButton: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 12,
		paddingHorizontal: 16,
		paddingVertical: 10,
		marginTop: 12
	},
	outlineText: {
		color: '#111827',
		fontWeight: '600'
	}
});

