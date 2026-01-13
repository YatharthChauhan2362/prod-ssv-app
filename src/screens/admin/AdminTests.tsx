import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';

export default function AdminTests() {
	const [menuVisible, setMenuVisible] = useState(false);
	const [testTitle, setTestTitle] = useState('');
	const [subject, setSubject] = useState('');
	const [duration, setDuration] = useState('');
	const [totalQuestions, setTotalQuestions] = useState('');
	const [topics, setTopics] = useState('');

	const handlePublishTest = () => {
		// TODO: Save to Supabase
		console.log('Publish test:', { testTitle, subject, duration, totalQuestions, topics });
	};

	return (
		<View style={styles.container}>
			<AdminHeader
				title="Manage Tests"
				subtitle="Create and publish tests & mock exams"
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
					<Text style={styles.sectionTitle}>Create test / mock</Text>
					<View style={styles.formCard}>
						<TextInput
							placeholder="Test title"
							style={styles.input}
							value={testTitle}
							onChangeText={setTestTitle}
						/>
						<View style={styles.row}>
							<TextInput
								placeholder="Subject"
								style={[styles.input, styles.rowInput]}
								value={subject}
								onChangeText={setSubject}
							/>
							<TextInput
								placeholder="Duration"
								style={[styles.input, styles.rowInput]}
								value={duration}
								onChangeText={setDuration}
							/>
						</View>
						<TextInput
							placeholder="Total questions"
							style={styles.input}
							keyboardType="numeric"
							value={totalQuestions}
							onChangeText={setTotalQuestions}
						/>
						<TextInput
							placeholder="Topics covered"
							style={styles.input}
							value={topics}
							onChangeText={setTopics}
						/>
						<View style={styles.formFooter}>
							<TouchableOpacity style={styles.outlineButton}>
								<Text style={styles.outlineText}>Add question bank</Text>
							</TouchableOpacity>
							<TouchableOpacity style={styles.primaryButton} onPress={handlePublishTest}>
								<Text style={styles.primaryText}>Publish test</Text>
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
	formCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 16,
		gap: 12,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	input: {
		backgroundColor: '#F3F4F6',
		borderRadius: 12,
		paddingHorizontal: 14,
		paddingVertical: 12,
		fontSize: 14,
		color: '#111827'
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

