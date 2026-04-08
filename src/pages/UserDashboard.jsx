import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { fetchDoctors, fetchUserAppointments } from '../api/patientApi';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { DOCTOR_SPECIALIZATIONS } from '../utils/doctorSpecializations';
import doctorTeamIllustration from '../assets/doctor-team.svg';

const UserDashboard = () => {
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [filters, setFilters] = useState({
    name: '',
    specialization: '',
    date: '',
    time: '',
    minExperience: '',
    sortBy: 'availability'
  });

  const loadDoctors = async (query = filters) => {
    setLoadingDoctors(true);
    try {
      const data = await fetchDoctors(query);
      setDoctors(data.doctors || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch doctors');
    } finally {
      setLoadingDoctors(false);
    }
  };

  const loadAppointments = async () => {
    setLoadingAppointments(true);
    try {
      const data = await fetchUserAppointments();
      setAppointments(data.appointments || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch appointments');
    } finally {
      setLoadingAppointments(false);
    }
  };

  useEffect(() => {
    loadDoctors();
    loadAppointments();
  }, []);

  const pastAppointments = useMemo(() => {
    const now = new Date();
    return appointments.filter((item) => new Date(item.slot?.date) < now);
  }, [appointments]);

  const applyFilters = (event) => {
    event.preventDefault();
    loadDoctors(filters);
  };

  const onQuickSpecialization = (specialization) => {
    const nextFilters = { ...filters, specialization };
    setFilters(nextFilters);
    loadDoctors(nextFilters);
  };

  const resetFilters = () => {
    const clean = {
      name: '',
      specialization: '',
      date: '',
      time: '',
      minExperience: '',
      sortBy: 'availability'
    };
    setFilters(clean);
    loadDoctors(clean);
  };

  return (
    <AppShell title="Patient Dashboard">
      <div className="card hero-card shadow-sm mb-4 border-0">
        <div className="card-body p-4">
          <div className="row align-items-center g-3">
            <div className="col-lg-8">
              <h4 className="mb-1">Find the right specialist faster</h4>
              <p className="text-muted mb-0">Use smart filters by specialization, time, and experience to book confidently.</p>
            </div>
            <div className="col-lg-4 text-lg-end">
              <img src={doctorTeamIllustration} alt="Doctor team" className="hero-illustration mb-2" />
              <div>
                <span className="badge bg-light text-primary fs-6 px-3 py-2">{doctors.length} Doctors Available</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4 border-0">
        <div className="card-body">
          <h5>Find Doctors</h5>
          <form className="row g-2" onSubmit={applyFilters}>
            <div className="col-md-3">
              <input
                className="form-control"
                placeholder="Search by doctor name"
                value={filters.name}
                onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filters.specialization}
                onChange={(e) => setFilters((prev) => ({ ...prev, specialization: e.target.value }))}
              >
                <option value="">All Specializations</option>
                {DOCTOR_SPECIALIZATIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <input
                type="number"
                min={0}
                className="form-control"
                placeholder="Min Exp"
                value={filters.minExperience}
                onChange={(e) => setFilters((prev) => ({ ...prev, minExperience: e.target.value }))}
              />
            </div>
            <div className="col-md-2">
              <input
                type="date"
                className="form-control"
                value={filters.date}
                onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="col-md-2">
              <input
                type="time"
                className="form-control"
                value={filters.time}
                onChange={(e) => setFilters((prev) => ({ ...prev, time: e.target.value }))}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={filters.sortBy}
                onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value }))}
              >
                <option value="availability">Sort: Most Available</option>
                <option value="experience">Sort: Experience</option>
                <option value="name">Sort: Name</option>
              </select>
            </div>
            <div className="col-md-3 d-grid">
              <button className="btn btn-primary" type="submit">Apply Filters</button>
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-outline-secondary" type="button" onClick={resetFilters}>Reset</button>
            </div>
          </form>

          <div className="d-flex gap-2 flex-wrap mt-3">
            {DOCTOR_SPECIALIZATIONS.slice(0, 6).map((item) => (
              <button key={item} className="btn btn-sm btn-light quick-chip" type="button" onClick={() => onQuickSpecialization(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h5 className="mb-3">Doctors</h5>
              {loadingDoctors ? (
                <Loader text="Loading doctors and availability..." />
              ) : doctors.length === 0 ? (
                <EmptyState title="No doctors found" subtitle="Try changing your filters and search terms." />
              ) : (
                <div className="d-grid gap-3">
                  {doctors.map((doctor) => (
                    <div key={doctor._id} className="doctor-card border rounded-3 p-3 hover-lift">
                      <div className="d-flex align-items-start justify-content-between gap-3">
                        <div className="d-flex gap-3">
                          <div className="doctor-avatar">{doctor.name?.charAt(0)?.toUpperCase() || 'D'}</div>
                          <div>
                            <h6 className="mb-1">Dr. {doctor.name}</h6>
                            <p className="text-muted mb-1">{doctor.profile?.specialization}</p>
                            <p className="small mb-2">Experience: {doctor.profile?.experience} years</p>
                            <p className="small text-muted mb-0">Available slots: {doctor.availableSlots?.length || 0}</p>
                          </div>
                        </div>
                        <Link className="btn btn-sm btn-primary action-btn" to={`/book?doctor=${doctor._id}`}>
                          Book Now
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card shadow-sm mb-4 border-0">
            <div className="card-body">
              <h5 className="mb-3">My Appointments</h5>
              {loadingAppointments ? (
                <Loader text="Loading your appointments..." />
              ) : appointments.length === 0 ? (
                <EmptyState title="No appointments yet" subtitle="Your booked appointments will appear here." />
              ) : (
                <ul className="list-group list-group-flush">
                  {appointments.slice(0, 5).map((appt) => (
                    <li key={appt._id} className="list-group-item px-0">
                      <strong>Dr. {appt.doctor?.name}</strong>
                      <div className="small text-muted">
                        {new Date(appt.slot?.date).toLocaleDateString()} | {appt.slot?.startTime} - {appt.slot?.endTime}
                      </div>
                      <span className={`badge status-${appt.status} mt-1`}>{appt.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h6>Appointment History</h6>
              <p className="small text-muted mb-0">Past appointments: {pastAppointments.length}</p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default UserDashboard;
