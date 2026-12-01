import { router } from 'expo-router';
import SignupForm from '../src/components/SignupForm';
import { useAuth } from '../src/store/AuthContext';

// Thin route: the screen lives in SignupForm so it can be tested
// without the router. A correct signup signs the new account in
// (so Home can greet them by name) and replaces the stack with home.
export default function Signup() {
  const { signIn } = useAuth();
  return (
    <SignupForm
      onSignedUp={(userId) => {
        signIn(userId);
        router.replace('/home');
      }}
      onBackToLogin={() => router.replace('/login')}
    />
  );
}
