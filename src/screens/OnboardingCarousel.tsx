import React, { useState, useRef } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TouchableOpacity,
	Dimensions,
	Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Props = {
	onSkip: () => void;
	onGetStarted: () => void;
};

const { width } = Dimensions.get('window');

const SLIDES = [
	{
		id: 1,
		title: 'Quality Education at Your Fingertips',
		subtitle: 'Access complete courses in Chemistry, Physics & Maths',
		icon: 'school',
		color: '#4E87FF',
	},
	{
		id: 2,
		title: 'Learn Anywhere, Anytime',
		subtitle: 'Watch videos, read notes, join live classes',
		icon: 'time',
		color: '#10B981',
	},
	{
		id: 3,
		title: 'Track Your Progress',
		subtitle: 'Monitor your learning journey chapter by chapter',
		icon: 'stats-chart',
		color: '#F59E0B',
	},
];

export default function OnboardingCarousel({ onSkip, onGetStarted }: Props) {
	const [currentIndex, setCurrentIndex] = useState(0);
	const scrollViewRef = useRef<ScrollView>(null);

	const handleScroll = (event: any) => {
		const offsetX = event.nativeEvent.contentOffset.x;
		const index = Math.round(offsetX / width);
		setCurrentIndex(index);
	};

	const handleNext = () => {
		if (currentIndex < SLIDES.length - 1) {
			const nextIndex = currentIndex + 1;
			scrollViewRef.current?.scrollTo({
				x: nextIndex * width,
				animated: true,
			});
			setCurrentIndex(nextIndex);
		} else {
			onGetStarted();
		}
	};

	const handlePrevious = () => {
		if (currentIndex > 0) {
			const prevIndex = currentIndex - 1;
			scrollViewRef.current?.scrollTo({
				x: prevIndex * width,
				animated: true,
			});
			setCurrentIndex(prevIndex);
		}
	};

	const goToSlide = (index: number) => {
		scrollViewRef.current?.scrollTo({
			x: index * width,
			animated: true,
		});
		setCurrentIndex(index);
	};

	return (
		<View style={styles.container}>
			{/* Skip Button */}
			<TouchableOpacity style={styles.skipButton} onPress={onSkip}>
				<Text style={styles.skipText}>Skip</Text>
			</TouchableOpacity>

			{/* Carousel */}
			<ScrollView
				ref={scrollViewRef}
				horizontal
				pagingEnabled
				showsHorizontalScrollIndicator={false}
				onScroll={handleScroll}
				scrollEventThrottle={16}
				style={styles.scrollView}
			>
				{SLIDES.map((slide) => (
					<View key={slide.id} style={[styles.slide, { width }]}>
						<View style={[styles.iconContainer, { backgroundColor: `${slide.color}15` }]}>
							<Ionicons name={slide.icon as any} size={80} color={slide.color} />
						</View>
						<Text style={styles.slideTitle}>{slide.title}</Text>
						<Text style={styles.slideSubtitle}>{slide.subtitle}</Text>
					</View>
				))}
			</ScrollView>

			{/* Dot Indicators */}
			<View style={styles.dotsContainer}>
				{SLIDES.map((_, index) => (
					<TouchableOpacity
						key={index}
						style={[styles.dot, currentIndex === index && styles.dotActive]}
						onPress={() => goToSlide(index)}
					/>
				))}
			</View>

			{/* Navigation Buttons */}
			<View style={styles.navigationContainer}>
				{currentIndex > 0 && (
					<TouchableOpacity style={styles.navButton} onPress={handlePrevious}>
						<Ionicons name="chevron-back" size={24} color="#4E87FF" />
						<Text style={styles.navButtonText}>Previous</Text>
					</TouchableOpacity>
				)}
				<TouchableOpacity
					style={[styles.nextButton, currentIndex === 0 && styles.nextButtonFull]}
					onPress={handleNext}
				>
					<Text style={styles.nextButtonText}>
						{currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
					</Text>
					{currentIndex < SLIDES.length - 1 && (
						<Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
					)}
				</TouchableOpacity>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#FFFFFF',
	},
	skipButton: {
		position: 'absolute',
		top: 50,
		right: 24,
		zIndex: 10,
		padding: 8,
	},
	skipText: {
		color: '#6B7280',
		fontSize: 16,
		fontWeight: '600',
	},
	scrollView: {
		flex: 1,
	},
	slide: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 40,
	},
	iconContainer: {
		width: 160,
		height: 160,
		borderRadius: 80,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 32,
	},
	slideTitle: {
		fontSize: 24,
		fontWeight: '700',
		color: '#111827',
		textAlign: 'center',
		marginBottom: 16,
	},
	slideSubtitle: {
		fontSize: 16,
		color: '#6B7280',
		textAlign: 'center',
		lineHeight: 24,
	},
	dotsContainer: {
		flexDirection: 'row',
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 32,
		gap: 8,
	},
	dot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		backgroundColor: '#D1D5DB',
	},
	dotActive: {
		width: 24,
		backgroundColor: '#4E87FF',
	},
	navigationContainer: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		paddingHorizontal: 24,
		paddingBottom: 40,
		gap: 12,
	},
	navButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
		paddingVertical: 12,
		paddingHorizontal: 16,
	},
	navButtonText: {
		color: '#4E87FF',
		fontSize: 16,
		fontWeight: '600',
	},
	nextButton: {
		flex: 1,
		backgroundColor: '#4E87FF',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		paddingVertical: 14,
		borderRadius: 12,
	},
	nextButtonFull: {
		flex: 0,
		paddingHorizontal: 32,
	},
	nextButtonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '700',
	},
});


