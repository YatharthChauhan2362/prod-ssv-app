import React from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TextInput,
	TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const stats = [
	{ id: 'courses', label: 'Courses', value: '12', delta: '+2 new', icon: 'library' },
	{ id: 'videos', label: 'Videos', value: '168', delta: '+14 this week', icon: 'film' },
	{ id: 'notes', label: 'Notes', value: '54', delta: '8 pending', icon: 'document' },
	{ id: 'tests', label: 'Tests', value: '26', delta: '3 scheduled', icon: 'clipboard' }
];

const drafts = [
	{
		id: 'd1',
		title: 'Kinematics Refresher',
		subject: 'Physics',
		type: 'Course draft',
		progress: 68
	},
	{
		id: 'd2',
		title: 'Organic Mechanisms #3',
		subject: 'Chemistry',
		type: 'Video checklist',
		progress: 45
	}
];

const approvals = [
	{ id: 'a1', label: 'Upload Thermodynamics notes.pdf', status: 'Awaiting review' },
	{ id: 'a2', label: 'Publish Calculus Test #9', status: 'Ready to go' }
];

export default function AdminScreen() {
	return (
		<View style={styles.container}>
			<ScrollView
				contentContainerStyle={styles.scrollContainer}
				showsVerticalScrollIndicator={false}
			>
				<View style={styles.header}>
					<View>
						<Text style={styles.title}>Admin Control Center</Text>
						<Text style={styles.subtitle}>Create courses, upload assets & schedule live sessions</Text>
					</View>
					<TouchableOpacity style={styles.publishButton}>
						<Ionicons name="add-circle" size={18} color="#FFFFFF" />
						<Text style={styles.publishText}>Quick Publish</Text>
					</TouchableOpacity>
				</View>

				<View style={styles.statsGrid}>
					{stats.map((item) => (
						<View key={item.id} style={styles.statCard}>
							<View style={styles.statIcon}>
								<Ionicons name={item.icon as any} size={20} color="#4E87FF" />
							</View>
							<Text style={styles.statLabel}>{item.label}</Text>
							<Text style={styles.statValue}>{item.value}</Text>
							<Text style={styles.statDelta}>{item.delta}</Text>
						</View>
					))}
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Create a new course</Text>
					<View style={styles.formCard}>
						<TextInput placeholder="Course title" style={styles.input} />
						<View style={styles.row}>
							<TextInput placeholder="Subject" style={[styles.input, styles.rowInput]} />
							<TextInput placeholder="Level (e.g. Class 11)" style={[styles.input, styles.rowInput]} />
						</View>
						<TextInput
							placeholder="Description"
							style={[styles.input, styles.textArea]}
							multiline
						/>
						<TextInput placeholder="Thumbnail URL" style={styles.input} />
						<View style={styles.formFooter}>
							<TouchableOpacity style={styles.outlineButton}>
								<Text style={styles.outlineText}>Save draft</Text>
							</TouchableOpacity>
							<TouchableOpacity style={styles.primaryButton}>
								<Text style={styles.primaryText}>Create course</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Add lesson video</Text>
					<View style={styles.formCard}>
						<TextInput placeholder="Course name" style={styles.input} />
						<TextInput placeholder="Chapter / Module" style={styles.input} />
						<TextInput placeholder="YouTube link (unlisted)" style={styles.input} />
						<View style={styles.row}>
							<TextInput placeholder="Duration (e.g. 18 min)" style={[styles.input, styles.rowInput]} />
							<TextInput placeholder="Order #" style={[styles.input, styles.rowInput]} />
						</View>
						<View style={styles.formFooter}>
							<TouchableOpacity style={styles.primaryButton}>
								<Text style={styles.primaryText}>Attach video</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Upload notes / PDF</Text>
					<View style={styles.uploadCard}>
						<Ionicons name="cloud-upload" size={36} color="#111827" />
						<Text style={styles.uploadTitle}>Drop files here or browse</Text>
						<Text style={styles.uploadSubtitle}>PDF, DOCX up to 40 MB</Text>
						<View style={styles.row}>
							<TextInput placeholder="Course" style={[styles.input, styles.rowInput, styles.uploadInput]} />
							<TextInput placeholder="Topic" style={[styles.input, styles.rowInput, styles.uploadInput]} />
						</View>
						<TouchableOpacity style={styles.outlineButton}>
							<Text style={styles.outlineText}>Upload to Supabase Storage</Text>
						</TouchableOpacity>
					</View>
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Schedule live session</Text>
					<View style={styles.formCard}>
						<TextInput placeholder="Session title" style={styles.input} />
						<TextInput placeholder="Subject / Course" style={styles.input} />
						<View style={styles.row}>
							<TextInput placeholder="Date" style={[styles.input, styles.rowInput]} />
							<TextInput placeholder="Starts at" style={[styles.input, styles.rowInput]} />
						</View>
						<TextInput placeholder="Meeting link (Zoom / Meet)" style={styles.input} />
						<View style={styles.formFooter}>
							<TouchableOpacity style={styles.outlineButton}>
								<Text style={styles.outlineText}>Notify students</Text>
							</TouchableOpacity>
							<TouchableOpacity style={styles.primaryButton}>
								<Text style={styles.primaryText}>Save schedule</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>

				 <View style={styles.section}>
					<Text style={styles.sectionTitle}>Create test / mock</Text>
					<View style={styles.formCard}>
						<TextInput placeholder="Test title" style={styles.input} />
						<View style={styles.row}>
							<TextInput placeholder="Subject" style={[styles.input, styles.rowInput]} />
							<TextInput placeholder="Duration" style={[styles.input, styles.rowInput]} />
						</View>
						<TextInput placeholder="Total questions" style={styles.input} keyboardType="numeric" />
						<TextInput placeholder="Topics covered" style={styles.input} />
						<View style={styles.formFooter}>
							<TouchableOpacity style={styles.outlineButton}>
								<Text style={styles.outlineText}>Add question bank</Text>
							</TouchableOpacity>
							<TouchableOpacity style={styles.primaryButton}>
								<Text style={styles.primaryText}>Publish test</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Drafts & approvals</Text>
					<View style={styles.draftsList}>
						{drafts.map((draft) => (
							<View key={draft.id} style={styles.draftCard}>
								<View style={{ flex: 1 }}>
									<Text style={styles.draftTitle}>{draft.title}</Text>
									<Text style={styles.draftMeta}>
										{draft.subject} • {draft.type}
									</Text>
									<View style={styles.progressTrack}>
										<View style={[styles.progressFill, { width: `${draft.progress}%` }]} />
									</View>
									<Text style={styles.draftProgress}>{draft.progress}% complete</Text>
								</View>
								<TouchableOpacity style={styles.outlineButton}>
									<Text style={styles.outlineText}>Continue</Text>
								</TouchableOpacity>
							</View>
						))}
					</View>
					<View style={styles.approvalList}>
						{approvals.map((item) => (
							<View key={item.id} style={styles.approvalRow}>
								<View>
									<Text style={styles.approvalLabel}>{item.label}</Text>
									<Text style={styles.approvalStatus}>{item.status}</Text>
								</View>
								<TouchableOpacity style={styles.primaryPill}>
									<Text style={styles.primaryText}>Review</Text>
								</TouchableOpacity>
							</View>
						))}
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F5F6FA'
	},
	scrollContainer: {
		paddingHorizontal: 20,
		paddingVertical: 16,
		paddingBottom: 32
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 16
	},
	title: {
		fontSize: 22,
		fontWeight: '700',
		color: '#111827'
	},
	subtitle: {
		color: '#6B7280',
		marginTop: 4,
		maxWidth: 260
	},
	publishButton: {
		backgroundColor: '#4E87FF',
		paddingHorizontal: 16,
		paddingVertical: 10,
		borderRadius: 12,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6
	},
	publishText: {
		color: '#FFFFFF',
		fontWeight: '700'
	},
	statsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: 12,
		marginBottom: 20
	},
	statCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		padding: 16,
		width: '48%',
		elevation: 2,
		shadowColor: '#000',
		shadowOpacity: 0.05,
		shadowRadius: 6,
		shadowOffset: { width: 0, height: 3 }
	},
	statIcon: {
		width: 36,
		height: 36,
		borderRadius: 12,
		backgroundColor: '#EEF2FF',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 10
	},
	statLabel: {
		color: '#6B7280',
		fontSize: 12
	},
	statValue: {
		fontSize: 22,
		fontWeight: '700',
		color: '#111827'
	},
	statDelta: {
		marginTop: 4,
		fontSize: 12,
		color: '#10B981'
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
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		padding: 16,
		gap: 12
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
	textArea: {
		minHeight: 90,
		textAlignVertical: 'top'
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
	},
	uploadCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		padding: 20,
		alignItems: 'center',
		gap: 10,
		borderWidth: 1,
		borderColor: '#E5E7EB'
	},
	uploadTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827'
	},
	uploadSubtitle: {
		color: '#6B7280'
	},
	uploadInput: {
		backgroundColor: '#F9FAFB'
	},
	draftsList: {
		gap: 12
	},
	draftCard: {
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		padding: 16,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 16
	},
	draftTitle: {
		fontWeight: '600',
		fontSize: 15,
		color: '#111827'
	},
	draftMeta: {
		color: '#6B7280',
		fontSize: 12,
		marginBottom: 8
	},
	progressTrack: {
		height: 6,
		borderRadius: 999,
		backgroundColor: '#E5E7EB',
		marginBottom: 4
	},
	progressFill: {
		height: '100%',
		backgroundColor: '#4E87FF',
		borderRadius: 999
	},
	draftProgress: {
		fontSize: 12,
		color: '#4E87FF',
		fontWeight: '600'
	},
	approvalList: {
		marginTop: 12,
		gap: 12
	},
	approvalRow: {
		backgroundColor: '#FFFFFF',
		borderRadius: 16,
		padding: 14,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between'
	},
	approvalLabel: {
		fontWeight: '600',
		color: '#111827'
	},
	approvalStatus: {
		color: '#6B7280',
		fontSize: 12,
		marginTop: 2
	},
	primaryPill: {
		backgroundColor: '#4E87FF',
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 999
	}
});

