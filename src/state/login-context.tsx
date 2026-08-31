import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type LoginContextValue = {
  developmentLoginSession?: string;
  setDevelopmentLoginSession: (session: string) => void;
  clearDevelopmentLoginSession: () => void;
};

const LoginContext = createContext<LoginContextValue | null>(null);

export function LoginProvider({ children }: { children: ReactNode }) {
  const [developmentLoginSession, setDevelopmentLoginSession] = useState<string>();
  const value = useMemo<LoginContextValue>(() => ({
    developmentLoginSession,
    setDevelopmentLoginSession,
    clearDevelopmentLoginSession: () => setDevelopmentLoginSession(undefined),
  }), [developmentLoginSession]);
  return <LoginContext.Provider value={value}>{children}</LoginContext.Provider>;
}

export function useLogin() {
  const context = useContext(LoginContext);
  if (!context) throw new Error('useLogin must be used inside LoginProvider');
  return context;
}
