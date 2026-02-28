import { apiClient } from '../lib/apiClient';
import type { LoginRequest, RegisterRequest, TokenResponse } from '../types/api';

export const register = async (payload: RegisterRequest) => {
  const { data } = await apiClient.post<TokenResponse>('/api/auth/register', payload);
  return data;
};

export const login = async (payload: LoginRequest) => {
  const { data } = await apiClient.post<TokenResponse>('/api/auth/login', payload);
  return data;
};
