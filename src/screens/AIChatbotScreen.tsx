/**
 * SSV AI Chatbot Screen
 * Production-ready chatbot with course context and video suggestions
 */

import React, { useState, useEffect, useRef } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	ScrollView,
	KeyboardAvoidingView,
	Platform,
	ActivityIndicator,
	Animated,
	Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { Alert } from 'react-native';
import { askAI, getCourseSuggestions } from '../services/aiService';
import { fetchCourses, type Course } from '../services/courseService';
import MarkdownText from '../components/MarkdownText';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';
const BG_LIGHT = '#F8FAFC';

interface Message {
	id: string;
	text: string;
	isUser: boolean;
	timestamp: Date;
	suggestions?: Array<{ subject: string; chapterName: string; id: string }>;
}

const CHAT_HISTORY_KEY = '@ai_chat_history';

export default function AIChatbotScreen() {
	const navigation = useNavigation();
	const route = useRoute();
	const insets = useSafeAreaInsets();
	const scrollViewRef = useRef<ScrollView>(null);
	const [messages, setMessages] = useState<Message[]>([]);
	const [inputText, setInputText] = useState('');
	const [isLoading, setIsLoading] = useState(false);
	const [userContext, setUserContext] = useState<{
		subject?: string;
		chapter?: string;
		standard?: string;
		userName?: string;
	}>({});
	const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
	const [showSettings, setShowSettings] = useState(false);

	// Get context from route params if available
	useEffect(() => {
		const params = route.params as any;
		if (params) {
			setUserContext({
				subject: params.subject,
				chapter: params.chapter,
				standard: params.standard,
			});
		}

		// Load user profile for context
		loadUserContext();
		
		// Load available courses for suggestions
		loadAvailableCourses();

		// Load chat history
		loadChatHistory();
	}, []);

	const loadUserContext = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				setUserContext(prev => ({
					...prev,
					standard: user.standard,
					userName: user.name,
				}));
			}
		} catch (error) {
			console.error('Error loading user context:', error);
		}
	};

	const loadAvailableCourses = async () => {
		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (authUser) {
				const user = JSON.parse(authUser);
				const courses = await fetchCourses(user.standard);
				setAvailableCourses(courses);
			}
		} catch (error) {
			console.error('Error loading courses:', error);
		}
	};

	const loadChatHistory = async () => {
		try {
			const history = await AsyncStorage.getItem(CHAT_HISTORY_KEY);
			if (history) {
				const parsed = JSON.parse(history);
				// Convert timestamp strings back to Date objects
				const messagesWithDates = parsed.map((msg: any) => ({
					...msg,
					timestamp: new Date(msg.timestamp),
				}));
				setMessages(messagesWithDates);
			} else {
				// Show welcome message (shortened to save tokens)
				setMessages([{
					id: 'welcome',
					text: 'Hi! I\'m SSV AI. I help with concepts, questions, study tips & video suggestions. How can I help?',
					isUser: false,
					timestamp: new Date(),
				}]);
			}
		} catch (error) {
			console.error('Error loading chat history:', error);
		}
	};

	const saveChatHistory = async (newMessages: Message[]) => {
		try {
			// Keep only last 50 messages to save storage
			const toSave = newMessages.slice(-50);
			await AsyncStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(toSave));
		} catch (error) {
			console.error('Error saving chat history:', error);
		}
	};

	const handleSend = async () => {
		if (!inputText.trim() || isLoading) return;

		const userMessage: Message = {
			id: Date.now().toString(),
			text: inputText.trim(),
			isUser: true,
			timestamp: new Date(),
		};

		const newMessages = [...messages, userMessage];
		setMessages(newMessages);
		setInputText('');
		setIsLoading(true);

		// Scroll to bottom
		setTimeout(() => {
			scrollViewRef.current?.scrollToEnd({ animated: true });
		}, 100);

		try {
			// Get AI response with context
			const aiResponse = await askAI(userMessage.text, {
				...userContext,
				courseList: availableCourses
					.slice(0, 10)
					.map(c => `${c.subject} - ${c.chapterName}`),
			});

			// Get course suggestions if relevant
			let suggestions: Array<{ subject: string; chapterName: string; id: string }> = [];
			if (availableCourses.length > 0) {
				suggestions = await getCourseSuggestions(userMessage.text, availableCourses);
			}

			const botMessage: Message = {
				id: (Date.now() + 1).toString(),
				text: aiResponse,
				isUser: false,
				timestamp: new Date(),
				suggestions: suggestions.length > 0 ? suggestions : undefined,
			};

			const updatedMessages = [...newMessages, botMessage];
			setMessages(updatedMessages);
			saveChatHistory(updatedMessages);

			// Scroll to bottom
			setTimeout(() => {
				scrollViewRef.current?.scrollToEnd({ animated: true });
			}, 100);
		} catch (error) {
			console.error('Error getting AI response:', error);
			const errorMessage: Message = {
				id: (Date.now() + 1).toString(),
				text: 'Sorry, I encountered an error. Please try again.',
				isUser: false,
				timestamp: new Date(),
			};
			const updatedMessages = [...newMessages, errorMessage];
			setMessages(updatedMessages);
			saveChatHistory(updatedMessages);
		} finally {
			setIsLoading(false);
		}
	};

	const handleSuggestionPress = (course: { subject: string; chapterName: string; id: string }) => {
		(navigation as any).navigate('Course', {
			screen: 'ChapterSelection',
			params: {
				subject: course.subject,
				course: course,
			},
		});
	};

	const handleCopyMessage = async (text: string) => {
		try {
			await Clipboard.setStringAsync(text);
			Alert.alert('Copied', 'Message copied to clipboard');
		} catch (error) {
			console.error('Error copying message:', error);
			Alert.alert('Error', 'Failed to copy message');
		}
	};

	const handleClearChat = async () => {
		await AsyncStorage.removeItem(CHAT_HISTORY_KEY);
		setMessages([{
			id: 'welcome',
			text: 'Hi! I\'m SSV AI. I help with concepts, questions, study tips & video suggestions. How can I help?',
			isUser: false,
			timestamp: new Date(),
		}]);
	};

	return (
		<KeyboardAvoidingView
			style={styles.container}
			behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
			keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
		>
			{/* Header */}
			<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
				<TouchableOpacity
					style={styles.backButton}
					onPress={() => navigation.goBack()}
				>
					<Ionicons name="arrow-back" size={24} color={WHITE} />
				</TouchableOpacity>
				<View style={styles.headerContent}>
					<View style={styles.headerIcon}>
						<Ionicons name="sparkles" size={20} color={WHITE} />
					</View>
					<Text style={styles.headerTitle}>SSV AI</Text>
				</View>
				<TouchableOpacity
					style={styles.settingsButton}
					onPress={() => setShowSettings(true)}
				>
					<Ionicons name="settings-outline" size={20} color={WHITE} />
				</TouchableOpacity>
			</View>

			{/* Settings Modal */}
			<Modal
				visible={showSettings}
				transparent={true}
				animationType="fade"
				onRequestClose={() => setShowSettings(false)}
			>
				<TouchableOpacity
					style={styles.modalOverlay}
					activeOpacity={1}
					onPress={() => setShowSettings(false)}
				>
					<View style={styles.settingsModal}>
						<Text style={styles.settingsTitle}>Settings</Text>

						{/* Clear Chat Option */}
						<TouchableOpacity
							style={[styles.settingsOption, styles.deleteOption]}
							onPress={() => {
								handleClearChat();
								setShowSettings(false);
							}}
						>
							<Ionicons name="trash-outline" size={20} color="#EF4444" />
							<Text style={[styles.settingsOptionText, styles.deleteText]}>Clear Chat</Text>
						</TouchableOpacity>

						{/* Close Button */}
						<TouchableOpacity
							style={styles.closeButton}
							onPress={() => setShowSettings(false)}
						>
							<Text style={styles.closeButtonText}>Close</Text>
						</TouchableOpacity>
					</View>
				</TouchableOpacity>
			</Modal>

			{/* Messages */}
			<ScrollView
				ref={scrollViewRef}
				style={styles.messagesContainer}
				contentContainerStyle={styles.messagesContent}
				onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
			>
				{messages.map((message) => (
					<View key={message.id} style={styles.messageWrapper}>
						{message.isUser ? (
							<View style={styles.userMessage}>
								<Text style={styles.userMessageText}>{message.text}</Text>
								<TouchableOpacity
									style={styles.editButton}
									onPress={() => {
										setInputText(message.text);
										// Remove the message from history
										const updatedMessages = messages.filter(m => m.id !== message.id);
										setMessages(updatedMessages);
										saveChatHistory(updatedMessages);
									}}
								>
									<Ionicons name="create-outline" size={16} color={WHITE} />
								</TouchableOpacity>
							</View>
						) : (
									<View style={styles.botMessage}>
										<View style={styles.botMessageHeader}>
									<View style={styles.botIconContainer}>
										<Ionicons name="sparkles" size={16} color={PRIMARY_BLUE} />
									</View>
									<MarkdownText style={styles.botMessageText}>{message.text}</MarkdownText>
								</View>
								<TouchableOpacity
									style={styles.botCopyButton}
									onPress={() => handleCopyMessage(message.text)}
								>
									<Ionicons name="copy-outline" size={16} color={TEXT_SECONDARY} />
								</TouchableOpacity>
								
								{/* Course Suggestions */}
								{message.suggestions && message.suggestions.length > 0 && (
									<View style={styles.suggestionsContainer}>
										<Text style={styles.suggestionsTitle}>Related Videos:</Text>
										{message.suggestions.map((course, index) => (
											<TouchableOpacity
												key={index}
												style={styles.suggestionItem}
												onPress={() => handleSuggestionPress(course)}
											>
												<Ionicons name="play-circle" size={16} color={PRIMARY_BLUE} />
												<Text style={styles.suggestionText}>
													{course.subject} - {course.chapterName}
												</Text>
												<Ionicons name="chevron-forward" size={16} color={TEXT_SECONDARY} />
											</TouchableOpacity>
										))}
									</View>
								)}
							</View>
						)}
					</View>
				))}

				{isLoading && (
					<View style={styles.messageWrapper}>
						<View style={styles.botMessage}>
							<View style={styles.botMessageHeader}>
								<View style={styles.botIconContainer}>
									<ActivityIndicator size="small" color={PRIMARY_BLUE} />
								</View>
								<Text style={styles.typingText}>AI is thinking...</Text>
							</View>
						</View>
					</View>
				)}
			</ScrollView>

			{/* Input Area */}
			<View style={[styles.inputContainer, { paddingBottom: insets.bottom + 10 }]}>
				<TextInput
					style={styles.input}
					value={inputText}
					onChangeText={setInputText}
					placeholder="Ask me anything about your courses..."
					placeholderTextColor={TEXT_SECONDARY}
					multiline
					maxLength={500}
					editable={!isLoading}
				/>
				<TouchableOpacity
					style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
					onPress={handleSend}
					disabled={!inputText.trim() || isLoading}
				>
					{isLoading ? (
						<ActivityIndicator size="small" color={WHITE} />
					) : (
						<Ionicons name="send" size={20} color={WHITE} />
					)}
				</TouchableOpacity>
			</View>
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
		backgroundColor: PRIMARY_BLUE,
		borderBottomLeftRadius: 24,
		borderBottomRightRadius: 24,
	},
	backButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerContent: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	headerIcon: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: WHITE,
	},
	settingsButton: {
		width: 40,
		height: 40,
		justifyContent: 'center',
		alignItems: 'center',
	},
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	settingsModal: {
		backgroundColor: WHITE,
		borderRadius: 20,
		padding: 20,
		width: '85%',
		maxWidth: 400,
	},
	settingsTitle: {
		fontSize: 20,
		fontWeight: '700',
		color: TEXT_PRIMARY,
		marginBottom: 20,
		textAlign: 'center',
	},
	settingsOption: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 16,
		paddingHorizontal: 16,
		borderRadius: 12,
		backgroundColor: BG_LIGHT,
		marginBottom: 12,
		gap: 12,
	},
	deleteOption: {
		backgroundColor: '#FEE2E2',
	},
	settingsOptionText: {
		flex: 1,
		fontSize: 16,
		color: TEXT_PRIMARY,
		fontWeight: '500',
	},
	deleteText: {
		color: '#EF4444',
	},
	closeButton: {
		marginTop: 12,
		paddingVertical: 12,
		alignItems: 'center',
	},
	closeButtonText: {
		fontSize: 16,
		color: TEXT_SECONDARY,
		fontWeight: '600',
	},
	messagesContainer: {
		flex: 1,
	},
	messagesContent: {
		padding: 16,
		paddingBottom: 10,
		paddingHorizontal: 12,
	},
	messageWrapper: {
		marginBottom: 16,
	},
	userMessage: {
		alignSelf: 'flex-end',
		backgroundColor: PRIMARY_BLUE,
		borderRadius: 20,
		borderTopRightRadius: 4,
		paddingHorizontal: 16,
		paddingVertical: 12,
		paddingRight: 40,
		maxWidth: '85%',
		position: 'relative',
	},
	userMessageText: {
		color: WHITE,
		fontSize: 15,
		lineHeight: 20,
	},
	editButton: {
		position: 'absolute',
		right: 8,
		bottom: 8,
		padding: 4,
	},
	botMessage: {
		alignSelf: 'flex-start',
		backgroundColor: WHITE,
		borderRadius: 16,
		borderTopLeftRadius: 4,
		padding: 12,
		paddingRight: 40,
		maxWidth: '90%',
		minWidth: 200,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 4,
		elevation: 2,
		position: 'relative',
	},
	botMessageHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		width: '100%',
	},
	botIconContainer: {
		width: 24,
		height: 24,
		justifyContent: 'center',
		alignItems: 'center',
		flexShrink: 0,
		minWidth: 24,
	},
	botMessageText: {
		flex: 1,
		color: TEXT_PRIMARY,
		fontSize: 15,
		lineHeight: 22,
		flexShrink: 1,
	},
	botCopyButton: {
		position: 'absolute',
		right: 8,
		bottom: 8,
		padding: 4,
	},
	typingText: {
		flex: 1,
		color: TEXT_SECONDARY,
		fontSize: 14,
		fontStyle: 'italic',
		lineHeight: 20,
	},
	suggestionsContainer: {
		marginTop: 12,
		paddingTop: 12,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	suggestionsTitle: {
		fontSize: 13,
		fontWeight: '600',
		color: TEXT_SECONDARY,
		marginBottom: 8,
	},
	suggestionItem: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 8,
		paddingHorizontal: 12,
		backgroundColor: BG_LIGHT,
		borderRadius: 8,
		marginBottom: 6,
		gap: 8,
	},
	suggestionText: {
		flex: 1,
		fontSize: 14,
		color: TEXT_PRIMARY,
		fontWeight: '500',
	},
	inputContainer: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		paddingHorizontal: 20,
		paddingTop: 12,
		backgroundColor: WHITE,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
		gap: 12,
	},
	input: {
		flex: 1,
		backgroundColor: BG_LIGHT,
		borderRadius: 24,
		paddingHorizontal: 16,
		paddingVertical: 12,
		fontSize: 15,
		color: TEXT_PRIMARY,
		maxHeight: 100,
	},
	sendButton: {
		width: 48,
		height: 48,
		borderRadius: 24,
		backgroundColor: PRIMARY_BLUE,
		justifyContent: 'center',
		alignItems: 'center',
	},
	sendButtonDisabled: {
		opacity: 0.5,
	},
});
