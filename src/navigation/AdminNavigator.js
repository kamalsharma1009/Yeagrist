import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminComplaintsScreen from '../screens/admin/AdminComplaintsScreen';
import AdminComplaintDetailScreen from '../screens/admin/AdminComplaintDetailScreen';
import WiremanManagementScreen from '../screens/admin/WiremanManagementScreen';
import CitizenManagementScreen from '../screens/admin/CitizenManagementScreen';
import ZoneManagementScreen from '../screens/admin/ZoneManagementScreen';
import ReportsScreen from '../screens/admin/ReportsScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AdminTabs() {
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
      <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />
      <Tab.Screen name="Complaints" component={AdminComplaintsScreen} />
      <Tab.Screen name="Wiremen" component={WiremanManagementScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AdminNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="AdminTabs" component={AdminTabs} />
      <Stack.Screen
        name="AdminComplaintDetail"
        component={AdminComplaintDetailScreen}
      />
      <Stack.Screen
        name="CitizenManagement"
        component={CitizenManagementScreen}
      />
      <Stack.Screen
        name="ZoneManagement"
        component={ZoneManagementScreen}
      />
    </Stack.Navigator>
  );
}
