# AkuClass
## Frontend–Backend API Contract

**Document type:** Technical Integration Specification
**Contract version:** 1.2 Draft
**Status:** Shared implementation contract
**API base path:** `/api/v1`

---

# Change log

| Version | Date | Change |
|---|---|---|
| 1.2 | 2026-12-12 | Change Proposal 002 (student registration) approved in full (10 changes). Affects §4.5, §6, §9.1–§9.3, §9.5, §9.8, §10.2, §10.17, §12 and §18. Summary in §23. |
| 1.1 | 2026-12-06 | Change Proposal 001 approved in full (24 changes). Affects §6.5, §9, §10, §11, §12 and §18. Summary in §22. |
| 1.0 | — | First draft. |

---

# 1. Purpose

This document defines the communication contract between the AkuClass frontend applications and backend API.

It establishes:

- API communication conventions.
- Request and response structures.
- Authentication and identity handling.
- Role-based access expectations.
- School and administrative scope.
- Endpoint responsibilities.
- Data transfer structures.
- Validation and error handling.
- Pagination.
- File handling.
- Frontend and backend responsibilities.
- Integration and testing requirements.

The purpose is to ensure that frontend and backend implementations remain compatible throughout development.

# 2. System Architecture

AkuClass consists of three separate applications.

### 2.1 Applications

| Application | Technology | Responsibility |
|---|---|---|
| Web | React, TypeScript, Vite, TailwindCSS | School management interface |
| Backend | FastAPI, Python, PostgreSQL, SQLAlchemy | API, business logic, authorization and persistence |
| Mobile | React Native, Expo, TypeScript | Mobile interface |

### 2.2 Communication architecture

AkuClass Web and AkuClass Mobile communicate with the same backend REST API.

The frontend applications must never connect directly to PostgreSQL.

The backend is the source of truth for business rules, authorization, academic data and persistence.

### 2.3 Backend architecture

Routes → Controllers → Services → Repositories → Database

### 2.4 Repositories

- `student-platform-web`
- `student-platform-backend`
- `student-platform-mobile`

The repositories remain independent.

# 3. API Conventions

### 3.1 Base URL

Development:

`http://localhost:8000/api/v1`

Frontend environment variable:

`VITE_API_BASE_URL=http://localhost:8000/api/v1`

Production URL: TBD.

### 3.2 HTTP methods

| Method | Purpose |
|---|---|
| GET | Retrieve resources |
| POST | Create resources or execute defined actions |
| PATCH | Partially update resources |
| PUT | Full replacement, only where explicitly defined |
| DELETE | Delete resources where permitted |

### 3.3 Content type

Requests containing JSON must use:

`Content-Type: application/json`

Responses containing JSON must use:

`Content-Type: application/json`

File upload endpoints may use `multipart/form-data`.

### 3.4 Resource identification

Database resources use UUID identifiers.

Frontend applications must treat resource IDs as strings.

A field ending in `_id` always holds a UUID that references another resource. School-issued identifiers use `_number` (`admission_number`, `staff_number`).

### 3.5 Date and time

- Date-only values: `YYYY-MM-DD`.
- Time-only values: `HH:mm:ss`.
- Timestamps: ISO 8601 with timezone information.
- Backend timestamps should be timezone-aware.
- UTC is the standard for stored timestamps.

The frontend is responsible for displaying dates and times in the appropriate user-facing timezone.

# 4. Standard Response Structure

All product API endpoints should follow consistent response envelopes.

### 4.1 Successful single-resource response

```json
{
  "success": true,
  "data": {}
}
```

### 4.2 Successful collection response

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total": 120,
    "total_pages": 6
  }
}
```

### 4.3 Successful action without response data

HTTP `204 No Content` may be used for operations that do not return a resource.

No JSON response body should be sent with a 204 response.

### 4.4 Error response

```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Student was not found."
  }
}
```

Every error, including FastAPI's own request-validation errors, must use this envelope.

### 4.5 Validation error

The exact validation-error structure must be standardized before frontend integration.

Proposed structure:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The submitted information is invalid.",
    "details": []
  }
}
```

Each `details` entry describes one field:

```json
{ "field": "guardian_phone", "code": "REQUIRED", "message": "Enter the guardian's phone number." }
```

- `field` is the request-body path, with dots for nested objects (`enrollment.class_id`). It is `null` for an error that belongs to no single field.
- `code` is one of `REQUIRED`, `INVALID`, `TOO_LONG`, `OUT_OF_RANGE`, `DUPLICATE`, `NOT_FOUND`.
- `message` is safe to show under the field as written.

A duplicate (for example an admission number already used in the school) returns `409 CONFLICT` with the same `details` list, so the form can mark the field.

# 5. HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successful operation without response body |
| 400 | Invalid request or business-rule violation |
| 401 | Authentication required or invalid |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict or duplicate resource |
| 422 | Request validation failure |
| 500 | Internal server error |

The backend must return appropriate status codes consistently.

The frontend must handle these statuses without assuming every unsuccessful request is a server failure.

