import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Wrench, Bell, User } from 'lucide-react-native';

import WiremanDashboardScreen from '../screens/wireman/WiremanDashboardScreen';
import WiremanTasksScreen from '../screens/wireman/WiremanTasksScreen';
import WiremanTaskDetailScreen from '../screens/wireman/WiremanTaskDetailScreen';
import NotificationsScreen from '../screens/common/NotificationsScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, FONTS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function WiremanTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.deepForest,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarLabelStyle: {
          ...TYPOGRAPHY.caption,
          fontFamily: FONTS.bodySemiBold,
          fontSize: 11,
        },
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 60 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarIcon: ({ color, focused }) => {
          const icons = {
            Home,
            Tasks: Wrench,
            Notifications: Bell,
            Profile: User,
          };
          const IconComponent = icons[route.name] || Home;
          return (
            <IconComponent
              size={21}
              color={color}
              strokeWidth={focused ? 2.4 : 1.9}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={WiremanDashboardScreen} />
      <Tab.Screen name="Tasks" component={WiremanTasksScreen} />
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
