import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth as authApi } from '../api/client';
import { getDemoUser, isDemoLogin } from '../config/demoAccounts';

const DEMO_USER_KEY = 'macite_demo_user';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('macite_token');
    const demoUser = localStorage.getItem(DEMO_USER_KEY);
    if (token) {
      authApi
        .me()
        .then((data) => setUser(data))
        .catch(() => {
          localStorage.removeItem('macite_token');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else if (demoUser) {
      try {
        setUser(JSON.parse(demoUser));
      } catch (_) {
        localStorage.removeItem(DEMO_USER_KEY);
      }
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (loginId, password) => {
    if (isDemoLogin(loginId, password)) {
      const u = getDemoUser(loginId, password);
      localStorage.setItem(DEMO_USER_KEY, JSON.stringify(u));
      setUser(u);
      return u;
    }
    const { token, user: u } = await authApi.login(loginId, password);
    localStorage.removeItem(DEMO_USER_KEY);
    localStorage.setItem('macite_token', token);
    setUser(u);
    return u;
  };

  const register = async ({ firstName, lastName, email, phone, password }) => {
    const { token, user: u } = await authApi.register({
      firstName,
      lastName,
      email,
      phone: phone || null,
      password,
    });
    localStorage.removeItem(DEMO_USER_KEY);
    localStorage.setItem('macite_token', token);
    setUser(u);
    return u;
  };

  const loginWithGoogle = async (credential) => {
    const { token, user: u } = await authApi.googleAuth(credential);
    localStorage.removeItem(DEMO_USER_KEY);
    localStorage.setItem('macite_token', token);
    setUser(u);
    return u;
  };

  const logout = () => {
    localStorage.removeItem('macite_token');
    localStorage.removeItem(DEMO_USER_KEY);
    setUser(null);
  };

  const refreshMe = async () => {
    if (localStorage.getItem(DEMO_USER_KEY)) {
      const u = JSON.parse(localStorage.getItem(DEMO_USER_KEY));
      setUser(u);
      return u;
    }
    const data = await authApi.me();
    setUser(data);
    return data;
  };

  const updatePresence = async (presenceStatus) => {
    if (localStorage.getItem(DEMO_USER_KEY)) {
      setUser((prev) => {
        if (!prev) return null;
        const next = { ...prev, presenceStatus };
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(next));
        return next;
      });
      return;
    }
    await authApi.updatePresence(presenceStatus);
    setUser((prev) => (prev ? { ...prev, presenceStatus } : null));
  };

  /** Pseudo chat (mode anonyme). `null` ou '' pour effacer. */
  const updateChatPseudo = async (chatPseudo) => {
    const cleared = chatPseudo == null || String(chatPseudo).trim() === '';
    const value = cleared ? null : String(chatPseudo).trim().slice(0, 32);
    if (localStorage.getItem(DEMO_USER_KEY)) {
      setUser((prev) => {
        if (!prev) return null;
        const next = { ...prev, chatPseudo: value };
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(next));
        return next;
      });
      return { chatPseudo: value };
    }
    const data = await authApi.updateProfile({
      chatPseudo: cleared ? null : String(chatPseudo).trim(),
    });
    setUser((prev) => (prev ? { ...prev, chatPseudo: data.chatPseudo ?? null } : null));
    return data;
  };

  /** Fichier image ; en démo → data URL stockée dans user.avatarUrl */
  const uploadProfileAvatar = async (file) => {
    if (!file) return null;
    if (localStorage.getItem(DEMO_USER_KEY)) {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setUser((prev) => {
        if (!prev) return null;
        const next = { ...prev, avatarUrl: dataUrl };
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(next));
        return next;
      });
      return { avatarUrl: dataUrl };
    }
    const fd = new FormData();
    fd.append('avatar', file, file.name);
    const data = await authApi.uploadAvatar(fd);
    setUser((prev) => (prev ? { ...prev, avatarUrl: data.avatarUrl } : null));
    return data;
  };

  const removeProfileAvatar = async () => {
    if (localStorage.getItem(DEMO_USER_KEY)) {
      setUser((prev) => {
        if (!prev) return null;
        const next = { ...prev, avatarUrl: null };
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(next));
        return next;
      });
      return { avatarUrl: null };
    }
    await authApi.deleteAvatar();
    setUser((prev) => (prev ? { ...prev, avatarUrl: null } : null));
    return { avatarUrl: null };
  };

  const isAdmin = user && (user.role === 'super_admin' || user.role === 'concierge');
  const isResident = user && user.role === 'resident';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshMe,
        updatePresence,
        updateChatPseudo,
        uploadProfileAvatar,
        removeProfileAvatar,
        isAdmin,
        isResident,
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
