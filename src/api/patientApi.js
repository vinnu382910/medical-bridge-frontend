import axiosInstance from './axiosInstance';

export const fetchDoctors = async (params = {}) => {
  const { data } = await axiosInstance.get('/doctors', { params });
  return data;
};

export const fetchDoctorSlots = async (doctorId, date) => {
  const { data } = await axiosInstance.get(`/doctors/${doctorId}/slots`, {
    params: { date }
  });
  return data;
};

export const bookAppointment = async (payload) => {
  const { data } = await axiosInstance.post('/appointments', payload);
  return data;
};

export const fetchUserAppointments = async () => {
  const { data } = await axiosInstance.get('/user/appointments');
  return data;
};