/**
 * AI Menu Screen
 * Shows available AI features (Study Plan, Chatbot, etc.)
 */

import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';

interface AIMenuOption {
	id: string;
	title: string;
	description: string;
	icon: React.ComponentProps<typeof Ionicons>['name'];
	color: string;
	screen: string;
}

const AI_OPTIONS: AIMenuOption[] = [
	{
		id: 'study-plan',
		title: 'AI Study Plan',
		description: 'Generate personalized study schedule based on your exam date and progress',
		icon: 'calendar',
		color: PRIMARY_BLUE,
		screen: 'StudyPlan',
	},
	{
		id: 'chatbot',
		title: 'SSV AI Chatbot',
		description: 'Get instant help with concepts, questions, and study tips',
		icon: 'chatbubbles',
		color: '#10B981',
		screen: 'AIChatbot',
	},
];

export default function AIMenuScreen() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [notificationCount, setNotificationCount] = useState(0);

	useFocusEffect(
		React.useCallback(() => {
			loadNotificationCount();
		}, [])
	);

	const loadNotificationCount = async () => {
		try {
			const { getUnreadCount } = await import('../services/notificationService');
			const count = await getUnreadCount();
			setNotificationCount(count);
		} catch (error) {
			console.error('Error loading notification count:', error);
		}
	};

	const handleOptionPress = (option: AIMenuOption) => {
		(navigation as any).navigate(option.screen);
	};

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
				>
					<Ionicons name="arrow-back" size={24} color={WHITE} />
				</TouchableOpacity>
				<Text style={styles.headerTitle}>AI Assistant</Text>
				<TouchableOpacity
					style={styles.notificationButton}
					onPress={() => {
						(navigation as any).navigate('Course', { screen: 'Notifications' });
					}}
				>
					<Ionicons name="notifications-outline" size={20} color={WHITE} />
					{notificationCount > 0 && (
						<View style={styles.notificationBadge}>
							<Text style={styles.notificationBadgeText}>
								{notificationCount > 99 ? '99+' : notificationCount.toString()}
							</Text>
						</View>
					)}
				</TouchableOpacity>
			</View>

			<ScrollView
				style={styles.scrollView}
				contentContainerStyle={styles.scrollContent}
				showsVerticalScrollIndicator={false}
			>
				{/* Options Grid */}
				<View style={styles.optionsContainer}>
					{AI_OPTIONS.map((option) => (
						<TouchableOpacity
							key={option.id}
							style={styles.optionCard}
							onPress={() => handleOptionPress(option)}
							activeOpacity={0.7}
						>
							<View style={[styles.optionIconContainer, { backgroundColor: `${option.color}15` }]}>
								<Ionicons name={option.icon} size={32} color={option.color} />
							</View>
							<View style={styles.optionContent}>
								<Text style={styles.optionTitle}>{option.title}</Text>
								<Text style={styles.optionDescription}>{option.description}</Text>
							</View>
							<Ionicons name="chevron-forward" size={24} color={TEXT_SECONDARY} />
						</TouchableOpacity>
					))}
				</View>

				{/* Info Section */}
				<View style={styles.infoCard}>
					<Ionicons name="information-circle" size={24} color={PRIMARY_BLUE} />
					<Text style={styles.infoText}>
						AI features are powered by advanced AI to help you study smarter and achieve better results.
					</Text>
				</View>
			</ScrollView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: BG_LIGHT,
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingBottom: 16,
		backgroundColor: PRIMARY_BLUE,
		borderBottomLeftRadius: 24,
		borderBottomRightRadius: 24,
	},
	backButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerTitle: {
		flex: 1,
		fontSize: 18,
		fontWeight: '700',
		color: WHITE,
		textAlign: 'center',
	},
	notificationButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
		position: 'relative',
	},
	notificationBadge: {
		position: 'absolute',
		top: 4,
		right: 4,
		width: 18,
		height: 18,
		borderRadius: 9,
		backgroundColor: '#EF4444',
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 2,
		borderColor: WHITE,
	},
	notificationBadgeText: {
		fontSize: 9,
		fontWeight: '700',
		color: WHITE,
	},
	scrollView: {
		flex: 1,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 40,
	},
	optionsContainer: {
		gap: 16,
		marginBottom: 24,
	},
	optionCard: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 20,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 16,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 3,
	},
	optionIconContainer: {
		width: 64,
		height: 64,
		borderRadius: 32,
		justifyContent: 'center',
		alignItems: 'center',
	},
	optionContent: {
		flex: 1,
	},
	optionTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 6,
	},
	optionDescription: {
		fontSize: 14,
		color: TEXT_SECONDARY,
		lineHeight: 20,
	},
	infoCard: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 20,
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 12,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 3,
	},
	infoText: {
		flex: 1,
		fontSize: 14,
		color: TEXT_SECONDARY,
		lineHeight: 20,
	},
});
