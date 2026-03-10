import React, { useState, useEffect, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator, StyleSheet, AppState, AppStateStatus, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './src/lib/supabase';
import * as ScreenCapture from 'expo-screen-capture';
import SplashScreen from './src/screens/SplashScreen';
import OnboardingCarousel from './src/screens/OnboardingCarousel';
import AuthChoiceScreen from './src/screens/AuthChoiceScreen';
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import OTPScreen from './src/screens/OTPScreen';
import HomeScreen from './src/screens/HomeScreen';
import CourseScreen from './src/screens/CourseScreen';
import CourseDetailScreen from './src/screens/CourseDetailScreen';
import ConceptSelectionScreen from './src/screens/ConceptSelectionScreen';
import VideoListScreen from './src/screens/VideoListScreen';
import VideoPlayerScreen from './src/screens/VideoPlayerScreen';
import NotesScreen from './src/screens/NotesScreen';
import PDFViewerScreen from './src/screens/PDFViewerScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import DownloadsScreen from './src/screens/DownloadsScreen';
import PurchasesScreen from './src/screens/PurchasesScreen';
import ProgressReportScreen from './src/screens/ProgressReportScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import HelpSupportScreen from './src/screens/HelpSupportScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import TermsAndConditionsScreen from './src/screens/TermsAndConditionsScreen';
import PrivacyPolicyScreen from './src/screens/PrivacyPolicyScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';
import UserGuideScreen from './src/screens/UserGuideScreen';
import AdminGuideScreen from './src/screens/AdminGuideScreen';
import AdminUsersDetailScreen from './src/screens/admin/AdminUsersDetailScreen';
import WhatsAppScreen from './src/screens/WhatsAppScreen';
import AdminPurchasesDetailScreen from './src/screens/admin/AdminPurchasesDetailScreen';
import AdminHomeScreen from './src/screens/admin/AdminHomeScreen';
import AdminDashboard from './src/screens/admin/AdminDashboard';
import AdminCoursesScreen from './src/screens/admin/AdminCoursesScreen';
import AdminChaptersScreen from './src/screens/admin/AdminChaptersScreen';
import AdminVideosScreen from './src/screens/admin/AdminVideosScreen';
import AdminPDFScreen from './src/screens/admin/AdminPDFScreen';
import AdminUpdateScreen from './src/screens/admin/AdminUpdateScreen';
import AdminSecurityScreen from './src/screens/admin/AdminSecurityScreen';
import ChapterSelectionScreen from './src/screens/ChapterSelectionScreen';
import ReviewScreen from './src/screens/ReviewScreen';
import ReviewsDisplayScreen from './src/screens/ReviewsDisplayScreen';
import AIChatbotScreen from './src/screens/AIChatbotScreen';
import StudyPlanScreen from './src/screens/StudyPlanScreen';
import AIMenuScreen from './src/screens/AIMenuScreen';
import AIChatbotButton from './src/components/AIChatbotButton';
import CustomTabBar from './src/components/TabBar';
import { syncProfileFromAuth } from './src/utils/auth';
import { preloadAllData } from './src/services/preloadService';
import { SubjectProvider } from './src/context/SubjectContext';

const ONBOARDING_KEY = '@ssv_onboarding_completed';

type AppState = 'splash' | 'onboarding' | 'auth' | 'authenticated';

export default function App() {
	const [appState, setAppState] = useState<AppState>('splash');
	const [isAuthed, setIsAuthed] = useState(false);
	const [userRole, setUserRole] = useState<'user' | 'admin' | null>(null);
	const [loading, setLoading] = useState(true);
	const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
	const [goDirectlyToLogin, setGoDirectlyToLogin] = useState(false);
	const navigationRef = useRef<NavigationContainerRef<any>>(null);
	const AuthStack = createNativeStackNavigator();

	useEffect(() => {
		// Only apply screen capture settings on native platforms (not web)
		if (Platform.OS === 'web') {
			return; // Skip screen capture on web
		}

		// Load and apply security settings from admin
		const applySecuritySettings = async () => {
			try {
				const SECURITY_SETTINGS_KEY = '@admin_security_settings';
				const settings = await AsyncStorage.getItem(SECURITY_SETTINGS_KEY);

				if (settings) {
					const parsed = JSON.parse(settings);
					// Handle new format (screenCaptureEnabled) or old format (screenshotEnabled/screenRecordingEnabled)
					let shouldPrevent = false;

					if (parsed.screenCaptureEnabled !== undefined) {
						// New format
						shouldPrevent = !parsed.screenCaptureEnabled;
					} else if (parsed.screenshotEnabled !== undefined || parsed.screenRecordingEnabled !== undefined) {
						// Old format - migrate
						shouldPrevent = !parsed.screenshotEnabled || !parsed.screenRecordingEnabled;
					} else {
						// No valid setting found, default to allow
						shouldPrevent = false;
					}

					if (shouldPrevent) {
						await ScreenCapture.preventScreenCaptureAsync();
						console.log('✅ Screen capture prevented (screenshots and recording)');
					} else {
						await ScreenCapture.allowScreenCaptureAsync();
						console.log('✅ Screen capture allowed (screenshots and recording)');
					}
				} else {
					// Default: allow if no settings found
					await ScreenCapture.allowScreenCaptureAsync();
					console.log('✅ Default: Screen capture allowed (no settings found)');
				}
			} catch (error) {
				console.error('Error applying security settings:', error);
				// Fallback: allow by default if there's an error
				try {
					await ScreenCapture.allowScreenCaptureAsync();
					console.log('✅ Fallback: Screen capture allowed (error occurred)');
				} catch (e) {
					console.error('Error enabling screen capture:', e);
				}
			}
		};

		// Apply settings on mount
		applySecuritySettings();

		// Handle app state changes (foreground/background)
		const handleAppStateChange = async (nextAppState: AppStateStatus) => {
			if (nextAppState === 'active') {
				// Re-apply settings when app comes to foreground
				await applySecuritySettings();
			}
		};

		const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

		// Listen for screenshot attempts (Android)
		let screenshotSubscription: any = null;
		try {
			screenshotSubscription = ScreenCapture.addScreenshotListener(() => {
				console.log('⚠️ Screenshot attempt detected');
			});
		} catch (error) {
			// Screenshot listener may not be available on all platforms
			console.log('Screenshot listener not available');
		}

		return () => {
			appStateSubscription?.remove();
			if (screenshotSubscription) {
				try {
					screenshotSubscription.remove();
				} catch (e) {
					// Ignore errors on cleanup
				}
			}
		};
	}, []);

	useEffect(() => {
		// Check onboarding status and auth session
		const initializeApp = async () => {
			try {
				const onboardingCompleted = await AsyncStorage.getItem(ONBOARDING_KEY);
				const hasOnboarding = onboardingCompleted === 'true';
				setHasSeenOnboarding(hasOnboarding);

				// Check for existing session (hardcoded auth - no Supabase)
				const authSession = await AsyncStorage.getItem('@auth_session');
				const authUser = await AsyncStorage.getItem('@auth_user');
				const hasSession = authSession === 'active' && authUser !== null;

				if (hasSession && authUser) {
					try {
						const userData = JSON.parse(authUser);
						setUserRole(userData.role || 'user');

						// Preload all data for authenticated user
						if (userData.role !== 'admin') {
							preloadAllData(userData.standard, userData.studentId).catch(err => {
								console.error('Error preloading data on app init:', err);
							});
						}
					} catch {
						setUserRole('user');
					}
				}

				setIsAuthed(hasSession);

				// Navigate based on state
				if (hasSession) {
					setAppState('authenticated');
				} else if (!hasOnboarding) {
					setAppState('onboarding');
				} else {
					setAppState('auth');
				}
			} catch (error) {
				console.error('Error initializing app:', error);
				setAppState('auth');
			} finally {
				setLoading(false);
			}
		};

		initializeApp();
	}, []);


	const handleSplashFinish = async () => {
		// Check for existing session (hardcoded auth - no Supabase)
		const authSession = await AsyncStorage.getItem('@auth_session');
		const authUser = await AsyncStorage.getItem('@auth_user');
		const hasSession = authSession === 'active' && authUser !== null;

		if (hasSession && authUser) {
			try {
				const userData = JSON.parse(authUser);
				setUserRole(userData.role || 'user');
			} catch {
				setUserRole('user');
			}
			setIsAuthed(true);
			setAppState('authenticated');
		} else if (!hasSeenOnboarding) {
			setAppState('onboarding');
		} else {
			setAppState('auth');
		}
	};

	const handleOnboardingComplete = async () => {
		await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
		setHasSeenOnboarding(true);
		setAppState('auth');
	};

	const handleOnboardingSkip = async () => {
		await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
		setHasSeenOnboarding(true);
		setAppState('auth');
	};

	const handleLogout = async () => {
		// Clear auth session from AsyncStorage
		await AsyncStorage.removeItem('@auth_session');
		await AsyncStorage.removeItem('@auth_user');
		setIsAuthed(false);
		setUserRole(null);
		setGoDirectlyToLogin(true); // Set flag to go directly to login
		setAppState('auth');
	};

	if (loading) {
		return (
			<View style={styles.loadingContainer}>
				<ActivityIndicator size="large" color="#4E87FF" />
			</View>
		);
	}

	// Splash Screen
	if (appState === 'splash') {
		return (
			<SplashScreen
				onFinish={handleSplashFinish}
				onNavigateToOnboarding={() => setAppState('onboarding')}
				onNavigateToHome={() => setAppState('authenticated')}
			/>
		);
	}

	// Onboarding Carousel
	if (appState === 'onboarding') {
		return (
			<OnboardingCarousel
				onSkip={handleOnboardingSkip}
				onGetStarted={handleOnboardingComplete}
			/>
		);
	}

	return (
		<SubjectProvider>
			<SafeAreaProvider>
				<View style={{ flex: 1, backgroundColor: '#F0F7FF' }}>
					<NavigationContainer ref={navigationRef}>
						{isAuthed && appState === 'authenticated' ? (
							userRole === 'admin' ? (
								<AdminStackNavigator onLogout={handleLogout} />
							) : (
								<StudentTabNavigator onLogout={handleLogout} />
							)
						) : (
							<AuthStack.Navigator
								screenOptions={{ headerShown: false }}
								initialRouteName={goDirectlyToLogin ? 'SSVLogin' : 'AuthChoice'}
							>
								<AuthStack.Screen name="SSVLogin">
									{({ navigation }) => (
										<LoginScreen
											onLoggedIn={async () => {
												// Get user role from stored data
												const authUser = await AsyncStorage.getItem('@auth_user');
												if (authUser) {
													try {
														const userData = JSON.parse(authUser);
														setUserRole(userData.role || 'user');

														// Preload all data after login
														if (userData.role !== 'admin') {
															preloadAllData(userData.standard, userData.studentId).catch(err => {
																console.error('Error preloading data after login:', err);
															});
														}
													} catch {
														setUserRole('user');
													}
												}
												setIsAuthed(true);
												setAppState('authenticated');
												setGoDirectlyToLogin(false); // Reset flag
											}}
											onBack={() => {
												setGoDirectlyToLogin(false);
												navigation.navigate('AuthChoice');
											}}
											onCreateAccount={() => navigation.navigate('SSVSignup')}
										/>
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="AuthChoice">
									{({ navigation }) => (
										<AuthChoiceScreen
											onSSVStudent={() => navigation.navigate('SSVLogin')}
										/>
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="SSVSignup">
									{({ navigation }) => (
										<SignupScreen
											requiresCode={false}
											onSignedUp={(phone, signupData) =>
												navigation.navigate('OTP', { phone, signupData })
											}
											onBack={() => navigation.goBack()}
											onLoggedIn={async () => {
												// Get user role from stored data
												const authUser = await AsyncStorage.getItem('@auth_user');
												if (authUser) {
													try {
														const userData = JSON.parse(authUser);
														setUserRole(userData.role || 'user');
													} catch {
														setUserRole('user');
													}
												} else {
													setUserRole('user');
												}
												setIsAuthed(true);
												setAppState('authenticated');
											}}
										/>
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="OTP">
									{({ navigation, route }) => (
										<OTPScreen
											phone={route.params?.phone || ''}
											signupData={route.params?.signupData}
											onBack={() => navigation.goBack()}
											onVerified={async () => {
												// After OTP verification, user is already created in OTP screen
												// Get user role from stored data
												const authUser = await AsyncStorage.getItem('@auth_user');
												if (authUser) {
													try {
														const userData = JSON.parse(authUser);
														setUserRole(userData.role || 'user');
													} catch {
														setUserRole('user');
													}
												} else {
													setUserRole('user');
												}
												setIsAuthed(true);
												setAppState('authenticated');
											}}
										/>
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="Terms">
									{({ navigation }) => (
										<TermsAndConditionsScreen onBack={() => navigation.goBack()} />
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="Privacy">
									{({ navigation }) => (
										<PrivacyPolicyScreen onBack={() => navigation.goBack()} />
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="ForgotPassword">
									{({ navigation }) => (
										<ForgotPasswordScreen
											onBack={() => navigation.goBack()}
											onOTPSent={(studentId, email) => {
												navigation.navigate('ResetPassword', { studentId, email });
											}}
										/>
									)}
								</AuthStack.Screen>
								<AuthStack.Screen name="ResetPassword">
									{({ navigation, route }) => (
										<ResetPasswordScreen
											studentId={route.params?.studentId || ''}
											email={route.params?.email || ''}
											onBack={() => navigation.goBack()}
											onPasswordReset={() => {
												navigation.navigate('SSVLogin');
											}}
										/>
									)}
								</AuthStack.Screen>
							</AuthStack.Navigator>
						)}
					</NavigationContainer>
				</View>
			</SafeAreaProvider>
		</SubjectProvider>
	);
}

const styles = StyleSheet.create({
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#F0F7FF'
	}
});

const Tab = createBottomTabNavigator();
const CourseStack = createNativeStackNavigator();
const NotesStack = createNativeStackNavigator();
const AIStack = createNativeStackNavigator();
const HomeStack = createNativeStackNavigator();
const AdminStack = createNativeStackNavigator();

// Student Navigation (Home, Course, Live, Notes)
type StudentTabNavigatorProps = {
	onLogout: () => void;
};

// Admin Navigation
type AdminStackNavigatorProps = {
	onLogout: () => void;
};

// Course Stack Navigator
function CourseStackNavigator() {
	return (
		<CourseStack.Navigator screenOptions={{ headerShown: false }}>
			<CourseStack.Screen name="CourseList" component={CourseScreen} />
			<CourseStack.Screen name="CourseDetail" component={CourseDetailScreen} />
			<CourseStack.Screen name="ChapterSelection" component={ChapterSelectionScreen} />
			<CourseStack.Screen name="ConceptSelection" component={ConceptSelectionScreen} />
			<CourseStack.Screen name="VideoList" component={VideoListScreen} />
			<CourseStack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
			<CourseStack.Screen name="Profile" component={ProfileScreen} />
			<CourseStack.Screen name="EditProfile" component={EditProfileScreen} />
			<CourseStack.Screen name="HelpSupport" component={HelpSupportScreen} />
			<CourseStack.Screen name="Downloads" component={DownloadsScreen} />
			<CourseStack.Screen name="Purchases" component={PurchasesScreen} />
			<CourseStack.Screen name="ProgressReport" component={ProgressReportScreen} />
			<CourseStack.Screen name="Notifications" component={NotificationsScreen} />
			<CourseStack.Screen name="UserGuide">
				{({ navigation }) => (
					<UserGuideScreen onBack={() => navigation.goBack()} />
				)}
			</CourseStack.Screen>
			<CourseStack.Screen
				name="Review"
				component={ReviewScreen}
				options={{
					headerShown: false,
					gestureEnabled: true,
				}}
			/>
			<CourseStack.Screen
				name="ReviewsDisplay"
				component={ReviewsDisplayScreen}
				options={{
					headerShown: false,
					gestureEnabled: true,
					presentation: 'card',
					animation: 'slide_from_right',
				}}
			/>
			<CourseStack.Screen name="AIChatbot" component={AIChatbotScreen} />
			<CourseStack.Screen name="StudyPlan" component={StudyPlanScreen} />
		</CourseStack.Navigator>
	);
}

// Home Stack Navigator
function HomeStackNavigator({ onLogout }: { onLogout?: () => void }) {
	return (
		<HomeStack.Navigator screenOptions={{ headerShown: false }}>
			<HomeStack.Screen name="HomeMain">
				{() => <HomeScreen onLogout={onLogout} />}
			</HomeStack.Screen>
			<HomeStack.Screen
				name="ReviewsDisplay"
				component={ReviewsDisplayScreen}
				options={{
					headerShown: false,
					gestureEnabled: true,
					presentation: 'card',
					animation: 'slide_from_right',
				}}
			/>
		</HomeStack.Navigator>
	);
}

// Notes Stack Navigator
function NotesStackNavigator() {
	return (
		<NotesStack.Navigator screenOptions={{ headerShown: false }}>
			<NotesStack.Screen name="NotesList" component={NotesScreen} />
			<NotesStack.Screen name="PDFViewer" component={PDFViewerScreen} />
		</NotesStack.Navigator>
	);
}

// AI Stack Navigator
function AIStackNavigator() {
	return (
		<AIStack.Navigator screenOptions={{ headerShown: false }}>
			<AIStack.Screen name="AIMenu" component={AIMenuScreen} />
			<AIStack.Screen name="AIChatbot" component={AIChatbotScreen} />
			<AIStack.Screen name="StudyPlan" component={StudyPlanScreen} />
		</AIStack.Navigator>
	);
}

function StudentTabNavigator({ onLogout }: StudentTabNavigatorProps) {
	return (
		<View style={{ flex: 1 }}>
			<Tab.Navigator
				screenOptions={({ route }) => ({
					headerShown: false,
					tabBarIcon: ({ focused, color, size }) => {
						let iconName: React.ComponentProps<typeof Ionicons>['name'] = 'ellipse';
						switch (route.name) {
							case 'Home':
								iconName = focused ? 'home' : 'home-outline';
								break;
							case 'Course':
								iconName = focused ? 'list' : 'list-outline';
								break;
							case 'Notes':
								iconName = focused ? 'document-text' : 'document-text-outline';
								break;
							case 'WhatsApp':
								iconName = 'logo-whatsapp';
								break;
							case 'AI':
								iconName = focused ? 'sparkles' : 'sparkles-outline';
								break;
						}
						return <Ionicons name={iconName} size={22} color={color} />;
					}
				})}
				tabBar={(props) => <CustomTabBar {...props} />}
			>
				<Tab.Screen name="Home">
					{() => <HomeStackNavigator onLogout={onLogout} />}
				</Tab.Screen>
				<Tab.Screen name="Course" component={CourseStackNavigator} />
				{/* AI Tab Temporarily Disabled */}
				{/* <Tab.Screen
					name="AI"
					component={AIStackNavigator}
					options={{ tabBarLabel: 'AI' }}
				/> */}
				<Tab.Screen name="Notes" component={NotesStackNavigator} />
				<Tab.Screen name="WhatsApp" component={WhatsAppScreen} />
			</Tab.Navigator>
			{/* Global AI Chatbot Button - appears on all student screens */}
			{/* <AIChatbotButton /> */}
		</View>
	);
}

function AdminStackNavigator({ onLogout }: AdminStackNavigatorProps) {
	return (
		<AdminStack.Navigator screenOptions={{ headerShown: false }}>
			<AdminStack.Screen name="AdminHome">
				{() => <AdminHomeScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminDashboard">
				{() => <AdminDashboard onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminCourses">
				{() => <AdminCoursesScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminChapters">
				{() => <AdminChaptersScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminVideos">
				{() => <AdminVideosScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminPDF">
				{() => <AdminPDFScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminUpdate">
				{() => <AdminUpdateScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminSecurity">
				{() => <AdminSecurityScreen onLogout={onLogout} />}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminGuide">
				{({ navigation }) => (
					<AdminGuideScreen onBack={() => navigation.goBack()} />
				)}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminUsersDetail">
				{({ navigation, route }) => (
					<AdminUsersDetailScreen
						onBack={() => navigation.goBack()}
					/>
				)}
			</AdminStack.Screen>
			<AdminStack.Screen name="AdminPurchasesDetail">
				{({ navigation }) => (
					<AdminPurchasesDetailScreen onBack={() => navigation.goBack()} />
				)}
			</AdminStack.Screen>
			<AdminStack.Screen name="PDFViewer" component={PDFViewerScreen} />
		</AdminStack.Navigator>
	);
}

