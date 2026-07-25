# HealthBridge — API Documentation

All calls go through `HealthBridgeAPI` (see `js/db.js`). Each method is
written to mirror a REST endpoint 1:1, so this doubles as the API spec
for a future Express backend.

| HealthBridgeAPI method                     | Equivalent REST endpoint              | Auth required |
|---------------------------------------------|----------------------------------------|---------------|
| `register(payload)`                          | `POST /api/auth/register`              | No            |
| `login(email, password)`                     | `POST /api/auth/login`                 | No            |
| `getUser(id)`                                | `GET /api/users/:id`                   | Yes           |
| `updateUser(id, patch)`                      | `PATCH /api/users/:id`                 | Yes (self)    |
| `deleteUser(id)`                             | `DELETE /api/users/:id`                | Yes (admin)   |
| `listDoctors()`                              | `GET /api/doctors`                     | Yes           |
| `listPatients()`                             | `GET /api/patients`                    | Yes (admin/doctor) |
| `createAppointment(payload)`                 | `POST /api/appointments`               | Yes (patient) |
| `listAppointments(filter)`                   | `GET /api/appointments?patientId=&doctorId=&status=` | Yes |
| `updateAppointmentStatus(id, status)`        | `PATCH /api/appointments/:id/status`   | Yes (doctor/admin) |
| `addMedicalRecord(payload)`                  | `POST /api/medical-records`            | Yes (doctor)  |
| `listMedicalRecords(filter)`                 | `GET /api/medical-records?patientId=&doctorId=` | Yes |
| `getReportSummary()`                         | `GET /api/reports/summary`             | Yes (admin)   |

## Example — create appointment
Request body:
```json
{
  "patientId": "U-1004",
  "doctorId": "U-DOC-1",
  "date": "2026-08-02",
  "time": "11:30",
  "reason": "Follow-up consultation"
}
```
Response:
```json
{
  "id": "APT-1010",
  "patientId": "U-1004",
  "doctorId": "U-DOC-1",
  "date": "2026-08-02",
  "time": "11:30",
  "reason": "Follow-up consultation",
  "status": "pending",
  "createdAt": 1753420000000
}
```

## Status values
`pending → confirmed → completed`, or `pending/confirmed → cancelled`.

## Notes for a production build
- Swap the localStorage engine in `js/db.js` for real `fetch()` calls.
- Add a JWT (or session cookie) returned from `login`/`register`, attached
  as `Authorization: Bearer <token>` on every subsequent call.
- Hash passwords with bcrypt server-side; never store plain text.
