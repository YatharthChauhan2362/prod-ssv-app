import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import * as Linking from 'expo-linking';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

const WHATSAPP_LINK = 'https://chat.whatsapp.com/YOUR_GROUP_LINK';

export default function WhatsAppScreen() {
	const openWhatsApp = useCallback(async () => {
		try {
			const canOpen = await Linking.canOpenURL(WHATSAPP_LINK);
			if (canOpen) {
				await Linking.openURL(WHATSAPP_LINK);
			} else {
				Alert.alert(
					'Error',
					'Could not open WhatsApp. Please check if WhatsApp is installed.',
					[{ text: 'OK' }]
				);
			}
		} catch (error: any) {
			console.error('Error opening WhatsApp:', error);
			Alert.alert(
				'Error',
				'Could not open WhatsApp. Please check if WhatsApp is installed.',
				[{ text: 'OK' }]
			);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			// Open WhatsApp when screen comes into focus
			openWhatsApp();
		}, [openWhatsApp])
	);

	return (
		<View style={styles.container}>
			<ActivityIndicator size="large" color="#25D366" />
			<Text style={styles.text}>Opening WhatsApp...</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#F0F7FF',
	},
	text: {
		marginTop: 16,
		fontSize: 16,
		color: '#6B7280',
	},
});
