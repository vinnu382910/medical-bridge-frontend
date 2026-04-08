import axiosInstance from './axiosInstance';

export const fetchChatAppointments = async () => {
  const { data } = await axiosInstance.get('/chat/appointments');
  return data;
};

export const fetchChatMessages = async (appointmentId, params = {}) => {
  const { data } = await axiosInstance.get(`/chat/${appointmentId}/messages`, { params });
  return data;
};

export const sendChatMessage = async (payload) => {
  const { data } = await axiosInstance.post('/chat/send', payload);
  return data;
};

export const markChatSeen = async (appointmentId) => {
  const { data } = await axiosInstance.put(`/chat/${appointmentId}/seen`);
  return data;
};