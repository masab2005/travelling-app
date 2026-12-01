import { router } from 'expo-router';
import LoginForm from '../src/components/LoginForm';
import { useAuth } from '../src/store/AuthContext';

// Thin route: the screen lives in LoginForm so it can be tested
// without the router. A correct login signs the user in (so Home
// can greet them by name) and replaces the stack with home.
export default function Login() {
  const { signIn } = useAuth();
  return (
    <LoginForm
      onLoggedIn={(userId) => {
        signIn(userId);
        router.replace('/home');
      }}
      onCreateAccount={() => router.push('/signup')}
    />
  );
}
