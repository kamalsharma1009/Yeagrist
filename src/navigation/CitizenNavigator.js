import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import CitizenDashboardScreen from '../screens/citizen/CitizenDashboardScreen';
import MyComplaintsScreen from '../screens/citizen/MyComplaintsScreen';
import RegisterComplaintScreen from '../screens/citizen/RegisterComplaintScreen';
import ComplaintDetailScreen from '../screens/citizen/ComplaintDetailScreen';
import TabPlaceholderScreen from '../screens/common/TabPlaceholderScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function CitizenTabs() {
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
            Home: 'home-outline',
            'My Complaints': 'clipboard-list-outline',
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
      <Tab.Screen name="Home" component={CitizenDashboardScreen} />
      <Tab.Screen name="My Complaints" component={MyComplaintsScreen} />
      <Tab.Screen
        name="Notifications"
        component={TabPlaceholderScreen}
        initialParams={{
          title: 'Notifications',
          subtitle: 'Updates & Alerts',
          phaseNote: 'Real-time notifications will be built in Phase 6.',
        }}
      />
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
