import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { bookAppointment, fetchDoctorSlots, fetchDoctors } from '../api/patientApi';
import AppShell from '../components/AppShell';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { DOCTOR_SPECIALIZATIONS } from '../utils/doctorSpecializations';

const BookAppointmentPage = () => {
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(searchParams.get('doctor') || '');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [filters, setFilters] = useState({
    name: '',
    specialization: ''
  });

  const loadDoctors = async (query = {}) => {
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

  useEffect(() => {
    loadDoctors();
  }, []);

  useEffect(() => {
    const loadSlots = async () => {
      if (!selectedDoctor || !date) {
        setSlots([]);
        return;
      }

      setLoadingSlots(true);
      try {
        const data = await fetchDoctorSlots(selectedDoctor, date);
        setSlots(data.slots || []);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to fetch slots');
      } finally {
        setLoadingSlots(false);
      }
    };

    loadSlots();
  }, [selectedDoctor, date]);

  const selectedDoctorObj = useMemo(
    () => doctors.find((doctor) => doctor._id === selectedDoctor),
    [doctors, selectedDoctor]
  );

  const onBook = async (slotId) => {
    if (!window.confirm('Confirm appointment booking for this slot?')) {
      return;
    }

    try {
      await bookAppointment({ doctorId: selectedDoctor, slotId });
      toast.success('Appointment booked successfully');
      const refreshed = await fetchDoctorSlots(selectedDoctor, date);
      setSlots(refreshed.slots || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Booking failed');
    }
  };

  const applyDoctorFilters = async (event) => {
    event.preventDefault();
    await loadDoctors(filters);
  };

  return (
    <AppShell title="Book Appointment">
      <div className="card shadow-sm mb-4 border-0">
        <div className="card-body">
          <h5 className="mb-3">Search Doctor</h5>
          <form className="row g-2" onSubmit={applyDoctorFilters}>
            <div className="col-md-5">
              <input
                className="form-control"
                placeholder="Doctor name"
                value={filters.name}
                onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="col-md-5">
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
            <div className="col-md-2 d-grid">
              <button className="btn btn-primary" type="submit">Find</button>
            </div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm mb-4 border-0">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-6">
              <label className="form-label">Select Doctor</label>
              <select
                className="form-select"
                value={selectedDoctor}
                onChange={(e) => setSelectedDoctor(e.target.value)}
              >
                <option value="">Choose a doctor</option>
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    Dr. {doctor.name} - {doctor.profile?.specialization}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Select Date</label>
              <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          {selectedDoctorObj && (
            <div className="mt-3 d-flex align-items-center gap-2">
              <div className="doctor-avatar small-avatar">{selectedDoctorObj.name?.charAt(0)?.toUpperCase()}</div>
              <p className="small text-muted mt-0 mb-0">
                {selectedDoctorObj.profile?.specialization} | {selectedDoctorObj.profile?.experience} years experience
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h5>Available Slots</h5>
          {loadingDoctors || loadingSlots ? (
            <Loader text="Loading available slots..." />
          ) : !selectedDoctor || !date ? (
            <EmptyState title="Select doctor and date" subtitle="Slots will be shown after selection." />
          ) : slots.length === 0 ? (
            <EmptyState title="No slots available" subtitle="Try another date or doctor." />
          ) : (
            <div className="row g-3 mt-1">
              {slots.map((slot) => (
                <div key={slot._id} className="col-md-4">
                  <div className={`slot-card border rounded-3 p-3 hover-lift ${slot.isBooked ? 'slot-booked' : ''}`}>
                    <div className="fw-semibold">{slot.startTime} - {slot.endTime}</div>
                    <div className="small text-muted mb-3">Duration: {slot.slotDuration} min</div>
                    <button
                      className="btn btn-sm btn-primary w-100 action-btn"
                      disabled={slot.isBooked}
                      onClick={() => onBook(slot._id)}
                    >
                      {slot.isBooked ? 'Booked' : 'Book Now'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
};

export default BookAppointmentPage;
