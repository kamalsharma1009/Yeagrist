import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import WiremanDashboardScreen from '../screens/wireman/WiremanDashboardScreen';
import WiremanTasksScreen from '../screens/wireman/WiremanTasksScreen';
import WiremanTaskDetailScreen from '../screens/wireman/WiremanTaskDetailScreen';
import NotificationsScreen from '../screens/common/NotificationsScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function WiremanTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarLabelStyle: {
          ...TYPOGRAPHY.caption,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Dashboard: 'view-dashboard-outline',
            'My Tasks': 'wrench-outline',
            Notifications: 'bell-outline',
            Profile: 'account-circle-outline',
          };
          return (
            <MaterialCommunityIcons
              name={icons[route.name] || 'circle-outline'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={WiremanDashboardScreen} />
      <Tab.Screen name="My Tasks" component={WiremanTasksScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function WiremanNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="WiremanTabs" component={WiremanTabs} />
      <Stack.Screen
        name="WiremanTaskDetail"
        component={WiremanTaskDetailScreen}
      />
    </Stack.Navigator>
  );
}
