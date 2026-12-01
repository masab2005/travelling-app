import { Stack } from 'expo-router';
import { AuthProvider } from '../src/store/AuthContext';
import { TripProvider } from '../src/store/TripContext';

// The route map is the app/ folder. Header is off everywhere: screens
// draw their own top bar per DESIGN.md, never the platform default.
// AuthProvider sits above the stack so the login and signup screens
// share one account list.
export default function RootLayout() {
  return (
    <AuthProvider>
      <TripProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </TripProvider>
    </AuthProvider>
  );
}