# 6. Authentication Contract

### 6.1 Authentication method

AkuClass uses JWT bearer authentication.

The login process is:

1. User submits email and password.
2. Backend validates credentials.
3. Backend checks account status.
4. Backend issues an authentication token.
5. Frontend obtains the authenticated user's identity through `/auth/me`.
6. Frontend establishes the appropriate authenticated application context.

### 6.2 Login request

`POST /api/v1/auth/login`

Proposed request:

```json
{
  "login": "akc0482.akc-2026-00421",
  "password": "user-password"
}
```

`login` is the user's email or username. Staff sign in with their email. Students sign in with the username the school was given when the student was registered (§6.9), or their email if they have one. Login names are unique across the whole platform, because login never asks for a school (§6.8).

### 6.3 Login response

The exact token response DTO is TBD.

It must provide the information necessary for the frontend to authenticate subsequent requests.

The token format, expiration and refresh strategy must be explicitly documented before authentication integration.

### 6.4 Authenticated requests

Protected requests must include:

```http
Authorization: Bearer <access_token>
```

### 6.5 Current user

`GET /api/v1/auth/me`

Returns the authenticated user's identity and access context.

Required identity information:

- User ID
- Display name (`display_name`, built from the user's names; every role has one)
- Role
- Account status
- School association where applicable
- Administrative scope where applicable
- Academic context where applicable
- `must_change_password`

Exact response schema: TBD.

### 6.6 Change password

`POST /api/v1/auth/change-password`

Request:

```json
{ "current_password": "old-password", "new_password": "new-password" }
```

Response: `204`. A wrong current password returns `422` with a `details` entry for `current_password`. The new password must be at least 8 characters and differ from the current one. Changing the password clears `must_change_password`.

### 6.7 Account states

- ACTIVE
- INACTIVE
- SUSPENDED

Inactive and suspended users must not authenticate normally.

### 6.8 Login restrictions

The login interface must not require users to select:

- Role
- School
- JHS or SHS
- Student or teacher category

The backend identifies the authenticated context.

### 6.9 Student accounts and temporary passwords

Registering a student creates their user account in the same request (§10.2.1). School admins do not choose a student's username or password:

- **Username.** The backend generates it from the school code and the admission number, lowercased with spaces removed: `<school code>.<admission number>`, for example `akc0482.akc-2026-00421`. It does not change if the admission number is later corrected.
- **Temporary password.** The backend generates a random 10-character password from letters and digits that are not easily confused (no `0`/`O`, `1`/`l`/`I`). The create response returns it once. It is never stored in readable form and cannot be fetched again.
- **First sign-in.** A user with `must_change_password` can sign in, but every endpoint except `/auth/me` and `/auth/change-password` returns `403` with code `PASSWORD_CHANGE_REQUIRED` until they change it.
- **Reset by the school.** A school admin can issue a new temporary password (`POST /students/{student_id}/reset-password`). This sets `must_change_password` again. Self-service password recovery remains TBD (§18).

The school passes the username and temporary password to the student, for example on a printed slip.

# 7. Roles and Permissions

AkuClass currently supports four roles.

| Role | Responsibility |
|---|---|
| SUPER_ADMIN | Platform-level administration |
| SCHOOL_ADMIN | Administration within an authorized school scope |
| TEACHER | Assigned teaching and academic operations |
| STUDENT | Personal academic information and activities |

Parent/Guardian accounts are a future capability and are excluded from the MVP. Guardian contact details are stored on the student record (§9.3) as data, not as accounts.

### 7.1 Super Admin

Responsible for:

- School management.
- School administrator management.
- User and permission administration.
- System configuration.
- Audit logs.
- Platform-level activity.

### 7.2 School Admin

Responsible for authorized school operations:

- Students.
- Teachers.
- Classes.
- Subjects.
- Academic years and terms.
- Assignments.
- Attendance.
- Results.
- Timetables.
- Announcements.
- Reporting.

### 7.3 Teacher

Responsible for assigned academic operations:

- Assigned classes and subjects.
- Assignments.
- Student submissions.
- Grading.
- Attendance.
- Class communication.

### 7.4 Student

Responsible for personal academic activities:

- Dashboard.
- Assignments.
- Submissions.
- Grades and feedback.
- Attendance.
- Results.
- Timetable.
- Announcements.
- Notifications.
- Profile.

### 7.5 Administrative scope

School Admin access must support:

- JHS
- SHS
- BOTH

A SCHOOL_ADMIN role alone does not automatically grant access to both school divisions.

The backend enforces administrative scope. The frontend reflects the permissions returned by the backend.

# 8. School and Academic Context

### 8.1 School types

- JHS
- SHS
- JHS_SHS

### 8.2 Class levels

JHS:

- JHS 1
- JHS 2
- JHS 3

SHS:

- SHS 1
- SHS 2
- SHS 3

### 8.3 School isolation

Every school-scoped operation must enforce school ownership and authorization.

A user from one school must not access another school's protected data.

The backend must enforce this independently of frontend filtering or navigation.

### 8.4 Academic context

Academic year and term information must be handled consistently across academic operations.

The exact active academic year/term selection endpoint and context response are TBD.

# 9. Database Resources and Data Transfer Objects

The database has 26 planned physical tables: the 23 of v1.0 plus `periods` (§9.24), `class_teachers` (§9.25) and `result_releases` (§9.26). Grading settings (§9.27) are stored per school; their table layout is a backend choice.

The following definitions describe the agreed resource fields. They are not a requirement to expose every database column directly through API responses. Responses may add derived fields (for example a class name or a student count) when the endpoint documents them.

The backend should use separate Pydantic schemas for:

- Creation requests.
- Update requests.
- Response objects.
- Internal database models.

Password hashes and internal security fields must never appear in API responses.

### 9.1 School

Fields:

- id
- name
- code
- school_type
- address
- phone
- email
- logo_url
- status
- created_at
- updated_at

`code` is unique across the platform and does not change once students have accounts, because student usernames are built from it (§6.9).

### 9.2 User

Fields:

- id
- school_id
- email (nullable for students; required for every other role)
- username (nullable; set for students, unique across the platform)
- must_change_password (boolean)
- first_name
- last_name
- other_names (nullable)
- role
- status
- last_login_at
- created_at
- updated_at

`password_hash` is internal only.

Emails are unique across the platform. A student need not have a personal email address.

Names live on the user, so every role, including school admins who have no student or teacher record, has a display name. Student and teacher responses read names from the linked user.

### 9.3 Student

Fields:

- id
- user_id
- school_id
- admission_number (unique within a school)
- date_of_birth
- gender (`MALE`, `FEMALE`)
- phone (nullable)
- address (nullable; the student's residential address)
- photo_file_id (nullable; a profile photo uploaded through §10.13)
- admission_date
- guardian_name
- guardian_relationship (nullable)
- guardian_phone
- guardian_email (nullable)
- guardian_address (nullable)
- status
- created_at
- updated_at

Responses return `photo_url`: a short-lived download URL for `photo_file_id`, or `null`. The frontend must not store it.

`guardian_name` and `guardian_phone` are required; the other guardian fields are optional.

`first_name`, `last_name` and `other_names` come from the linked user (§9.2). One guardian per student; a second guardian may follow as a separate table.

### 9.4 Teacher

Fields:

- id
- user_id
- school_id
- staff_number (unique within a school)
- phone
- photo_url
- status
- created_at
- updated_at

`first_name`, `last_name` and `other_names` come from the linked user (§9.2).

### 9.5 Academic Year

Fields:

- id
- school_id
- name
- start_date
- end_date
- status (`PLANNED`, `ACTIVE`, `CLOSED`)
- created_at
- updated_at

A school has at most one `ACTIVE` academic year.

### 9.6 Term

Fields:

- id
- academic_year_id
- name
- start_date
- end_date
- status

### 9.7 Class

Fields:

- id
- school_id
- name
- level
- section
- school_type
- status (`ACTIVE`, `INACTIVE`)
- created_at
- updated_at

A class is permanent and carries no academic year; enrollments (§9.8) and class teachers (§9.25) are per year. A class no longer in use is set `INACTIVE`, never deleted.

### 9.8 Enrollment

Fields:

- id
- student_id
- class_id
- academic_year_id
- start_date
- end_date
- status
- created_at
- updated_at

Enrollment history must be preserved.

When a student is registered, their first enrollment is created in the same transaction (§10.2.1). Its `start_date` is the admission date, which must fall within the academic year.

### 9.9 Subject

Fields:

- id
- school_id
- name
- code
- description
- level (`JHS`, `SHS`, `BOTH`)
- is_core
- status

### 9.10 Class Subject

Fields:

- id
- class_id
- subject_id
- academic_year_id
- status

### 9.11 Teacher Assignment

Fields:

- id
- teacher_id
- class_subject_id
- academic_year_id
- start_date
- end_date
- status

### 9.12 Assignment

Fields:

- id
- teacher_assignment_id
- title
- instructions
- category (`HOMEWORK`, `CLASSWORK`, `PROJECT`, `CLASS_TEST`, `PRACTICAL`)
- max_score
- deadline
- status
- published_at

Statuses:

- DRAFT
- PUBLISHED
- CLOSED

### 9.13 Assignment Attachment

Fields:

- id
- assignment_id
- file_name
- file_type
- file_size
- storage_key
- uploaded_by
- created_at

### 9.14 Submission

Fields:

- id
- assignment_id
- student_id
- submitted_at
- status
- score (decimal, 0 to the assignment's `max_score`)
- grade (read-only, derived by the backend from `score`)
- feedback

Statuses:

- SUBMITTED
- LATE
- GRADED

List responses add `NOT_SUBMITTED` for students on the class roll with no submission.

### 9.15 Submission Attachment

Fields:

- id
- submission_id
- file_name
- file_type
- file_size
- storage_key

### 9.16 Attendance Session

Fields:

- id
- class_id
- date
- subject_id (nullable)
- teacher_id (nullable)
- start_time (nullable)
- end_time (nullable)
- recorded_by

A session with no subject and no times is the class's daily register; one per class per date. A session with a subject and times is a lesson register (a later capability).

### 9.17 Attendance Record

Fields:

- id
- attendance_session_id
- student_id
- status
- note

Attendance statuses:

- PRESENT
- ABSENT
- LATE
- EXCUSED

### 9.18 Result

Fields:

- id
- student_id
- subject_id
- academic_year_id
- term_id
- class_score (decimal, nullable)
- exam_score (decimal, nullable)
- total (read-only, computed from the grading settings)
- grade (read-only, derived from `total` and the grade scale)
- remark
- created_by

Grading rules are configurable per school (§9.27). The API must not assume an unapproved grading scale.

### 9.19 Timetable Entry

Fields:

- id
- class_id
- subject_id
- teacher_id
- academic_year_id
- day_of_week (1 = Monday to 5 = Friday)
- period_id
- room

The period (§9.24) supplies the start and end time.

### 9.20 Announcement

Fields:

- id
- school_id
- created_by
- title
- content
- status
- published_at

Statuses:

- DRAFT
- PUBLISHED
- ARCHIVED

### 9.21 Announcement Audience

Fields:

- id
- announcement_id
- audience_type
- target_id

Audience types:

- SCHOOL
- JHS
- SHS
- CLASS
- USER
- STAFF

`target_id` is set only for `CLASS` and `USER`.

### 9.22 Notification

Fields:

- id
- user_id
- type
- title
- message
- reference_type
- reference_id
- read_at
- created_at

### 9.23 Audit Log

Fields:

- id
- school_id
- actor_user_id
- action
- entity_type
- entity_id
- metadata
- created_at

### 9.24 Period

A school's bell schedule.

Fields:

- id
- school_id
- label (for example "Period 1")
- kind (`LESSON`, `BREAK`, `ASSEMBLY`, `ACTIVITY`)
- start_time
- end_time
- sort_order

### 9.25 Class Teacher

The class teacher (form master or mistress) for a class in one academic year.

Fields:

- id
- class_id
- teacher_id
- academic_year_id

Unique on (`class_id`, `academic_year_id`).

### 9.26 Result Release

Results become visible to students only after release for a class and term.

Fields:

- id
- class_id
- term_id
- released_by
- released_at

Whether a release can be withdrawn is a school-policy decision, still open (§18).

### 9.27 Grading Settings

Per school.

Fields:

- class_score_max
- exam_score_max
- class_score_weight (percentage)
- exam_score_weight (percentage; the two weights sum to 100)
- grade_bands: ordered list of `min_total`, `grade`, `label`

No default weighting or grade scale is fixed by this contract; each school sets its own.

# 10. Endpoint Contract

All endpoints use the `/api/v1` prefix.

The following is the agreed endpoint inventory.

## 10.1 Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Authenticate user |
| GET | `/auth/me` | Retrieve authenticated identity |
| POST | `/auth/change-password` | Change password |

## 10.2 Students

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/students` | List students |
| GET | `/students/summary` | Summary counts for the student list (§10.15) |
| GET | `/students/export` | Export students (§10.16) |
| GET | `/students/{student_id}` | Retrieve student |
| POST | `/students` | Create student |
| PATCH | `/students/{student_id}` | Update student |
| PATCH | `/students/{student_id}/status` | Update student status |
| POST | `/students/{student_id}/reset-password` | Issue a new temporary password (§6.9) |

### 10.2.1 Register a student

`POST /students` creates the user account, the student record and the first enrollment in one transaction. If any part fails, nothing is saved.

Request:

```json
{
  "first_name": "Ama",
  "other_names": "Serwaa",
  "last_name": "Mensah",
  "date_of_birth": "2013-04-18",
  "gender": "FEMALE",
  "admission_number": "AKC-2026-00421",
  "admission_date": "2026-09-08",
  "email": null,
  "phone": null,
  "address": "House 12, Adenta, Accra",
  "photo_file_id": null,
  "guardian_name": "Kofi Mensah",
  "guardian_relationship": "Father",
  "guardian_phone": "+233244567890",
  "guardian_email": null,
  "guardian_address": null,
  "enrollment": {
    "class_id": "3f6c…",
    "academic_year_id": "9a1d…"
  }
}
```

Required: `first_name`, `last_name`, `date_of_birth`, `gender`, `admission_number`, `admission_date`, `guardian_name`, `guardian_phone`, `enrollment.class_id`, `enrollment.academic_year_id`. All other fields are optional and may be `null`.

Rules:

- The class must be `ACTIVE` and belong to the admin's school. JHS or SHS follows from the class; it is not sent separately.
- `admission_number` must be unique within the school (`409`, `details` on `admission_number`).
- `email`, when given, must be unique across the platform (`409`, `details` on `email`).
- `admission_date` must fall within the academic year (`422`).
- `photo_file_id` must be a profile photo uploaded by the same school (§12).

Response `201` (student abridged):

```json
{
  "success": true,
  "data": {
    "student": { "id": "…", "admission_number": "AKC-2026-00421", "display_name": "Ama Serwaa Mensah", "class": { "id": "3f6c…", "name": "JHS 1A" }, "status": "ACTIVE" },
    "account": { "username": "akc0482.akc-2026-00421", "temporary_password": "K7m4Qx9Tpa" }
  }
}
```

`account.temporary_password` appears only in this response and in the reset-password response. `student` has the same shape as `GET /students/{student_id}`.

## 10.3 Teachers

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/teachers` | List teachers |
| GET | `/teachers/summary` | Summary counts (§10.15) |
| GET | `/teachers/export` | Export teachers (§10.16) |
| GET | `/teachers/{teacher_id}` | Retrieve teacher |
| POST | `/teachers` | Create teacher |
| PATCH | `/teachers/{teacher_id}` | Update teacher |
| PATCH | `/teachers/{teacher_id}/status` | Update teacher status |

Teacher assignment endpoint details are TBD.

## 10.4 Classes and Enrollments

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/classes` | List classes |
| GET | `/classes/summary` | Summary counts (§10.15) |
| GET | `/classes/export` | Export classes (§10.16) |
| GET | `/classes/{class_id}` | Retrieve class |
| POST | `/classes` | Create class |
| PATCH | `/classes/{class_id}` | Update class, including `status` |
| PUT | `/classes/{class_id}/class-teacher` | Set or replace the class teacher for an academic year |
| GET | `/classes/{class_id}/students` | List enrolled students |
| POST | `/enrollments` | Create enrollment |
| PATCH | `/enrollments/{enrollment_id}` | Update enrollment |

`GET /classes` and `GET /classes/{class_id}` accept `academic_year_id` and return that year's class teacher and student count.

`PUT /classes/{class_id}/class-teacher` body: `{ "teacher_id": "<uuid>", "academic_year_id": "<uuid>" }`.

## 10.5 Subjects

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/subjects` | List subjects |
| GET | `/subjects/summary` | Summary counts (§10.15) |
| GET | `/subjects/export` | Export subjects (§10.16) |
| GET | `/subjects/{subject_id}` | Retrieve subject |
| POST | `/subjects` | Create subject |
| PATCH | `/subjects/{subject_id}` | Update subject |
| POST | `/class-subjects` | Assign subject to class |
| GET | `/classes/{class_id}/subjects` | Retrieve class subjects |

## 10.6 Assignments

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/assignments` | Create assignment |
| GET | `/assignments` | List assignments |
| GET | `/assignments/summary` | Summary counts (§10.15) |
| GET | `/assignments/{assignment_id}` | Retrieve assignment |
| PATCH | `/assignments/{assignment_id}` | Update assignment |
| POST | `/assignments/{assignment_id}/publish` | Publish assignment |
| POST | `/assignments/{assignment_id}/close` | Close submissions |
| GET | `/assignments/{assignment_id}/submissions` | List submissions |

Student endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/me/assignments` | Retrieve student's assignments |
| POST | `/assignments/{assignment_id}/submissions` | Submit assignment |
| PATCH | `/submissions/{submission_id}` | Update submission (students: their work; teachers: `score` and `feedback`) |
| GET | `/submissions/{submission_id}` | Retrieve submission |

## 10.7 Attendance

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/attendance/sessions` | Create attendance session |
| POST | `/attendance/sessions/{session_id}/records` | Record attendance |
| PATCH | `/attendance/records/{record_id}` | Update attendance record |
| GET | `/attendance/sessions` | List attendance sessions |
| GET | `/attendance/sessions/{session_id}` | Retrieve a session with its records embedded and a count per status |
| GET | `/me/attendance` | Retrieve student's attendance |
| GET | `/me/attendance/summary` | Retrieve attendance summary |

## 10.8 Results

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/results` | Create result |
| PATCH | `/results/{result_id}` | Update result |
| GET | `/results` | List results |
| GET | `/results/summary` | Summary for a class, subject and term (§10.15) |
| POST | `/results/releases` | Release a class's results for a term |
| GET | `/grading-settings` | Retrieve the school's grading settings |
| PUT | `/grading-settings` | Replace the school's grading settings |
| GET | `/me/results` | Retrieve student's released results |
| GET | `/me/results/summary` | Retrieve result summary |

`GET /results` returns one row per student on the roll for the requested class, subject and term, with `result_id` null where nothing is entered yet.

`/me/results` returns only results whose class and term have been released (§9.26).

The previously discussed academic year and term query parameters remain part of the proposed student-results filtering interface. Exact query validation is TBD.

## 10.9 Timetable

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/periods` | List the school's periods |
| POST | `/periods` | Create period |
| PATCH | `/periods/{period_id}` | Update period |
| DELETE | `/periods/{period_id}` | Delete period (refused while entries use it) |
| POST | `/timetable` | Create timetable entry |
| PATCH | `/timetable/{entry_id}` | Update timetable entry |
| DELETE | `/timetable/{entry_id}` | Delete timetable entry |
| GET | `/classes/{class_id}/timetable` | Retrieve class timetable, with the periods |
| GET | `/me/timetable` | Retrieve user's timetable |

The backend rejects an entry that books a teacher or a room twice in the same period with `409 CONFLICT`.

## 10.10 Announcements

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/announcements` | Create announcement |
| GET | `/announcements` | List announcements |
| GET | `/announcements/{announcement_id}` | Retrieve announcement |
| PATCH | `/announcements/{announcement_id}` | Update announcement |
| POST | `/announcements/{announcement_id}/publish` | Publish announcement |
| POST | `/announcements/{announcement_id}/archive` | Archive announcement |
| GET | `/me/announcements` | Retrieve user's announcements |

Request body for `POST` and `PATCH /announcements`:

```json
{
  "title": "Mid-term break",
  "content": "School closes on Friday...",
  "audiences": [
    { "audience_type": "JHS", "target_id": null },
    { "audience_type": "CLASS", "target_id": "<class uuid>" }
  ]
}
```

## 10.11 Notifications

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/me/notifications` | Retrieve notifications |
| PATCH | `/notifications/{notification_id}/read` | Mark notification as read |
| POST | `/me/notifications/read-all` | Mark all as read |
| GET | `/me/notifications/unread-count` | Retrieve unread count |

## 10.12 Dashboards

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/student` | Student dashboard |
| GET | `/dashboard/teacher` | Teacher dashboard |
| GET | `/dashboard/school-admin` | School Admin dashboard |
| GET | `/dashboard/super-admin` | Super Admin dashboard |

Dashboard response DTOs require separate approval before implementation.

## 10.13 Files

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/files` | Upload a file (`multipart/form-data`); returns its file record |
| GET | `/files/{file_id}/download` | Check permission, then stream the file or redirect to a short-lived signed URL |

## 10.14 Status changes

Students, teachers and classes are never deleted through the API. Deactivating or suspending them uses their status endpoint (students, teachers) or `PATCH` with `status` (classes), so academic history is preserved.

## 10.15 Summary endpoints

`GET /{resource}/summary` returns the totals a list screen shows above its table, which list pagination cannot supply. It accepts the same filters as the resource's list. The response fields per resource are TBD (§18).

## 10.16 Export endpoints

`GET /{resource}/export?format=csv` returns the whole filtered list as CSV, with the same filters as the resource's list. Exports are authorized like the list and recorded in the audit log. PDF reports (broadsheet, report card) are a later addition.

## 10.17 Academic years

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/academic-years` | List the school's academic years, newest first; accepts `status` |

Each item has `id`, `name`, `start_date`, `end_date` and `status`. Forms default to the `ACTIVE` year. Creating and closing years, and the wider academic-context endpoint, remain TBD (§18).

# 11. Query Parameters and Pagination

Collection endpoints should support a consistent pagination convention.

Proposed parameters:

- `page`
- `page_size`

Defaults:

- page: 1
- page_size: 20

Maximum page size: TBD. The web app requests at most 100 rows per page when it collects a whole list.

The backend should return pagination metadata using the standard collection envelope.

Additional filters must be documented per resource.

Examples of potential filters include:

- status
- class_id
- academic_year_id
- school_type
- search

These filters must not be assumed to exist on every endpoint. Each endpoint's supported filters must be explicitly defined.

Global search across resources is deferred past the MVP; each list endpoint searches its own resource.

# 12. File Handling Contract

Files may be associated with:

- Assignments.
- Assignment submissions.
- Announcements.
- User and school profile images.

PostgreSQL stores file metadata, not file contents.

Metadata includes:

- file_name
- file_type
- file_size
- storage_key

Uploads and downloads go through the endpoints in §10.13. The storage provider remains TBD.

Profile photos: upload through `POST /files` with `purpose` set to `PROFILE_PHOTO`. Accepted types are JPEG, PNG and WebP, up to 2 MB. Larger or other files return `422`. The returned file `id` is then sent as `photo_file_id`. A profile photo that no record references after 24 hours may be deleted by the backend.

The frontend must not assume that a `storage_key` is a publicly accessible URL.

File access must be authorized by the backend.

# 13. Frontend Responsibilities

The frontend is responsible for:

- Rendering interfaces.
- Collecting user input.
- Client-side validation for usability.
- Calling the API.
- Managing loading states.
- Managing success and error states.
- Managing authenticated application state.
- Displaying data returned by the backend.
- Formatting dates and other presentation values.
- Reflecting permissions and role-specific navigation.

The frontend must not independently determine authorization.

Hiding a button does not secure an operation.

The backend remains responsible for enforcing permissions.

# 14. Backend Responsibilities

The backend is responsible for:

- Authentication.
- Authorization.
- School isolation.
- Administrative scope.
- Business rules.
- Academic data integrity.
- Validation.
- Database transactions.
- Data persistence.
- Response serialization.
- Error responses.
- Audit logging.
- File authorization.
- Notifications.

The backend must not depend on frontend validation for security or data integrity.

# 15. Frontend Service Layer

The frontend should communicate with the backend through a centralized API client.

Suggested service organization:

- `apiClient.ts`
- `authService.ts`
- `studentService.ts`
- `teacherService.ts`
- `classService.ts`
- `subjectService.ts`
- `assignmentService.ts`
- `attendanceService.ts`
- `resultService.ts`
- `timetableService.ts`
- `announcementService.ts`
- `notificationService.ts`
- `dashboardService.ts`

Services should return typed data.

Avoid using TypeScript `any`.

Create reusable response types for:

- Single-resource responses.
- Collection responses.
- Pagination.
- API errors.

The frontend should not scatter direct `fetch` or Axios calls throughout page components.

# 16. Fixture-to-API Integration

The current frontend contains fixture implementations for development.

The transition to the real backend must preserve existing UI behavior.

Requirements:

1. Keep fixture data separate from API services.
2. Keep TypeScript DTOs aligned with backend Pydantic schemas.
3. Use the configured API base URL.
4. Ensure authentication is attached to protected requests.
5. Replace fixture implementations incrementally.
6. Preserve existing loading, empty, error and success states.
7. Do not change frontend response assumptions without reviewing the contract.
8. Do not introduce fake backend data as production responses.

The fixture-to-real integration process should be completed by resource/module rather than replacing the entire frontend at once.

# 17. Security and Data Integrity

The following rules are mandatory:

- Never return password hashes.
- Never trust frontend role or school identifiers for authorization.
- Enforce school isolation on the backend.
- Validate resource ownership.
- Validate relationships between school-scoped resources.
- Use database constraints for uniqueness and referential integrity.
- Preserve academic history.
- Respect user and school statuses.
- Prevent unauthorized access to private files.
- Avoid exposing sensitive internal error details.

# 18. Contract Decisions Still Requiring Definition

The following items are not sufficiently specified to be treated as finalized API contracts.

They must be resolved before the relevant implementation or integration.

| Item | Outstanding decision |
|---|---|
| Login response | Exact token response DTO |
| Token lifecycle | Expiration, refresh and storage strategy |
| Auth context | Exact `/auth/me` response |
| Pagination | Maximum page size and filter conventions |
| Dashboard | Exact role-specific response DTOs |
| Summaries | Response fields of each `/{resource}/summary` |
| Academic context | Active academic year/term selection endpoint, and creating or closing years (the year list is defined in §10.17) |
| School switching | Not currently approved |
| Teacher assignments | Exact endpoint definitions |
| File storage | Storage provider (endpoints defined in §10.13) |
| PDF exports | Report formats and endpoints (CSV defined in §10.16) |
| Results release | Whether a release can be withdrawn |
| Search | Global search, deferred past the MVP |
| Password recovery | Self-service forgot/reset password (admin reset is defined in §6.9) |

Resolved in v1.1: Publish to Portal (results release, §9.26), grading rules (§9.27), CSV exports (§10.16), file endpoints (§10.13).

Resolved in v1.2: field-level validation errors (§4.5), change-password fields (§6.6), student accounts (§6.9), the academic year list (§10.17).

Do not invent these details during implementation.

Document each approved decision and update this contract.

# 19. API Documentation and Testing

FastAPI OpenAPI documentation should be used as the machine-readable representation of the implemented API.

The backend must verify:

- Endpoint paths.
- HTTP methods.
- Request schemas.
- Response schemas.
- Authentication requirements.
- Error responses.
- Status codes.

Frontend integration testing must verify:

- Correct API base URL.
- Authentication flow.
- Protected route behavior.
- Role-specific access.
- School isolation.
- Pagination.
- Validation errors.
- Empty states.
- Loading states.
- Successful mutations.
- Failed requests.

The frontend and backend should be tested together before a feature is considered integrated.

# 20. Versioning and Change Control

This document is the shared contract baseline.

Changes affecting any of the following require review:

- Endpoint paths.
- HTTP methods.
- Request fields.
- Response fields.
- Enum values.
- Authorization rules.
- Status codes.
- Pagination.
- Business rules.

A backend developer must not silently change an API response because it is more convenient to implement.

A frontend developer must not silently change a request shape because it is easier to consume.

When a change is needed:

1. Identify the existing contract.
2. Explain the proposed change.
3. Identify affected frontend and backend components.
4. Agree on the change.
5. Update this document.
6. Update both implementations.
7. Verify compatibility.

Use `/api/v1` for the current API version.

Breaking changes should be handled through an explicitly reviewed versioning decision.

# 21. Integration Completion Criteria

A feature is considered integrated only when:

- The backend endpoint is implemented.
- The endpoint matches the agreed contract.
- The frontend calls the real endpoint.
- Authentication and authorization work.
- Data is persisted correctly.
- Loading and error states work.
- Response types match.
- Relevant tests pass.

A frontend screen working with fixture data does not mean backend integration is complete.

An endpoint existing in FastAPI does not mean frontend integration is complete.

Both sides must be verified together.

# 22. Changes in v1.1 (Change Proposal 001)

| # | Change | Where |
|---|---|---|
| 1 | Results store `class_score` and `exam_score`; `total` and `grade` are derived | §9.18 |
| 2 | Grading weights and grade scale are school settings | §9.27, §10.8 |
| 3 | Attendance sessions: subject, teacher and times optional; daily register | §9.16 |
| 4 | New `periods` table | §9.24, §10.9 |
| 5 | Timetable entries reference `period_id` | §9.19 |
| 6 | Announcement audience `STAFF` | §9.21, §10.10 |
| 7 | `other_names` for students and teachers (stored on the user) | §9.2 |
| 8 | Student `student_id` renamed `admission_number` | §9.3 |
| 9 | Guardian contact fields on the student, one guardian | §9.3 |
| 10 | Optional student `phone` | §9.3 |
| 11 | Teacher `employee_id` renamed `staff_number` | §9.4 |
| 12 | Names on the user; `display_name` from `/auth/me` | §6.5, §9.2 |
| 13 | Class `status` | §9.7 |
| 14 | New `class_teachers` table, per academic year | §9.25, §10.4 |
| 15 | Subject `level` | §9.9 |
| 16 | Subject `is_core` | §9.9 |
| 17 | Assignment `max_score` | §9.12 |
| 18 | Assignment `category` | §9.12 |
| 19 | Submission numeric `score`; `grade` derived; statuses listed | §9.14 |
| 20 | Results released per class and term before students see them | §9.26, §10.8 |
| 21 | CSV exports on the backend | §10.16 |
| 22 | Global search deferred past the MVP | §11, §18 |
| 23 | File upload and download endpoints | §10.13, §12 |
| 24 | `/{resource}/summary` endpoints | §10.15 |

Also added: `GET /attendance/sessions/{session_id}` (§10.7), the `_id` versus `_number` naming rule (§3.5), the no-delete rule (§10.14), and the requirement that every error uses the envelope (§4.4).

# 23. Changes in v1.2 (Change Proposal 002)

Raised and approved in full on 2026-12-12, after checking the Add Student design against v1.1.

| # | Change | Why | Alternative not chosen | Where |
|---|---|---|---|---|
| 1 | Students sign in with a generated username (`<school code>.<admission number>`); email becomes optional for students; login takes `login` (email or username) | v1.1 requires every user to have an email and signs in by email, but many JHS and SHS students have none. A login name must be unique across schools because login never asks for the school. | School-issued email for every student (fits v1.1 as is, but the school must create and manage those addresses) | §6.2, §6.9, §9.1, §9.2 |
| 2 | The backend generates a one-time temporary password; `must_change_password` forces a change at first sign-in; admins can reset it | v1.1 has no account-creation rules. Admin-typed passwords tend to be weak or reused. | The admin types the initial password | §6.5, §6.9, §10.2 |
| 3 | Change-password request fields and an 8-character minimum | §6.6 left the fields TBD; the Settings screen needs them | — | §6.6 |
| 4 | Student `address` (residential), optional | v1.1 only had the guardian's address | Use `guardian_address` as the home address | §9.3 |
| 5 | `GET /academic-years`, with year statuses and at most one `ACTIVE` year | The form needs a year list, and v1.1 had no endpoint for it | Always enrol into the current year and drop the field | §9.5, §10.17 |
| 6 | `POST /students` also creates the first enrollment, in one transaction; request and response defined | Two separate calls could leave a student with no class | Separate `POST /students` then `POST /enrollments` | §9.8, §10.2.1 |
| 7 | Gender values `MALE`, `FEMALE` | No list was fixed | — | §9.3 |
| 8 | Profile photo: `photo_file_id` stored, `photo_url` returned as a short-lived link; JPEG, PNG or WebP up to 2 MB | `photo_url` conflicted with §12 (storage keys are not public URLs); the upload area needs stated limits | — | §9.3, §12 |
| 9 | Field-level validation `details` (`field`, `code`, `message`), also on `409` duplicates | Needed to show errors under each field; §4.5 left it TBD | — | §4.5 |
| 10 | School `code` unique across the platform and fixed once students have accounts | Usernames are built from it | — | §9.1 |

Effect on the Add Student design:

- Rename "Middle Name" to "Other Names" and "Student ID" to "Admission Number".
- Add a Guardian section: name and phone required; relationship, email and address optional.
- School Division (JHS or SHS) only filters the Class list; it is not saved.
- The Account section has no inputs. After saving, the success confirmation shows the generated username and the temporary password once, with a way to print or copy them.
- Email and phone stay optional.

Not covered here: teachers' `photo_url` (§9.4) has the same conflict with §12 as students' had. It will be settled when the Teachers module is reviewed.

---

**End of AkuClass Frontend–Backend API Contract — Version 1.2 Draft**
