import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DrawerContentScrollView, DrawerContentComponentProps } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const menuItems = [
	{ name: 'Dashboard', icon: 'grid-outline', route: 'Dashboard' },
	{ name: 'Courses', icon: 'library-outline', route: 'Courses' },
	{ name: 'Videos', icon: 'film-outline', route: 'Videos' },
	{ name: 'Notes', icon: 'document-outline', route: 'Notes' },
	{ name: 'Tests', icon: 'clipboard-outline', route: 'Tests' },
	{ name: 'Live', icon: 'radio-outline', route: 'Live' },
	{ name: 'Orders', icon: 'cart-outline', route: 'Orders' }
];

export default function AdminDrawer(props: DrawerContentComponentProps) {
	const navigation = useNavigation();
	const state = props.state;
	// Get the nested tab navigator state to find the active tab
	const adminTabsState = state.routes.find((r) => r.name === 'AdminTabs')?.state;
	const currentRoute = adminTabsState?.routes[adminTabsState.index || 0]?.name || 'Dashboard';

	const handleLogout = async () => {
		// Clear hardcoded auth from AsyncStorage
		await AsyncStorage.removeItem('@auth_session');
		await AsyncStorage.removeItem('@auth_user');
		await AsyncStorage.removeItem('@remember_me');
		// Navigation will be handled by App.tsx auth state change
		(navigation as any).reset({
			index: 0,
			routes: [{ name: 'Auth' }],
		});
	};

	return (
		<View style={styles.container}>
			<DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
				<View style={styles.header}>
					<View style={styles.logoContainer}>
						<Ionicons name="school" size={32} color="#4E87FF" />
					</View>
					<Text style={styles.headerTitle}>Admin Panel</Text>
					<Text style={styles.headerSubtitle}>Shree Siddhivinayak Classes</Text>
				</View>

				<View style={styles.menuSection}>
					{menuItems.map((item) => {
						const isActive = currentRoute === item.route;
						return (
							<TouchableOpacity
								key={item.route}
								style={[styles.menuItem, isActive && styles.menuItemActive]}
								onPress={() => {
									// Navigate to the tab route within the tab navigator
									props.navigation.navigate('AdminTabs', {
										screen: item.route
									});
									props.navigation.closeDrawer();
								}}
							>
								<View style={[styles.menuIcon, isActive && styles.menuIconActive]}>
									<Ionicons
										name={item.icon as any}
										size={22}
										color={isActive ? '#4E87FF' : '#6B7280'}
									/>
								</View>
								<Text style={[styles.menuText, isActive && styles.menuTextActive]}>
									{item.name}
								</Text>
								{isActive && <View style={styles.activeIndicator} />}
							</TouchableOpacity>
						);
					})}
				</View>
			</DrawerContentScrollView>

			<View style={styles.footer}>
				<TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
					<Ionicons name="log-out-outline" size={22} color="#EF4444" />
					<Text style={styles.logoutText}>Logout</Text>
				</TouchableOpacity>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF'
	},
	scrollContent: {
		flexGrow: 1
	},
	header: {
		paddingHorizontal: 20,
		paddingTop: 60,
		paddingBottom: 24,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB'
	},
	logoContainer: {
		width: 64,
		height: 64,
		borderRadius: 16,
		backgroundColor: '#EEF2FF',
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: 12
	},
	headerTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
		marginBottom: 4
	},
	headerSubtitle: {
		fontSize: 13,
		color: '#6B7280'
	},
	menuSection: {
		paddingTop: 8
	},
	menuItem: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingVertical: 14,
		marginHorizontal: 12,
		marginVertical: 2,
		borderRadius: 12,
		position: 'relative'
	},
	menuItemActive: {
		backgroundColor: '#EEF2FF'
	},
	menuIcon: {
		width: 40,
		alignItems: 'center'	
	},
	menuIconActive: {},
	menuText: {
		fontSize: 16,
		fontWeight: '500',
		color: '#6B7280',
		marginLeft: 8
	},
	menuTextActive: {
		color: '#4E87FF',
		fontWeight: '600'
	},
	activeIndicator: {
		position: 'absolute',
		left: 0,
		top: 0,
		bottom: 0,
		width: 4,
		backgroundColor: '#4E87FF',
		borderTopRightRadius: 4,
		borderBottomRightRadius: 4
	},
	footer: {
		paddingHorizontal: 20,
		paddingVertical: 16,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB'
	},
	logoutButton: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
		gap: 12
	},
	logoutText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#EF4444'
	}
});

