import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import LoginScreen from '../src/screens/LoginScreen';
import { COLORS } from '../src/styles/theme';

export default function IndexRoute() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  const navigateByRole = (user) => {
    if (user?.role === 'admin') {
      router.replace('/(tabs)/admin-reports');
    } else if (user?.role === 'installation_admin') {
      router.replace('/(tabs)/admin-assign');
    } else if (user?.role === 'finance_admin') {
      router.replace('/(tabs)/admin-review');
    } else {
      router.replace('/(tabs)/overview');
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [[, token], [, rawUser]] = await AsyncStorage.multiGet(['token', 'user']);
        if (token && rawUser) {
          const user = JSON.parse(rawUser);
          navigateByRole(user);
          return;
        }
      } catch {
        // ignore storage errors
      } finally {
        if (mounted) setChecking(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (checking) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return <LoginScreen onLoginSuccess={navigateByRole} />;
}
