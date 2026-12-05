import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../../shared/hooks/useAuthStore';
import { AuthStack } from './AuthStack';
import { PinAuthStack } from './PinAuthStack';
import { MainTabNavigator } from './MainTabNavigator';
import { SetPinScreen } from '../../features/auth/screens/SetPinScreen';
import { MembershipPaywallScreen } from '../../features/membership/screens/MembershipPaywallScreen';
import { Spinner } from '../../components/ui/Spinner';
import { useTranslation } from 'react-i18next';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { t } = useTranslation();
  const { user, isInitialized, hasPin, isPinUnlocked, isSubscriptionLocked } = useAuthStore();

  if (!isInitialized) {
    return <Spinner message={t('profileLoading')} />;
  }

  const isLocked = user ? isSubscriptionLocked() : false;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : !hasPin ? (
        <Stack.Screen name="SetPin" component={SetPinScreen} />
      ) : !isPinUnlocked ? (
        <Stack.Screen name="PinAuth" component={PinAuthStack} />
      ) : isLocked ? (
        <Stack.Screen name="MembershipPaywall" component={MembershipPaywallScreen} />
      ) : (
        <Stack.Screen name="Main" component={MainTabNavigator} />
      )}
    </Stack.Navigator>
  );
}
