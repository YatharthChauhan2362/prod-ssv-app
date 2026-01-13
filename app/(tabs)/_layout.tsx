import { Tabs } from 'expo-router';

export default function TabsLayout() {
	return (
		<Tabs>
			<Tabs.Screen name="home" options={{ title: 'Home' }} />
			<Tabs.Screen name="course" options={{ title: 'Courses' }} />
			<Tabs.Screen name="live" options={{ title: 'Live' }} />
			<Tabs.Screen name="notes" options={{ title: 'Notes' }} />
		</Tabs>
	);
}




