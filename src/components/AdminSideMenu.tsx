import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Animated, Easing, Image, Dimensions, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const menuWidth = Math.min(width * 0.8, 320);
const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

const menuItems: Array<{ name: string; icon: string; route: string }> = [
	{ name: 'Home', icon: 'home-outline', route: 'AdminHome' },
	{ name: 'Generate Code', icon: 'key-outline', route: 'AdminDashboard' },
	{ name: 'Courses', icon: 'book-outline', route: 'AdminCourses' },
	{ name: 'Chapters', icon: 'layers-outline', route: 'AdminChapters' },
	{ name: 'Videos', icon: 'videocam-outline', route: 'AdminVideos' },
	{ name: 'PDF', icon: 'document-text-outline', route: 'AdminPDF' },
	{ name: 'Security', icon: 'shield-outline', route: 'AdminSecurity' },
	{ name: 'Admin Guide', icon: 'book-outline', route: 'AdminGuide' },
];

type Props = {
	visible: boolean;
	onClose: () => void;
	onLogout?: () => void;
};

export default function AdminSideMenu({ visible, onClose, onLogout }: Props) {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const currentRoute = route.name || 'Dashboard';
	const [activeMenuItem, setActiveMenuItem] = useState<string | null>(null);

	// Track modal visibility for animation
	const [modalVisible, setModalVisible] = useState(visible);

	// Animation values
	const slideAnim = useRef(new Animated.Value(-menuWidth)).current;
	const backdropOpacity = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		if (visible) {
			// Show modal first, then animate
			setModalVisible(true);

			// Reset animation values
			slideAnim.setValue(-menuWidth);
			backdropOpacity.setValue(0);

			// Slide in animation with spring
			Animated.parallel([
				Animated.spring(slideAnim, {
					toValue: 0,
					useNativeDriver: true,
					tension: 65,
					friction: 11,
				}),
				Animated.timing(backdropOpacity, {
					toValue: 1,
					duration: 300,
					useNativeDriver: true,
				}),
			]).start();
		} else if (modalVisible) {
			// Slide out animation with spring
			Animated.parallel([
				Animated.spring(slideAnim, {
					toValue: -menuWidth,
					useNativeDriver: true,
					tension: 65,
					friction: 11,
				}),
				Animated.timing(backdropOpacity, {
					toValue: 0,
					duration: 300,
					useNativeDriver: true,
				}),
			]).start(() => {
				// Hide modal after animation completes
				setModalVisible(false);
			});
		}
	}, [visible, modalVisible, slideAnim, backdropOpacity]);

	const handleLogout = async () => {
		onClose();
		try {
			// Clear storage
			await AsyncStorage.removeItem('@auth_session');
			await AsyncStorage.removeItem('@auth_user');
			await AsyncStorage.removeItem('@remember_me');

			// Call the logout callback from App.tsx
			// The callback will handle updating app state and navigation
			if (onLogout) {
				onLogout();
			} else {
				// Fallback: reset navigation if callback not provided
				(navigation as any).reset({
					index: 0,
					routes: [{ name: 'Auth' }],
				});
			}
		} catch (error) {
			console.error('Logout error:', error);
			// Still try to call callback or reset navigation
			if (onLogout) {
				onLogout();
			} else {
				(navigation as any).reset({
					index: 0,
					routes: [{ name: 'Auth' }],
				});
			}
		}
	};

	const handleNavigate = (route: string) => {
		navigation.navigate(route as never);
		onClose();
	};

	return (
		<Modal
			visible={modalVisible}
			transparent
			animationType="none"
			onRequestClose={onClose}
		>
			<View style={styles.overlay}>
				<Animated.View
					style={[
						styles.backdrop,
						{
							opacity: backdropOpacity,
						},
					]}
					pointerEvents={visible ? 'auto' : 'none'}
				>
					<TouchableOpacity
						style={StyleSheet.absoluteFill}
						activeOpacity={1}
						onPress={onClose}
						delayPressIn={0}
					/>
				</Animated.View>
				<Animated.View
					style={[
						styles.drawer,
						{
							transform: [{ translateX: slideAnim }],
							top: 0,
							paddingTop: insets.top + 20,
							paddingBottom: insets.bottom + 20,
						},
					]}
					pointerEvents="auto"
				>
					<View style={styles.menuContent}>
						<ScrollView style={styles.sideMenuScroll} showsVerticalScrollIndicator={false}>
							{/* SSV Branding Section */}
							<View style={styles.menuBrandingSection}>
								<View style={styles.menuBrandingRow}>
									<Image
										source={require('../../assets/ssv.jpg')}
										style={styles.menuBrandingLogo}
										resizeMode="cover"
									/>
									<View style={styles.menuBrandingTextContainer}>
										<Text style={styles.menuBrandingName}>Shree Siddhivinayak Classes</Text>
										<Text style={styles.menuBrandingTagline}>Admin Panel</Text>
									</View>
								</View>
							</View>

							{/* Menu Items */}
							<View style={styles.menuItemsSection}>
								{menuItems.map((item) => {
									const isActive = activeMenuItem === item.route || currentRoute === item.route;
									return (
										<TouchableOpacity
											key={item.route}
											style={[
												styles.sideMenuItem,
												isActive && styles.sideMenuItemActive,
											]}
											onPress={() => {
												setActiveMenuItem(null);
												handleNavigate(item.route);
											}}
											activeOpacity={0.7}
											delayPressIn={0}
											delayPressOut={0}
											hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
										>
											<Text style={[
												styles.sideMenuItemText,
												isActive && styles.sideMenuItemTextActive,
											]}>
												{item.name}
											</Text>
											<Ionicons
												name="chevron-forward"
												size={20}
												color={isActive ? PRIMARY_BLUE : TEXT_SECONDARY}
											/>
										</TouchableOpacity>
									);
								})}
							</View>
						</ScrollView>

						{/* Logout - Fixed at bottom */}
						<View style={styles.logoutContainer}>
							<TouchableOpacity
								style={[
									styles.sideMenuLogout,
									activeMenuItem === 'logout' && styles.sideMenuLogoutActive,
								]}
								onPress={() => {
									setActiveMenuItem(null);
									handleLogout();
								}}
								activeOpacity={0.7}
								delayPressIn={0}
								delayPressOut={0}
								hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
							>
								<Text style={styles.sideMenuLogoutText}>Logout</Text>
							</TouchableOpacity>
						</View>
					</View>
				</Animated.View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	overlay: {
		flex: 1,
		flexDirection: 'row'
	},
	backdrop: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: 'rgba(0, 0, 0, 0.5)'
	},
	drawer: {
		position: 'absolute',
		left: 0,
		width: menuWidth,
		height: '100%',
		backgroundColor: BG_LIGHT_BLUE,
		zIndex: 1000,
		shadowColor: '#000',
		shadowOffset: { width: 2, height: 0 },
		shadowOpacity: 0.25,
		shadowRadius: 10,
		elevation: 10,
		borderTopRightRadius: 32,
		borderBottomRightRadius: 32,
	},
	menuContent: {
		flex: 1,
		flexDirection: 'column',
	},
	sideMenuScroll: {
		flex: 1,
	},
	logoutContainer: {
		paddingTop: 8,
		paddingBottom: 20,
	},
	menuBrandingSection: {
		padding: 20,
		paddingBottom: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	menuBrandingRow: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	menuBrandingLogo: {
		width: 60,
		height: 60,
		borderRadius: 30,
		borderWidth: 2,
		borderColor: PRIMARY_BLUE,
		marginRight: 12,
	},
	menuBrandingTextContainer: {
		flex: 1,
	},
	menuBrandingName: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		textAlign: 'left',
		marginBottom: 4,
	},
	menuBrandingTagline: {
		fontSize: 11,
		color: TEXT_SECONDARY,
		textAlign: 'left',
		fontWeight: '500',
	},
	menuItemsSection: {
		paddingVertical: 8,
	},
	sideMenuItem: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		paddingHorizontal: 20,
		borderRadius: 12,
		marginHorizontal: 12,
		marginVertical: 4,
	},
	sideMenuItemActive: {
		backgroundColor: `${PRIMARY_BLUE}15`,
	},
	sideMenuItemText: {
		flex: 1,
		fontSize: 16,
		fontWeight: '600',
		color: TEXT_PRIMARY,
	},
	sideMenuItemTextActive: {
		color: PRIMARY_BLUE,
	},
	sideMenuLogout: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 16,
		paddingHorizontal: 20,
		marginTop: 8,
		marginBottom: 20,
		borderRadius: 12,
		marginHorizontal: 12,
	},
	sideMenuLogoutActive: {
		backgroundColor: '#FEE2E2',
	},
	sideMenuLogoutText: {
		flex: 1,
		fontSize: 16,
		fontWeight: '600',
		color: '#EF4444',
	},
});