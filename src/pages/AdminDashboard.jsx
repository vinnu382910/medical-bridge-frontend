import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { fetchAdminOverview, fetchManagedUsers, updateManagedUserStatus } from '../api/adminApi';
import AppShell from '../components/AppShell';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const StatCard = ({ label, value, color = 'primary' }) => (
  <div className="col-md-3">
    <div className={`card border-${color} shadow-sm h-100`}>
      <div className="card-body">
        <p className="text-muted small mb-1">{label}</p>
        <h4 className="mb-0">{value}</h4>
      </div>
    </div>
  </div>
);

const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ role: '', q: '' });
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const loadOverview = async () => {
    setLoadingOverview(true);
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load admin overview');
    } finally {
      setLoadingOverview(false);
    }
  };

  const loadUsers = async (page = 1, nextFilters = filters) => {
    setLoadingUsers(true);
    try {
      const data = await fetchManagedUsers({ page, limit: 10, ...nextFilters });
      setUsers(data.users || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load users');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadOverview();
    loadUsers(1, filters);
  }, []);

  const onApplyFilters = (event) => {
    event.preventDefault();
    loadUsers(1, filters);
  };

  const onToggleUserStatus = async (userId, currentStatus) => {
    try {
      await updateManagedUserStatus(userId, !currentStatus);
      toast.success(`User ${currentStatus ? 'deactivated' : 'activated'} successfully`);
      await loadUsers(pagination.page, filters);
      await loadOverview();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user status');
    }
  };

  return (
    <AppShell title="Admin Control Center">
      {loadingOverview ? (
        <Loader text="Loading platform metrics..." />
      ) : overview ? (
        <>
          <div className="row g-3 mb-4">
            <StatCard label="Doctors" value={overview.users?.doctorCount || 0} color="primary" />
            <StatCard label="Patients" value={overview.users?.patientCount || 0} color="success" />
            <StatCard label="Active Users" value={overview.users?.activeUsers || 0} color="info" />
            <StatCard label="Inactive Users" value={overview.users?.inactiveUsers || 0} color="warning" />
          </div>

          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <h5 className="mb-3">Appointment Monitoring</h5>
              <div className="d-flex flex-wrap gap-2">
                <span className="badge status-pending p-2">Pending: {overview.appointments?.pending || 0}</span>
                <span className="badge status-accepted p-2">Accepted: {overview.appointments?.accepted || 0}</span>
                <span className="badge status-rejected p-2">Rejected: {overview.appointments?.rejected || 0}</span>
                <span className="badge status-completed p-2">Completed: {overview.appointments?.completed || 0}</span>
              </div>
            </div>
          </div>

          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <h5 className="mb-3">Recent Appointments</h5>
              {overview.recentAppointments?.length ? (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Patient</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.recentAppointments.map((item) => (
                        <tr key={item._id}>
                          <td>{item.doctor?.name || '-'}</td>
                          <td>{item.patient?.name || '-'}</td>
                          <td>
                            <span className={`badge status-${item.status}`}>{item.status}</span>
                          </td>
                          <td>{new Date(item.slot?.date || item.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No appointments yet" subtitle="Appointments will appear once bookings start." />
              )}
            </div>
          </div>
        </>
      ) : null}

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <h5 className="mb-0">Manage Doctors & Patients</h5>
            <span className="text-muted small">Total users: {pagination.total || 0}</span>
          </div>

          <form className="row g-2 mb-3" onSubmit={onApplyFilters}>
            <div className="col-md-4">
              <input
                className="form-control"
                placeholder="Search by name or email"
                value={filters.q}
                onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filters.role}
                onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value }))}
              >
                <option value="">All roles</option>
                <option value="doctor">Doctor</option>
                <option value="patient">Patient</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-primary" type="submit">Apply</button>
            </div>
          </form>

          {loadingUsers ? (
            <Loader text="Loading users..." />
          ) : users.length === 0 ? (
            <EmptyState title="No users found" subtitle="Try changing filters." />
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Details</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((item) => (
                      <tr key={item._id}>
                        <td>{item.name}</td>
                        <td>{item.email}</td>
                        <td className="text-capitalize">{item.role}</td>
                        <td>
                          {item.role === 'doctor' && item.doctorProfile
                            ? `${item.doctorProfile.specialization} (${item.doctorProfile.experience} yrs)`
                            : '-'}
                        </td>
                        <td>
                          <span className={`badge ${item.isActive ? 'bg-success' : 'bg-secondary'}`}>
                            {item.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <button
                            className={`btn btn-sm ${item.isActive ? 'btn-outline-danger' : 'btn-outline-success'}`}
                            onClick={() => onToggleUserStatus(item._id, item.isActive)}
                          >
                            {item.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => loadUsers(pagination.page - 1, filters)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadUsers(pagination.page + 1, filters)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
};

export default AdminDashboard;
