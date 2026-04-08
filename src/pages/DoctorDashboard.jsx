import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  createDoctorSlot,
  fetchDoctorAppointments,
  fetchDoctorProfile,
  updateAppointmentStatus,
  updateDoctorProfile
} from '../api/doctorApi';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';

const DoctorDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [slotForm, setSlotForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    slotDuration: 30
  });
  const [profileForm, setProfileForm] = useState({ specialization: '', experience: 0 });

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const data = await fetchDoctorAppointments();
      setAppointments(data.appointments || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch appointments');
    } finally {
      setLoading(false);
    }
  };

  const loadProfile = async () => {
    try {
      const data = await fetchDoctorProfile();
      setProfileForm({
        specialization: data.profile?.specialization || '',
        experience: data.profile?.experience ?? 0
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch profile');
    }
  };

  useEffect(() => {
    loadAppointments();
    loadProfile();
  }, []);

  const visibleAppointments = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return appointments.filter((appt) => appt.status === statusFilter);
  }, [appointments, statusFilter]);

  const onSlotChange = (event) => {
    setSlotForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const createSlotHandler = async (event) => {
    event.preventDefault();
    try {
      await createDoctorSlot({ ...slotForm, slotDuration: Number(slotForm.slotDuration) });
      toast.success('Time slot created');
      setSlotForm({ date: '', startTime: '', endTime: '', slotDuration: 30 });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create slot');
    }
  };

  const updateStatusHandler = async (appointmentId, status) => {
    try {
      await updateAppointmentStatus(appointmentId, status);
      toast.success(`Appointment ${status}`);
      await loadAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const saveProfileHandler = async (event) => {
    event.preventDefault();
    try {
      await updateDoctorProfile({
        specialization: profileForm.specialization,
        experience: Number(profileForm.experience)
      });
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    }
  };

  return (
    <AppShell title="Doctor Dashboard">
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card shadow-sm">
            <div className="card-body">
              <h5>Create Available Slot</h5>
              <form onSubmit={createSlotHandler}>
                <input className="form-control mb-2" type="date" name="date" value={slotForm.date} onChange={onSlotChange} required />
                <input className="form-control mb-2" type="time" name="startTime" value={slotForm.startTime} onChange={onSlotChange} required />
                <input className="form-control mb-2" type="time" name="endTime" value={slotForm.endTime} onChange={onSlotChange} required />
                <input className="form-control mb-3" type="number" min={5} name="slotDuration" value={slotForm.slotDuration} onChange={onSlotChange} />
                <button className="btn btn-primary w-100" type="submit">Save Slot</button>
              </form>
            </div>
          </div>
          <div className="card shadow-sm mt-4">
            <div className="card-body">
              <h5>Profile Management</h5>
              <form onSubmit={saveProfileHandler}>
                <input
                  className="form-control mb-2"
                  placeholder="Specialization"
                  value={profileForm.specialization}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, specialization: e.target.value }))}
                  required
                />
                <input
                  className="form-control mb-3"
                  type="number"
                  min={0}
                  placeholder="Experience"
                  value={profileForm.experience}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, experience: e.target.value }))}
                  required
                />
                <button className="btn btn-outline-primary w-100" type="submit">Update Profile</button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Appointments</h5>
                <select
                  className="form-select form-select-sm w-auto"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All</option>
                  <option value="pending">Pending</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {loading ? (
                <Loader text="Loading appointments..." />
              ) : visibleAppointments.length === 0 ? (
                <EmptyState
                  title="No appointments found"
                  subtitle="Appointments will appear here once patients start booking."
                />
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleAppointments.map((appointment) => (
                        <tr key={appointment._id}>
                          <td>{appointment.patient?.name || '-'}</td>
                          <td>{new Date(appointment.slot?.date).toLocaleDateString()}</td>
                          <td>
                            {appointment.slot?.startTime} - {appointment.slot?.endTime}
                          </td>
                          <td>
                            <span className={`badge status-${appointment.status}`}>{appointment.status}</span>
                          </td>
                          <td className="d-flex flex-wrap gap-2">
                            <button
                              className="btn btn-sm btn-success"
                              onClick={() => updateStatusHandler(appointment._id, 'accepted')}
                              disabled={appointment.status !== 'pending'}
                            >
                              Accept
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => updateStatusHandler(appointment._id, 'rejected')}
                              disabled={appointment.status !== 'pending'}
                            >
                              Reject
                            </button>
                            <button
                              className="btn btn-sm btn-secondary"
                              onClick={() => updateStatusHandler(appointment._id, 'completed')}
                              disabled={appointment.status !== 'accepted'}
                            >
                              Complete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default DoctorDashboard;