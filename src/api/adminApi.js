import axiosInstance from './axiosInstance';

export const fetchAdminOverview = async () => {
  const { data } = await axiosInstance.get('/admin/overview');
  return data;
};

export const fetchManagedUsers = async (params = {}) => {
  const { data } = await axiosInstance.get('/admin/users', { params });
  return data;
};

export const updateManagedUserStatus = async (id, isActive) => {
  const { data } = await axiosInstance.put(`/admin/users/${id}/status`, { isActive });
  return data;
};
