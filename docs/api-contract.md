# AkuClass
## Frontend–Backend API Contract

**Document type:** Technical Integration Specification
**Contract version:** 1.1 Draft
**Status:** Shared implementation contract
**API base path:** `/api/v1`

---

# Change log

| Version | Date | Change |
|---|---|---|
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

The structure of individual `details` entries is TBD.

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
  "email": "student@example.com",
  "password": "user-password"
}
```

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

Exact response schema: TBD.

### 6.6 Change password

`POST /api/v1/auth/change-password`

Exact request and response fields: TBD.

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

### 9.2 User

Fields:

- id
- school_id
- email
- first_name
- last_name
- other_names (nullable)
- role
- status
- last_login_at
- created_at
- updated_at

`password_hash` is internal only.

Names live on the user, so every role, including school admins who have no student or teacher record, has a display name. Student and teacher responses read names from the linked user.

### 9.3 Student

Fields:

- id
- user_id
- school_id
- admission_number (unique within a school)
- date_of_birth
- gender
- phone (nullable)
- photo_url
- admission_date
- guardian_name
- guardian_relationship (nullable)
- guardian_phone
- guardian_email (nullable)
- guardian_address (nullable)
- status
- created_at
- updated_at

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
- status
- created_at
- updated_at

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
| Validation errors | Exact field-error structure |
| Pagination | Maximum page size and filter conventions |
| Dashboard | Exact role-specific response DTOs |
| Summaries | Response fields of each `/{resource}/summary` |
| Academic context | Active academic year/term endpoint and selection |
| School switching | Not currently approved |
| Teacher assignments | Exact endpoint definitions |
| File storage | Storage provider (endpoints defined in §10.13) |
| PDF exports | Report formats and endpoints (CSV defined in §10.16) |
| Results release | Whether a release can be withdrawn |
| Search | Global search, deferred past the MVP |
| Password recovery | Forgot/reset password API contracts |

Resolved in v1.1: Publish to Portal (results release, §9.26), grading rules (§9.27), CSV exports (§10.16), file endpoints (§10.13).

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

---

**End of AkuClass Frontend–Backend API Contract — Version 1.1 Draft**
