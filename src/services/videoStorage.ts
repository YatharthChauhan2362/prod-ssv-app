/**
 * Video Storage Service
 * Handles video uploads and retrieval from Supabase Storage
 * Free alternative to YouTube hosting
 */

import { supabase, supabaseAdmin } from '../lib/supabase';
import * as FileSystem from 'expo-file-system/legacy';

const VIDEO_BUCKET = 'course-videos';

/**
 * Upload video to Supabase Storage
 * @param fileUri - Local file URI (from expo-document-picker or camera)
 * @param fileName - Name for the file in storage
 * @param onProgress - Progress callback (0-100)
 */
export async function uploadVideo(
	fileUri: string,
	fileName: string,
	onProgress?: (progress: number) => void
): Promise<string | null> {
	try {
		console.log(`📤 Uploading video: ${fileName}`);
		
		// Read file as base64
		const fileInfo = await FileSystem.getInfoAsync(fileUri);
		if (!fileInfo.exists) {
			throw new Error('File does not exist');
		}
		
		// Read file data
		const fileData = await FileSystem.readAsStringAsync(fileUri, {
			encoding: FileSystem.EncodingType.Base64,
		});
		
		// Convert base64 to blob
		const byteCharacters = atob(fileData);
		const byteNumbers = new Array(byteCharacters.length);
		for (let i = 0; i < byteCharacters.length; i++) {
			byteNumbers[i] = byteCharacters.charCodeAt(i);
		}
		const byteArray = new Uint8Array(byteNumbers);
		const blob = new Blob([byteArray]);
		
		// Upload to Supabase Storage
		const fileExt = fileName.split('.').pop();
		const filePath = `${Date.now()}-${fileName.replace(/[^a-z0-9]/gi, '-')}.${fileExt}`;
		
		const { data, error } = await supabaseAdmin.storage
			.from(VIDEO_BUCKET)
			.upload(filePath, blob, {
				contentType: `video/${fileExt}`,
				upsert: false,
			});
		
		if (error) {
			console.error('Upload error:', error);
			throw error;
		}
		
		// Get public URL
		const { data: urlData } = supabaseAdmin.storage
			.from(VIDEO_BUCKET)
			.getPublicUrl(filePath);
		
		console.log(`✅ Video uploaded: ${urlData.publicUrl}`);
		return urlData.publicUrl;
	} catch (error) {
		console.error('Error uploading video:', error);
		return null;
	}
}

/**
 * Get video URL from Supabase Storage
 */
export function getVideoUrl(filePath: string): string {
	const { data } = supabase.storage
		.from(VIDEO_BUCKET)
		.getPublicUrl(filePath);
	return data.publicUrl;
}

/**
 * Delete video from Supabase Storage
 */
export async function deleteVideo(filePath: string): Promise<boolean> {
	try {
		const { error } = await supabaseAdmin.storage
			.from(VIDEO_BUCKET)
			.remove([filePath]);
		
		if (error) {
			console.error('Error deleting video:', error);
			return false;
		}
		
		return true;
	} catch (error) {
		console.error('Error deleting video:', error);
		return false;
	}
}

/**
 * Check if URL is a direct video URL (not YouTube, not Google Drive)
 * Google Drive URLs need special handling via WebView
 */
export function isDirectVideoUrl(url: string): boolean {
	return !url.includes('youtube.com') && 
		   !url.includes('youtu.be') &&
		   !url.includes('drive.google.com') &&
		   !url.includes('docs.google.com') &&
		   (url.endsWith('.mp4') || 
		    url.endsWith('.mov') || 
		    url.endsWith('.m4v') ||
		    url.includes('supabase.co/storage') ||
		    url.includes('video'));
}

/**
 * Pick video file from device
 * Note: Install expo-document-picker for this to work:
 * npx expo install expo-document-picker
 */
export async function pickVideoFile(): Promise<string | null> {
	try {
		// Dynamic import to avoid errors if package not installed
		const DocumentPicker = await import('expo-document-picker');
		const result = await DocumentPicker.getDocumentAsync({
			type: 'video/*',
			copyToCacheDirectory: true,
		});
		
		if (result.canceled) {
			return null;
		}
		
		return result.assets[0].uri;
	} catch (error) {
		console.error('Error picking video:', error);
		console.log('💡 Install expo-document-picker: npx expo install expo-document-picker');
		return null;
	}
}
