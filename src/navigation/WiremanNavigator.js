import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import TabPlaceholderScreen from '../screens/common/TabPlaceholderScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();

export default function WiremanNavigator() {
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
      <Tab.Screen
        name="Dashboard"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'Wireman Dashboard',
          subtitle: 'Field Operations',
          phaseNote: 'Wireman Dashboard and task summary will be built in Phase 4.',
        }}
      />
      <Tab.Screen
        name="My Tasks"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'My Assigned Tasks',
          subtitle: 'Repair Workflow',
          phaseNote: 'Start Repair & completion photo uploads will be built in Phase 4.',
        }}
      />
      <Tab.Screen
        name="Notifications"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'Notifications',
          subtitle: 'Task Alerts',
          phaseNote: 'Real-time notifications will be built in Phase 6.',
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
