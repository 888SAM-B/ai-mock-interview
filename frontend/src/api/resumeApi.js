import axiosClient from './axiosClient';

export const resumeApi = {
  analyze: async (formData, onUploadProgress) => {
    const res = await axiosClient.post('/resumes/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return res.data.data;
  },
  list: async () => {
    const res = await axiosClient.get('/resumes');
    return res.data.data;
  },
  getById: async (id) => {
    const res = await axiosClient.get(`/resumes/${id}`);
    return res.data.data;
  },
  downloadFile: async (id, fileName = 'resume.pdf') => {
    const res = await axiosClient.get(`/resumes/${id}/file`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  remove: async (id) => {
    const res = await axiosClient.delete(`/resumes/${id}`);
    return res.data;
  },
};
