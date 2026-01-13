import { View, Text, StyleSheet } from 'react-native';

export default function CourseScreen() {
	return (
		<View style={styles.container}>
			<Text style={styles.title}>Courses</Text>
			<Text style={styles.subtitle}>Browse and enroll</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#ffffff'
	},
	title: {
		fontSize: 20,
		fontWeight: '700',
		marginBottom: 8
	},
	subtitle: {
		fontSize: 16,
		color: '#444'
	}
});




