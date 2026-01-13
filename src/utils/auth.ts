import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
	id: string;
	name: string;
	email: string;
	phone: string;
	role: UserRole;
	created_at?: string;
	updated_at?: string;
}

/**
 * Get the current user's profile including their role (hardcoded auth - no Supabase)
 */
export async function getCurrentUserProfile(): Promise<UserProfile | null> {
	try {
		const authUser = await AsyncStorage.getItem('@auth_user');
		if (!authUser) {
			return null;
		}

		const userData = JSON.parse(authUser);
		return {
			id: userData.id,
			name: userData.name,
			email: userData.email,
			phone: userData.phone,
			role: userData.role || 'user',
			created_at: userData.loggedInAt,
			updated_at: userData.loggedInAt,
		} as UserProfile;
	} catch (error) {
		console.error('Error getting user profile:', error);
		return null;
	}
}

/**
 * Check if the current user is an admin
 */
export async function isAdmin(): Promise<boolean> {
	const profile = await getCurrentUserProfile();
	return profile?.role === 'admin';
}

/**
 * Check if the current user has a specific role
 */
export async function hasRole(role: UserRole): Promise<boolean> {
	const profile = await getCurrentUserProfile(); 
	return profile?.role === role;
}

/**
 * Ensure the authenticated user has a profile row (hardcoded auth - no Supabase)
 * This is a no-op for hardcoded auth as profile is stored in AsyncStorage
 */
export async function syncProfileFromAuth(): Promise<void> {
	// No-op for hardcoded auth - profile is already stored in AsyncStorage
			return;
}

