import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, Animated, Dimensions, Easing } from 'react-native';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';

type Props = {
	onFinish: () => void;
	onNavigateToOnboarding: () => void;
	onNavigateToHome: () => void;
};

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ onFinish, onNavigateToOnboarding, onNavigateToHome }: Props) {
	const boxScale = useRef(new Animated.Value(0)).current;
	const boxOpacity = useRef(new Animated.Value(0)).current;
	const logoFade = useRef(new Animated.Value(0)).current;
	const logoScale = useRef(new Animated.Value(0.3)).current;
	const textFade = useRef(new Animated.Value(0)).current;
	const bgGradient = useRef(new Animated.Value(0)).current;
	const ripple1 = useRef(new Animated.Value(0)).current;
	const ripple2 = useRef(new Animated.Value(0)).current;
	const ripple3 = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		// Background gradient animation
		Animated.loop(
			Animated.sequence([
				Animated.timing(bgGradient, {
					toValue: 1,
					duration: 3000,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: false,
				}),
				Animated.timing(bgGradient, {
					toValue: 0,
					duration: 3000,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: false,
				}),
			])
		).start();

		// Ripple effects
		const createRipple = (ripple: Animated.Value, delay: number) => {
			return Animated.loop(
				Animated.sequence([
					Animated.delay(delay),
					Animated.parallel([
						Animated.timing(ripple, {
							toValue: 1,
							duration: 2000,
							easing: Easing.out(Easing.ease),
							useNativeDriver: true,
						}),
					]),
					Animated.timing(ripple, {
						toValue: 0,
						duration: 0,
						useNativeDriver: true,
					}),
				])
			);
		};

		createRipple(ripple1, 0).start();
		createRipple(ripple2, 700).start();
		createRipple(ripple3, 1400).start();

		// White box entrance
		Animated.parallel([
			Animated.spring(boxScale, {
				toValue: 1,
				tension: 50,
				friction: 8,
				useNativeDriver: true,
			}),
			Animated.timing(boxOpacity, {
				toValue: 1,
				duration: 400,
				easing: Easing.out(Easing.ease),
				useNativeDriver: true,
			}),
		]).start();

		// Logo animation
		Animated.sequence([
			Animated.delay(200),
			Animated.parallel([
				Animated.timing(logoFade, {
					toValue: 1,
					duration: 600,
					easing: Easing.out(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.spring(logoScale, {
					toValue: 1,
					tension: 40,
					friction: 7,
					useNativeDriver: true,
				}),
			]),
		]).start();

		// Text animation
		Animated.sequence([
			Animated.delay(500),
			Animated.timing(textFade, {
				toValue: 1,
				duration: 600,
				easing: Easing.out(Easing.ease),
				useNativeDriver: true,
			}),
		]).start();

		// Navigate after animation
		const timer = setTimeout(() => {
			onFinish();
		}, 3000);

		return () => clearTimeout(timer);
	}, []);

	const ripple1Scale = ripple1.interpolate({
		inputRange: [0, 1],
		outputRange: [0, 4],
	});

	const ripple1Opacity = ripple1.interpolate({
		inputRange: [0, 0.5, 1],
		outputRange: [0.6, 0.3, 0],
	});

	const ripple2Scale = ripple2.interpolate({
		inputRange: [0, 1],
		outputRange: [0, 4],
	});

	const ripple2Opacity = ripple2.interpolate({
		inputRange: [0, 0.5, 1],
		outputRange: [0.6, 0.3, 0],
	});

	const ripple3Scale = ripple3.interpolate({
		inputRange: [0, 1],
		outputRange: [0, 4],
	});

	const ripple3Opacity = ripple3.interpolate({
		inputRange: [0, 0.5, 1],
		outputRange: [0.6, 0.3, 0],
	});

	const gradientColors = bgGradient.interpolate({
		inputRange: [0, 1],
		outputRange: [0, 1],
	});

	return (
		<View style={styles.container}>
			{/* Animated Gradient Background */}
			<LinearGradient
				colors={['#4E87FF', '#5B9FFF', '#6BB5FF', '#7BC8FF']}
				style={StyleSheet.absoluteFillObject}
				start={{ x: 0, y: 0 }}
				end={{ x: 1, y: 1 }}
			/>

			{/* Ripple Effects */}
			<View style={styles.rippleContainer}>
				<Animated.View
					style={[
						styles.ripple,
						{
							transform: [{ scale: ripple1Scale }],
							opacity: ripple1Opacity,
						},
					]}
				/>
				<Animated.View
					style={[
						styles.ripple,
						{
							transform: [{ scale: ripple2Scale }],
							opacity: ripple2Opacity,
						},
					]}
				/>
				<Animated.View
					style={[
						styles.ripple,
						{
							transform: [{ scale: ripple3Scale }],
							opacity: ripple3Opacity,
						},
					]}
				/>
			</View>

			{/* Main Content */}
			<View style={styles.contentWrapper}>
				{/* White Square Box */}
				<Animated.View
					style={[
						styles.whiteBox,
						{
							opacity: boxOpacity,
							transform: [{ scale: boxScale }],
						},
					]}
				>
					{/* Logo */}
					<Animated.View
						style={[
							styles.logoContainer,
							{
								opacity: logoFade,
								transform: [{ scale: logoScale }],
							},
						]}
					>
						<Image
							source={require('../../assets/ssv.jpg')}
							style={styles.logo}
							resizeMode="cover"
						/>
					</Animated.View>

					{/* Name Text */}
					<Animated.View
						style={[
							styles.textContainer,
							{
								opacity: textFade,
							},
						]}
					>
						<Text style={styles.appName}>Shree Siddhivinayak Classes</Text>
						<Text style={styles.tagline}>Jai Ganesh</Text>
					</Animated.View>
				</Animated.View>
			</View>

			{/* Version Badge */}
			<Animated.View
				style={[
					styles.versionBadge,
					{
						opacity: textFade,
					},
				]}
			>
				<Text style={styles.versionText}>v{Constants.expoConfig?.version || '1.0.0'}</Text>
			</Animated.View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#4E87FF',
		overflow: 'hidden',
	},
	rippleContainer: {
		position: 'absolute',
		width: width,
		height: height,
		justifyContent: 'center',
		alignItems: 'center',
	},
	ripple: {
		position: 'absolute',
		width: 100,
		height: 100,
		borderRadius: 50,
		borderWidth: 2,
		borderColor: 'rgba(255, 255, 255, 0.4)',
	},
	contentWrapper: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 40,
		zIndex: 10,
	},
	whiteBox: {
		width: width * 0.7,
		maxWidth: 300,
		aspectRatio: 1,
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		justifyContent: 'center',
		alignItems: 'center',
		padding: 24,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 25 },
		shadowOpacity: 0.35,
		shadowRadius: 35,
		elevation: 25,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.1)',
	},
	logoContainer: {
		marginBottom: 20,
	},
	logo: {
		width: 90,
		height: 90,
		borderRadius: 45,
	},
	textContainer: {
		alignItems: 'center',
		width: '100%',
	},
	appName: {
		fontSize: 16,
		fontWeight: '700',
		color: '#1E3A8A',
		textAlign: 'center',
		marginBottom: 6,
		letterSpacing: 0.3,
		lineHeight: 22,
	},
	tagline: {
		fontSize: 14,
		fontWeight: '600',
		color: '#4E87FF',
		textAlign: 'center',
		letterSpacing: 0.8,
	},
	versionBadge: {
		position: 'absolute',
		bottom: 50,
		alignSelf: 'center',
		paddingHorizontal: 14,
		paddingVertical: 6,
		backgroundColor: 'rgba(255, 255, 255, 0.25)',
		borderRadius: 14,
		borderWidth: 1,
		borderColor: 'rgba(255, 255, 255, 0.4)',
		backdropFilter: 'blur(10px)',
	},
	versionText: {
		fontSize: 10,
		color: '#FFFFFF',
		fontWeight: '600',
		letterSpacing: 0.5,
	},
});
