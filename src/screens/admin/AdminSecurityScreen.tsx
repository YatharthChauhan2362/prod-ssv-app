import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Switch,
	Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ScreenCapture from 'expo-screen-capture';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT_BLUE = '#F0F7FF';

const SECURITY_SETTINGS_KEY = '@admin_security_settings';

interface SecuritySettings {
	screenCaptureEnabled: boolean;
}

export default function AdminSecurityScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [screenCaptureEnabled, setScreenCaptureEnabled] = useState(true);

	useEffect(() => {
		loadSecuritySettings();
	}, []);

	const loadSecuritySettings = async () => {
		try {
			const settings = await AsyncStorage.getItem(SECURITY_SETTINGS_KEY);
			if (settings) {
				const parsed: SecuritySettings = JSON.parse(settings);
				// Handle migration from old format (screenshotEnabled/screenRecordingEnabled)
				if (parsed.screenCaptureEnabled !== undefined) {
					setScreenCaptureEnabled(parsed.screenCaptureEnabled);
				} else {
					// Old format - migrate to new format
					const oldParsed = parsed as any;
					const enabled = oldParsed.screenshotEnabled !== false && oldParsed.screenRecordingEnabled !== false;
					setScreenCaptureEnabled(enabled);
					await saveSecuritySettings({ screenCaptureEnabled: enabled });
				}
				applySecuritySettings(parsed);
			} else {
				// Default: enabled
				const defaultSettings: SecuritySettings = {
					screenCaptureEnabled: true,
				};
				await AsyncStorage.setItem(SECURITY_SETTINGS_KEY, JSON.stringify(defaultSettings));
				applySecuritySettings(defaultSettings);
			}
		} catch (error) {
			console.error('Error loading security settings:', error);
		}
	};

	const applySecuritySettings = async (settings: SecuritySettings) => {
		try {
			// Handle migration from old format
			const enabled = settings.screenCaptureEnabled !== undefined 
				? settings.screenCaptureEnabled 
				: true; // Default to enabled if not set
			
			if (enabled) {
				await ScreenCapture.allowScreenCaptureAsync();
				console.log('✅ Screen capture allowed (screenshots and recording)');
			} else {
				await ScreenCapture.preventScreenCaptureAsync();
				console.log('✅ Screen capture prevented (screenshots and recording)');
			}
		} catch (error) {
			console.error('Error applying security settings:', error);
			// Don't throw - allow the app to continue
		}
	};

	const saveSecuritySettings = async (settings: SecuritySettings) => {
		try {
			await AsyncStorage.setItem(SECURITY_SETTINGS_KEY, JSON.stringify(settings));
			await applySecuritySettings(settings);
		} catch (error) {
			console.error('Error saving security settings:', error);
			Alert.alert('Error', 'Failed to save security settings');
		}
	};

	const handleScreenCaptureToggle = async (value: boolean) => {
		setScreenCaptureEnabled(value);
		const newSettings: SecuritySettings = {
			screenCaptureEnabled: value,
		};
		await saveSecuritySettings(newSettings);
		// Apply immediately to ensure it takes effect
		await applySecuritySettings(newSettings);
		Alert.alert(
			'Screen Capture Setting Updated',
			value
				? 'Screen capture (screenshots and recording) is now allowed'
				: 'Screen capture (screenshots and recording) is now disabled for all users'
		);
	};

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
					activeOpacity={0.7}
				>
					<View style={styles.backButtonContainer}>
						<Ionicons name="arrow-back" size={22} color={WHITE} />
					</View>
				</TouchableOpacity>
				<Text style={styles.headerTitle}>Security Settings</Text>
				<View style={styles.headerSpacer} />
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Info Section */}
				<View style={styles.infoCard}>
					<View style={styles.infoIconContainer}>
						<Ionicons name="shield-checkmark" size={24} color={PRIMARY_BLUE} />
					</View>
				<Text style={styles.infoTitle}>Security Controls</Text>
				<Text style={styles.infoDescription}>
					Manage screen capture permissions (screenshots and screen recording) for all users. These settings apply globally to the app.
				</Text>
			</View>

			{/* Screen Capture Setting */}
			<View style={styles.settingCard}>
				<View style={styles.settingHeader}>
					<View style={styles.settingIconContainer}>
						<Ionicons name="lock-closed-outline" size={24} color={PRIMARY_BLUE} />
					</View>
					<View style={styles.settingTextContainer}>
						<Text style={styles.settingTitle}>Screen Capture</Text>
						<Text style={styles.settingDescription}>
							Allow or prevent users from taking screenshots and recording the screen
						</Text>
					</View>
				</View>
				<Switch
					value={screenCaptureEnabled}
					onValueChange={handleScreenCaptureToggle}
					trackColor={{ false: '#D1D5DB', true: `${PRIMARY_BLUE}80` }}
					thumbColor={screenCaptureEnabled ? PRIMARY_BLUE : '#F3F4F6'}
				/>
			</View>

				{/* Warning Note */}
				<View style={styles.warningCard}>
					<Ionicons name="information-circle-outline" size={20} color="#F59E0B" />
				<Text style={styles.warningText}>
					Note: Changes to this setting will affect all users immediately. Disabling screen capture helps protect content from unauthorized sharing (prevents both screenshots and screen recording).
				</Text>
				</View>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT_BLUE,
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 16,
		backgroundColor: PRIMARY_BLUE,
		borderTopLeftRadius: 0,
		borderTopRightRadius: 0,
		borderBottomLeftRadius: 32,
		borderBottomRightRadius: 32,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6,
	},
	backButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	backButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerTitle: {
		flex: 1,
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
	},
	headerSpacer: {
		width: 44,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 100,
	},
	infoCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		marginBottom: 24,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		alignItems: 'center',
	},
	infoIconContainer: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: `${PRIMARY_BLUE}15`,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 16,
	},
	infoTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 8,
		textAlign: 'center',
	},
	infoDescription: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		textAlign: 'center',
		lineHeight: 20,
	},
	settingCard: {
		backgroundColor: 'rgba(255, 255, 255, 0.85)',
		borderRadius: 20,
		padding: 20,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.15)',
		shadowColor: '#4E87FF',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 8,
		elevation: 3,
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	settingHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		flex: 1,
		marginRight: 16,
	},
	settingIconContainer: {
		width: 48,
		height: 48,
		borderRadius: 12,
		backgroundColor: `${PRIMARY_BLUE}15`,
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 12,
	},
	settingTextContainer: {
		flex: 1,
	},
	settingTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 4,
	},
	settingDescription: {
		fontSize: 13,
		color: TEXT_SECONDARY,
		lineHeight: 18,
	},
	warningCard: {
		flexDirection: 'row',
		backgroundColor: '#FEF3C7',
		borderRadius: 12,
		padding: 16,
		marginTop: 8,
		borderLeftWidth: 4,
		borderLeftColor: '#F59E0B',
	},
	warningText: {
		flex: 1,
		fontSize: 13,
		color: '#92400E',
		marginLeft: 12,
		lineHeight: 18,
	},
});
