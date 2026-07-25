# HealthBridge — Database Schema

The MVP stores data as JSON under one localStorage key (`healthbridge_db_v1`),
structured as four collections. This mirrors how the same data would be
modelled as MongoDB collections (or SQL tables) in a production backend.

## `users`
| Field          | Type   | Notes                                              |
|----------------|--------|-----------------------------------------------------|
| id             | string | Primary key, e.g. `U-1001`                          |
| role           | enum   | `patient` \| `doctor` \| `admin`                     |
| name           | string | Full name                                            |
| email          | string | Unique, used for login                               |
| password       | string | Plain text in this MVP — hash with bcrypt in prod    |
| phone          | string | Contact number                                       |
| dob            | string | Patient only — ISO date                              |
| gender         | string | Patient only                                         |
| address        | string | Patient only                                         |
| specialization | string | Doctor only                                          |
| experience     | number | Doctor only — years                                  |
| availability   | string | Doctor only — free text schedule                     |
| createdAt      | number | Unix timestamp                                       |

## `appointments`
| Field      | Type   | Notes                                              |
|------------|--------|------------------------------------------------------|
| id         | string | Primary key, e.g. `APT-1002`                         |
| patientId  | string | Foreign key → `users.id`                             |
| doctorId   | string | Foreign key → `users.id`                             |
| date       | string | ISO date                                              |
| time       | string | HH:MM                                                 |
| reason     | string | Free text                                             |
| status     | enum   | `pending` \| `confirmed` \| `completed` \| `cancelled`|
| createdAt  | number | Unix timestamp                                       |

## `medicalRecords`
| Field        | Type   | Notes                                     |
|--------------|--------|--------------------------------------------|
| id           | string | Primary key, e.g. `REC-1003`               |
| patientId    | string | Foreign key → `users.id`                   |
| doctorId     | string | Foreign key → `users.id`                   |
| date         | string | ISO date of visit                          |
| diagnosis    | string | Required                                   |
| prescription | string | Optional                                   |
| notes        | string | Optional                                   |
| createdAt    | number | Unix timestamp                             |

## Relationships
- One `user` (patient) → many `appointments`
- One `user` (doctor) → many `appointments`
- One `user` (patient) → many `medicalRecords`
- One `user` (doctor) → many `medicalRecords` (as the author)

## Migrating to a real database
This shape maps directly onto MongoDB collections `users`, `appointments`,
`medicalRecords` — or three SQL tables with `patientId`/`doctorId` as
foreign keys referencing `users.id`, with an index on `email` (unique) and
on `(doctorId, date)` / `(patientId, date)` for appointment lookups.
