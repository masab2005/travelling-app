import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { ActivityIndicator, Appearance, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from '../src/store/AuthContext';
import { TripProvider } from '../src/store/TripContext';
import { THEME_MODE_STORAGE_KEY, theme } from '../src/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [themePreferenceReady, setThemePreferenceReady] = useState(Platform.OS === 'web');
  const [fontsLoaded, fontError] = useFonts({
    'Poppins-Regular': require('../assets/fonts/Poppins-Regular.ttf'),
    'Poppins-Medium': require('../assets/fonts/Poppins-Medium.ttf'),
    'Poppins-SemiBold': require('../assets/fonts/Poppins-SemiBold.ttf'),
    'Poppins-Bold': require('../assets/fonts/Poppins-Bold.ttf'),
  });

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    const restoreThemePreference = async () => {
      try {
        const savedMode = await AsyncStorage.getItem(THEME_MODE_STORAGE_KEY);
        if (savedMode === 'light' && Appearance.getColorScheme() !== 'light') {
          Appearance.setColorScheme('light');
          await reloadAppAsync('Restore SafeSafar light appearance');
        } else if (savedMode === 'system') {
          const before = Appearance.getColorScheme();
          Appearance.setColorScheme('auto');
          if (before !== Appearance.getColorScheme()) {
            await reloadAppAsync('Restore SafeSafar system appearance');
          }
        }
      } catch {
        // Expo Go or a host without OTA reload support can still use the app.
      }
      if (active) setThemePreferenceReady(true);
    };
    void restoreThemePreference();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && themePreferenceReady) void SplashScreen.hideAsync();
  }, [fontsLoaded, fontError, themePreferenceReady]);

  if ((!fontsLoaded && !fontError) || !themePreferenceReady) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.canvas, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={theme.colors.brand} />
      </View>
    );
  }

  return (
    <AuthProvider>
      <TripProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </TripProvider>
    </AuthProvider>
  );
}
