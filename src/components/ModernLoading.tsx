import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';

type ModernLoadingProps = {
	size?: 'small' | 'large';
	color?: string;
	style?: any;
};

export default function ModernLoading({ 
	size = 'large', 
	color = '#4E87FF',
	style 
}: ModernLoadingProps) {
	const spinValue = useRef(new Animated.Value(0)).current;
	const sizeValue = size === 'large' ? 24 : 16;
	const strokeWidth = size === 'large' ? 3 : 2;

	useEffect(() => {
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
	}, []);

	const spin = spinValue.interpolate({
		inputRange: [0, 1],
		outputRange: ['0deg', '360deg'],
	});

	return (
		<View style={[styles.container, style]}>
			<Animated.View
				style={[
					styles.spinner,
					{
						width: sizeValue,
						height: sizeValue,
						borderWidth: strokeWidth,
						borderColor: color,
						borderTopColor: 'transparent',
						transform: [{ rotate: spin }],
					},
				]}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		justifyContent: 'center',
		alignItems: 'center',
	},
	spinner: {
		borderRadius: 50,
	},
});
