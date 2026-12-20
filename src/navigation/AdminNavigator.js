import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import TabPlaceholderScreen from '../screens/common/TabPlaceholderScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();

export default function AdminNavigator() {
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
            Dashboard: 'shield-home-outline',
            Complaints: 'clipboard-text-outline',
            Wiremen: 'account-hard-hat-outline',
            Reports: 'chart-box-outline',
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
          title: 'Administration Dashboard',
          subtitle: 'Municipal Operations',
          phaseNote: 'Admin Dashboard & zone breakdown will be built in Phase 5.',
        }}
      />
      <Tab.Screen
        name="Complaints"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'All Complaints',
          subtitle: 'Complaint Management',
          phaseNote: 'Assignment, rejection & verification will be built in Phase 5.',
        }}
      />
      <Tab.Screen
        name="Wiremen"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'Wireman Management',
          subtitle: 'Staff Directory',
          phaseNote: 'Wireman management will be built in Phase 5.',
        }}
      />
      <Tab.Screen
        name="Reports"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'Municipal Reports',
          subtitle: 'Analytics & Exports',
          phaseNote: 'PDF & Excel reporting will be built in Phase 6.',
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
