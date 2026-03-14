import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface User {
  id: string;
  phone: string;
  name: string;
  email: string;
  joinedAt: string;
  subscription?: 'free' | 'premium_monthly' | 'premium_annual';
  expiry?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (phone: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  upgradeSubscription: (plan: 'monthly' | 'annual') => Promise<void>;
  isPremium: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_KEY = "getrail_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const stored = await AsyncStorage.getItem(AUTH_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load user", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(phone: string, name?: string) {
    const newUser: User = {
      id: `user_${Date.now()}`,
      phone,
      name: name || `User ${phone.slice(-4)}`,
      email: "",
      joinedAt: new Date().toISOString(),
      subscription: 'free' as const,
    };
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(newUser));
    setUser(newUser);
  }

  async function logout() {
    await AsyncStorage.removeItem(AUTH_KEY);
    setUser(null);
  }

  async function updateProfile(data: Partial<User>) {
    if (!user) return;
    const updated = { ...user, ...data };
    await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(updated));
    setUser(updated);
  }

  async function upgradeSubscription(plan: 'monthly' | 'annual') {
    if (!user) return;
    const days = plan === 'monthly' ? 30 : 365;
    const expiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    await updateProfile({ subscription: `premium_${plan}` as const, expiry });
    // Haptics sim
  }

  const isPremium = !!(user?.subscription && user.subscription !== 'free' && user.expiry && new Date(user.expiry) > new Date());


  const value = useMemo(
    () => ({ 
      user, 
      isLoading, 
      login, 
      logout, 
      updateProfile,
      upgradeSubscription,
      isPremium,
     }),
    [user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
