/**
 * Authentication Context
 * Manages user authentication state across the app
 */
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing auth on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (token) {
        const { data } = await authAPI.getMe();
        setUser(data);
      }
    } catch (error) {
      // Token invalid or expired
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    const { data } = await authAPI.login({ username, password });
    
    await AsyncStorage.setItem('accessToken', data.access);
    await AsyncStorage.setItem('refreshToken', data.refresh);
    
    const { data: userData } = await authAPI.getMe();
    setUser(userData);
    
    return userData;
  };

  const register = async (username, email, password) => {
    await authAPI.register({
      username,
      email,
      password,
      password_confirm: password,
    });
    
    // Auto-login after registration
    return login(username, password);
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
    setUser(null);
  };

  const updateUser = async (data) => {
    const { data: userData } = await authAPI.updateMe(data);
    setUser(userData);
    return userData;
  };

  const refreshUser = async () => {
    const { data } = await authAPI.getMe();
    setUser(data);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
