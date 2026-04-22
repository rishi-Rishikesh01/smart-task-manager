import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated, Platform, Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface TabBarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isDark: boolean;
  todayCompleted: number;
  targetTasks: number;
}

const tabs = [
  { key: 'home', icon: 'home', activeIcon: 'home', label: 'Tasks' },
  { key: 'history', icon: 'time-outline', activeIcon: 'time', label: 'History' },
  { key: 'stats', icon: 'stats-chart-outline', activeIcon: 'stats-chart', label: 'Dashboard' },
];

export const BottomTabBar = ({ activeTab, onTabChange, isDark, todayCompleted, targetTasks }: TabBarProps) => {
  const scaleAnims = useRef(tabs.map(() => new Animated.Value(1))).current;
  
  const theme = {
    bg: isDark ? '#0a0a0a' : '#ffffff',
    text: isDark ? '#ffffff' : '#111111',
    subText: isDark ? '#555555' : '#aaaaaa',
    primary: '#2F80ED',
    border: isDark ? '#1a1a1a' : '#f0f0f0',
  };

  const handlePress = (key: string, index: number) => {
    // Bounce animation
    Animated.sequence([
      Animated.spring(scaleAnims[index], {
        toValue: 0.85,
        useNativeDriver: true,
        speed: 50,
      }),
      Animated.spring(scaleAnims[index], {
        toValue: 1,
        useNativeDriver: true,
        friction: 3,
      }),
    ]).start();

    onTabChange(key);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg, borderTopColor: theme.border }]}>
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.key;
        return (
          <Animated.View
            key={tab.key}
            style={[styles.tabWrapper, { transform: [{ scale: scaleAnims[index] }] }]}
          >
            <TouchableOpacity
              style={styles.tab}
              onPress={() => handlePress(tab.key, index)}
              activeOpacity={0.6}
            >
              {/* Active indicator */}
              {isActive && (
                <View style={[styles.activeIndicator, { backgroundColor: theme.primary }]} />
              )}

              <View style={styles.iconWrapper}>
                <Ionicons
                  name={(isActive ? tab.activeIcon : tab.icon) as any}
                  size={24}
                  color={isActive ? theme.primary : theme.subText}
                />
                {/* Badge for daily goal on stats tab */}
                {tab.key === 'stats' && todayCompleted > 0 && (
                  <View style={[styles.badge, {
                    backgroundColor: todayCompleted >= targetTasks ? '#52c41a' : '#ff6b35',
                  }]}>
                    <Text style={styles.badgeText}>{todayCompleted}</Text>
                  </View>
                )}
              </View>

              <Text style={[styles.label, {
                color: isActive ? theme.primary : theme.subText,
                fontWeight: isActive ? '700' : '500',
              }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  tabWrapper: {
    flex: 1,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: -8,
    width: 20,
    height: 3,
    borderRadius: 2,
  },
  iconWrapper: {
    position: 'relative',
    marginBottom: 2,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  label: {
    fontSize: 11,
    marginTop: 2,
  },
});
