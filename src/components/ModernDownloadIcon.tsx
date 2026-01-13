import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type ModernDownloadIconProps = {
	size?: number;
	color?: string;
	onPress?: () => void;
	downloading?: boolean;
	style?: any;
	showText?: boolean;
	text?: string;
};

export default function ModernDownloadIcon({
	size = 24,
	color = '#4E87FF',
	onPress,
	downloading = false,
	style,
	showText = false,
	text = 'Download',
}: ModernDownloadIconProps) {
	const spinValue = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		if (downloading) {
			const spinAnimation = Animated.loop(
				Animated.timing(spinValue, {
					toValue: 1,
					duration: 1000,
					easing: Easing.linear,
					useNativeDriver: true,
				})
			);

			spinAnimation.start();

			return () => {
				spinAnimation.stop();
			};
		} else {
			spinValue.setValue(0);
		}
	}, [downloading]);

	const spin = spinValue.interpolate({
		inputRange: [0, 1],
		outputRange: ['0deg', '360deg'],
	});

	const iconComponent = (
		<View style={[styles.container, style]}>
			{downloading ? (
				<Animated.View
					style={[
						styles.loadingSpinner,
						{
							width: size,
							height: size,
							borderWidth: 2,
							borderColor: color,
							borderTopColor: 'transparent',
							transform: [{ rotate: spin }],
						},
					]}
				/>
			) : (
				<Ionicons name="arrow-down-circle-outline" size={size} color={color} />
			)}
		</View>
	);

	if (onPress) {
		return (
			<TouchableOpacity
				onPress={onPress}
				activeOpacity={0.7}
				style={styles.touchable}
				disabled={downloading}
			>
				{iconComponent}
				{showText && text && (
					<Text style={[styles.text, { color }]}>
						{text}
					</Text>
				)}
			</TouchableOpacity>
		);
	}

	return iconComponent;
}

const styles = StyleSheet.create({
	container: {
		justifyContent: 'center',
		alignItems: 'center',
	},
	touchable: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	loadingSpinner: {
		borderRadius: 50,
	},
	text: {
		fontSize: 14,
		fontWeight: '600',
		marginLeft: 4,
	},
});
