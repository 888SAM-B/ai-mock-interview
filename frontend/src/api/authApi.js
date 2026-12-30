import axiosClient from './axiosClient';

export const authApi = {
  getConfig: async () => {
    const res = await axiosClient.get('/auth/config', { skipAuthRedirect: true });
    return res.data.data;
  },
  register: async (payload) => {
    const res = await axiosClient.post('/auth/register', payload, { skipAuthRedirect: true });
    return res.data.data;
  },
  login: async (payload) => {
    const res = await axiosClient.post('/auth/login', payload, { skipAuthRedirect: true });
    return res.data.data;
  },
  googleAuth: async (credential) => {
    const res = await axiosClient.post('/auth/google', { credential }, { skipAuthRedirect: true });
    return res.data.data;
  },
  me: async () => {
    const res = await axiosClient.get('/auth/me');
    return res.data.data.user;
  },
};
