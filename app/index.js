import React from 'react';
import { useRouter } from 'expo-router';
import LoginScreen from '../src/screens/LoginScreen';

export default function IndexRoute() {
  const router = useRouter();

  return <LoginScreen onLoginSuccess={() => router.replace('/(tabs)/overview')} />;
}
