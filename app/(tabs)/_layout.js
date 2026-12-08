import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      <Tabs.Screen
        name="overview"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabBarItem
              focused={focused}
              label="Home"
              activeIcon="home"
              inactiveIcon="home-outline"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Claims',
          tabBarIcon: ({ focused }) => (
            <TabBarItem
              focused={focused}
              label="Claims"
              activeIcon="receipt"
              inactiveIcon="receipt-outline"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="payments"
        options={{
          title: 'Payments',
          tabBarIcon: ({ focused }) => (
            <TabBarItem
              focused={focused}
              label="Payments"
              activeIcon="wallet"
              inactiveIcon="wallet-outline"
            />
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
    minWidth: 96,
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
