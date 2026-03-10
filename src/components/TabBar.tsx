import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
	View,
	TouchableOpacity,
	Text,
	StyleSheet,
	Platform,
	LayoutChangeEvent,
	Animated
} from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useSubject } from '../context/SubjectContext';

const getSubjectColors = (subject: string) => {
	switch (subject) {
		case 'Physics': return { bg: '#EF4444', text: '#EF4444', circle: '#FFFFFF' };
		case 'Chemistry': return { bg: '#00B4D8', text: '#00B4D8', circle: '#FFFFFF' };
		case 'Mathematics': return { bg: '#8B5CF6', text: '#8B5CF6', circle: '#FFFFFF' };
		default: return { bg: '#4E87FF', text: '#4E87FF', circle: '#FFFFFF' };
	}
};

const ACTIVE_COLOR = '#5B3FFF';
const INACTIVE_COLOR = '#FFFFFF'; // white for inactive icons/text on blue background
const ACTIVE_TEXT = '#4E87FF'; // blue text inside white circle
const BAR_BG = '#4E87FF'; // blue bar background
const OUTSIDE_BG = '#4E87FF';
const CIRCLE_BG = '#FFFFFF'; // white circle for selected tab
const ACTIVE_ICON_COLOR = '#4E87FF'; // blue icon inside white circle

