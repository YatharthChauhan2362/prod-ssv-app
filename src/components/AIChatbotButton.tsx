/**
 * Floating AI Chatbot Button
 * Positioned above WhatsApp icon on the right side
 */

import React, { useState, useRef, useEffect } from 'react';
import {
	View,
	TouchableOpacity,
	StyleSheet,
	Animated,
	Platform,
	Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Tab bar dimensions
const TAB_BAR_HEIGHT = 70; // Height of the tab bar circle
const TAB_BAR_PADDING = 16; // Horizontal padding of tab bar
const TAB_COUNT = 4; // Number of tabs (Home, Course, Notes, WhatsApp)

export default function AIChatbotButton() {
	const navigation = useNavigation();
	const insets = useSafeAreaInsets();
	const [isVisible, setIsVisible] = useState(true);
	const scaleAnim = useRef(new Animated.Value(1)).current;
	const pulseAnim = useRef(new Animated.Value(1)).current;

	// Hide button when on AIChatbot screen
	useEffect(() => {
		const checkRoute = () => {
			try {
				const state = navigation.getState();
				if (!state) {
					setIsVisible(true);
					return;
				}

			// Navigate through the navigation state to find current screen
			let currentRoute: any = state.routes[state.index || 0];
			
			// Check if we're in AI stack
			if (currentRoute?.name === 'AI' && currentRoute?.state) {
				const aiState = currentRoute.state;
				const aiIndex = aiState.index || 0;
				const aiRoute = aiState.routes?.[aiIndex];
				
				if (aiRoute?.name === 'AIChatbot' || aiRoute?.name === 'AIMenu' || aiRoute?.name === 'StudyPlan') {
					setIsVisible(false);
					return;
				}
			}
			
			setIsVisible(true);
			} catch (error) {
				// If error, show button
				setIsVisible(true);
			}
		};

		// Check on mount and navigation changes
		checkRoute();
		
		const unsubscribe = navigation.addListener('state', checkRoute);
		return unsubscribe;
	}, [navigation]);

	// Pulse animation
	useEffect(() => {
		const pulseAnimation = Animated.loop(
			Animated.sequence([
				Animated.timing(pulseAnim, {
					toValue: 1.1,
					duration: 1000,
					useNativeDriver: true,
				}),
				Animated.timing(pulseAnim, {
					toValue: 1,
					duration: 1000,
					useNativeDriver: true,
				}),
			])
		);
		pulseAnimation.start();

		return () => pulseAnimation.stop();
	}, []);

	const handlePress = () => {
		// Scale animation on press
		Animated.sequence([
			Animated.timing(scaleAnim, {
				toValue: 0.9,
				duration: 100,
				useNativeDriver: true,
			}),
			Animated.timing(scaleAnim, {
				toValue: 1,
				duration: 100,
				useNativeDriver: true,
			}),
		]).start();

		// Navigate to chatbot screen
		(navigation as any).navigate('AI', {
			screen: 'AIChatbot',
		});
	};

	if (!isVisible) return null;

	// Position in right bottom corner, not exactly above WhatsApp
	// Tab bar wrapper paddingBottom: 24 (iOS) or 16 (Android) + safe area
	// Tab bar circle height: 70px
	const tabBarBottomPadding = Platform.OS === 'ios' ? 24 : 16;
	const bottomPosition = insets.bottom + tabBarBottomPadding + TAB_BAR_HEIGHT + 16; // 16px spacing above tab bar
	const rightPosition = 20; // Fixed right margin from screen edge

	return (
		<TouchableOpacity
			style={[
				styles.container,
				{
					bottom: bottomPosition,
					right: rightPosition,
				},
			]}
			onPress={handlePress}
			activeOpacity={0.8}
		>
			<Animated.View
				style={[
					styles.button,
					{
						transform: [
							{ scale: pulseAnim },
						],
					},
				]}
			>
				<Ionicons name="sparkles" size={24} color={WHITE} />
			</Animated.View>
		</TouchableOpacity>
	);
}

const styles = StyleSheet.create({
	container: {
		position: 'absolute',
		zIndex: 1000,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 8,
	},
	button: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
		borderWidth: 3,
		borderColor: WHITE,
	},
});
