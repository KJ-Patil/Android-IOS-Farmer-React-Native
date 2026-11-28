import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../../shared/hooks/useAuthStore';
import { AuthStack } from './AuthStack';
import { MainTabNavigator } from './MainTabNavigator';
import { MembershipPaywallScreen } from '../../features/membership/screens/MembershipPaywallScreen';
import { Spinner } from '../../components/ui/Spinner';
import { useTranslation } from 'react-i18next';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { t } = useTranslation();
  const { user, isInitialized, isSubscriptionLocked } = useAuthStore();

  if (!isInitialized) {
    return <Spinner message={t('profileLoading')} />;
  }

  const isLocked = user ? isSubscriptionLocked() : false;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        isLocked ? (
          <Stack.Screen name="MembershipPaywall" component={MembershipPaywallScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabNavigator} />
        )
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}
