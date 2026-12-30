import { createContext, useContext, useState, type ReactNode } from 'react';
import { authService, type AuthResult } from '../../services/authService';
import type { PublicUser } from '../../types';

interface AuthContextValue {
  user: PublicUser | null;
  login: (username: string, password: string) => AuthResult;
  logout: () => void;
  updateProfile: (payload: {
    nama: string;
    username?: string;
    fotoUrl?: string | null;
  }) => AuthResult;
  changePassword: (oldPassword: string, newPassword: string) => AuthResult<true>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => authService.getCurrentUser());

  const login = (username: string, password: string): AuthResult => {
    const result = authService.login(username, password);
    if (result.ok && result.data) {
      setUser(result.data);
    }
    return result;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const updateProfile = (payload: {
    nama: string;
    username?: string;
    fotoUrl?: string | null;
  }): AuthResult => {
    if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };
    const result = authService.updateOwnProfile(user.id, payload);
    if (result.ok && result.data) {
      setUser(result.data);
    }
    return result;
  };

  const changePassword = (oldPassword: string, newPassword: string): AuthResult<true> => {
    if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };
    return authService.changeOwnPassword(user.id, oldPassword, newPassword);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
