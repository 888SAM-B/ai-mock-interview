import axiosClient from './axiosClient';

export const interviewApi = {
  getCategories: async () => {
    const res = await axiosClient.get('/categories');
    return res.data.data;
  },
  createCategory: async (payload) => {
    const res = await axiosClient.post('/categories', payload);
    return res.data.data;
  },
  updateCategory: async (id, payload) => {
    const res = await axiosClient.put(`/categories/${id}`, payload);
    return res.data.data;
  },
  deleteCategory: async (id) => {
    const res = await axiosClient.delete(`/categories/${id}`);
    return res.data;
  },
  list: async () => {
    const res = await axiosClient.get('/interviews');
    return res.data.data;
  },
  generate: async (payload) => {
    const res = await axiosClient.post('/interviews/generate', payload);
    return res.data.data;
  },
  getById: async (id) => {
    const res = await axiosClient.get(`/interviews/${id}`);
    return res.data.data;
  },
  saveAnswer: async (interviewId, questionId, payload) => {
    const res = await axiosClient.patch(`/interviews/${interviewId}/answers/${questionId}`, payload);
    return res.data.data;
  },
  updateProgress: async (interviewId, currentQuestionIndex) => {
    const res = await axiosClient.patch(`/interviews/${interviewId}/progress`, {
      currentQuestionIndex,
    });
    return res.data.data;
  },
  complete: async (interviewId) => {
    const res = await axiosClient.post(`/interviews/${interviewId}/complete`);
    return res.data.data;
  },
  getResults: async (interviewId) => {
    const res = await axiosClient.get(`/interviews/${interviewId}/results`);
    return res.data.data;
  },
  remove: async (interviewId) => {
    const res = await axiosClient.delete(`/interviews/${interviewId}`);
    return res.data;
  },
};
