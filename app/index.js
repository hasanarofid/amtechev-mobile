import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { COLORS, SPACING } from '../src/styles/theme';
import { authService } from '../src/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

WebBrowser.maybeCompleteAuthSession();

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: "246755292829-b456ir2tv7a57mb4nm5ek700a3ulqsnv.apps.googleusercontent.com",
    iosClientId: "246755292829-b456ir2tv7a57mb4nm5ek700a3ulqsnv.apps.googleusercontent.com",
    webClientId: "246755292829-hv44s220o7p16f3g6pni38ks59pab8rh.apps.googleusercontent.com",
    // Gunakan konfigurasi ini agar Expo menggunakan Proxy
    redirectUri: makeRedirectUri({
      scheme: 'mobile',
      projectNameForProxy: 'mobile',
    }),
  });

  
  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      handleGoogleLogin(authentication.accessToken);
    }
  }, [response]);

  const handleGoogleLogin = async (token) => {
    setLoading(true);
    try {
      const googleUserResponse = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const googleUser = await googleUserResponse.json();

      const res = await authService.googleLogin({
        email: googleUser.email,
        google_id: googleUser.id,
        name: googleUser.name,
      });

      await AsyncStorage.setItem('token', res.data.token);
      router.replace('/(tabs)/overview');
    } catch (error) {
      alert('Google login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    try {
      const response = await authService.login(email, password);
      await AsyncStorage.setItem('token', response.data.token);
      router.replace('/(tabs)/overview');
    } catch (error) {
      alert('Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.inner}>
        <View style={styles.logoContainer}>
          <Image 
            source={{ uri: 'https://amtechev.com/logo/amtech.jpeg' }} 
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Affiliate Portal</Text>
          <Text style={styles.subtitle}>Sign in to manage your referrals</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="example@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="********"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'Login'}</Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.line} />
          </View>

          <TouchableOpacity 
            style={styles.googleButton} 
            onPress={() => promptAsync()}
            disabled={loading || !request}
          >
            <Ionicons name="logo-google" size={20} color={COLORS.text} style={{ marginRight: 10 }} />
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgot}>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{"Don't have an account? "}</Text>
          <TouchableOpacity>
            <Text style={styles.registerText}>Become a Partner</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  inner: { flex: 1, padding: SPACING.l, justifyContent: 'center' },
  logoContainer: { alignItems: 'center', marginBottom: SPACING.xl },
  logo: { width: 200, height: 60, marginBottom: SPACING.m },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.primary },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 5 },
  form: { marginTop: SPACING.l },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  input: {
    backgroundColor: '#F8F9FA',
    padding: SPACING.m,
    borderRadius: 12,
    marginBottom: SPACING.m,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  button: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SPACING.s,
    elevation: 3,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.l },
  line: { flex: 1, height: 1, backgroundColor: '#E9ECEF' },
  dividerText: { marginHorizontal: 10, color: COLORS.textLight, fontSize: 12 },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: SPACING.m,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  googleButtonText: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  forgot: { alignSelf: 'center', marginTop: SPACING.m },
  forgotText: { color: COLORS.primary, fontSize: 14 },
  footer: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    marginTop: SPACING.xl,
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0
  },
  footerText: { color: COLORS.textLight },
  registerText: { color: COLORS.secondary, fontWeight: 'bold' },
});

export default LoginScreen;
