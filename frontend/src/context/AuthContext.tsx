import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, userApi } from '../services/api';
import type { FavoriteItem, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  favorites: FavoriteItem[];
  favoriteSmartphoneIds: Set<string>;
  favoriteMarketIds: Set<string>;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (fullName: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => void;
  refreshFavorites: () => Promise<void>;
  toggleSmartphoneFavorite: (smartphoneId: string) => Promise<boolean>;
  toggleMarketFavorite: (marketId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);

  const refreshFavorites = useCallback(async () => {
    const token = localStorage.getItem('ma_token');
    if (!token) {
      setFavorites([]);
      return;
    }
    try {
      const list = await userApi.getFavorites();
      setFavorites(list);
    } catch {
      setFavorites([]);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('ma_token');
    if (!token) {
      setLoading(false);
      return;
    }

    authApi
      .me()
      .then(async (profile) => {
        setUser(profile);
        await refreshFavorites();
      })
      .catch(() => {
        localStorage.removeItem('ma_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refreshFavorites]);

  const login = async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    localStorage.setItem('ma_token', data.token);
    setUser(data.user);
    await refreshFavorites();
    return data.user;
  };

  const register = async (fullName: string, email: string, password: string) => {
    const data = await authApi.register({ fullName, email, password });
    localStorage.setItem('ma_token', data.token);
    setUser(data.user);
    await refreshFavorites();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('ma_token');
    setUser(null);
    setFavorites([]);
  };

  const toggleSmartphoneFavorite = async (smartphoneId: string): Promise<boolean> => {
    if (!user) return false;
    await userApi.toggleFavorite({ smartphoneId });
    await refreshFavorites();
    return true;
  };

  const toggleMarketFavorite = async (marketId: string): Promise<boolean> => {
    if (!user) return false;
    await userApi.toggleFavorite({ marketId });
    await refreshFavorites();
    return true;
  };

  const favoriteSmartphoneIds = new Set(
    favorites.map((f) => f.smartphoneId).filter((id): id is string => Boolean(id))
  );
  const favoriteMarketIds = new Set(
    favorites.map((f) => f.marketId).filter((id): id is string => Boolean(id))
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        favorites,
        favoriteSmartphoneIds,
        favoriteMarketIds,
        login,
        register,
        logout,
        refreshFavorites,
        toggleSmartphoneFavorite,
        toggleMarketFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
