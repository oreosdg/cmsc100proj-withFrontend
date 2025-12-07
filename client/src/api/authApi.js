import { fetchClient } from './fetchClient';

export const login = (email, password) =>
  fetchClient('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
export const logout = () =>
  fetchClient('/auth/logout', { method: 'POST' });
