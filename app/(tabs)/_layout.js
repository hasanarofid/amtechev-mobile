import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../../src/i18n/translations';
import { COLORS, RADIUS } from '../../src/styles/theme';

function TabBarItem({ focused, label, activeIcon, inactiveIcon }) {
  return (
    <View style={[styles.tabPill, focused && styles.tabPillActive]}>
      <Ionicons
        name={focused ? activeIcon : inactiveIcon}
        size={20}
        color={focused ? COLORS.primary : COLORS.textLight}
      />
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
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
        tabBarShowLabel: false,
        tabBarStyle: [
          styles.tabBar,
          {
            paddingBottom: Math.max(insets.bottom, 10),
            height: 64 + Math.max(insets.bottom, 10),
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
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label={t('tab_home')} activeIcon="home" inactiveIcon="home-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-reports"
        options={{
          title: 'Reports',
          href: isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label="Reports" activeIcon="bar-chart" inactiveIcon="bar-chart-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('tab_claims'),
          href: isInstaller ? undefined : null,
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label={t('tab_claims')} activeIcon="receipt" inactiveIcon="receipt-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: t('tab_payments'),
          href: isInstaller ? undefined : null,
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label={t('tab_payments')} activeIcon="wallet" inactiveIcon="wallet-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-assign"
        options={{
          title: 'Assign',
          href: isInstallationAdmin || isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label="Assign" activeIcon="briefcase" inactiveIcon="briefcase-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-review"
        options={{
          title: 'Review',
          href: isFinanceAdmin || isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label="Review" activeIcon="document-text" inactiveIcon="document-text-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="admin-alerts"
        options={{
          title: 'Alerts',
          href: isInstallationAdmin || isFinanceAdmin || isSuperAdmin ? undefined : null,
          tabBarIcon: ({ focused }) => (
            <TabBarItem focused={focused} label="Alerts" activeIcon="notifications" inactiveIcon="notifications-outline" />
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
    height: 76,
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 16,
    ...Platform.select({
      web: {
        maxWidth: 430,
        width: '100%',
        alignSelf: 'center',
      },
    }),
  },
  tabBarItem: {
    paddingHorizontal: 2,
  },
  tabPill: {
    width: '100%',
    minWidth: 84,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: RADIUS.m,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    backgroundColor: COLORS.white,
  },
  tabPillActive: {
    backgroundColor: COLORS.mint,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textLight,
  },
  tabLabelActive: {
    fontWeight: '700',
    color: COLORS.primary,
  },
});
