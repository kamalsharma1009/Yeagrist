import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, ClipboardList, Bell, User } from 'lucide-react-native';

import CitizenDashboardScreen from '../screens/citizen/CitizenDashboardScreen';
import MyComplaintsScreen from '../screens/citizen/MyComplaintsScreen';
import RegisterComplaintScreen from '../screens/citizen/RegisterComplaintScreen';
import ComplaintDetailScreen from '../screens/citizen/ComplaintDetailScreen';
import NotificationsScreen from '../screens/common/NotificationsScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, FONTS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function CitizenTabs() {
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
            Complaints: ClipboardList,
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
      <Tab.Screen name="Home" component={CitizenDashboardScreen} />
      <Tab.Screen name="Complaints" component={MyComplaintsScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function CitizenNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="CitizenTabs" component={CitizenTabs} />
      <Stack.Screen name="RegisterComplaint" component={RegisterComplaintScreen} />
      <Stack.Screen name="ComplaintDetail" component={ComplaintDetailScreen} />
    </Stack.Navigator>
  );
}
