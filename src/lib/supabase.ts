import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const getSupabaseConfig = () => {
	// Try Expo Constants first
	if (Constants.expoConfig?.extra) {
		return {
			url: Constants.expoConfig.extra.supabaseUrl || 'https://eyadwtbgirerseuyiyjh.supabase.co',
			anonKey: Constants.expoConfig.extra.supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5YWR3dGJnaXJlcnNldXlpeWpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5OTkzMjQsImV4cCI6MjA3NzU3NTMyNH0.oITO3oaoadHFU191yROPvvTbU1I-Dz5BDWCzl_Cw8pY',
			serviceRoleKey: Constants.expoConfig.extra.supabaseServiceRoleKey
		};
	}
	// Fallback to hardcoded values
	return {
		url: 'https://eyadwtbgirerseuyiyjh.supabase.co',
		anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5YWR3dGJnaXJlcnNldXlpeWpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5OTkzMjQsImV4cCI6MjA3NzU3NTMyNH0.oITO3oaoadHFU191yROPvvTbU1I-Dz5BDWCzl_Cw8pY',
		serviceRoleKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5YWR3dGJnaXJlcnNldXlpeWpoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTk5OTMyNCwiZXhwIjoyMDc3NTc1MzI0fQ.Cfr_G02gVhnCwKZewoQ1lycUKduy4DfSQWClyXC4RVE'
	};
};

const config = getSupabaseConfig();

// Log configuration (without exposing full keys)
if (config.serviceRoleKey) {
	const serviceKeyPreview = config.serviceRoleKey.substring(0, 20) + '...' + config.serviceRoleKey.substring(config.serviceRoleKey.length - 10);
	console.log('🔑 Service Role Key loaded:', serviceKeyPreview);
	console.log('   Key role check:', config.serviceRoleKey.includes('service_role') ? '✅ Contains service_role' : '⚠️ May not be service role key');
} else {
	console.warn('⚠️ Service Role Key NOT found! Using anon key instead (RLS will block operations)');
}

export const supabase = createClient(config.url, config.anonKey, {
	auth: {
		storage: AsyncStorage,
		autoRefreshToken: true,
		persistSession: true,
		detectSessionInUrl: false
	}
});

// Service role client for admin operations (bypasses RLS)
// Note: Service role key bypasses all RLS policies - use only for admin operations
const adminKey = config.serviceRoleKey || config.anonKey;
export const supabaseAdmin = createClient(
	config.url, 
	adminKey,
	{
		// Don't use auth options for service role - it bypasses RLS anyway
		auth: {
			autoRefreshToken: false,
			persistSession: false
		}
	}
);


