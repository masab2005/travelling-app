import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import SplashScreen from '../src/components/SplashScreen';
import { useAuth } from '../src/store/AuthContext';

// Wait for mock-session restoration before choosing the initial route.
export default function Index() {
  const { currentUser, sessionStatus } = useAuth();
  const [splashFinished, setSplashFinished] = useState(false);

  useEffect(() => {
    if (!splashFinished || sessionStatus === 'loading') {
      return;
    }
    router.replace(currentUser === null ? '/login' : '/home');
  }, [currentUser, sessionStatus, splashFinished]);

  return <SplashScreen onFinish={() => setSplashFinished(true)} />;
}