export default function CustomTabBar({
	state,
	descriptors,
	navigation
}: BottomTabBarProps) {
	const { activeSubject } = useSubject();
	const colors = getSubjectColors(activeSubject);

	function getRouteLabel(index: number) {
		const route = state.routes[index]!;
		if (!route) return '';
		const desc = descriptors[route.key];
		const opts = desc?.options ?? {};
		const label =
			opts.tabBarLabel !== undefined
				? opts.tabBarLabel
				: opts.title !== undefined
					? opts.title
					: route.name;
		return typeof label === 'string' ? label : route.name;
	}
	// No longer drawing a notch; using a moving pill highlight instead
	const insets = useSafeAreaInsets();
	const [barWidth, setBarWidth] = useState(0);
	const segmentWidth = useMemo(
		() => (barWidth > 0 ? barWidth / state.routes.length : 0),
		[barWidth, state.routes.length]
	);
	const translateX = useRef(new Animated.Value(0)).current;
	const bubbleScale = useRef(new Animated.Value(1)).current;
	const labelOpacity = useRef(new Animated.Value(0)).current;
	const pillScale = useRef(new Animated.Value(1)).current;

	useEffect(() => {
		if (segmentWidth === 0) return;
		Animated.spring(translateX, {
			toValue: state.index * segmentWidth + segmentWidth / 2,
			useNativeDriver: true,
			bounciness: 10,
			speed: 12
		}).start();

		Animated.spring(bubbleScale, {
			toValue: 1.05,
			useNativeDriver: true,
			bounciness: 8,
			speed: 12
		}).start(() => {
			Animated.spring(bubbleScale, {
				toValue: 1,
				useNativeDriver: true,
				bounciness: 0,
				speed: 20
			}).start();
		});
		pillScale.setValue(0.95);
		Animated.spring(pillScale, {
			toValue: 1,
			useNativeDriver: true,
			bounciness: 8,
			speed: 16
		}).start();
		labelOpacity.setValue(0);
		Animated.timing(labelOpacity, {
			toValue: 1,
			duration: 180,
			useNativeDriver: true
		}).start();
	}, [state.index, segmentWidth, translateX]);

	const onBarLayout = (e: LayoutChangeEvent) => {
		setBarWidth(e.nativeEvent.layout.width);
	};
	return (
		<View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
			<View style={[styles.container, { backgroundColor: colors.bg }]} onLayout={onBarLayout}>
				{segmentWidth > 0 && (
					<Animated.View
						style={[
							styles.pill,
							{
								transform: [
									{ translateX: Animated.subtract(translateX, new Animated.Value(35)) },
									{ scale: pillScale }
								]
							}
						]}
					>
						{(() => {
							const active = state.routes[state.index]!;
							const activeDesc = active ? descriptors[active.key] : undefined;
							const activeIcon =
								activeDesc?.options.tabBarIcon?.({
									focused: true,
									color: colors.text,
									size: 20
								}) ?? null;
							return (
								<View style={[styles.circle, { borderColor: `rgba(${colors.bg === '#EF4444' ? '239, 68, 68' : colors.bg === '#00B4D8' ? '0, 180, 216' : colors.bg === '#8B5CF6' ? '139, 92, 246' : '78, 135, 255'}, 0.1)` }]}>
									<View style={styles.circleContent}>
										<View style={styles.pillIcon}>{activeIcon}</View>
										<Animated.Text style={[styles.pillLabel, { color: colors.text, opacity: labelOpacity }]}>
											{getRouteLabel(state.index)}
										</Animated.Text>
									</View>
								</View>
							);
						})()}
					</Animated.View>
				)}
				{state.routes.map((route, index) => {
					// ... (rest of the map function remains the same until the return)
					const descriptor = descriptors[route.key];
					if (!descriptor) {
						return null;
					}
					const { options } = descriptor;
					const label =
						options.tabBarLabel !== undefined
							? options.tabBarLabel
							: options.title !== undefined
								? options.title
								: route.name;
					const labelText =
						typeof label === 'string' ? label : route.name;
					const isFocused = state.index === index;

					const onPress = () => {
						const event = navigation.emit({
							type: 'tabPress',
							target: route.key,
							canPreventDefault: true
						});

						if (!event.defaultPrevented) {
							// Always navigate to the root of the tab, even if already focused
							if (isFocused) {
								// If already on this tab, navigate to root screen
								if (route.name === 'Course') {
									navigation.navigate(route.name, { screen: 'CourseList' });
								} else if (route.name === 'Notes') {
									navigation.navigate(route.name, { screen: 'NotesList' });
								} else if (route.name === 'AI') {
									navigation.navigate(route.name, { screen: 'AIMenu' });
								} else if (route.name === 'Home') {
									navigation.navigate(route.name, { screen: 'HomeMain' });
								} else {
									// For WhatsApp tab, just navigate to it (it's already the root)
									navigation.navigate(route.name);
								}
							} else {
								// Navigate to the tab root
								if (route.name === 'Course') {
									navigation.navigate(route.name, { screen: 'CourseList' });
								} else if (route.name === 'Notes') {
									navigation.navigate(route.name, { screen: 'NotesList' });
								} else if (route.name === 'AI') {
									navigation.navigate(route.name, { screen: 'AIMenu' });
								} else if (route.name === 'Home') {
									navigation.navigate(route.name, { screen: 'HomeMain' });
								} else {
									navigation.navigate(route.name, route.params);
								}
							}
						}
					};

					const onLongPress = () => {
						navigation.emit({
							type: 'tabLongPress',
							target: route.key
						});
					};

					const icon = options.tabBarIcon?.({
						focused: isFocused,
						color: INACTIVE_COLOR, // white icons for all tabs (inactive state)
						size: 22
					});

					return (
						<TouchableOpacity
							key={route.key}
							accessibilityRole="button"
							accessibilityState={isFocused ? { selected: true } : {}}
							onPress={onPress}
							onLongPress={onLongPress}
							style={styles.tab}
							activeOpacity={0.9}
						>
							<View
								style={[
									styles.inner,
									isFocused ? styles.innerActive : undefined
								]}
							>
								{!isFocused && (
									<View style={styles.iconWrapper}>
										{icon}
									</View>
								)}
								{!isFocused && (
									<Text style={styles.inactiveLabel}>{labelText}</Text>
								)}
							</View>
						</TouchableOpacity>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		paddingHorizontal: 16,
		paddingBottom: Platform.OS === 'ios' ? 24 : 16,
		paddingTop: 8,
		backgroundColor: 'transparent'
	},
	// pill highlight - contains the white circle
	pill: {
		position: 'absolute',
		top: 8,
		left: 0,
		width: 70,
		height: 70,
		borderRadius: 999,
		overflow: 'visible',
		backgroundColor: 'transparent',
		alignItems: 'center',
		justifyContent: 'center'
	},
	circle: {
		width: 70,
		height: 70,
		borderRadius: 35,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: CIRCLE_BG,
		borderWidth: 1,
		borderColor: 'rgba(78, 135, 255, 0.1)',
		shadowColor: '#000',
		shadowOpacity: 0.12,
		shadowOffset: { width: 0, height: 6 },
		shadowRadius: 12,
		elevation: 8
	},
	circleContent: {
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 2
	},
	pillIcon: {
		width: 24,
		height: 24,
		alignItems: 'center',
		justifyContent: 'center'
	},
	pillLabel: {
		color: ACTIVE_TEXT,
		fontSize: 10,
		fontWeight: '600',
		marginTop: 2
	},
	container: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		backgroundColor: BAR_BG,
		borderRadius: 35,
		paddingHorizontal: 12,
		paddingVertical: 16,
		overflow: 'visible',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 8 },
		shadowOpacity: 0.1,
		shadowRadius: 16,
		elevation: 12
	},
	// removed notch/label badge styles
	tab: {
		flex: 1
	},
	inner: {
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 4,
		paddingVertical: 4
	},
	innerActive: {
		backgroundColor: 'transparent'
	},
	iconWrapper: {
		width: 28,
		height: 28,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'transparent'
	},
	inactiveLabel: {
		fontSize: 10,
		color: INACTIVE_COLOR,
		fontWeight: '500',
		marginTop: 2
	}
});


