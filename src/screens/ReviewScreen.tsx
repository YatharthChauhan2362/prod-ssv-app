import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	ScrollView,
	TextInput,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRIMARY_ORANGE = '#F97316';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#FFF7ED';

interface UserProfile {
	studentId?: string;
	name?: string;
	email?: string;
}

export default function ReviewScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const [userProfile, setUserProfile] = useState<UserProfile>({});
	const [rating, setRating] = useState<number>(0);
	const [reviewText, setReviewText] = useState('');
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		loadUserProfile();
	}, []);

	const loadUserProfile = async () => {
		try {
			// Try to get from @auth_user first (more reliable)
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setUserProfile({
					studentId: user.studentId || '',
					name: user.name || 'Student',
					email: user.email || '',
				});
			} else {
				// Fallback to @user_profile
				const profileData = await AsyncStorage.getItem('@user_profile');
				if (profileData) {
					const profile = JSON.parse(profileData);
					setUserProfile(profile);
				}
			}
		} catch (error) {
			console.error('Error loading user profile:', error);
		}
	};


	const handleSubmit = async () => {
		if (rating === 0) {
			Alert.alert('Validation Error', 'Please select a rating (1-5 stars)');
			return;
		}

		if (!reviewText.trim()) {
			Alert.alert('Validation Error', 'Please write your review');
			return;
		}

		setLoading(true);
		try {
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setLoading(false);
				return;
			}

			const requestBody = {
				action: 'submitReview',
				studentId: userProfile.studentId || '',
				studentName: userProfile.name || 'Anonymous',
				rating: rating,
				reviewText: reviewText.trim(),
			};

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(requestBody),
			});

			const data = await response.json();
			if (data.success) {
				Alert.alert('Success', 'Your review has been submitted successfully!', [
					{
						text: 'OK',
						onPress: () => {
							// Reset form
							setRating(0);
							setReviewText('');
							// Navigate back
							navigation.goBack();
						},
					},
				]);
			} else {
				Alert.alert('Error', data.error || 'Failed to submit review');
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to submit review: ' + error.message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
		>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
					<Ionicons name="arrow-back" size={24} color={TEXT_PRIMARY} />
				</TouchableOpacity>
				<Text style={styles.title}>Submit Review</Text>
				<View style={{ width: 40 }} />
			</View>

			<ScrollView
				contentContainerStyle={styles.scrollContent}
				keyboardShouldPersistTaps="handled"
			>
				{/* Student Name (Auto-filled from profile) */}
				<View style={styles.formCard}>
					<Text style={styles.label}>Student Name</Text>
					<View style={styles.nameDisplayContainer}>
						<Text style={styles.nameDisplayText}>
							{userProfile.name || 'Loading...'}
						</Text>
						<Ionicons name="person-outline" size={20} color={TEXT_SECONDARY} />
					</View>
					<Text style={styles.hintText}>This name will be shown with your review</Text>
				</View>

				{/* Rating */}
				<View style={styles.formCard}>
					<Text style={styles.label}>Rating *</Text>
					<View style={styles.ratingContainer}>
						{[1, 2, 3, 4, 5].map((star) => (
							<TouchableOpacity
								key={star}
								onPress={() => setRating(star)}
								style={styles.starButton}
							>
								<Ionicons
									name={star <= rating ? 'star' : 'star-outline'}
									size={40}
									color={star <= rating ? '#FBBF24' : '#D1D5DB'}
								/>
							</TouchableOpacity>
						))}
					</View>
					{rating > 0 && (
						<Text style={styles.ratingText}>{rating} out of 5 stars</Text>
					)}
				</View>

				{/* Review Text */}
				<View style={styles.formCard}>
					<Text style={styles.label}>Your Review *</Text>
					<TextInput
						style={styles.textInput}
						placeholder="Write your review here..."
						value={reviewText}
						onChangeText={setReviewText}
						multiline
						numberOfLines={6}
						textAlignVertical="top"
						placeholderTextColor={TEXT_SECONDARY}
					/>
				</View>

				{/* Submit Button */}
				<TouchableOpacity
					style={[styles.submitButton, loading && styles.submitButtonDisabled]}
					onPress={handleSubmit}
					disabled={loading}
				>
					{loading ? (
						<ActivityIndicator color={WHITE} />
					) : (
						<>
							<Ionicons name="checkmark-circle-outline" size={20} color={WHITE} />
							<Text style={styles.submitButtonText}>Submit Review</Text>
						</>
					)}
				</TouchableOpacity>
			</ScrollView>
		</KeyboardAvoidingView>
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
		backgroundColor: WHITE,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	backButton: {
		padding: 4,
	},
	title: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
	},
	scrollContent: {
		padding: 20,
		paddingBottom: 40,
	},
	formCard: {
		backgroundColor: WHITE,
		borderRadius: 16,
		padding: 20,
		marginBottom: 16,
		borderWidth: 1,
		borderColor: '#E5E7EB',
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: TEXT_PRIMARY,
		marginBottom: 12,
	},
	ratingContainer: {
		flexDirection: 'row',
		justifyContent: 'center',
		gap: 8,
		marginBottom: 8,
	},
	starButton: {
		padding: 4,
	},
	ratingText: {
		textAlign: 'center',
		fontSize: 14,
		color: TEXT_SECONDARY,
		fontWeight: '500',
	},
	textInput: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		fontSize: 16,
		color: TEXT_PRIMARY,
		backgroundColor: BG_LIGHT,
		minHeight: 120,
	},
	submitButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		backgroundColor: PRIMARY_ORANGE,
		borderRadius: 12,
		padding: 16,
		marginTop: 8,
	},
	submitButtonDisabled: {
		opacity: 0.5,
	},
	submitButtonText: {
		fontSize: 16,
		fontWeight: '600',
		color: WHITE,
	},
	emptyText: {
		textAlign: 'center',
		color: TEXT_SECONDARY,
		padding: 12,
	},
	nameDisplayContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		backgroundColor: BG_LIGHT,
	},
	nameDisplayText: {
		fontSize: 16,
		color: TEXT_PRIMARY,
		fontWeight: '500',
		flex: 1,
	},
	hintText: {
		fontSize: 12,
		color: TEXT_SECONDARY,
		marginTop: 8,
		fontStyle: 'italic',
	},
});
