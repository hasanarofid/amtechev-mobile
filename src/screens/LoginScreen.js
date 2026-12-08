import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../services/api';
import { COLORS, RADIUS, SPACING } from '../styles/theme';

const LoginScreen = ({ navigation, onLoginSuccess }) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordInputRef = useRef(null);

  const showInfoModal = (title, message) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleLogin = async () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone || !password) {
      setErrorMessage('Please enter your phone number and password.');
      return;
    }

    setErrorMessage('');
    setLoading(true);
    try {
      const response = await authService.login(trimmedPhone, password);
      await AsyncStorage.setItem('token', response.data.token);
      if (onLoginSuccess) {
        onLoginSuccess();
      } else if (navigation?.replace) {
        navigation.replace('Dashboard');
      }
    } catch (_error) {
      setErrorMessage('Invalid phone number or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.viewport}
      >
        <View style={styles.shell}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <Image
                source={require('../assets/logo-amtech-ev.png')}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={styles.portalTag}>INSTALLER PORTAL</Text>
            </View>

            <View style={styles.content}>
              <View style={styles.introBlock}>
                <Text style={styles.heading}>Welcome back</Text>
                <Text style={styles.subtitle}>
                  Manage your installation claims{'\n'}with ease.
                </Text>
              </View>

              {errorMessage ? (
                <View style={styles.errorBanner} accessibilityRole="alert">
                  <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Phone number</Text>
                <TextInput
                  style={[
                    styles.input,
                    focusedField === 'phone' && styles.inputFocused,
                  ]}
                  placeholder="012 345 6789"
                  placeholderTextColor={COLORS.textLight}
                  value={phone}
                  onChangeText={(text) => {
                    setPhone(text);
                    if (errorMessage) setErrorMessage('');
                  }}
                  onFocus={() => setFocusedField('phone')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Password</Text>
                <View
                  style={[
                    styles.passwordWrapper,
                    focusedField === 'password' && styles.inputFocused,
                  ]}
                >
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.passwordInput}
                    placeholder="••••••••"
                    placeholderTextColor={COLORS.textLight}
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (errorMessage) setErrorMessage('');
                    }}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={22}
                      color={COLORS.textLight}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.forgotButton}
                onPress={() =>
                  showInfoModal(
                    'Forgot password?',
                    'Please contact Amtech EV admin to reset your password.'
                  )
                }
                activeOpacity={0.7}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.loginButton, loading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.loginButtonText}>Log in</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View style={styles.bottomActions}>
            <TouchableOpacity
              onPress={() =>
                showInfoModal(
                  'Need help?',
                  'Please contact Amtech EV admin for assistance.'
                )
              }
              activeOpacity={0.7}
            >
              <Text style={styles.helpText}>Need help? Contact admin</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  viewport: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? COLORS.canvas : COLORS.background,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 12px 36px rgba(20, 47, 64, 0.08)',
      },
    }),
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingTop: 34,
    paddingBottom: 24,
    paddingHorizontal: SPACING.l,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  logo: {
    width: 224,
    height: 57,
  },
  portalTag: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    lineHeight: 17,
    color: COLORS.primary,
  },
  content: {
    flex: 1,
    paddingTop: SPACING.l,
    paddingBottom: 28,
    paddingHorizontal: SPACING.l,
    gap: 18,
  },
  introBlock: {
    gap: 6,
  },
  heading: {
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 38,
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 24,
    color: COLORS.textLight,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.m,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    color: COLORS.danger,
  },
  fieldGroup: {
    gap: SPACING.s,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.text,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingHorizontal: SPACING.m,
    paddingVertical: 15,
    fontSize: 18,
    color: COLORS.text,
    ...Platform.select({
      web: { outlineStyle: 'none' },
    }),
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.m,
    paddingLeft: SPACING.m,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 15,
    fontSize: 18,
    color: COLORS.text,
    ...Platform.select({
      web: { outlineStyle: 'none' },
    }),
  },
  eyeButton: {
    padding: 4,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
  },
  forgotText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.primary,
  },
  loginButton: {
    backgroundColor: COLORS.primary,
    minHeight: 56,
    borderRadius: RADIUS.l,
    padding: SPACING.m,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
    color: COLORS.white,
    textAlign: 'center',
  },
  bottomActions: {
    backgroundColor: COLORS.white,
    paddingTop: SPACING.m,
    paddingBottom: SPACING.l,
    paddingHorizontal: SPACING.l,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  helpText: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    color: COLORS.textLight,
    textAlign: 'center',
  },
});

export default LoginScreen;
