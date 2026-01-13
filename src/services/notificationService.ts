/**
 * Notification Service
 * Handles creating and managing local notifications
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Notification {
	id: string;
	type: 'course' | 'pdf' | 'review' | 'progress' | 'download' | 'general';
	title: string;
	message: string;
	timestamp: string;
	read: boolean;
	actionUrl?: string;
	// PDF-specific data
	pdfUrl?: string;
	pdfName?: string;
	fileName?: string;
	// Course-specific data
	courseId?: string;
	subject?: string;
}

const NOTIFICATIONS_KEY = '@notifications';

/**
 * Create a new notification
 */
export async function createNotification(
	notification: Omit<Notification, 'id' | 'timestamp' | 'read'>
): Promise<void> {
	try {
		const stored = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
		const notifications: Notification[] = stored ? JSON.parse(stored) : [];

		const newNotification: Notification = {
			...notification,
			id: `${notification.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
			timestamp: new Date().toISOString(),
			read: false,
		};

		notifications.unshift(newNotification); // Add to beginning
		
		// Keep only last 100 notifications
		const limitedNotifications = notifications.slice(0, 100);
		
		await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(limitedNotifications));
	} catch (error) {
		console.error('Error creating notification:', error);
	}
}

/**
 * Get all notifications
 */
export async function getNotifications(): Promise<Notification[]> {
	try {
		const stored = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
		return stored ? JSON.parse(stored) : [];
	} catch (error) {
		console.error('Error getting notifications:', error);
		return [];
	}
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
	try {
		const notifications = await getNotifications();
		const updated = notifications.map(n =>
			n.id === notificationId ? { ...n, read: true } : n
		);
		await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
	} catch (error) {
		console.error('Error marking notification as read:', error);
	}
}

/**
 * Delete notification
 */
export async function deleteNotification(notificationId: string): Promise<void> {
	try {
		const notifications = await getNotifications();
		const filtered = notifications.filter(n => n.id !== notificationId);
		await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(filtered));
	} catch (error) {
		console.error('Error deleting notification:', error);
	}
}

/**
 * Get unread count
 */
export async function getUnreadCount(): Promise<number> {
	try {
		const notifications = await getNotifications();
		return notifications.filter(n => !n.read).length;
	} catch (error) {
		console.error('Error getting unread count:', error);
		return 0;
	}
}
