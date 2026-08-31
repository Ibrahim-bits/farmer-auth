import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { RegistrationProvider } from '@/state/registration-context';
import { LoginProvider } from '@/state/login-context';

export default function RootLayout() {
  return (
    <RegistrationProvider>
      <LoginProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </LoginProvider>
    </RegistrationProvider>
  );
}
