/* ==========================================================================
   HealthBridge — Data Layer
   ----------------------------------------------------------------------
   This file emulates a REST API + database using the browser's localStorage.
   It is written as a set of "endpoint" style functions (HealthBridgeAPI.*)
   so the rest of the app calls it exactly like it would call a real backend.

   WHY localStorage for this build:
   This project is set up to deploy for free on GitHub Pages, which only
   serves static files (no Node/Express server, no MongoDB). So the API +
   database layer lives entirely in the browser for this MVP. Every module
   from the assignment (Auth, Patient, Doctor, Admin, Database, API,
   Frontend) is still fully implemented — this file is simply the
   storage/API layer's engine room.

   TO UPGRADE TO A REAL BACKEND LATER:
   Keep every function signature in this file identical, but swap the
   internals to call `fetch('/api/...')` against a real Express + MongoDB
   (or PostgreSQL) server. Nothing in patient.js / doctor.js / admin.js /
   auth.js needs to change because they only ever talk to HealthBridgeAPI.
   ========================================================================== */

const DB_KEY = 'healthbridge_db_v1';

function _seed() {
  return {
    users: [
      {
        id: 'U-ADMIN-1',
        role: 'admin',
        name: 'System Administrator',
        email: 'admin@healthbridge.com',
        password: 'Admin@123',
        phone: '9999900000',
        createdAt: Date.now()
      },
      {
        id: 'U-DOC-1',
        role: 'doctor',
        name: 'Dr. Anika Sharma',
        email: 'anika.sharma@healthbridge.com',
        password: 'Doctor@123',
        phone: '9876500001',
        specialization: 'General Physician',
        experience: 8,
        availability: 'Mon–Sat, 10:00 AM – 4:00 PM',
        createdAt: Date.now()
      },
      {
        id: 'U-DOC-2',
        role: 'doctor',
        name: 'Dr. Rohan Verma',
        email: 'rohan.verma@healthbridge.com',
        password: 'Doctor@123',
        phone: '9876500002',
        specialization: 'Cardiologist',
        experience: 12,
        availability: 'Tue–Sat, 11:00 AM – 5:00 PM',
        createdAt: Date.now()
      },
      {
        id: 'U-PAT-1',
        role: 'patient',
        name: 'Sample Patient',
        email: 'patient@healthbridge.com',
        password: 'Patient@123',
        phone: '9876511111',
        dob: '1998-05-14',
        gender: 'Other',
        address: 'Jaipur, Rajasthan',
        createdAt: Date.now()
      }
    ],
    appointments: [],
    medicalRecords: [],
    _counter: 1000
  };
}

function _read() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const seeded = _seed();
    localStorage.setItem(DB_KEY, JSON.stringify(seeded));
    return seeded;
  }
  return JSON.parse(raw);
}

