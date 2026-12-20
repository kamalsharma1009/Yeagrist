import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../constants/roles';
import AuthNavigator from './AuthNavigator';
import CitizenNavigator from './CitizenNavigator';
import WiremanNavigator from './WiremanNavigator';
import AdminNavigator from './AdminNavigator';
import { COLORS } from '../theme';

/**
 * RootNavigator enforces role-based routing from authenticated Firestore user profile.
 * Unauthenticated users only see AuthNavigator.
 * Role-specific navigators cannot be bypassed from client navigation state.
 */
export default function RootNavigator() {
  const { user, userProfile, role, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!user || !userProfile || userProfile.isActive === false) {
    return <AuthNavigator />;
  }

  switch (role) {
    case ROLES.CITIZEN:
      return <CitizenNavigator />;
    case ROLES.WIREMAN:
      return <WiremanNavigator />;
    case ROLES.ADMIN:
      return <AdminNavigator />;
    default:
      return <AuthNavigator />;
  }
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});
