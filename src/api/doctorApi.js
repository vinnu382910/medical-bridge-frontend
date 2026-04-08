import axiosInstance from './axiosInstance';

export const createDoctorSlot = async (payload) => {
  const { data } = await axiosInstance.post('/doctor/slots', payload);
  return data;
};

export const fetchDoctorAppointments = async (status = '') => {
  const query = status ? `?status=${status}` : '';
  const { data } = await axiosInstance.get(`/doctor/appointments${query}`);
  return data;
};

export const updateAppointmentStatus = async (appointmentId, status) => {
  const { data } = await axiosInstance.put(`/doctor/appointment/${appointmentId}/status`, { status });
  return data;
};

export const fetchDoctorProfile = async () => {
  const { data } = await axiosInstance.get('/doctor/profile');
  return data;
};

export const updateDoctorProfile = async (payload) => {
  const { data } = await axiosInstance.put('/doctor/profile', payload);
  return data;
};