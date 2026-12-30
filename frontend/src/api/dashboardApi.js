import axiosClient from './axiosClient';

export const dashboardApi = {
  getOverview: async () => {
    const res = await axiosClient.get('/dashboard/overview');
    return res.data.data;
  },
};
