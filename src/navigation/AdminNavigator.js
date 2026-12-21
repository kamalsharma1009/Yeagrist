import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LayoutDashboard,
  ClipboardList,
  HardHat,
  BarChart3,
  User,
} from 'lucide-react-native';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminComplaintsScreen from '../screens/admin/AdminComplaintsScreen';
import AdminComplaintDetailScreen from '../screens/admin/AdminComplaintDetailScreen';
import WiremanManagementScreen from '../screens/admin/WiremanManagementScreen';
import CitizenManagementScreen from '../screens/admin/CitizenManagementScreen';
import ZoneManagementScreen from '../screens/admin/ZoneManagementScreen';
import ReportsScreen from '../screens/admin/ReportsScreen';
import NotificationsScreen from '../screens/common/NotificationsScreen';
import ProfileScreen from '../screens/common/ProfileScreen';
import { COLORS, FONTS, TYPOGRAPHY } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function AdminTabs() {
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
          fontSize: 10.5,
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
            Overview: LayoutDashboard,
            Complaints: ClipboardList,
            Workforce: HardHat,
            Reports: BarChart3,
            Profile: User,
          };
          const IconComponent = icons[route.name] || LayoutDashboard;
          return (
            <IconComponent
              size={20}
              color={color}
              strokeWidth={focused ? 2.4 : 1.9}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Overview" component={AdminDashboardScreen} />
      <Tab.Screen name="Complaints" component={AdminComplaintsScreen} />
      <Tab.Screen name="Workforce" component={WiremanManagementScreen} />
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
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
      />
    </Stack.Navigator>
  );
}
