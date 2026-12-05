import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PinLoginScreen } from '../../features/auth/screens/PinLoginScreen';
import { ForgotPinScreen } from '../../features/auth/screens/ForgotPinScreen';

const Stack = createNativeStackNavigator();

export function PinAuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PinLogin" component={PinLoginScreen} />
      <Stack.Screen name="ForgotPin" component={ForgotPinScreen} />
    </Stack.Navigator>
  );
}
