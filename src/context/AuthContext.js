import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import {
  mapAuthError,
  requestPasswordReset,
  registerCitizenAccount,
  signInWithCredentials,
  signOutUser,
} from '../services/authService';
import { subscribeToUserProfile } from '../services/userService';
import { registerForPushNotificationsAsync } from '../services/notificationService';
import { ROLES } from '../constants/roles';

const AuthContext = createContext(null);

const VALID_ROLES = new Set([ROLES.CITIZEN, ROLES.WIREMAN, ROLES.ADMIN]);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsInitializing(false);
      return undefined;
    }

    let unsubscribeProfile = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setUserProfile(null);
        setIsInitializing(false);
        return;
      }

      setUser(firebaseUser);
      unsubscribeProfile = subscribeToUserProfile(
        firebaseUser.uid,
        async (profile) => {
          if (!profile || profile.isActive === false || !VALID_ROLES.has(profile.role)) {
            setAuthError(
              profile?.isActive === false
                ? 'Your account has been deactivated by the administrator.'
                : 'Your municipal user profile is missing or invalid.'
            );
            await signOutUser();
            setUser(null);
            setUserProfile(null);
            setIsInitializing(false);
            return;
          }

          setUserProfile(profile);
          setIsInitializing(false);
          registerForPushNotificationsAsync(firebaseUser.uid).catch(() => {});
        },
        (error) => {
          setAuthError(mapAuthError(error));
          setIsInitializing(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);

  const clearError = () => setAuthError(null);

  const signIn = async (identifier, password) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { profile } = await signInWithCredentials(identifier, password);
      setUserProfile(profile);
      return { success: true };
    } catch (error) {
      const message = mapAuthError(error);
      setAuthError(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const registerCitizen = async (formData) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { profile } = await registerCitizenAccount(formData);
      setUserProfile(profile);
      return { success: true };
    } catch (error) {
      const message = mapAuthError(error);
      setAuthError(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const sendPasswordReset = async (email) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      await requestPasswordReset(email);
      return { success: true };
    } catch (error) {
      const message = mapAuthError(error);
      setAuthError(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    setIsLoading(true);
    try {
      await signOutUser();
      setUser(null);
      setUserProfile(null);
      setAuthError(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        role: userProfile?.role || null,
        isLoading,
        isInitializing,
        authError,
        isFirebaseConfigured,
        clearError,
        signIn,
        registerCitizen,
        sendPasswordReset,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
