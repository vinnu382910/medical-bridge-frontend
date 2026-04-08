import axiosInstance from './axiosInstance';

export const getUserPreferences = async () => {
  const { data } = await axiosInstance.get('/user/preferences');
  return data;
};

export const updateUserPreferences = async (payload) => {
  const { data } = await axiosInstance.put('/user/preferences', payload);
  return data;
};