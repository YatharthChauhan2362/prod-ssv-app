import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AdminHeader from "../../components/AdminHeader";
import AdminSideMenu from "../../components/AdminSideMenu";
import RegistrationCodeGenerator from "../../components/RegistrationCodeGenerator";

type Props = {
    onLogout?: () => void;
};

export default function AdminDashboard({ onLogout }: Props) {
    const navigation = useNavigation();
    const [menuVisible, setMenuVisible] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                // Check hardcoded auth from AsyncStorage
                const authSession = await AsyncStorage.getItem('@auth_session');
                const authUser = await AsyncStorage.getItem('@auth_user');
                
                if (authSession !== 'active' || !authUser) {
                    setIsAuthenticated(false);
                    setCheckingAuth(false);
                    return;
                }

                // Parse user data
                const userData = JSON.parse(authUser);

                // Check if user is admin
                if (userData.role === 'admin') {
                    setIsAuthenticated(true);
                } else {
                    setIsAuthenticated(false);
                }
            } catch (error) {
                console.error('Auth check error:', error);
                setIsAuthenticated(false);
            } finally {
                setCheckingAuth(false);
            }
        };
        
        checkAuth();
    }, []);

    if (checkingAuth) {
        return (
            <View style={styles.loadingState}>
                <ActivityIndicator size="large" color="#4E87FF" />
                <Text style={styles.loadingText}>Checking authentication...</Text>
            </View>
        );
    }

    const handleLogout = async () => {
        try {
            // Clear hardcoded auth from AsyncStorage
            await AsyncStorage.removeItem('@auth_session');
            await AsyncStorage.removeItem('@auth_user');
            await AsyncStorage.removeItem('@remember_me');
            // Call the logout callback from App.tsx to update state
            if (onLogout) {
                onLogout();
            }
        } catch (error) {
            console.error('Logout error:', error);
            // Still call onLogout even if storage clear fails
            if (onLogout) {
                onLogout();
            }
        }
    };

    if (!isAuthenticated) {
        return (
            <View style={styles.loadingState}>
                <Text style={styles.errorTitle}>Access Denied</Text>
                <Text style={styles.errorMessage}>You must be an admin to access this page.</Text>
                <TouchableOpacity 
                    style={styles.retryButton} 
                    onPress={handleLogout}
                >
                    <Text style={styles.retryText}>Logout & Go to Login</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <AdminHeader 
                title="Admin Dashboard" 
                subtitle="Generate registration codes for students" 
                onMenuPress={() => setMenuVisible(true)} 
            />
            <AdminSideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} onLogout={handleLogout} />
            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
            >
                <RegistrationCodeGenerator embedded={true} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F0F7FF"
    },
    scrollContainer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        paddingBottom: 32
    },
    loadingState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 48,
        gap: 12
    },
    loadingText: {
        color: "#6B7280",
        fontSize: 14
    },
    errorTitle: {
        fontWeight: "700",
        fontSize: 18,
        color: "#B91C1C",
        marginBottom: 8
    },
    errorMessage: {
        color: "#6B7280",
        fontSize: 14,
        marginBottom: 16,
        textAlign: "center"
    },
    retryButton: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: "#B91C1C"
    },
    retryText: {
        color: "#FFFFFF",
        fontWeight: "600",
        fontSize: 14
    },
});
