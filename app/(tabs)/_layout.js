import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../../src/i18n/translations';
import { COLORS, RADIUS } from '../../src/styles/theme';

function TabBarItem({ focused, activeIcon, inactiveIcon, color }) {
  return (
    <View style={[styles.tabPill, focused && styles.tabPillActive]}>
      <Ionicons name={focused ? activeIcon : inactiveIcon} size={22} color={color} />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tablet = width >= 720;
  const { t } = useTranslation();
  const [role, setRole] = useState('installer');

  useEffect(() => {
    AsyncStorage.getItem('user').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.role) setRole(parsed.role);
      } catch (_e) {
        // Ignore invalid stored JSON
      }
    });
  }, []);

  const isInstaller = role === 'installer';
  const isInstallationAdmin = role === 'installation_admin';
  const isFinanceAdmin = role === 'finance_admin';
  const isSuperAdmin = role === 'admin';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textLight,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: [styles.tabLabel, { fontSize: tablet ? 13 : width < 360 ? 10 : 11 }],
        tabBarIconStyle: styles.tabIcon,
        tabBarStyle: [
          styles.tabBar,
          {
            paddingBottom: Math.max(insets.bottom, 8),
            paddingHorizontal: Math.max(insets.left, insets.right, (width - 960) / 2, 4),
            height: (tablet ? 72 : 64) + Math.max(insets.bottom, 8),
          },
        ],
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      <Tabs.Screen
        name="overview"
        options={{
          title: t('tab_home'),
          href: isInstaller ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="home" inactiveIcon="home-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-reports"
        options={{
          title: 'Reports',
          href: isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="bar-chart" inactiveIcon="bar-chart-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('tab_claims'),
          href: isInstaller ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="receipt" inactiveIcon="receipt-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: t('tab_payments'),
          href: isInstaller ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="wallet" inactiveIcon="wallet-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-assign"
        options={{
          title: 'Assign',
          href: isInstallationAdmin || isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="briefcase" inactiveIcon="briefcase-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-review"
        options={{
          title: 'Review',
          href: isFinanceAdmin || isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="document-text" inactiveIcon="document-text-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-alerts"
        options={{
          title: 'Alerts',
          href: isInstallationAdmin || isFinanceAdmin || isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused, color }) => (
            <TabBarItem focused={focused} color={color} activeIcon="notifications" inactiveIcon="notifications-outline" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    paddingTop: 5,
    elevation: 5,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  tabBarItem: { paddingHorizontal: 1 },
  tabIcon: { width: 48, height: 32, flex: 0 },
  tabPill: { width: 46, height: 30, borderRadius: RADIUS.xl, alignItems: 'center', justifyContent: 'center' },
  tabPillActive: { backgroundColor: COLORS.mint },
  tabLabel: { fontWeight: '600', marginTop: 3 },
});
