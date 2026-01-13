import React, { useState, useEffect } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	TouchableOpacity,
	ActivityIndicator,
	Alert,
	ScrollView,
	Platform,
	Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';

interface RegistrationCode {
	code: string;
	expiry: string;
	expiryDate?: string;
	createdBy: string;
	used: boolean;
	usedBy: string;
	createdAt?: string;
	accessDuration?: string;
	expiryType?: 'date' | 'duration';
	expiryHours?: number;
	expiryMinutes?: number;
}

interface Props {
	embedded?: boolean; // If true, don't use ScrollView (for embedding in other ScrollViews)
}

const STANDARDS = ['11', '12'];

export default function RegistrationCodeGenerator({ embedded = false }: Props) {
	const [expiryMode, setExpiryMode] = useState<'date' | 'duration'>('date');
	const [expiryDate, setExpiryDate] = useState('');
	const [selectedDate, setSelectedDate] = useState<Date>(new Date());
	const [showDatePicker, setShowDatePicker] = useState(false);
	const [expiryHours, setExpiryHours] = useState('');
	const [expiryMinutes, setExpiryMinutes] = useState('');
	const [freeAccessExpiryDate, setFreeAccessExpiryDate] = useState('');
	const [selectedFreeAccessDate, setSelectedFreeAccessDate] = useState<Date>(new Date());
	const [showFreeAccessDatePicker, setShowFreeAccessDatePicker] = useState(false);
	const [standard, setStandard] = useState('');
	const [showStandardDropdown, setShowStandardDropdown] = useState(false);
	const [loading, setLoading] = useState(false);
	const [generatedCode, setGeneratedCode] = useState<string | null>(null);
	const [codes, setCodes] = useState<RegistrationCode[]>([]);
	const [loadingCodes, setLoadingCodes] = useState(false);
	const [deletingCode, setDeletingCode] = useState<string | null>(null);
	const [showInfoModal, setShowInfoModal] = useState(false);

	const copyToClipboard = async (code: string) => {
		try {
			await Clipboard.setStringAsync(code);
			Alert.alert('Copied', 'Code copied to clipboard');
		} catch (error) {
			Alert.alert('Error', 'Failed to copy code');
		}
	};

	useEffect(() => {
		loadCodes();
	}, []);

	const loadCodes = async (skipBackgroundRefresh = false) => {
		try {
			const cacheKey = '@cached_registration_codes';

			// Load cached codes immediately (fast - from AsyncStorage)
			try {
				const cached = await AsyncStorage.getItem(cacheKey);
				if (cached) {
					const cachedCodes = JSON.parse(cached);
					setCodes(cachedCodes);
					setLoadingCodes(false);
				} else {
					setLoadingCodes(true);
				}
			} catch (error) {
				setLoadingCodes(true);
			}

			// Fetch fresh data in the background (non-blocking)
			if (!skipBackgroundRefresh) {
				(async () => {
					try {
						const authUser = await AsyncStorage.getItem('@auth_user');
						if (!authUser) {
							Alert.alert('Error', 'Not authenticated');
							return;
						}

						const user = JSON.parse(authUser);
						const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
						if (!apiUrl) {
							Alert.alert('Error', 'API URL not configured');
							return;
						}

						// For listing codes, use stored session
						const response = await fetch(apiUrl, {
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								action: 'listCodes',
								adminId: user.studentId || user.email,
								password: '', // Password not required for authenticated admin
							}),
						});

						const data = await response.json();
						if (data.success) {
							// Codes are already sorted by newest first from backend
							const freshCodes = data.codes || [];
							
							// Cache the fresh data
							await AsyncStorage.setItem(cacheKey, JSON.stringify(freshCodes));
							
							// Update UI with fresh data
							setCodes(freshCodes);
						} else {
							Alert.alert('Error', data.error || 'Failed to load codes');
						}
					} catch (error: any) {
						Alert.alert('Error', 'Failed to load codes: ' + error.message);
					} finally {
						setLoadingCodes(false);
					}
				})();
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to load codes: ' + error.message);
			setLoadingCodes(false);
		}
	};

	const formatDateToDDMMYYYY = (date: Date): string => {
		const day = String(date.getDate()).padStart(2, '0');
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const year = date.getFullYear();
		return `${day}/${month}/${year}`;
	};

	const validateDate = (dateStr: string): boolean => {
		const dateRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
		const match = dateStr.match(dateRegex);
		if (!match) return false;
		
		const day = parseInt(match[1]);
		const month = parseInt(match[2]);
		const year = parseInt(match[3]);
		
		if (day < 1 || day > 31 || month < 1 || month > 12 || year < 2024) {
			return false;
		}
		
		const date = new Date(year, month - 1, day);
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		
		return date >= today;
	};

	const onDateChange = (event: any, date?: Date) => {
		if (Platform.OS === 'android') {
			setShowDatePicker(false);
			if (event.type === 'set' && date) {
				setSelectedDate(date);
				setExpiryDate(formatDateToDDMMYYYY(date));
			}
		} else {
			// iOS
			if (date) {
				setSelectedDate(date);
				setExpiryDate(formatDateToDDMMYYYY(date));
			}
		}
	};

	const onFreeAccessDateChange = (event: any, date?: Date) => {
		if (Platform.OS === 'android') {
			setShowFreeAccessDatePicker(false);
			if (event.type === 'set' && date) {
				setSelectedFreeAccessDate(date);
				setFreeAccessExpiryDate(formatDateToDDMMYYYY(date));
			}
		} else {
			// iOS
			if (date) {
				setSelectedFreeAccessDate(date);
				setFreeAccessExpiryDate(formatDateToDDMMYYYY(date));
			}
		}
	};

	const generateCode = async () => {
		if (expiryMode === 'date') {
			if (!expiryDate.trim()) {
				Alert.alert('Invalid Input', 'Please select an expiry date');
				return;
			}

			if (!validateDate(expiryDate.trim())) {
				Alert.alert('Invalid Date', 'Please select a valid date (must be today or future)');
				return;
			}
		} else {
			const hours = parseInt(expiryHours) || 0;
			const minutes = parseInt(expiryMinutes) || 0;
			
			if (hours === 0 && minutes === 0) {
				Alert.alert('Invalid Input', 'Please enter hours and/or minutes');
				return;
			}
			
			if (hours < 0 || minutes < 0 || minutes >= 60) {
				Alert.alert('Invalid Input', 'Please enter valid hours (≥0) and minutes (0-59)');
				return;
			}
		}

		// Validate free access expiry date
		if (!freeAccessExpiryDate.trim()) {
			Alert.alert('Invalid Input', 'Please select a free access expiry date');
			return;
		}

		if (!validateDate(freeAccessExpiryDate.trim())) {
			Alert.alert('Invalid Date', 'Please select a valid free access expiry date (must be today or future)');
			return;
		}

		// Validate standard
		if (!standard.trim()) {
			Alert.alert('Invalid Input', 'Please select a standard');
			return;
		}

		setLoading(true);
		setGeneratedCode(null);

		try {
			const authUser = await AsyncStorage.getItem('@auth_user');
			if (!authUser) {
				Alert.alert('Error', 'Not authenticated');
				setLoading(false);
				return;
			}

			const user = JSON.parse(authUser);
			const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
			if (!apiUrl) {
				Alert.alert('Error', 'API URL not configured');
				setLoading(false);
				return;
			}

			const requestBody: any = {
				action: 'generateCode',
				adminId: user.studentId || user.email,
				password: '', // Password not required for authenticated admin
			};

			if (expiryMode === 'date') {
				requestBody.expiryDate = expiryDate.trim();
			} else {
				requestBody.expiryHours = parseInt(expiryHours) || 0;
				requestBody.expiryMinutes = parseInt(expiryMinutes) || 0;
			}

			// Add free access expiry date
			requestBody.freeAccessExpiryDate = freeAccessExpiryDate.trim();
			
			// Add standard
			requestBody.standard = standard.trim();

			const response = await fetch(apiUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(requestBody),
			});

			const data = await response.json();
			if (data.success) {
				setGeneratedCode(data.code);
				// Copy to clipboard automatically
				await Clipboard.setStringAsync(data.code);
				const expiryDisplay = data.expiryDateTime 
					? data.expiryDateTime
					: (data.expiry ? formatDateWithTime(data.expiry) : (data.expiryDate || 'N/A'));
				const accessDurationText = data.accessDuration 
					? `\nFree Access Duration: ${data.accessDuration}`
					: '';
				Alert.alert(
					'Code Generated',
					`Registration Code: ${data.code}\nCode Expires: ${expiryDisplay}${accessDurationText}\n\nNote: Users will get free access for the specified duration after registration. After that, they'll need to pay for courses.\n\nCode copied to clipboard!`,
					[
						{ text: 'OK', onPress: async () => {
							setExpiryDate('');
							setExpiryHours('');
							setExpiryMinutes('');
							setFreeAccessExpiryDate('');
							setStandard('');
							setSelectedDate(new Date());
							setSelectedFreeAccessDate(new Date());
							// Clear cache and reload codes list (force refresh)
							const cacheKey = '@cached_registration_codes';
							await AsyncStorage.removeItem(cacheKey);
							loadCodes();
						} },
					]
				);
			} else {
				Alert.alert('Error', data.error || 'Failed to generate code');
			}
		} catch (error: any) {
			Alert.alert('Error', 'Failed to generate code: ' + error.message);
		} finally {
			setLoading(false);
		}
	};

	const deleteCode = async (code: string) => {
		Alert.alert(
			'Delete Code',
			`Are you sure you want to delete code "${code}"?`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: async () => {
						setDeletingCode(code);
						try {
							const apiUrl = process.env.EXPO_PUBLIC_SSV_STUDENTS_API_URL;
							if (!apiUrl) {
								Alert.alert('Error', 'API URL not configured');
								return;
							}

							const response = await fetch(apiUrl, {
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
								},
								body: JSON.stringify({
									action: 'deleteCode',
									code: code,
								}),
							});

							const data = await response.json();
							if (data.success) {
								Alert.alert('Success', 'Code deleted successfully');
								loadCodes();
							} else {
								Alert.alert('Error', data.error || 'Failed to delete code');
							}
						} catch (error: any) {
							Alert.alert('Error', 'Failed to delete code: ' + error.message);
						} finally {
							setDeletingCode(null);
						}
					},
				},
			]
		);
	};

	const formatDate = (dateString: string) => {
		try {
			const date = new Date(dateString);
			const day = String(date.getDate()).padStart(2, '0');
			const month = String(date.getMonth() + 1).padStart(2, '0');
			const year = date.getFullYear();
			const hours = String(date.getHours()).padStart(2, '0');
			const minutes = String(date.getMinutes()).padStart(2, '0');
			return `${day}/${month}/${year} ${hours}:${minutes}`;
		} catch {
			return dateString;
		}
	};

	const formatDateWithTime = (dateString: string) => {
		try {
			const date = new Date(dateString);
			const day = String(date.getDate()).padStart(2, '0');
			const month = String(date.getMonth() + 1).padStart(2, '0');
			const year = date.getFullYear();
			const hours = String(date.getHours()).padStart(2, '0');
			const minutes = String(date.getMinutes()).padStart(2, '0');
			return `${day}/${month}/${year} at ${hours}:${minutes}`;
		} catch {
			return dateString;
		}
	};

	const isExpired = (expiryString: string) => {
		try {
			return new Date(expiryString) < new Date();
		} catch {
			return false;
		}
	};

	const content = (
		<>
			{!embedded && (
				<View style={styles.header}>
					<Ionicons name="key-outline" size={24} color="#4E87FF" />
					<Text style={styles.title}>Registration Code Generator</Text>
				</View>
			)}

			<View style={styles.formCard}>
				<View style={styles.formHeader}>
					<Text style={styles.label}>Generate Code</Text>
					<TouchableOpacity
						style={styles.infoButton}
						onPress={() => setShowInfoModal(true)}
					>
						<Ionicons name="information-circle-outline" size={20} color="#4E87FF" />
					</TouchableOpacity>
				</View>
				
				{/* Overlay to close dropdown when clicking outside */}
				{showStandardDropdown && (
					<TouchableOpacity
						style={styles.dropdownOverlay}
						activeOpacity={1}
						onPress={() => setShowStandardDropdown(false)}
					/>
				)}
				
				{/* Expiry Type Dropdown */}
				<View style={styles.dropdownContainer}>
					<Text style={styles.dropdownLabel}>Type</Text>
					<TouchableOpacity
						style={styles.dropdown}
						onPress={() => {
							Alert.alert(
								'Select Type',
								'',
								[
									{
										text: 'Date',
										onPress: () => setExpiryMode('date'),
									},
									{
										text: 'Duration',
										onPress: () => setExpiryMode('duration'),
									},
									{ text: 'Cancel', style: 'cancel' },
								],
								{ cancelable: true }
							);
						}}
						disabled={loading}
					>
						<Text style={styles.dropdownText}>
							{expiryMode === 'date' ? 'Date' : 'Duration'}
						</Text>
						<Ionicons name="chevron-down" size={20} color="#6B7280" />
					</TouchableOpacity>
				</View>

				{/* Date Mode */}
				{expiryMode === 'date' && (
					<>
						<TouchableOpacity
							style={styles.input}
							onPress={() => setShowDatePicker(true)}
							disabled={loading}
						>
							<View style={styles.dateInputContainer}>
								<Text style={[styles.dateInputText, !expiryDate && styles.dateInputPlaceholder]}>
									{expiryDate || 'Select date'}
								</Text>
								<Ionicons name="calendar" size={20} color="#4E87FF" />
							</View>
						</TouchableOpacity>
						{showDatePicker && (
							<>
								{Platform.OS === 'ios' && (
									<View style={styles.iosDatePickerContainer}>
										<TouchableOpacity
											style={styles.iosDatePickerButton}
											onPress={() => setShowDatePicker(false)}
										>
											<Text style={styles.iosDatePickerButtonText}>Done</Text>
										</TouchableOpacity>
									</View>
								)}
								<DateTimePicker
									value={selectedDate}
									mode="date"
									display={Platform.OS === 'ios' ? 'spinner' : 'default'}
									onChange={onDateChange}
									minimumDate={new Date()}
								/>
							</>
						)}
					</>
				)}

				{/* Duration Mode */}
				{expiryMode === 'duration' && (
					<>
						<View style={styles.durationContainer}>
							<View style={styles.durationInputWrapper}>
								<Text style={styles.durationLabel}>Hours</Text>
								<TextInput
									style={styles.durationInput}
									value={expiryHours}
									onChangeText={(text) => {
										const num = text.replace(/[^\d]/g, '');
										setExpiryHours(num);
									}}
									placeholder="0"
									editable={!loading}
									keyboardType="numeric"
									maxLength={3}
								/>
							</View>
							<View style={styles.durationInputWrapper}>
								<Text style={styles.durationLabel}>Minutes</Text>
								<TextInput
									style={styles.durationInput}
									value={expiryMinutes}
									onChangeText={(text) => {
										const num = text.replace(/[^\d]/g, '');
										if (parseInt(num) < 60) {
											setExpiryMinutes(num);
										}
									}}
									placeholder="0"
									editable={!loading}
									keyboardType="numeric"
									maxLength={2}
								/>
							</View>
						</View>
					</>
				)}

				{/* Free Access Expiry Date Section */}
				<View style={styles.sectionDivider} />
				<Text style={styles.label}>Free Access Until</Text>
				<TouchableOpacity
					style={styles.input}
					onPress={() => setShowFreeAccessDatePicker(true)}
					disabled={loading}
				>
					<View style={styles.dateInputContainer}>
						<Text style={[styles.dateInputText, !freeAccessExpiryDate && styles.dateInputPlaceholder]}>
							{freeAccessExpiryDate || 'Select date'}
						</Text>
						<Ionicons name="calendar" size={20} color="#4E87FF" />
					</View>
				</TouchableOpacity>
				{showFreeAccessDatePicker && (
					<>
						{Platform.OS === 'ios' && (
							<View style={styles.iosDatePickerContainer}>
								<TouchableOpacity
									style={styles.iosDatePickerButton}
									onPress={() => setShowFreeAccessDatePicker(false)}
								>
									<Text style={styles.iosDatePickerButtonText}>Done</Text>
								</TouchableOpacity>
							</View>
						)}
						<DateTimePicker
							value={selectedFreeAccessDate}
							mode="date"
							display={Platform.OS === 'ios' ? 'spinner' : 'default'}
							onChange={onFreeAccessDateChange}
							minimumDate={new Date()}
						/>
					</>
				)}

				{/* Standard Dropdown */}
				<View style={[styles.inputGroup, showStandardDropdown && styles.inputGroupDropdownOpen]}>
					<Text style={styles.label}>Standard *</Text>
					<TouchableOpacity
						style={styles.dropdown}
						onPress={() => {
							setShowStandardDropdown(!showStandardDropdown);
						}}
						disabled={loading}
						activeOpacity={0.7}
					>
						<Text style={[styles.dropdownText, !standard && styles.placeholder]}>
							{standard || 'Select Standard (11 or 12)'}
						</Text>
						<Ionicons
							name={showStandardDropdown ? 'chevron-up' : 'chevron-down'}
							size={20}
							color="#6B7280"
						/>
					</TouchableOpacity>
					{showStandardDropdown && (
						<View 
							style={[styles.dropdownList, { pointerEvents: 'box-none' }]}
							onStartShouldSetResponder={() => true}
							onMoveShouldSetResponder={() => true}
						>
							<ScrollView 
								style={styles.dropdownScrollView}
								contentContainerStyle={styles.dropdownScrollContent}
								nestedScrollEnabled={Platform.OS === 'android'}
								showsVerticalScrollIndicator={true}
								keyboardShouldPersistTaps="always"
								bounces={Platform.OS === 'ios'}
								onStartShouldSetResponder={() => true}
								onMoveShouldSetResponder={() => true}
								onStartShouldSetResponderCapture={() => true}
								onMoveShouldSetResponderCapture={() => true}
							>
								{STANDARDS.map((std) => (
									<TouchableOpacity
										key={std}
										style={styles.dropdownItem}
										onPress={() => {
											console.log('Standard selected:', std);
											setStandard(std);
											setShowStandardDropdown(false);
										}}
										activeOpacity={0.7}
										delayPressIn={0}
									>
										<Text style={styles.dropdownItemText}>{std}</Text>
									</TouchableOpacity>
								))}
							</ScrollView>
						</View>
					)}
				</View>

				<TouchableOpacity
					style={[styles.generateButton, loading && styles.buttonDisabled]}
					onPress={generateCode}
					disabled={loading}
				>
					{loading ? (
						<ActivityIndicator color="#FFFFFF" />
					) : (
						<>
							<Ionicons name="key-outline" size={20} color="#FFFFFF" />
							<Text style={styles.generateButtonText}>Generate</Text>
						</>
					)}
				</TouchableOpacity>

				{generatedCode && (
					<View style={styles.generatedCodeContainer}>
						<View style={styles.generatedCodeRow}>
							<Text style={styles.generatedCode}>{generatedCode}</Text>
							<TouchableOpacity
								style={styles.copyButton}
								onPress={() => copyToClipboard(generatedCode)}
							>
								<Ionicons name="copy-outline" size={18} color="#FFFFFF" />
							</TouchableOpacity>
						</View>
						{standard && (
							<Text style={styles.codeStandardText}>Std {standard}</Text>
						)}
					</View>
				)}
			</View>

			{/* Info Modal */}
			<Modal
				visible={showInfoModal}
				transparent={true}
				animationType="fade"
				onRequestClose={() => setShowInfoModal(false)}
			>
				<View style={styles.modalOverlay}>
					<View style={styles.modalContent}>
						<View style={styles.modalHeader}>
							<Text style={styles.modalTitle}>About Registration Codes</Text>
							<TouchableOpacity
								onPress={() => setShowInfoModal(false)}
								style={styles.modalCloseButton}
							>
								<Ionicons name="close" size={24} color="#6B7280" />
							</TouchableOpacity>
						</View>
						<ScrollView style={styles.modalBody}>
							<Text style={styles.modalText}>
								<Text style={styles.modalBold}>Expiry Type:</Text>{'\n'}
								• Date: Code expires on a specific date{'\n'}
								• Duration: Code expires after hours/minutes from generation{'\n\n'}
								<Text style={styles.modalBold}>Free Access Until:</Text>{'\n'}
								Users registering with this code will get free access to all courses until the selected date. After that, they'll need to purchase courses.{'\n\n'}
								<Text style={styles.modalBold}>Standard:</Text>{'\n'}
								Select the standard (11 or 12) for which this code is valid. Users can only see courses matching their standard.
							</Text>
						</ScrollView>
					</View>
				</View>
			</Modal>

			<View style={[styles.codesListContainer, { pointerEvents: showStandardDropdown ? 'none' : 'auto' }]}>
				<View style={styles.listHeader}>
					<Text style={styles.listTitle}>Recent</Text>
					<TouchableOpacity onPress={loadCodes} disabled={loadingCodes}>
						<Ionicons name="refresh" size={20} color="#4E87FF" />
					</TouchableOpacity>
				</View>

				{loadingCodes ? (
					<ActivityIndicator size="large" color="#4E87FF" style={styles.loader} />
				) : codes.length === 0 ? (
					<Text style={styles.emptyText}>No codes generated yet</Text>
				) : (
					codes.map((codeItem, index) => {
						const isCodeExpired = isExpired(codeItem.expiry);
						return (
							<View key={index} style={styles.codeItem}>
								<View style={styles.codeItemHeader}>
									<View style={styles.codeItemLeft}>
										<Text style={styles.codeItemCode}>
											{codeItem.code}
										</Text>
										<TouchableOpacity
											style={styles.copyButtonSmall}
											onPress={() => copyToClipboard(codeItem.code)}
										>
											<Ionicons 
												name="copy-outline" 
												size={16} 
												color="#4E87FF" 
											/>
										</TouchableOpacity>
									</View>
									<View style={styles.codeItemActions}>
										<View style={styles.codeItemBadges}>
											{isCodeExpired ? (
												<View style={[styles.badge, styles.badgeExpired]}>
													<Text style={styles.badgeText}>Expired</Text>
												</View>
											) : (
												<View style={[styles.badge, styles.badgeActive]}>
													<Text style={styles.badgeText}>Active</Text>
												</View>
											)}
										</View>
										<TouchableOpacity
											style={styles.deleteButton}
											onPress={() => deleteCode(codeItem.code)}
											disabled={deletingCode === codeItem.code}
										>
											{deletingCode === codeItem.code ? (
												<ActivityIndicator size="small" color="#EF4444" />
											) : (
												<Ionicons name="trash-outline" size={18} color="#EF4444" />
											)}
										</TouchableOpacity>
									</View>
								</View>
								<Text style={styles.codeItemMeta}>
									Code Expires: {codeItem.expiryDateTime || (codeItem.expiry ? formatDateWithTime(codeItem.expiry) : formatDate(codeItem.expiry))}
								</Text>
								{codeItem.accessDuration && (
									<Text style={styles.codeItemAccessDuration}>
										Free Access Duration: {codeItem.accessDuration}
									</Text>
								)}
								{codeItem.standard && (
									<Text style={styles.codeItemMeta}>
										Standard: {codeItem.standard}
									</Text>
								)}
								<Text style={styles.codeItemMeta}>
									Created by: {codeItem.createdBy}
								</Text>
								<Text style={styles.codeItemNote}>
									Note: Users will lose free access after the duration expires and will need to pay for courses.
								</Text>
							</View>
						);
					})
				)}
			</View>
		</>
	);

	if (embedded) {
		return <View style={styles.containerEmbedded}>{content}</View>;
	}

	return <ScrollView style={styles.container}>{content}</ScrollView>;
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#F0F7FF',
	},
	containerEmbedded: {
		backgroundColor: 'transparent',
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		padding: 20,
		backgroundColor: '#FFFFFF',
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	title: {
		fontSize: 20,
		fontWeight: '700',
		color: '#111827',
	},
	formCard: {
		backgroundColor: '#FFFFFF',
		margin: 16,
		padding: 20,
		borderRadius: 12,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 3,
		zIndex: 1,
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	input: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		fontSize: 16,
		backgroundColor: '#F9FAFB',
		marginBottom: 8,
	},
	hint: {
		fontSize: 12,
		color: '#6B7280',
		marginBottom: 16,
	},
	generateButton: {
		backgroundColor: '#4E87FF',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
		padding: 14,
		borderRadius: 8,
		marginTop: 8,
	},
	buttonDisabled: {
		opacity: 0.5,
	},
	generateButtonText: {
		color: '#FFFFFF',
		fontSize: 16,
		fontWeight: '600',
	},
	generatedCodeContainer: {
		marginTop: 20,
		padding: 16,
		backgroundColor: '#F0FDF4',
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#10B981',
	},
	generatedCodeLabel: {
		fontSize: 12,
		color: '#059669',
		marginBottom: 8,
	},
	generatedCode: {
		fontSize: 24,
		fontWeight: '700',
		color: '#059669',
		letterSpacing: 2,
		flex: 1,
	},
	generatedCodeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	copyButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		backgroundColor: '#4E87FF',
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 6,
	},
	copyButtonText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
	codeStandardText: {
		fontSize: 14,
		color: '#059669',
		marginTop: 8,
		fontWeight: '600',
	},
	formHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16,
	},
	infoButton: {
		padding: 4,
	},
	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.5)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	modalContent: {
		backgroundColor: '#FFFFFF',
		borderRadius: 20,
		width: '85%',
		maxHeight: '80%',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.25,
		shadowRadius: 12,
		elevation: 8,
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 20,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
	},
	modalTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
	},
	modalCloseButton: {
		padding: 4,
	},
	modalBody: {
		padding: 20,
	},
	modalText: {
		fontSize: 14,
		color: '#374151',
		lineHeight: 22,
	},
	modalBold: {
		fontWeight: '700',
		color: '#111827',
	},
	copyButtonSmall: {
		padding: 4,
		marginLeft: 8,
	},
	codesListContainer: {
		backgroundColor: '#FFFFFF',
		margin: 16,
		marginTop: 0,
		padding: 20,
		borderRadius: 12,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 3,
		zIndex: 0,
	},
	listHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16,
	},
	listTitle: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
	},
	loader: {
		padding: 40,
	},
	emptyText: {
		textAlign: 'center',
		color: '#6B7280',
		padding: 40,
	},
	codeItem: {
		padding: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#E5E7EB',
		marginBottom: 12,
	},
	codeItemDeactivated: {
		opacity: 0.5,
		backgroundColor: '#F9FAFB',
	},
	codeItemHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 8,
	},
	codeItemLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		flex: 1,
	},
	codeItemCode: {
		fontSize: 18,
		fontWeight: '700',
		color: '#111827',
		letterSpacing: 1,
	},
	codeItemActions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	codeItemBadges: {
		flexDirection: 'row',
		gap: 8,
	},
	deleteButton: {
		padding: 6,
	},
	badge: {
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 4,
	},
	badgeActive: {
		backgroundColor: '#D1FAE5',
	},
	badgeUsed: {
		backgroundColor: '#FEE2E2',
	},
	badgeExpired: {
		backgroundColor: '#F3F4F6',
	},
	badgeText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#111827',
	},
	codeItemMeta: {
		fontSize: 12,
		color: '#6B7280',
		marginTop: 4,
	},
	modeToggle: {
		flexDirection: 'row',
		gap: 12,
		marginBottom: 16,
	},
	modeButton: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 6,
		padding: 12,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#4E87FF',
		backgroundColor: '#FFFFFF',
	},
	modeButtonActive: {
		backgroundColor: '#4E87FF',
	},
	modeButtonText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#4E87FF',
	},
	modeButtonTextActive: {
		color: '#FFFFFF',
	},
	dateInputContainer: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	dateInputText: {
		fontSize: 16,
		color: '#111827',
	},
	dateInputPlaceholder: {
		color: '#9CA3AF',
	},
	iosDatePickerContainer: {
		marginTop: 12,
		alignItems: 'flex-end',
	},
	iosDatePickerButton: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		backgroundColor: '#4E87FF',
		borderRadius: 6,
	},
	iosDatePickerButtonText: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
	durationContainer: {
		flexDirection: 'row',
		gap: 12,
	},
	durationInputWrapper: {
		flex: 1,
	},
	durationLabel: {
		fontSize: 12,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	durationInput: {
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		fontSize: 16,
		backgroundColor: '#F9FAFB',
		textAlign: 'center',
	},
	dropdownContainer: {
		marginBottom: 16,
	},
	dropdownLabel: {
		fontSize: 12,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 8,
	},
	dropdown: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		padding: 12,
		backgroundColor: '#F9FAFB',
	},
	dropdownText: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '500',
	},
	placeholder: {
		color: '#9CA3AF',
	},
	inputGroup: {
		marginBottom: 20,
		position: 'relative',
		zIndex: 10,
	},
	inputGroupDropdownOpen: {
		marginBottom: 8,
		zIndex: 10001,
	},
	dropdownList: {
		position: 'absolute',
		top: '100%',
		left: 0,
		right: 0,
		zIndex: 10000,
		marginTop: 4,
		borderWidth: 1,
		borderColor: '#D1D5DB',
		borderRadius: 8,
		backgroundColor: '#FFFFFF',
		maxHeight: 200,
		overflow: 'hidden',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: Platform.OS === 'android' ? 20 : 15,
	},
	dropdownScrollView: {
		maxHeight: 200,
	},
	dropdownScrollContent: {
		flexGrow: 0,
		paddingVertical: 4,
	},
	dropdownItem: {
		paddingVertical: 14,
		paddingHorizontal: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#F3F4F6',
		minHeight: 48,
		justifyContent: 'center',
	},
	dropdownItemText: {
		fontSize: 16,
		color: '#111827',
		fontWeight: '500',
		lineHeight: 20,
	},
	codeItemAccessDuration: {
		fontSize: 13,
		color: '#059669',
		fontWeight: '600',
		marginTop: 4,
	},
	codeItemNote: {
		fontSize: 11,
		color: '#6B7280',
		fontStyle: 'italic',
		marginTop: 8,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopColor: '#E5E7EB',
	},
	sectionDivider: {
		height: 1,
		backgroundColor: '#E5E7EB',
		marginVertical: 20,
	},
	sectionDescription: {
		fontSize: 13,
		color: '#6B7280',
		marginBottom: 12,
		lineHeight: 18,
	},
	dropdownOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		zIndex: 9998,
		backgroundColor: 'transparent',
	},
});
