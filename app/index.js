import React from 'react';
import { useRouter } from 'expo-router';
import LoginScreen from '../src/screens/LoginScreen';

export default function IndexRoute() {
  const router = useRouter();

  const handleLoginSuccess = (user) => {
    if (user?.role === 'installation_admin') {
      router.replace('/(tabs)/admin-assign');
    } else if (user?.role === 'finance_admin') {
      router.replace('/(tabs)/admin-review');
    } else {
      router.replace('/(tabs)/overview');
    }
  };

  return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
}
