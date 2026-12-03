'use client';

import { createContext, useContext } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const { data: session, status } = useSession();

  const user = session?.user || null;
  const loading = status === 'loading';

  const login = async (credentials) => {
    const result = await signIn('credentials', {
      username: credentials.username,
      password: credentials.password,
      redirect: false,
    });

    if (result?.ok) {
      return { success: true };
    }
    return {
      success: false,
      error: 'Invalid username or password',
    };
  };

  const logout = async () => {
    await signOut({ callbackUrl: '/login' });
  };

  const isAdmin = () => user?.role === 'admin';
  const isLibrarian = () => user?.role === 'librarian';
  const isStudent = () => user?.role === 'student';
  const canManageBooks = () => isAdmin() || isLibrarian();
  const canManageUsers = () => isAdmin();

  const value = {
    user,
    loading,
    login,
    logout,
    isAdmin,
    isLibrarian,
    isStudent,
    canManageBooks,
    canManageUsers,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
