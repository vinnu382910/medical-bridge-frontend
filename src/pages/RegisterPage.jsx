import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { DOCTOR_SPECIALIZATIONS } from '../utils/doctorSpecializations';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, loading } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'patient',
    specialization: DOCTOR_SPECIALIZATIONS[0],
    newSpecialization: '',
    experience: '',
    adminInviteCode: ''
  });

  const specializationOptions = useMemo(() => [...DOCTOR_SPECIALIZATIONS, 'Other'], []);

  const onChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: formData.role
    };

    if (formData.role === 'doctor') {
      payload.specialization = formData.specialization;
      payload.newSpecialization = formData.newSpecialization;
      payload.experience = Number(formData.experience);
    }

    if (formData.role === 'admin') {
      payload.adminInviteCode = formData.adminInviteCode;
    }

    try {
      const data = await register(payload);
      toast.success('Registration successful');
      const route = data.user.role === 'doctor' ? '/doctor' : data.user.role === 'admin' ? '/admin' : '/user';
      navigate(route);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="auth-page d-flex align-items-center justify-content-center">
      <div className="card auth-card shadow-lg border-0">
        <div className="card-body p-4 p-md-5">
          <h1 className="h4 mb-1 text-center">Create Medi Bridge Account</h1>
          <p className="text-center text-muted small mb-4">Start your healthcare journey with secure access.</p>
          <form onSubmit={onSubmit}>
            <div className="mb-3">
              <label className="form-label">Role</label>
              <select className="form-select" name="role" value={formData.role} onChange={onChange}>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Name</label>
              <input className="form-control" name="name" value={formData.name} onChange={onChange} required />
            </div>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                name="email"
                value={formData.email}
                onChange={onChange}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                name="password"
                minLength={6}
                value={formData.password}
                onChange={onChange}
                required
              />
            </div>
            {formData.role === 'doctor' && (
              <>
                <div className="mb-3">
                  <label className="form-label">Specialization</label>
                  <select
                    className="form-select"
                    name="specialization"
                    value={formData.specialization}
                    onChange={onChange}
                    required
                  >
                    {specializationOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                {formData.specialization === 'Other' && (
                  <div className="mb-3">
                    <label className="form-label">New Specialization</label>
                    <input
                      className="form-control"
                      name="newSpecialization"
                      value={formData.newSpecialization}
                      onChange={onChange}
                      placeholder="e.g. Sports Medicine"
                      required
                    />
                  </div>
                )}
                <div className="mb-4">
                  <label className="form-label">Experience (years)</label>
                  <input
                    type="number"
                    min={0}
                    className="form-control"
                    name="experience"
                    value={formData.experience}
                    onChange={onChange}
                    required
                  />
                </div>
              </>
            )}
            {formData.role === 'admin' && (
              <div className="mb-4">
                <label className="form-label">Admin Invite Code</label>
                <input
                  type="password"
                  className="form-control"
                  name="adminInviteCode"
                  value={formData.adminInviteCode}
                  onChange={onChange}
                  required
                />
              </div>
            )}
            <button className="btn btn-primary w-100 auth-action-btn" type="submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Register'}
            </button>
          </form>
          <p className="text-center small mt-3 mb-0">
            Already have an account? <Link to="/login">Login here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