function _write(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function _nextId(db, prefix) {
  db._counter += 1;
  return `${prefix}-${db._counter}`;
}

function _delay() {
  // tiny artificial latency so loading states in the UI feel real
  return new Promise((resolve) => setTimeout(resolve, 120));
}

const HealthBridgeAPI = {
  /* ---------------- AUTH MODULE ---------------- */
  async register(payload) {
    await _delay();
    const db = _read();
    const exists = db.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) throw new Error('An account with this email already exists.');
    const user = {
      id: _nextId(db, 'U'),
      role: payload.role,
      name: payload.name,
      email: payload.email,
      password: payload.password,
      phone: payload.phone || '',
      createdAt: Date.now()
    };
    if (payload.role === 'patient') {
      user.dob = payload.dob || '';
      user.gender = payload.gender || '';
      user.address = payload.address || '';
    }
    if (payload.role === 'doctor') {
      user.specialization = payload.specialization || 'General Physician';
      user.experience = payload.experience || 0;
      user.availability = payload.availability || 'Mon–Sat, 10:00 AM – 5:00 PM';
    }
    db.users.push(user);
    _write(db);
    return { ...user, password: undefined };
  },

  async login(email, password) {
    await _delay();
    const db = _read();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!user) throw new Error('Invalid email or password.');
    return { ...user, password: undefined };
  },

  /* ---------------- DATABASE MODULE (raw record access) ---------------- */
  async getUser(id) {
    await _delay();
    const db = _read();
    const u = db.users.find((x) => x.id === id);
    return u ? { ...u, password: undefined } : null;
  },

  async updateUser(id, patch) {
    await _delay();
    const db = _read();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) throw new Error('User not found.');
    db.users[idx] = { ...db.users[idx], ...patch };
    _write(db);
    return { ...db.users[idx], password: undefined };
  },

  async deleteUser(id) {
    await _delay();
    const db = _read();
    db.users = db.users.filter((u) => u.id !== id);
    db.appointments = db.appointments.filter((a) => a.patientId !== id && a.doctorId !== id);
    db.medicalRecords = db.medicalRecords.filter((r) => r.patientId !== id);
    _write(db);
    return { success: true };
  },

  async listDoctors() {
    await _delay();
    const db = _read();
    return db.users.filter((u) => u.role === 'doctor').map((u) => ({ ...u, password: undefined }));
  },

  async listPatients() {
    await _delay();
    const db = _read();
    return db.users.filter((u) => u.role === 'patient').map((u) => ({ ...u, password: undefined }));
  },

  /* ---------------- APPOINTMENT / PATIENT+DOCTOR MODULE ---------------- */
  async createAppointment(payload) {
    await _delay();
    const db = _read();
    const appt = {
      id: _nextId(db, 'APT'),
      patientId: payload.patientId,
      doctorId: payload.doctorId,
      date: payload.date,
      time: payload.time,
      reason: payload.reason || '',
      status: 'pending',
      createdAt: Date.now()
    };
    db.appointments.push(appt);
    _write(db);
    return appt;
  },

  async listAppointments(filter = {}) {
    await _delay();
    const db = _read();
    let list = [...db.appointments];
    if (filter.patientId) list = list.filter((a) => a.patientId === filter.patientId);
    if (filter.doctorId) list = list.filter((a) => a.doctorId === filter.doctorId);
    if (filter.status) list = list.filter((a) => a.status === filter.status);
    return list
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((a) => {
        const patient = db.users.find((u) => u.id === a.patientId);
        const doctor = db.users.find((u) => u.id === a.doctorId);
        return {
          ...a,
          patientName: patient ? patient.name : 'Unknown patient',
          doctorName: doctor ? doctor.name : 'Unknown doctor',
          doctorSpecialization: doctor ? doctor.specialization : ''
        };
      });
  },

  async updateAppointmentStatus(id, status) {
    await _delay();
    const db = _read();
    const idx = db.appointments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Appointment not found.');
    db.appointments[idx].status = status;
    _write(db);
    return db.appointments[idx];
  },

  /* ---------------- MEDICAL RECORDS MODULE ---------------- */
  async addMedicalRecord(payload) {
    await _delay();
    const db = _read();
    const record = {
      id: _nextId(db, 'REC'),
      patientId: payload.patientId,
      doctorId: payload.doctorId,
      date: payload.date || new Date().toISOString().slice(0, 10),
      diagnosis: payload.diagnosis,
      prescription: payload.prescription || '',
      notes: payload.notes || '',
      createdAt: Date.now()
    };
    db.medicalRecords.push(record);
    _write(db);
    return record;
  },

  async listMedicalRecords(filter = {}) {
    await _delay();
    const db = _read();
    let list = [...db.medicalRecords];
    if (filter.patientId) list = list.filter((r) => r.patientId === filter.patientId);
    if (filter.doctorId) list = list.filter((r) => r.doctorId === filter.doctorId);
    return list.sort((a, b) => b.createdAt - a.createdAt).map((r) => {
      const doctor = db.users.find((u) => u.id === r.doctorId);
      const patient = db.users.find((u) => u.id === r.patientId);
      return { ...r, doctorName: doctor ? doctor.name : 'Unknown doctor', patientName: patient ? patient.name : 'Unknown patient' };
    });
  },

  /* ---------------- ADMIN / REPORTS MODULE ---------------- */
  async getReportSummary() {
    await _delay();
    const db = _read();
    const totalPatients = db.users.filter((u) => u.role === 'patient').length;
    const totalDoctors = db.users.filter((u) => u.role === 'doctor').length;
    const totalAppointments = db.appointments.length;
    const pending = db.appointments.filter((a) => a.status === 'pending').length;
    const confirmed = db.appointments.filter((a) => a.status === 'confirmed').length;
    const completed = db.appointments.filter((a) => a.status === 'completed').length;
    const cancelled = db.appointments.filter((a) => a.status === 'cancelled').length;
    return { totalPatients, totalDoctors, totalAppointments, pending, confirmed, completed, cancelled };
  }
};
