import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminHeader from '../../components/AdminHeader';
import AdminSideMenu from '../../components/AdminSideMenu';

const orders = [
	{
		id: 'o1',
		studentName: 'Rajesh Kumar',
		email: 'rajesh@example.com',
		orderType: 'Course Enrollment',
		item: 'Physics Complete Course',
		status: 'Pending',
		date: '2024-01-15'
	},
	{
		id: 'o2',
		studentName: 'Priya Sharma',
		email: 'priya@example.com',
		orderType: 'Test Package',
		item: 'Mock Test Series',
		status: 'Completed',
		date: '2024-01-14'
	},
	{
		id: 'o3',
		studentName: 'Amit Singh',
		email: 'amit@example.com',
		orderType: 'Live Session',
		item: 'Chemistry Live Class',
		status: 'Active',
		date: '2024-01-16'
	}
];

const getStatusColor = (status: string) => {
	switch (status) {
		case 'Completed':
			return '#10B981';
		case 'Active':
			return '#4E87FF';
		case 'Pending':
			return '#F59E0B';
		default:
			return '#6B7280';
	}
};

export default function AdminOrders() {
	const [menuVisible, setMenuVisible] = useState(false);

	return (
		<View style={styles.container}>
			<AdminHeader
				title="Orders & Enrollments"
				subtitle="Manage student orders and enrollments"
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

				<View style={styles.statsRow}>
					<View style={styles.statBox}>
						<Text style={styles.statValue}>24</Text>
						<Text style={styles.statLabel}>Total Orders</Text>
					</View>
					<View style={styles.statBox}>
						<Text style={styles.statValue}>18</Text>
						<Text style={styles.statLabel}>Active</Text>
					</View>
					<View style={styles.statBox}>
						<Text style={styles.statValue}>6</Text>
						<Text style={styles.statLabel}>Pending</Text>
					</View>
				</View>

				<View style={styles.section}>
					<Text style={styles.sectionTitle}>Recent Orders</Text>
					{orders.map((order) => (
						<View key={order.id} style={styles.orderCard}>
							<View style={styles.orderHeader}>
								<View>
									<Text style={styles.orderStudentName}>{order.studentName}</Text>
									<Text style={styles.orderEmail}>{order.email}</Text>
								</View>
								<View
									style={[
										styles.statusBadge,
										{ backgroundColor: `${getStatusColor(order.status)}20` }
									]}
								>
									<Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
										{order.status}
									</Text>
								</View>
							</View>
							<View style={styles.orderDetails}>
								<View style={styles.orderRow}>
									<Ionicons name="cube-outline" size={16} color="#6B7280" />
									<Text style={styles.orderDetailText}>{order.orderType}</Text>
								</View>
								<View style={styles.orderRow}>
									<Ionicons name="book-outline" size={16} color="#6B7280" />
									<Text style={styles.orderDetailText}>{order.item}</Text>
								</View>
								<View style={styles.orderRow}>
									<Ionicons name="calendar-outline" size={16} color="#6B7280" />
									<Text style={styles.orderDetailText}>{order.date}</Text>
								</View>
							</View>
							<View style={styles.orderActions}>
								<TouchableOpacity style={styles.actionButton}>
									<Text style={styles.actionText}>View Details</Text>
								</TouchableOpacity>
								{order.status === 'Pending' && (
									<TouchableOpacity style={styles.approveButton}>
										<Text style={styles.approveText}>Approve</Text>
									</TouchableOpacity>
								)}
							</View>
						</View>
					))}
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
	statsRow: {
		flexDirection: 'row',
		gap: 12,
		marginBottom: 20
	},
	statBox: {
		flex: 1,
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 16,
		alignItems: 'center',
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	statValue: {
		fontSize: 24,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4
	},
	statLabel: {
		fontSize: 12,
		color: '#6B7280'
	},
	section: {
		marginBottom: 20
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 12
	},
	orderCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 16,
		marginBottom: 12,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
	},
	orderHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		marginBottom: 12
	},
	orderStudentName: {
		fontSize: 16,
		fontWeight: '600',
		color: '#111827',
		marginBottom: 4
	},
	orderEmail: {
		fontSize: 13,
		color: '#6B7280'
	},
	statusBadge: {
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 12
	},
	statusText: {
		fontSize: 12,
		fontWeight: '600'
	},
	orderDetails: {
		gap: 8,
		marginBottom: 12,
		paddingBottom: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB'
	},
	orderRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8
	},
	orderDetailText: {
		fontSize: 13,
		color: '#6B7280'
	},
	orderActions: {
		flexDirection: 'row',
		gap: 12,
		justifyContent: 'flex-end'
	},
	actionButton: {
		paddingHorizontal: 16,
		paddingVertical: 8
	},
	actionText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#4E87FF'
	},
	approveButton: {
		backgroundColor: '#10B981',
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 8
	},
	approveText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#FFFFFF'
	}
});

