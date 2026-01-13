import React from 'react';
import {
	View,
	Text,
	StyleSheet,
	TouchableOpacity,
	Dimensions,
	StatusBar
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const subjectColorsMap: Record<string, { bg: string; accent: string }> = {
	Physics: { bg: '#FEE2E2', accent: '#EF4444' },
	Chemistry: { bg: '#DCFCE7', accent: '#10B981' },
	Mathematics: { bg: '#E0E7FF', accent: '#4F46E5' }
};

export default function CourseDetailScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const params = (route.params as any) || {};
	
	const { chapterName, subject, thumbnailUrl } = params;
	const colors = subjectColorsMap[subject] || {
		bg: '#F3F4F6',
		accent: '#6B7280'
	};

	const handleViewCourse = () => {
		(navigation as any).navigate('Course', {
			screen: 'ConceptSelection',
			params: {
				chapterName,
				subject,
				thumbnailUrl
			}
		});
	};

	return (
		<View style={styles.container}>
			<StatusBar barStyle="light-content" />
			
			{/* Full Screen Thumbnail */}
			<Image
				source={{
					uri: thumbnailUrl || 'https://github.com/YatharthChauhan2362/test/blob/main/Salesforce%20Certified%20Agentforce%20Specialist.png?raw=true'
				}}
				style={styles.thumbnail}
				contentFit="cover"
				cachePolicy="memory-disk"
				transition={200}
			/>
			
			{/* Overlay Gradient */}
			<View style={styles.overlay} />
			
			{/* Back Button */}
			<TouchableOpacity
				style={[styles.backButton, { top: Math.max(insets.top, 20) + 10 }]}
				onPress={() => navigation.goBack()}
			>
				<Ionicons name="arrow-back" size={24} color="#FFFFFF" />
			</TouchableOpacity>
			
			{/* Content Container */}
			<View style={styles.contentContainer}>
				{/* Chapter Name */}
				<Text style={styles.chapterName} numberOfLines={2}>
					{chapterName || 'Chapter Name'}
				</Text>
				
				{/* View Course Button */}
				<TouchableOpacity
					style={[styles.viewCourseButton, { backgroundColor: colors.accent }]}
					onPress={handleViewCourse}
					activeOpacity={0.8}
				>
					<Text style={styles.viewCourseText}>View Course</Text>
					<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
				</TouchableOpacity>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#000000'
	},
	thumbnail: {
		width: SCREEN_WIDTH,
		height: SCREEN_HEIGHT,
		position: 'absolute',
		top: 0,
		left: 0
	},
	overlay: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: 'rgba(0, 0, 0, 0.4)'
	},
	backButton: {
		position: 'absolute',
		left: 20,
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
		justifyContent: 'center',
		alignItems: 'center',
		zIndex: 10
	},
	contentContainer: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		paddingHorizontal: 20,
		paddingBottom: 40,
		paddingTop: 20,
		backgroundColor: 'rgba(0, 0, 0, 0.6)',
		borderTopLeftRadius: 24,
		borderTopRightRadius: 24
	},
	chapterName: {
		fontSize: 28,
		fontWeight: '700',
		color: '#FFFFFF',
		marginBottom: 24,
		lineHeight: 36,
		textShadowColor: 'rgba(0, 0, 0, 0.5)',
		textShadowOffset: { width: 0, height: 2 },
		textShadowRadius: 4
	},
	viewCourseButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		paddingVertical: 16,
		paddingHorizontal: 24,
		borderRadius: 12,
		gap: 8,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 8
	},
	viewCourseText: {
		fontSize: 18,
		fontWeight: '700',
		color: '#FFFFFF',
		letterSpacing: 0.5
	}
});
