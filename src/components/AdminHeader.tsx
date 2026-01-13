import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PRIMARY_BLUE = '#4E87FF';
const WHITE = '#FFFFFF';
const TEXT_PRIMARY = '#111827';
const TEXT_SECONDARY = '#6B7280';

type Props = {
	title: string;
	subtitle?: string;
	onMenuPress: () => void;
};

export default function AdminHeader({ title, subtitle, onMenuPress }: Props) {
	const insets = useSafeAreaInsets();
	
	return (
		<View style={[styles.header, { paddingTop: insets.top + 12 }]}>
			<TouchableOpacity
				style={styles.menuButton}
				onPress={onMenuPress}
				activeOpacity={0.7}
			>
				<View style={styles.menuButtonContainer}>
					<Ionicons name="menu" size={22} color={WHITE} />
				</View>
			</TouchableOpacity>
			<View style={styles.titleContainer}>
				<Text style={styles.title}>{title}</Text>
				{subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
			</View>
			<View style={styles.headerSpacer} />
		</View>
	);
}

const styles = StyleSheet.create({
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 16,
		backgroundColor: PRIMARY_BLUE,
		borderTopLeftRadius: 0,
		borderTopRightRadius: 0,
		borderBottomLeftRadius: 32,
		borderBottomRightRadius: 32,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.15,
		shadowRadius: 12,
		elevation: 6,
	},
	menuButton: {
		width: 44,
		height: 44,
		justifyContent: 'center',
		alignItems: 'center',
	},
	menuButtonContainer: {
		width: 40,
		height: 40,
		borderRadius: 12,
		backgroundColor: 'rgba(255, 255, 255, 0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	titleContainer: {
		flex: 1,
		alignItems: 'center',
		paddingHorizontal: 12,
	},
	title: {
		fontSize: 20,
		fontWeight: '700',
		color: WHITE,
		letterSpacing: -0.3,
		textAlign: 'center',
	},
	subtitle: {
		fontSize: 13,
		color: 'rgba(255, 255, 255, 0.9)',
		marginTop: 2,
		letterSpacing: 0.2,
		textAlign: 'center',
	},
	headerSpacer: {
		width: 44,
	},
});

