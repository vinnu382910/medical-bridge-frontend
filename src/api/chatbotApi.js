import axiosInstance from './axiosInstance';

export const sendChatbotMessage = async (payload) => {
  const { data } = await axiosInstance.post('/chatbot', payload);
  return data;
};

export const getChatbotHistory = async () => {
  const { data } = await axiosInstance.get('/chatbot/history');
  return data;
};