import React, { useState, useEffect, useCallback } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './services/firebase';

import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import ContactsScreen from './screens/ContactsScreen';
import HistoryScreen from './screens/HistoryScreen';
import { StatusBar } from 'expo-status-bar';

const Stack = createNativeStackNavigator();

const THEME = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: '#00d4ff',
    background: '#060b18',
    card: '#0b1226',
    text: '#e8f0fe',
    border: 'rgba(255,255,255,0.08)',
    notification: '#ff1744',
  },
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  if (loading) {
    return null; // splash handled by Expo
  }

  return (
    <>
      <StatusBar style="light" />
      <NavigationContainer theme={THEME}>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#0b1226' },
            headerTintColor: '#e8f0fe',
            headerTitleStyle: { fontWeight: '700', fontSize: 17 },
            contentStyle: { backgroundColor: '#060b18' },
          }}
        >
          {user ? (
            <>
              <Stack.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={{ title: 'MedTelemetry' }}
              />
              <Stack.Screen name="Contacts" component={ContactsScreen} options={{ title: 'Emergency Contacts' }} />
              <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Alert History' }} />
            </>
          ) : (
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
