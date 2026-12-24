# AkuClass
## Frontend–Backend API Contract

**Document type:** Technical Integration Specification
**Contract version:** 2.1 Draft
**Status:** Shared implementation contract
**API base path:** `/api/v1`

---

# Change log

| Version | Date | Change |
|---|---|---|
| 2.1 | 2026-12-24 | Change Proposal 013, approved: a subject belongs to JHS or SHS, not both, and its code is optional: 5 changes. Affects §7.5, §9.9 and §10.5. Summary in §34. |
| 2.0 | 2026-12-22 | Change Proposals 011 and 012, approved in full: schools run their own academic calendar and correct results of a closed term (18 changes), and carry students and teachers into a new year or term (16 changes). Affects §1, §7.5, §7.6, §8.4, §9.5, §9.6, §9.8, §9.16, §9.18, §9.22, §9.26, §9.27, §9.31, §10.2.2, §10.4, §10.7, §10.8, §10.17, §10.21 and §18. Summary in §32 and §33. |
| 1.9 | 2026-12-22 | Change Proposal 010, approved in full: what the Super Admin does, schools, school admins and reading the audit log: 17 changes. Affects §3.6, §6.9, §6.10, §7.1, §7.2, §8.3, §9.1, §9.23, §9.27, §10.8, §10.12, §10.18–§10.20 and §18. Summary in §31. |
| 1.8 | 2026-12-22 | Change Proposal 009, approved in full: what a teacher may do, and the data for the teacher screens: 17 changes. Affects §2.1, §6.5, §7.6, §9.11, §9.18, §9.26, §10.4, §10.6–§10.10, §10.12, §10.16 and §18. Summary in §30. |
| 1.7 | 2026-12-22 | Change Proposal 008, approved in full: repeated requests, the audit log of failed actions, and time format: 11 changes. Affects §3.5–§3.7, §4.4, §5, §6.9, §6.10, §9.23, §9.30, §10.2.1, §10.3.1, §10.16, §14, §17 and §18. Summary in §29. |
| 1.6 | 2026-12-22 | Change Proposals 006 and 007, approved in full: request bodies and rules for creating, editing and changing status (11 changes), and password recovery, roll call, results release and exports (12 changes). Affects §6, §9.4, §9.7, §9.9, §9.10, §9.12, §9.16, §9.26, §9.29, §10 and §18. Summary in §27 and §28. |
| 1.5 | 2026-12-22 | Change Proposal 005, academic calendar, student records, teacher assignments and file downloads: 10 changes. Affects §6.5, §8.4, §9.6, §9.11–§9.13, §9.15, §9.18, §10.2, §10.5, §10.8, §10.13, §10.17 and §18. Summary in §26. |
| 1.4 | 2026-12-22 | Change Proposal 004, JHS and SHS divisions: 13 changes, approved in full. Affects §6.5, §6.10, §7.5, §8.1, §8.2, §9.1, §9.7, §9.9, §9.17, §10 and §18. Summary in §25. |
| 1.3 | 2026-12-22 | Change Proposal 003, sign-in and sessions: 9 changes, approved in full. Affects §6, §9.2, §9.28, §10.1, §17 and §18. Summary in §24. |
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

AkuClass helps a school organise its daily work. It replaces nothing the school or the Ghana Education Service (GES) already uses, and has no connection to GES. What a school keeps in AkuClass is its own working record, not an official GES one.

# 2. System Architecture

AkuClass consists of three separate applications.

### 2.1 Applications

| Application | Technology | Responsibility |
|---|---|---|
| Web | React, TypeScript, Vite, TailwindCSS | School management interface |
| Backend | FastAPI, Python, PostgreSQL, SQLAlchemy | API, business logic, authorization and persistence |
| Mobile | React Native, Expo, TypeScript | Mobile interface |

The website serves school admins, teachers and the Super Admin. Students use the mobile app; on the website a student can only change a password.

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
- Time-only values: `HH:mm`.
- Timestamps: ISO 8601 with timezone information.
- Backend timestamps should be timezone-aware.
- UTC is the standard for stored timestamps.

The frontend is responsible for displaying dates and times in the appropriate user-facing timezone.

### 3.6 Repeated requests (idempotency)

A connection can drop after the backend has saved something but before the answer arrives. Sending the same request again must not save it twice.

- Every `POST` carries an `Idempotency-Key` header: a random value that stays the same while the same request is tried again. Without it the backend returns `400`.
- Exempt: `/auth/*`, `/files` and `/{resource}/{id}/reset-password`. `PATCH`, `PUT` and `DELETE` need no key.
- The backend keeps the key and the successful answer for 24 hours (§9.30), saved in the same transaction as the change. Keys belong to one user.
- A repeat returns the first answer and changes nothing.
- A refused or failed request keeps nothing, so it can be tried again with the same key.

| Status | Code | When |
|---|---|---|
| `422` | `IDEMPOTENCY_KEY_REUSED` | The key was already used with a different body |
| `409` | `REQUEST_IN_PROGRESS` | The first request with this key is still running |

A stored answer never holds a password. §6.9 says what a repeat of `POST /students`, `POST /teachers` or `POST /schools/{school_id}/admins` returns.

### 3.7 Request reference

Every response, including errors, has an `X-Request-ID` header with a value unique to that request. The audit log stores the same value (§9.23). After a server error the app shows it as "Reference: …", so a reported failure can be found in the log.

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

Every error, including FastAPI's own request-validation errors, must use this envelope. The request's reference is in the `X-Request-ID` header (§3.7), not in the body.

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
| 409 | Conflict or duplicate resource, or the same request is still running (§3.6) |
| 422 | Request validation failure |
| 500 | Internal server error |

The backend must return appropriate status codes consistently.

The frontend must handle these statuses without assuming every unsuccessful request is a server failure.

# 6. Authentication Contract

### 6.1 Authentication method

AkuClass uses JWT bearer authentication.

The login process is:

1. User submits a login name and password (§6.2).
2. Backend validates credentials.
3. Backend checks account status.
4. Backend returns a short-lived access token and sets a refresh cookie (§6.3).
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

Response `200`:

```json
{
  "success": true,
  "data": { "access_token": "<jwt>", "token_type": "bearer", "expires_in": 900 }
}
```

`expires_in` is in seconds. The same response sets the refresh cookie:

```http
Set-Cookie: akuclass_refresh=<random value>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth; Max-Age=28800
```

The refresh token appears only in this cookie, never in a response body. How both tokens behave is defined in §6.10.

Failures:

| Status | Code | When |
|---|---|---|
| `401` | `INVALID_CREDENTIALS` | Unknown login name or wrong password. The response is identical for both, so it never reveals whether an account exists. |
| `403` | `ACCOUNT_INACTIVE` | The password is correct but the user or their school is not `ACTIVE`. |
| `429` | `TOO_MANY_ATTEMPTS` | Too many failed attempts. Sends a `Retry-After` header in seconds. |

Attempts are limited to 5 failures in 15 minutes per login name. A separate, higher limit applies per network address, because a whole school often shares one address. Unknown login names are limited in the same way, so the limit does not reveal which accounts exist.

Successful sign-ins, and failed ones for an existing account, are recorded in the audit log (§9.23), without the password.

### 6.4 Authenticated requests

Protected requests must include:

```http
Authorization: Bearer <access_token>
```

A missing or unusable access token returns `401`:

| Code | Frontend response |
|---|---|
| `TOKEN_EXPIRED` | Refresh once (§6.10), then repeat the request once |
| `UNAUTHENTICATED` | Go to the sign-in page |

`/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password` and `/auth/reset-password` need no access token.

The backend loads the user on every request and checks their status, role, school and scope. Nothing in the token is trusted beyond the user's identity.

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

Response:

```json
{
  "success": true,
  "data": {
    "id": "7b1e…",
    "display_name": "Ama Mensah",
    "role": "SCHOOL_ADMIN",
    "status": "ACTIVE",
    "must_change_password": false,
    "administrative_scope": "BOTH",
    "school": { "id": "2c9d…", "name": "AkuClass Academy", "code": "AKC0482", "school_type": "JHS_SHS", "logo_url": null },
    "academic_context": {
      "academic_year": { "id": "9a1d…", "name": "2026/2027" },
      "terms": [
        { "id": "4f7a…", "name": "Term 1", "division": "JHS" },
        { "id": "8c2b…", "name": "Semester 1", "division": "SHS" }
      ]
    }
  }
}
```

- `administrative_scope` is `JHS`, `SHS` or `BOTH` for a school admin and `null` for every other role.
- `school` is `null` for a super admin.
- `school.school_type` is `JHS`, `SHS` or `JHS_SHS`. With the scope, it gives the divisions a school admin manages (§8.1).
- `academic_context` is `null` for a super admin. For other roles, `academic_year` is `null` when the school has none active. `terms` holds the active term of each division the user belongs to or manages, and is empty when there is none (§9.6). For a teacher that is each division they teach in.

### 6.6 Change password

`POST /api/v1/auth/change-password`

Request:

```json
{ "current_password": "old-password", "new_password": "new-password" }
```

Response: `204`. A wrong current password returns `422` with a `details` entry for `current_password`. The new password must be at least 8 characters and differ from the current one. Changing the password clears `must_change_password` and ends all of the user's other sessions; the current one continues.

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

### 6.9 Student and teacher accounts, temporary passwords

Registering a student creates their user account in the same request (§10.2.1). School admins do not choose a student's username or password:

- **Username.** The backend generates it from the school code and the admission number, lowercased with spaces removed: `<school code>.<admission number>`, for example `akc0482.akc-2026-00421`. It does not change if the admission number is later corrected.
- **Temporary password.** The backend generates a random 10-character password from letters and digits that are not easily confused (no `0`/`O`, `1`/`l`/`I`). The create response returns it once. It is never stored in readable form and cannot be fetched again.
- **First sign-in.** A user with `must_change_password` can sign in, but every endpoint except `/auth/me`, `/auth/change-password`, `/auth/refresh` and `/auth/logout` returns `403` with code `PASSWORD_CHANGE_REQUIRED` until they change it.
- **Reset by the school.** A school admin can issue a new temporary password (`POST /students/{student_id}/reset-password`). This sets `must_change_password` again and ends all of the student's sessions. A student without an email address can recover a password only this way.

**Teachers** work the same way, with two differences:

- `POST /teachers` creates the user account together with the teacher (§10.3.1). The username is the teacher's email address, so changing the email changes the sign-in name.
- `POST /teachers/{teacher_id}/reset-password` issues a new temporary password. A teacher who is not `ACTIVE` returns `409`. An admin of one division cannot reset a teacher who also teaches in the other (`403`, `OUT_OF_SCOPE`, §7.5).

**School admins** work like teachers. A Super Admin creates them and resets their passwords (§10.19).

**Super Admins** are created, disabled and given a new password only by a command on the server, never through the API.

All reset endpoints return the new details once:

```json
{ "success": true, "data": { "account": { "username": "akc0482.akc-2026-00421", "temporary_password": "K7m4Qx9Tpa" } } }
```

**Repeated create requests.** The temporary password is never kept with the stored answer (§3.6). Repeating `POST /students`, `POST /teachers` or `POST /schools/{school_id}/admins` with the same key returns the same record with a newly issued temporary password, as long as the person still has `must_change_password`. After that it returns `409`.

The school passes the username and temporary password to the student or teacher, for example on a printed slip.

### 6.10 Sessions, refresh and sign-out

This section covers the web app. The mobile app (§2.1) has no browser cookies, so how it stores and refreshes its sign-in must be agreed before mobile sign-in is built (§18). It will reuse the same sessions (§9.28), so ending a user's sessions will cover both.

| Token | Lifetime | Where the browser keeps it |
|---|---|---|
| Access token (JWT) | 15 minutes | In memory only. Never in `localStorage`, `sessionStorage`, a URL or a log. |
| Refresh token (random value) | 8 hours since it was last used, and at most 24 hours after sign-in | The `akuclass_refresh` cookie, which scripts cannot read |

**Refresh.** `POST /api/v1/auth/refresh` has no body. It reads the cookie, returns the same body as login (§6.3) and replaces the cookie with a new token; the old one stops working. The app calls it when it opens, to restore the session, and after `TOKEN_EXPIRED`. Without a valid cookie it returns `401` with code `SESSION_EXPIRED`, and the frontend shows the sign-in page.

**Reuse.** If a replaced refresh token is used again, the backend ends that whole session, because the token may have been stolen. One exception: a replaced token is still accepted for 30 seconds, since two open tabs may refresh at the same moment. The frontend sends only one refresh at a time per tab.

**Sign-out.** `POST /api/v1/auth/logout` has no body. It ends the session, clears the cookie and always returns `204`, even when the session has already ended. The frontend then discards the access token and all loaded data.

**Ending sessions.** All of a user's sessions end when their password is reset (by the school or from a link, §6.11) or their status stops being `ACTIVE`, when their school is suspended (§10.18), or when an admin's scope is changed (§10.19), and all their other sessions end when they change their password.

**Protecting the cookie endpoints.** `/auth/refresh` and `/auth/logout` rely on the cookie, so the backend refuses them with `403` unless the `Origin` header is a known AkuClass address. CORS allows credentials only for those exact addresses, never `*`. CORS also allows the `Idempotency-Key` request header (§3.6). The backend sends `Access-Control-Expose-Headers: Retry-After, X-Request-ID`, so the app can say how long to wait after `429` and show the reference of a failure (§3.7).

**Addresses.** In production the app and the API use HTTPS and share a parent domain (for example `app.example.com` and `api.example.com`). On unrelated domains the browser does not send the cookie and every reload would sign the user out. In development both run on `localhost`.

**Background requests.** Automatic polling, such as the unread notification count, must not trigger a refresh. Otherwise an unattended computer would never sign itself out.

### 6.11 Forgotten passwords

A user with an email address can choose a new password without the school's help.

**Asking for a link.** `POST /api/v1/auth/forgot-password`

```json
{ "login": "ama@example.com" }
```

It always returns `204`, whether or not the account exists, and takes the same time either way, so it never reveals who has an account. The backend emails a link only if the account is `ACTIVE` and has an email address.

**The link.** `<web address>/reset-password#token=<random value>`

- It works once, for 30 minutes. A newer link cancels the older one.
- Only a hash of the token is stored (§9.29).
- The part after `#` is never sent to a server, so it does not reach any log. The page removes it from the address as soon as it has read it.

**Choosing the password.** `POST /api/v1/auth/reset-password`

```json
{ "token": "<from the link>", "new_password": "new-password" }
```

Response: `204`. It clears `must_change_password` and ends all of the user's sessions. It does not sign the user in. The password must have at least 8 characters (`422`, `details` on `new_password`). A used, expired or unknown link returns `422` with code `RESET_LINK_INVALID`.

**Limits.** At most 3 links per account in 15 minutes: further requests still return `204` but send nothing. A separate limit per network address returns `429` with `TOO_MANY_ATTEMPTS` and `Retry-After`. Requests for an existing account and completed resets are recorded in the audit log (§9.23), without the token.

This needs an email service on the backend. Until there is one, only the school can reset a password.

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

Works for AkuClass, not for a school. Responsible for:

- Schools (§10.18).
- School admins (§10.19).
- The audit log (§10.20).

Every endpoint that belongs to a school (students, teachers, classes, results and the others) returns `403` to a Super Admin. They see how many students and teachers a school has, never who they are.

Permissions are the four roles and an admin's scope (§7.5); there are no custom permissions.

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

School admins manage the accounts of their own teachers and students. Only a Super Admin manages school admins.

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

**What a scope covers**

A school admin manages the divisions their school has, limited to their scope (§8.1).

| Resource | An admin with one division of a combined school |
|---|---|
| Classes, enrollments, timetable, attendance, assignments, results | Only for classes in their division, except reading a student's earlier history (see below) |
| Students | Manages students whose latest enrollment is in their division, and sees their whole history. Keeps read-only access to students who moved on to the other division (see below). |
| Teachers | Sees teachers who teach in their division, and teachers with no current teaching. Can change a teacher's record or status only if the teacher does not teach in the other division. |
| Subjects | Only those of their own division |
| Announcements | Can address only their own division, its classes and its students. Sees all announcements addressed to the school, to staff or to their division. |
| Grading settings, periods, academic years | Can read, not change, because the whole school shares them |
| Terms and semesters | Creates, changes, opens, closes and deletes those of their own division (§9.6) |

An admin who manages every division the school has can do all of this for the whole school. That includes every admin of a JHS-only or SHS-only school.

**When a student moves from JHS to SHS**

The student keeps the same record, admission number and account. The JHS enrollment is closed with an end date and kept, and an SHS enrollment is added. Nothing from the JHS years is deleted or overwritten.

| Admin | After the move |
|---|---|
| Both divisions | Sees and manages everything, as before |
| SHS | Manages the student, and can read the full JHS history: enrollments, results, attendance and assignments |
| JHS | Can still read the student's profile and everything from the JHS years, but not change it. Does not see SHS results, attendance or assignments. |

The JHS years become reference records. Only an admin who manages both divisions can correct them, and each correction is recorded in the audit log (§9.23).

Lists, summaries and exports contain only what the admin may see, without the frontend asking for it. A record outside the scope returns `404`, the same as one that does not exist. A record the admin may see but not change returns `403` with code `OUT_OF_SCOPE`.

### 7.6 What a teacher may do

"Their classes" means the classes a teacher is class teacher of (§9.25), and the classes where they have an active teacher assignment (§9.11), in the active year.

| Resource | Class teacher, for their class | Subject teacher, for the class subjects they teach now |
|---|---|---|
| Classes | Read the roll, the subjects with their teachers, and the timetable | The same |
| Students | Read, with contact and guardian details, attendance and the results of every subject, also of earlier years. Where each student was last year, and whether they were promoted or repeat. | Read the name, admission number, photo, class and gender, the classes and outcomes of earlier years, and the results of their own subjects, also of earlier years |
| Daily register | Take it, from the first day of the active term up to today, and correct it in any term of the active year, closed ones included (§10.7) | No access |
| Assignments | Only as a subject teacher | Create, change, publish, close and mark |
| Results | Read every subject | Enter and change, while the term is `ACTIVE` and the class's results are not released |
| Announcements | Write to the class, and change or archive what they wrote | The same |
| Exports | Registers, and the results they can read | Submissions, and the results they can read |

- An admin can also take the register, for example when the class teacher is away.
- When a class subject gets a new teacher, the new one can also mark and close the assignments set before. The previous teacher can still read the ones they set, but not change them.
- Only admins release results. After release a teacher gets `409` for a change; an admin can still correct a result.
- An announcement by a teacher can address only their own classes (`CLASS`). Any other audience returns `403` `OUT_OF_SCOPE`.
- Teachers can read academic years, periods and grading settings, but not change them. They cannot export the student, teacher, class, subject or announcement lists.
- Endpoints shared with admins (`/classes`, `/assignments`, `/attendance/sessions`, `/results`, `/announcements`) return only what the teacher may see.
- A class, student or assignment that is not theirs returns `404`. One they may read but not change returns `403` `OUT_OF_SCOPE`. Everything else returns `403`.

# 8. School and Academic Context

### 8.1 School types

- JHS
- SHS
- JHS_SHS

**Divisions**

A division is `JHS` or `SHS`. A `JHS` or `SHS` school has one division; a `JHS_SHS` school has both.

| School type | Allowed scope for its admins | Divisions the admin manages |
|---|---|---|
| `JHS` | `JHS` | JHS |
| `SHS` | `SHS` | SHS |
| `JHS_SHS` | `JHS` | JHS |
| `JHS_SHS` | `SHS` | SHS |
| `JHS_SHS` | `BOTH` | JHS and SHS |

- The backend refuses (`422`, `INVALID` on the field) an admin scope, class level or subject level that the school type does not include.
- **One division:** the frontend shows no JHS/SHS switches, filters or split counts, and uses that division in forms.
- **Two divisions:** the frontend offers both.

**Admins of a combined school**

- **Independent heads.** An admin with one division makes decisions for that division alone, without approval from the other, and nothing they do changes the other division's records. Reading a shared student's history for reference is allowed (§7.5).
- **One admin for both.** Every combined school should have at least one admin with scope `BOTH`, and `BOTH` is the default when an admin is created for one. This is advice; the backend does not require it.
- **Decisions that involve both divisions** need an admin with scope `BOTH`: moving a student from JHS to SHS, changing a teacher who teaches in both, shared settings, and whole-school or staff announcements. A school with only one-division admins cannot do these until a super admin gives one of them `BOTH`.

**Changing the school type**. Only a super admin can. Adding a division is always allowed; existing admins keep their scope until it is changed. Removing a division is refused with `409` while the school has `ACTIVE` classes in it, or an admin whose scope includes it. Its past records are kept.

### 8.2 Class levels

JHS:

- JHS 1
- JHS 2
- JHS 3

SHS:

- SHS 1
- SHS 2
- SHS 3

The level decides the division: `JHS 1` to `JHS 3` are JHS, `SHS 1` to `SHS 3` are SHS.

### 8.3 School isolation

Every school-scoped operation must enforce school ownership and authorization.

A user from one school must not access another school's protected data. A Super Admin has no access to the records inside any school (§7.1).

The backend must enforce this independently of frontend filtering or navigation.

### 8.4 Academic context

Academic year and term information must be handled consistently across academic operations.

- The school has one active academic year. Each division has its own terms within it, and at most one active term (§9.6).
- `/auth/me` returns the active year and terms (§6.5). `GET /academic-years` returns every year with its terms (§10.17).
- Screens start on the active year and term. Choosing another one only filters what is shown; it is not saved.
- The school's own admins create the years and terms, with the dates GES sets, and decide when they open and close (§10.17).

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
- school_type (`JHS`, `SHS`, `JHS_SHS`; §8.1)
- address
- phone
- email
- logo_url
- status (`ACTIVE`, `SUSPENDED`; §10.18)
- created_at
- updated_at

`code` is 3 to 10 letters and digits, stored in capitals. It is unique across the platform and does not change once the school has a student, because student usernames are built from it (§6.9).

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
- administrative_scope (`JHS`, `SHS`, `BOTH`; required for school admins, `null` for every other role)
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

`first_name`, `last_name`, `other_names` and `email` come from the linked user (§9.2).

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

Rules:

- A school has at most one `ACTIVE` academic year. The database enforces this.
- Names are unique in a school (`409`), and years do not overlap (`422`).
- A new year starts as `PLANNED`. An admin opens and closes it; nothing happens by itself on a date.
- A year opens only when no other is active, and closes only when none of its terms is active (`409`).
- A year closed by mistake can be opened again, if no later year has been opened and no other is active.
- The name and dates can be changed at any time, except in a closed year, which must be opened again first. The new dates must still hold the year's terms (`422`).
- If registers or enrollments already recorded fall outside the new dates, the backend returns `409` with code `RECORDS_OUTSIDE_DATES`. The admin can confirm and save anyway. No record is changed or removed.
- A year can be deleted only while nothing is recorded in it: no enrollment, class teacher, class subject, preparation (§10.21), register or result (`409`). Its empty terms are deleted with it.

### 9.6 Term

A part of the academic year that ends with its own results. JHS and SHS follow different calendars: for 2026/2027 the Ghana Education Service set three terms for basic schools and two semesters for SHS. A term therefore belongs to one division. A semester is stored as a term.

Fields:

- id
- academic_year_id
- division (`JHS`, `SHS`)
- name (for example `Term 1` or `Semester 1`)
- sequence (1, 2, 3 in order within the year and division)
- start_date
- end_date
- status (`PLANNED`, `ACTIVE`, `CLOSED`)

Rules:

- Unique on (`academic_year_id`, `division`, `sequence`).
- A division has at most one `ACTIVE` term, and it belongs to the active year.
- The dates fall within the academic year. Terms of the same division do not overlap; those of different divisions may.
- The number of terms is set by the school and must not be assumed.
- A new term starts as `PLANNED`. An admin of the division opens and closes it; nothing happens by itself on a date.
- A term opens only in the active year, and only when its division has no other active term (`409`). It may open before its first day, and earlier terms may stay `PLANNED`, so a school can start in the middle of a year. The database enforces one active term per division.
- A term closed by mistake can be opened again under the same rule, if no later term of the division has been opened.
- Names and dates can be changed as for a year (§9.5), also with `RECORDS_OUTSIDE_DATES`. `division` and `sequence` stay as they were set.
- A term can be deleted only while it has no register and no result (`409`).
- Students, class teachers and subject teachers belong to the year, so they continue from one term to the next.
- A term referred to with a class must belong to the class's division (`422`).

### 9.7 Class

Fields:

- id
- school_id
- name
- level
- section (nullable; the group within a level, for example `A`)
- division (`JHS`, `SHS`; read-only, derived from `level`; replaces `school_type`)
- status (`ACTIVE`, `INACTIVE`)
- created_at
- updated_at

A class is permanent and carries no academic year; enrollments (§9.8) and class teachers (§9.25) are per year. A class no longer in use is set `INACTIVE`, never deleted.

Names are unique in a school. `level` cannot change once the class exists, because it decides the division of every past record. A class with active students cannot be made `INACTIVE` (`409`), and an inactive class takes no new students or subjects.

### 9.8 Enrollment

Fields:

- id
- student_id
- class_id
- academic_year_id
- start_date
- end_date
- status (`ACTIVE`, `ENDED`)
- outcome (nullable: `PROMOTED`, `REPEATED`, `COMPLETED`, `LEFT`)
- next_class_id (nullable; the class in the next year, for `PROMOTED` and `REPEATED`)
- created_at
- updated_at

Enrollment history must be preserved. A student has at most one enrollment per academic year that is `ACTIVE`.

**Outcome at the end of a year**

- `PROMOTED` needs a class one level up in the same division, and `REPEATED` a class of the same level. `COMPLETED` is only for JHS 3 and SHS 3. Anything else returns `422`.
- A JHS 3 student is `COMPLETED`, also in a combined school. If they continue in the school's SHS, an admin who manages both divisions enrolls them in SHS 1 on the same record (§7.5, §10.4).
- Outcomes are entered while the next year is prepared (§10.21), and take effect together when it opens: the old enrollments end and the new ones begin. `COMPLETED` and `LEFT` students become `INACTIVE`; their records are kept.
- A student without an outcome has no class in the new year until an admin places them. Their `class_id` and `class_name` are `null`.
- An outcome can be corrected after the opening until the student has a register or a result in the new year (`409`).
- Marks never decide an outcome. Only staff and the student's own record show it.

When a student is registered, their first enrollment is created in the same transaction (§10.2.1). Its `start_date` is the admission date, which must fall within the academic year.

### 9.9 Subject

Fields:

- id
- school_id
- name
- code (optional, `null` when there is none)
- description
- level (`JHS`, `SHS`)
- category (`CORE`, `SCIENCE`, `BUSINESS`, `GENERAL_ARTS`, `VISUAL_ARTS`, `HOME_ECONOMICS`, `AGRICULTURE`, `TECHNICAL`; replaces `is_core`)
- status

A subject belongs to one division. One that is taught in both, such as English, is entered once for each. Names and codes are unique within a division. A `JHS` subject is always `CORE`: the elective categories follow SHS programmes, so any other category returns `422` on `category`. `level` cannot change while classes take the subject (`409`).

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
- end_date (null while active)
- status (`ACTIVE`, `ENDED`)

A class subject has at most one `ACTIVE` teacher assignment per academic year. Changing the teacher ends the current one and creates another, so earlier work keeps the teacher who set it. The new teacher can mark and close that work (§7.6).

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

A closed assignment cannot be edited (`409`). `max_score` cannot change once any work is graded (`409`), because that would alter grades already given.

### 9.13 Assignment Attachment

Fields:

- id
- assignment_id
- file_id (used to download it, §10.13)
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
- file_id (used to download it, §10.13)
- file_name
- file_type
- file_size
- storage_key

### 9.16 Attendance Session

Fields:

- id
- class_id
- term_id (read-only; the term that was active when it was taken)
- date
- subject_id (nullable)
- teacher_id (nullable)
- start_time (nullable)
- end_time (nullable)
- recorded_by

A session with no subject and no times is the class's daily register; one per class per date. A session with a subject and times is a lesson register (a later capability).

A daily register holds exactly one record for every active student on the class roll (§10.7).

### 9.17 Attendance Record

Fields:

- id
- attendance_session_id
- student_id
- status
- arrival_time (nullable; only for `LATE` and `PRESENT`)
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

A teacher can change results only until they are released (§9.26). Results can be created or changed only while their term is `ACTIVE`; otherwise the request returns `409 CONFLICT`. When a term closes, each result keeps its total, grade and maximum scores. Later changes to the grading settings do not alter it.

After the term is closed, an admin can correct a single result, or enter a missing one, with a reason. The term stays closed. The total and grade follow the grading settings kept with the term (§9.27). Every correction is stored (§9.31). For a student who moved to SHS, only an admin who manages both divisions can do it (§7.5).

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

Notifications about teaching (`reference_type` `TEACHING`):

- When a term opens, each teacher gets one, with the classes and subjects they teach and what is new or has ended since the last term.
- When a teacher is changed during an active term, the new and the previous teacher both get one.

When a year opens, each placed student is notified of their new class (`reference_type` `CLASS`). The message does not say that a student repeats: the school tells the student and the family itself.

### 9.23 Audit Log

Fields:

- id
- school_id (the school concerned, also when a Super Admin acts; `null` when there is none)
- actor_user_id
- action
- entity_type
- entity_id (nullable: a refused create has no record)
- outcome
- error_code (nullable; the `code` of the error returned)
- request_id (§3.7)
- ip_address
- metadata
- created_at

| `outcome` | Recorded when |
|---|---|
| `SUCCESS` | A change or an export was completed |
| `REFUSED` | It was refused with `403` or `409`, or with `404` because it is outside the admin's scope (§7.5) |
| `FAILED` | It ended with a `5xx` error |

- Every change and every export is recorded. Ordinary form mistakes (`422`) are not, and neither is a repeat that returned a stored answer (§3.6). Sign-in and password events follow §6.
- A success is recorded in the same transaction as the change. A refusal or failure is recorded in a separate transaction, because undoing the failed change would remove its log entry too.
- `metadata` names the fields that were sent, never their values. It never holds a password, a token or a reset link.
- Entries cannot be changed or deleted through the API. They are kept for 24 months, then deleted automatically.
- Only a Super Admin reads them (§10.20).

A request that never reaches the backend cannot be recorded. The app shows it to the user as a connection problem.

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

After a release only an admin can correct the class's results for that term; a teacher gets `409` (§7.6).

A release covers every subject of the class, and a class is released once per term. Missing results do not block it.

A result corrected later (§9.18) is shown to the student at once, without a notification.

Whether a release can be withdrawn is a school-policy decision, still open (§18).

### 9.27 Grading Settings

Per school.

Fields:

- class_score_max
- exam_score_max
- class_score_weight (percentage)
- exam_score_weight (percentage; the two weights sum to 100)
- grade_bands: ordered list of `min_total`, `grade`, `label`

When a term closes, the settings are kept with it, and corrections use them. Opening the term again removes that copy.

No default weighting or grade scale is fixed by this contract; each school sets its own. Until a new school has saved them, `GET /grading-settings` returns `"data": null` and entering a result returns `409`.

### 9.28 Refresh Session

Internal to the backend; never returned by the API.

Fields:

- id
- user_id
- session_id (the same for every token issued from one sign-in)
- token_hash (only a hash is stored, never the token)
- expires_at
- session_expires_at (24 hours after sign-in)
- replaced_at (nullable)
- revoked_at (nullable)
- created_at

### 9.29 Password Reset

Internal to the backend; never returned by the API (§6.11).

Fields:

- id
- user_id
- token_hash (only a hash is stored, never the token)
- expires_at (30 minutes after `created_at`)
- used_at (nullable; also set when a newer link replaces it)
- created_at

### 9.30 Idempotency Key

Internal to the backend; never returned by the API (§3.6).

Fields:

- id
- user_id
- key (unique together with `user_id`)
- method
- path
- body_hash
- response_status
- response_body (without any temporary password)
- created_at
- expires_at (24 hours after `created_at`)

### 9.31 Result Correction

A change to a result after its term was closed (§9.18).

- id
- result_id
- old_class_score, new_class_score
- old_exam_score, new_exam_score
- old_remark, new_remark
- reason
- corrected_by
- corrected_at

The old values are `null` when a missing result was entered. Corrections cannot be changed or deleted.

# 10. Endpoint Contract

All endpoints use the `/api/v1` prefix.

The following is the agreed endpoint inventory.

## 10.1 Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Authenticate user |
| POST | `/auth/refresh` | Get a new access token from the refresh cookie (§6.10) |
| POST | `/auth/logout` | End the session (§6.10) |
| GET | `/auth/me` | Retrieve authenticated identity |
| POST | `/auth/change-password` | Change password |
| POST | `/auth/forgot-password` | Email a link to choose a new password (§6.11) |
| POST | `/auth/reset-password` | Choose a new password from the link (§6.11) |

## 10.2 Students

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/students` | List students |
| GET | `/students/summary` | Summary counts for the student list (§10.15) |
| GET | `/students/export` | Export students (§10.16) |
| GET | `/students/{student_id}` | Retrieve student, with the enrollment history |
| GET | `/students/{student_id}/academic-record` | Results and attendance for one academic year (§10.2.2) |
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

`account.temporary_password` appears only in this response and in the reset-password response. A repeated request issues a new one (§6.9). `student` has the same shape as `GET /students/{student_id}`.

`PATCH /students/{student_id}` takes any of these fields except `enrollment`. The username does not change with the admission number (§6.9).

### 10.2.2 Academic record

`GET /students/{student_id}/academic-record?academic_year_id=<uuid>`

Returns a student's results and attendance for one year, by term. `academic_year_id` is required and comes from the student's enrollment history, whose items have `academic_year_id`, `academic_year`, `class_name`, `division`, `class_teacher` and `is_current`.

```json
{
  "success": true,
  "data": {
    "academic_year": { "id": "9a1d…", "name": "2024/2025" },
    "class": { "id": "3f6c…", "name": "JHS 3A", "division": "JHS" },
    "terms": [
      {
        "term": { "id": "4f7a…", "name": "Term 1", "status": "CLOSED" },
        "results": [
          {
            "result_id": "77aa…",
            "subject": { "id": "5e1b…", "name": "Mathematics" },
            "class_score": 41, "class_score_max": 50,
            "exam_score": 38, "exam_score_max": 50,
            "total": 79, "grade": "B", "grade_label": "Very Good", "remark": "Good progress."
          }
        ],
        "attendance": { "sessions": 68, "present": 64, "absent": 2, "late": 1, "excused": 1, "rate": 94.1 }
      }
    ]
  }
}
```

- Each item of the enrollment history also has `outcome` (§9.8).
- `terms` holds the terms that have started, in order. `results` holds only the results entered. `attendance` is `null` when no register was taken.
- The class is the one the student was enrolled in that year. If they changed class during the year, it is their last class, and the record covers the whole year.
- Access follows §7.5. The division the student is in now reads every year. A division they left reads only its own years.
- A year the student was not enrolled in, or that the admin may not read, returns `404`.
- Student and parent apps use `/me/results`, which returns released results only. This endpoint is for staff.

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
| POST | `/teachers/{teacher_id}/reset-password` | Issue a new temporary password (§6.9) |

### 10.3.1 Create and update a teacher

`POST /teachers` creates the user account and the teacher in one transaction.

```json
{ "first_name": "Adwoa", "other_names": null, "last_name": "Boateng", "email": "adwoa.boateng@example.com", "phone": "+233244567890", "staff_number": "STF-014" }
```

All but `other_names` are required. `staff_number` must be unique in the school and `email` across the platform (`409`, `details` on the field).

Response `201`: `{ "teacher": { … }, "account": { "username", "temporary_password" } }`, with the account details shown once. A repeated request issues a new password (§6.9). `teacher` has the same shape as `GET /teachers/{teacher_id}`.

`PATCH /teachers/{teacher_id}` takes any of the same fields.

Teachers are assigned to subjects through `PUT /class-subjects/{class_subject_id}/teacher` (§10.5).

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
| GET | `/me/classes` | A teacher's classes and their role in each |
| POST | `/enrollments` | Enroll a student who has no class in the active year |
| PATCH | `/enrollments/{enrollment_id}` | Update enrollment |

`GET /students`, `GET /classes` and their summaries and exports accept `division` (`JHS` or `SHS`). A division outside the admin's scope returns an empty list. `GET /students` lists current students; `moved_on=true` lists the students who left the admin's division for the other one instead.

`GET /classes` and `GET /classes/{class_id}` accept `academic_year_id` and return that year's class teacher and student count.

`POST /classes` body: `{ "name": "JHS 1A", "level": "JHS 1", "section": "A" }`. `PATCH /classes/{class_id}` takes `name`, `section` and `status`. Rules in §9.7. A name in use returns `409` with `details` on `name`.

`GET /classes/{class_id}/students` items also have `last_year`: `{ "class_name": "JHS 1A", "outcome": "PROMOTED" }`, or `null` for a student who was not at the school.

`POST /enrollments` body: `{ "student_id": "<uuid>", "class_id": "<uuid>", "start_date": "2026-09-15" }`. It enrolls into the active year, in an active class the admin manages; `start_date` must fall within the year (`422`). A student who already has a class in it returns `409`. Bringing a student from JHS to SHS needs an admin who manages both divisions (`403` `OUT_OF_SCOPE`). An `INACTIVE` student becomes `ACTIVE` again.

`PUT /classes/{class_id}/class-teacher` body: `{ "teacher_id": "<uuid>", "academic_year_id": "<uuid>" }`.

`GET /me/classes` lists a teacher's classes with their role in each (§7.6):

```json
{
  "success": true,
  "data": [
    {
      "class": { "id": "3f6c…", "name": "JHS 1A", "division": "JHS", "student_count": 42 },
      "is_class_teacher": true,
      "subjects": [
        { "class_subject_id": "b812…", "teacher_assignment_id": "c3d9…", "subject": { "id": "5e1b…", "name": "Mathematics" } }
      ]
    }
  ]
}
```

`subjects` is empty for a class teacher who teaches no subject there. A teacher's few classes fit in one answer, so it has no pages.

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
| GET | `/classes/{class_id}/subjects` | Retrieve class subjects with their teachers |
| PUT | `/class-subjects/{class_subject_id}/teacher` | Set or replace the subject's teacher |

`GET /classes/{class_id}/subjects` accepts `academic_year_id`, by default the active year. Each item:

```json
{
  "id": "<class subject uuid>",
  "subject": { "id": "5e1b…", "name": "Mathematics" },
  "teacher": { "id": "a07c…", "display_name": "Adwoa Boateng", "staff_number": "STF-014" },
  "teacher_assignment_id": "c3d9…"
}
```

`teacher` and `teacher_assignment_id` describe the active teacher assignment (§9.11) and are both `null` when there is none. `teacher_assignment_id` is the value `POST /assignments` needs (§9.12).

`PUT /class-subjects/{class_subject_id}/teacher` body: `{ "teacher_id": "<uuid>" }`, or `null` to leave the subject without a teacher. It returns the same item. The teacher must belong to the school and be active.

`POST /class-subjects` body: `{ "class_id": "<uuid>", "subject_id": "<uuid>", "academic_year_id": "<uuid>" }`. It returns the same item, without a teacher. The subject must be active and of the class's division (`422`). A subject the class already takes returns `409`.

`PATCH /subjects/{subject_id}` takes any field of §9.9, including `status`. A name or code in use returns `409` with `details` on the field.

## 10.6 Assignments

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/assignments` | Create assignment |
| GET | `/assignments` | List assignments |
| GET | `/assignments/summary` | Summary counts (§10.15) |
| GET | `/assignments/export` | Export assignments (§10.16) |
| GET | `/assignments/{assignment_id}` | Retrieve assignment |
| PATCH | `/assignments/{assignment_id}` | Update assignment |
| POST | `/assignments/{assignment_id}/publish` | Publish assignment |
| POST | `/assignments/{assignment_id}/close` | Close submissions |
| GET | `/assignments/{assignment_id}/submissions` | List submissions |
| GET | `/assignments/{assignment_id}/submissions/export` | Export submissions (§10.16) |

Student endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/me/assignments` | Retrieve student's assignments |
| POST | `/assignments/{assignment_id}/submissions` | Submit assignment |
| PATCH | `/submissions/{submission_id}` | Update submission (students: their work; teachers and admins: `score` and `feedback`) |
| GET | `/submissions/{submission_id}` | Retrieve submission |

`PATCH /assignments/{assignment_id}` takes `title`, `instructions`, `category`, `max_score` and `deadline`. The class, subject and teacher stay as they were set. Rules in §9.12.

## 10.7 Attendance

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/attendance/sessions` | Take a class's roll call: the session with all its records |
| POST | `/attendance/sessions/{session_id}/records` | Record attendance |
| PATCH | `/attendance/records/{record_id}` | Update attendance record |
| GET | `/attendance/sessions` | List attendance sessions |
| GET | `/attendance/sessions/{session_id}` | Retrieve a session with its records embedded and a count per status |
| GET | `/attendance/sessions/{session_id}/export` | Export one register (§10.16) |
| GET | `/me/attendance` | Retrieve student's attendance |
| GET | `/me/attendance/summary` | Retrieve attendance summary |

`POST /attendance/sessions` body:

```json
{
  "class_id": "3f6c…",
  "date": "2026-12-22",
  "records": [
    { "student_id": "7b1e…", "status": "PRESENT", "arrival_time": null, "note": null },
    { "student_id": "a07c…", "status": "LATE", "arrival_time": "08:15", "note": null }
  ]
}
```

The session and its records are saved together, or nothing is. `records` holds every active student on the class roll exactly once (`422`). A register can be taken only while a term of the class's division is active (`409`), for a date from the term's first day up to today (`422`), also after its planned last day. A second register for the same class and date returns `409`. Corrections use `PATCH /attendance/records/{record_id}`. A teacher can do both only for the class they are class teacher of (§7.6), and corrects registers of any term of the active academic year, closed terms included (`422` for an earlier year). An admin can also correct registers of earlier years.

## 10.8 Results

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/results` | Create result |
| PATCH | `/results/{result_id}` | Update result |
| GET | `/results` | List results |
| GET | `/results/summary` | Summary for a class, subject and term (§10.15) |
| GET | `/results/export` | Export results for a class, subject and term (§10.16) |
| GET | `/results/{result_id}/corrections` | The corrections of a result, newest first, for staff who may read it |
| POST | `/results/releases` | Release a class's results for a term |
| GET | `/grading-settings` | Retrieve the school's grading settings |
| PUT | `/grading-settings` | Replace the school's grading settings |
| GET | `/me/results` | Retrieve student's released results |
| GET | `/me/results/summary` | Retrieve result summary |

`GET /results` returns one row per student on the roll for the requested class, subject and term, with `result_id` null where nothing is entered yet, and `corrected` true where the result was corrected after its term closed.

In a closed term, `POST /results` and `PATCH /results/{result_id}` need one more field, `reason` (`422` without it), and are only for admins (`409` for a teacher):

```json
{ "class_score": 41, "exam_score": 45, "remark": "Good progress.", "reason": "Exam script was added up wrongly." }
```

`POST /results/releases` body: `{ "class_id": "<uuid>", "term_id": "<uuid>" }`. It releases every subject (§9.26). The term must belong to the class's division (`422`). A term that has not started, or a class already released for the term, returns `409`.

`GET /results/summary` also returns `released_at`, the time the class's results for the term were released, or `null`.

`/me/results` returns only results whose class and term have been released (§9.26).

`GET /results` and `/results/summary` require `academic_year_id`, `term_id`, `class_id` and `subject_id`. The term must belong to the year and to the class's division (`422`). `/me/results` accepts `academic_year_id` and `term_id`. For one student's whole history, staff use §10.2.2.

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

`GET /me/timetable` returns `{ "periods": […], "entries": […] }`. For a teacher each entry also has `class`: `{ "id", "name" }`.

The backend rejects an entry that books a teacher or a room twice in the same period with `409 CONFLICT`.

## 10.10 Announcements

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/announcements` | Create announcement |
| GET | `/announcements` | List announcements |
| GET | `/announcements/export` | Export announcements (§10.16) |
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

The audiences must be within the admin's scope (§7.5). `SCHOOL` and `STAFF` need an admin who manages every division the school has. Otherwise the request returns `403` with code `OUT_OF_SCOPE`.

`GET /me/announcements` returns the published announcements addressed to the user. For a teacher: `SCHOOL`, `STAFF`, the divisions they teach in, their classes, and themselves. For a teacher, `GET /announcements` lists the ones they wrote (§7.6).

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

The student and school admin responses require separate approval before implementation.

`GET /dashboard/teacher`:

```json
{
  "success": true,
  "data": {
    "date": "2026-12-22",
    "lessons": [
      { "period": { "id": "…", "label": "Period 1", "start_time": "08:00", "end_time": "08:40" }, "class": { "id": "3f6c…", "name": "JHS 1A" }, "subject": { "id": "5e1b…", "name": "Mathematics" }, "room": "B2" }
    ],
    "roll_calls": [
      { "class": { "id": "3f6c…", "name": "JHS 1A" }, "session_id": null }
    ],
    "to_mark": {
      "total": 31,
      "assignments": [
        { "id": "…", "title": "Quadratic Equations Practice", "class": { "id": "3f6c…", "name": "JHS 1A" }, "subject": { "id": "5e1b…", "name": "Mathematics" }, "waiting": 31, "deadline": "2026-12-20T17:00:00Z" }
      ]
    },
    "results": [
      { "class": { "id": "3f6c…", "name": "JHS 1A" }, "subject": { "id": "5e1b…", "name": "Mathematics" }, "term": { "id": "4f7a…", "name": "Term 1" }, "entered": 30, "students": 42, "released": false }
    ]
  }
}
```

- `lessons` are today's, in order; empty on a weekend.
- `roll_calls` has one entry per class they are class teacher of. `session_id` is `null` until today's register is taken.
- `to_mark.total` counts every submission waiting for a mark. `assignments` holds the five with the oldest deadlines.
- `results` has one entry per class subject they teach, for the active term.
- Announcements and the unread count use their own endpoints.

`GET /dashboard/super-admin`:

```json
{
  "success": true,
  "data": {
    "schools": { "total": 14, "active": 13, "suspended": 1 },
    "students": 9120, "teachers": 510, "school_admins": 21,
    "attention": [
      { "school": { "id": "2c9d…", "name": "AkuClass Academy" }, "reasons": ["NO_ACTIVE_ADMIN", "NO_ACTIVE_YEAR"] }
    ]
  }
}
```

- The totals of people count those with status `ACTIVE` in `ACTIVE` schools.
- `attention` lists `ACTIVE` schools only. The reasons are `NO_ACTIVE_ADMIN`, `NO_ACTIVE_YEAR` and `NO_COMBINED_ADMIN` (a `JHS_SHS` school where no active admin has the scope `BOTH`, §8.1).
- Recent activity comes from `/audit-logs`.

## 10.13 Files

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/files` | Upload a file (`multipart/form-data`); returns its file record |
| GET | `/files/{file_id}/download` | Check permission, then return a short-lived link to the file |

`GET /files/{file_id}/download` response:

```json
{ "success": true, "data": { "url": "https://…", "expires_at": "2026-12-22T10:05:00Z" } }
```

- The link works without the access token, for one file, for at most five minutes. It uses HTTPS and sends the file with `Content-Disposition: attachment` and its original name.
- It is a secret: it is not stored, logged or shared. The apps ask for a new one at each download.
- A user may download a file only if they may read the record it is attached to. Otherwise the request returns `404`.
- Announcement attachments have the same fields as assignment attachments (§9.13).

## 10.14 Status changes

Students, teachers and classes are never deleted through the API. Deactivating or suspending them uses their status endpoint (students, teachers) or `PATCH` with `status` (classes), so academic history is preserved.

`PATCH /students/{student_id}/status` and `PATCH /teachers/{teacher_id}/status` take `{ "status" }` and set the status of the linked user as well. Any status but `ACTIVE` ends the person's sessions and blocks sign-in (§6.3, §6.10).

A teacher can be made inactive or suspended while still assigned to classes. The assignments stay until someone changes them.

## 10.15 Summary endpoints

`GET /{resource}/summary` returns the totals a list screen shows above its table, which list pagination cannot supply. It accepts the same filters as the resource's list. The response fields per resource are TBD (§18). Counts per division cover only the divisions the admin manages.

## 10.16 Export endpoints

`GET /{resource}/export?format=csv` returns the whole filtered list as CSV, with the same filters as the resource's list. Exports are authorized like the list and recorded in the audit log (§9.23). A teacher can export only registers, submissions and results (§7.6). PDF reports (broadsheet, report card) are a later addition.

Exports exist for `/students`, `/teachers`, `/classes`, `/subjects`, `/announcements`, `/assignments`, `/assignments/{assignment_id}/submissions`, `/results` and `/attendance/sessions/{session_id}`.

The response is the file itself (`text/csv`), not the JSON envelope; errors use the normal error body. Files are UTF-8 with a byte order mark. A text cell that starts with `=`, `+`, `-`, `@`, a tab or a line break gets a leading `'`, so a spreadsheet does not run it as a formula. Phone numbers are the exception.

## 10.17 Academic years

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/academic-years` | List the school's academic years, newest first; accepts `status` |

Each item has `id`, `name`, `start_date`, `end_date`, `status` and `terms`. `terms` holds the terms (§9.6) of the divisions the admin manages, ordered by division and `sequence`, each with `id`, `name`, `division`, `sequence`, `start_date`, `end_date` and `status`. Forms default to the `ACTIVE` year.

Changes follow the rules of §9.5 and §9.6:

| Method | Endpoint | Purpose | Who |
|---|---|---|---|
| POST | `/academic-years` | Create a year | Whole school |
| PATCH | `/academic-years/{year_id}` | Change its name or dates | Whole school |
| POST | `/academic-years/{year_id}/open` | Open it, or open it again | Whole school |
| POST | `/academic-years/{year_id}/close` | Close it | Whole school |
| DELETE | `/academic-years/{year_id}` | Delete an empty year | Whole school |
| POST | `/academic-years/{year_id}/terms` | Add a term | The division's admins |
| PATCH | `/terms/{term_id}` | Change its name or dates | The division's admins |
| POST | `/terms/{term_id}/open` | Open it, or open it again | The division's admins |
| GET | `/terms/{term_id}/closing-check` | What is unfinished | The division's admins |
| POST | `/terms/{term_id}/close` | Close it | The division's admins |
| DELETE | `/terms/{term_id}` | Delete an empty term | The division's admins |

An admin with one division gets `403` `OUT_OF_SCOPE` for a change to the year, and `404` for a term of the other division.

`POST /academic-years` body:

```json
{ "name": "2026/2027", "start_date": "2026-09-01", "end_date": "2027-08-31" }
```

`POST /academic-years/{year_id}/terms` body:

```json
{ "division": "JHS", "name": "Term 1", "sequence": 1, "start_date": "2026-09-01", "end_date": "2026-12-18" }
```

The dates here are examples, not GES dates. AkuClass fills in none.

- `PATCH` takes `name`, `start_date` and `end_date`, plus `"confirm_records_outside": true` to save after `RECORDS_OUTSIDE_DATES`. `division` and `sequence` stay as they were set.
- Creating and changing return the year or term as in `GET /academic-years`. Opening and closing do too.
- Two admins who open different terms at the same moment cannot both succeed: the database allows one active term per division and one active year per school, and the second request gets `409`.
- After opening or closing, the app reads `/auth/me` again. Other signed-in users see the change when they next load the app.

`GET /terms/{term_id}/closing-check`:

```json
{
  "success": true,
  "data": {
    "missing_results": [
      { "class": { "id": "3f6c…", "name": "JHS 1A" }, "subject": { "id": "5e1b…", "name": "Mathematics" }, "entered": 30, "students": 42 }
    ],
    "not_released": [{ "id": "3f6c…", "name": "JHS 1A" }]
  }
}
```

## 10.18 Schools

Only for the Super Admin (§7.1); every other role gets `403`. A school is never deleted.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/schools` | List schools; accepts `page`, `page_size`, `search` (name or code), `status`, `school_type` |
| POST | `/schools` | Create a school |
| GET | `/schools/{school_id}` | One school |
| PATCH | `/schools/{school_id}` | Change its details |
| PATCH | `/schools/{school_id}/status` | `{ "status" }` |

`POST /schools`. `name`, `code` and `school_type` are required. A code already in use returns `409` with `details` on `code`. `PATCH /schools/{school_id}` takes any of the same fields.

```json
{ "name": "AkuClass Academy", "code": "AKC0482", "school_type": "JHS_SHS", "address": "12 Ridge Road, Kumasi", "phone": "+233322000000", "email": "office@example.com" }
```

`GET /schools/{school_id}`. List items have the same fields without `address`, `phone`, `email` and `active_academic_year`.

```json
{
  "success": true,
  "data": {
    "id": "2c9d…", "name": "AkuClass Academy", "code": "AKC0482", "school_type": "JHS_SHS", "status": "ACTIVE",
    "address": "12 Ridge Road, Kumasi", "phone": "+233322000000", "email": "office@example.com",
    "counts": { "students": 842, "teachers": 48, "active_admins": 2 },
    "active_academic_year": { "id": "9a1d…", "name": "2026/2027" },
    "created_at": "2026-09-01T08:00:00Z"
  }
}
```

`counts.students` and `counts.teachers` count those with status `ACTIVE`. `active_academic_year` is `null` when there is none.

- `code` can be corrected until the school has its first student; after that a change returns `409` (§9.1).
- Changing `school_type` follows §8.1. When a second division is added, the screen reminds the Super Admin to give one admin the scope `BOTH`.
- Suspending a school ends the sessions of all its users and blocks their sign-in (§6.3). It changes no other record.

## 10.19 School admins

Only for the Super Admin; every other role gets `403`. Accounts and temporary passwords work as for teachers (§6.9).

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/schools/{school_id}/admins` | List its admins |
| POST | `/schools/{school_id}/admins` | Create an admin |
| PATCH | `/school-admins/{user_id}` | Change an admin's names, email or scope |
| PATCH | `/school-admins/{user_id}/status` | `{ "status" }`, with the values of §6.7 |
| POST | `/school-admins/{user_id}/reset-password` | Issue a new temporary password; same response as §6.9 |

`POST /schools/{school_id}/admins`. All but `other_names` are required. An email already in use anywhere on the platform returns `409` with `details` on `email`.

```json
{ "first_name": "Ama", "other_names": null, "last_name": "Mensah", "email": "ama.mensah@example.com", "administrative_scope": "BOTH" }
```

Response `201`, with the account shown once:

```json
{
  "success": true,
  "data": {
    "admin": { "id": "7b1e…", "school_id": "2c9d…", "first_name": "Ama", "other_names": null, "last_name": "Mensah", "display_name": "Ama Mensah", "email": "ama.mensah@example.com", "administrative_scope": "BOTH", "status": "ACTIVE", "must_change_password": true, "last_login_at": null, "created_at": "2026-12-22T09:00:00Z" },
    "account": { "username": "ama.mensah@example.com", "temporary_password": "K7m4Qx9Tpa" }
  }
}
```

`GET /schools/{school_id}/admins` returns every admin of the school in the shape of `admin`, without pagination.

- `administrative_scope` must fit the school type (`422`, §8.1). For a combined school the form starts on `BOTH`. Changing the scope ends the admin's sessions.
- The last active admin of a school can be disabled. The dashboard then lists the school (§10.12).
- A password reset for an admin who is not `ACTIVE` returns `409`.

## 10.20 Audit log

Only for the Super Admin; every other role gets `403`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/audit-logs` | List entries, newest first; accepts `page`, `page_size`, `school_id`, `actor_user_id`, `action`, `outcome`, `request_id`, and `from` and `to` (dates, both included) |

One entry of `GET /audit-logs`. `school` and `actor` can be `null`.

```json
{
  "id": "…", "created_at": "2026-12-22T09:14:03Z",
  "school": { "id": "2c9d…", "name": "AkuClass Academy" },
  "actor": { "id": "7b1e…", "display_name": "Ama Mensah", "role": "SCHOOL_ADMIN" },
  "action": "teacher.update", "entity_type": "teacher", "entity_id": "…",
  "outcome": "REFUSED", "error_code": "OUT_OF_SCOPE", "fields": ["phone"],
  "request_id": "…", "ip_address": "203.0.113.7"
}
```

`fields` comes from `metadata` (§9.23). `action` is written `<entity_type>.<what was done>`.

The answer never shows the values that were sent, or the name of the student or teacher concerned.

## 10.21 Preparing a new year or term

Before a year opens, the admin decides what continues from the year before: each student's outcome (§9.8), and the class teacher, subjects and subject teachers of each class. An admin with one division does this for that division.

- It is possible as soon as the next year exists. Nothing takes effect, and teachers get no access, until the year opens.
- The app suggests `PROMOTED` to the same section one level up, `COMPLETED` for the last level and `LEFT` for a student who is not `ACTIVE`. Nothing is saved until the admin confirms the class.
- A teacher who is no longer `ACTIVE` is not carried over (`active` is `false`).
- Unfinished work does not block the opening. Students not yet decided and classes not yet confirmed stay listed, and can still be saved afterwards.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/academic-years/{year_id}/preparation` | Progress per class, and the students not placed |
| GET | `/academic-years/{year_id}/preparation/students` | Last year's students of one class (`class_id`), with their outcome |
| PUT | `/academic-years/{year_id}/preparation/students` | Save outcomes; all of them or none |
| GET | `/academic-years/{year_id}/preparation/teaching` | The teachers of one class (`class_id`), last year and this year |
| PUT | `/academic-years/{year_id}/preparation/teaching` | Confirm the teachers and subjects of one class |
| GET | `/terms/{term_id}/teaching` | Who teaches what, for the check when a term opens |

`GET /academic-years/{year_id}/preparation/students?class_id=<uuid>`, one item:

```json
{
  "student": { "id": "7b1e…", "display_name": "Kwame Owusu", "admission_number": "ADM-0142" },
  "average": 71.4,
  "attendance_rate": 94.1,
  "suggested": { "outcome": "PROMOTED", "next_class": { "id": "9d2a…", "name": "JHS 2A" } },
  "saved": null
}
```

`average` is the mean of the student's totals in the year, or `null` without results.

`PUT /academic-years/{year_id}/preparation/students` body:

```json
{
  "students": [
    { "student_id": "7b1e…", "outcome": "PROMOTED", "next_class_id": "9d2a…" },
    { "student_id": "a07c…", "outcome": "REPEATED", "next_class_id": "3f6c…" },
    { "student_id": "c55d…", "outcome": "LEFT", "next_class_id": null }
  ]
}
```

`PUT /academic-years/{year_id}/preparation/teaching` body:

```json
{
  "class_id": "3f6c…",
  "class_teacher_id": "a07c…",
  "subjects": [
    { "subject_id": "5e1b…", "teacher_id": "a07c…" },
    { "subject_id": "8f30…", "teacher_id": null }
  ]
}
```

It works only while the year is `PLANNED`, or for a class not yet confirmed. Later changes use the existing requests of §10.4 and §10.5.

`GET /academic-years/{year_id}/preparation`, one item of `classes`:

```json
{ "class": { "id": "3f6c…", "name": "JHS 1A", "division": "JHS" }, "students": 42, "students_decided": 40, "teaching_confirmed": true }
```

It also returns `academic_year` and `previous_year` (`null` for a school's first year). `students` counts the class of the previous year.

`GET /academic-years/{year_id}/preparation/teaching?class_id=<uuid>` returns `previous` and `saved` (`null` until confirmed):

```json
{
  "previous": {
    "class_teacher": { "id": "a07c…", "display_name": "Adwoa Boateng", "active": true },
    "subjects": [
      { "subject": { "id": "5e1b…", "name": "Mathematics" }, "teacher": { "id": "a07c…", "display_name": "Adwoa Boateng", "active": true } }
    ]
  },
  "saved": null
}
```

`GET /terms/{term_id}/teaching` returns a list with `class`, `class_teacher` and `subjects`, in the same shape as `previous`.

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
- division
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
- Audit logging, including refused and failed changes (§9.23).
- Saving a repeated request only once (§3.6).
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
- Never store an access token where it outlives the page, and never return a refresh token in a response body to the web app.
- Never write passwords or tokens to logs, including the audit log (§9.23).
- Never store a temporary password with a repeatable answer (§3.6).

# 18. Contract Decisions Still Requiring Definition

The following items are not sufficiently specified to be treated as finalized API contracts.

They must be resolved before the relevant implementation or integration.

| Item | Outstanding decision |
|---|---|
| Mobile sign-in | Storing and refreshing the mobile app's session (§6.10) |
| Pagination | Maximum page size and filter conventions |
| Dashboard | Response of the student and school admin dashboards (the others are defined in §10.12) |
| Heads who also teach | A user has one role, so an admin account cannot be a class's subject teacher |
| Summaries | Response fields of each `/{resource}/summary` |
| Attachments | Accepted types and sizes, and how an uploaded file is attached to an assignment, submission or announcement (downloads are defined in §10.13) |
| SHS attendance dates | Whether a semester needs separate dates per form, since some SHS forms attend at different times (§9.6 has one start and one end date) |
| School switching | Not currently approved |
| File storage | Storage provider (endpoints defined in §10.13) |
| PDF exports | Report formats and endpoints (CSV defined in §10.16) |
| Results release | Whether a release can be withdrawn |
| Search | Global search, deferred past the MVP |
| Grading per division | Whether a combined school needs separate grading settings for JHS and SHS; §9.27 has one set per school |
| Student transfers | Moving a student to another class during the year: body and rules of `PATCH /enrollments/{id}` |
| Class subjects | Removing a subject from a class |
| Email | Which service sends password links (§6.11) |
| Audit log | Whether school admins may read the entries of their own school, and a check of the 24 months (§9.23) against the Data Protection Act, 2012 (Act 843) |
| Super Admin sign-in | A second step, such as a code from a phone |

Deferred on 2026-12-22 until investigated: attachments and SHS attendance dates. Nothing is to be built on an assumed answer to these.

Resolved in v1.1: Publish to Portal (results release, §9.26), grading rules (§9.27), CSV exports (§10.16), file endpoints (§10.13).

Resolved in v1.2: field-level validation errors (§4.5), change-password fields (§6.6), student accounts (§6.9), the academic year list (§10.17).

Resolved in v1.3: login response (§6.3), token lifecycle (§6.10), `/auth/me` response (§6.5).

Resolved in v2.0: the academic calendar and corrections after a term closes (§9.18, §10.17), a school's first year, promotion (§10.21).

Resolved in v1.5: academic context (§8.4), terms per division (§9.6), teacher assignments (§10.5), student records (§10.2.2), file downloads (§10.13).

Resolved in v1.6: password recovery (§6.11), teacher accounts (§6.9, §10.3.1), roll call (§10.7), releasing results (§10.8), the list of exports (§10.16).

Resolved in v1.7: repeated requests (§3.6), audit log of failed actions (§9.23), time format (§3.5).

Resolved in v1.8: what a teacher may do (§7.6), the teacher dashboard (§10.12).

Resolved in v1.9: what the Super Admin does (§7.1), schools (§10.18), school admins (§10.19), reading the audit log (§10.20), the Super Admin dashboard (§10.12).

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

# 24. Changes in v1.3 (Change Proposal 003)

Raised on 2026-12-21 and approved in full on 2026-12-22, before building the sign-in page.

| # | Change | Why | Alternative not chosen | Where |
|---|---|---|---|---|
| 1 | Access token kept in memory for 15 minutes; refresh token in a cookie scripts cannot read | AkuClass holds children's records. A token in `localStorage` can be copied by any malicious script and used elsewhere. | One token in `localStorage`; or a server session cookie with no bearer token | §6.3, §6.10 |
| 2 | Login response and its three failure codes | §6.3 was TBD | — | §6.3 |
| 3 | Sign-in ends after 8 hours unused, or 24 hours in total | School computers are often shared | Longer sessions, with a "remember me" option | §6.10 |
| 4 | `POST /auth/refresh`, with a new refresh token each time and reuse detection | Keeps users signed in across reloads and exposes a stolen cookie | One fixed refresh token | §6.10, §9.28 |
| 5 | `POST /auth/logout`, and rules for when sessions end | v1.2 had no way to end a session | — | §6.6, §6.9, §6.10 |
| 6 | Failed sign-ins limited to 5 per login name in 15 minutes | Student usernames are predictable (§6.9), so passwords must not be guessable by repetition | Locking the account, which would let anyone lock a student out for good | §6.3 |
| 7 | `401` codes separate an expired token from a missing one | The app must know when to refresh and when to show sign-in | — | §6.4 |
| 8 | `/auth/me` response defined | §6.5 was TBD | — | §6.5 |
| 9 | `administrative_scope` stored on the user | §7.5 requires it, but no field held it | — | §9.2 |

Known limits:

- Anyone can use up a student's 5 attempts and block that student's sign-in for up to 15 minutes. This is accepted in exchange for stopping password guessing.
- Mobile sign-in is not covered (§6.10) and is added to §18.
- Self-service "forgot password" remains TBD (§18). Until then the sign-in page tells users to contact their school.

# 25. Changes in v1.4 (Change Proposal 004)

Raised and approved in full on 2026-12-22, after checking how the screens treat JHS-only, SHS-only and combined schools.

**Part A: divisions**

| # | Change | Why | Alternative not chosen | Where |
|---|---|---|---|---|
| 1 | `/auth/me` returns the school's `school_type` | The app cannot tell which kind of school it is showing | Work it out from the admin's scope, which says nothing about the school | §6.5 |
| 2 | An admin manages the school's divisions, limited to their scope | v1.3 names school types and scopes but never connects them | — | §8.1 |
| 3 | Scopes, class levels and subject levels must fit the school type | Nothing stops an SHS-only school from having a JHS class | Checking only in the frontend | §8.1 |
| 4 | A class's `division` is derived from its `level` and replaces its `school_type`; `section` is defined | `level` already says JHS or SHS, so a second stored field could contradict it. A class never has both. | Keep `school_type` on the class | §8.2, §9.7 |
| 5 | Each division's head decides for their own division without affecting the other. Combined schools are advised to have an admin for both, who handles what involves both. | §7.5 only says the backend enforces the scope | Require an admin with `BOTH`; or let either head act across divisions | §7.5, §8.1 |
| 6 | Whole-school and staff announcements need an admin who manages every division | One division's head should not address the other's students | Any admin can address the whole school | §7.5, §10.10 |
| 7 | A division can be added to a school at any time, and removed only when no active class or admin scope uses it | Schools grow; records must not be left without a division | School type fixed for good | §8.1 |
| 8 | `404` for a record outside the scope, `403 OUT_OF_SCOPE` for one that can be seen but not changed | A `403` would confirm that a hidden record exists | `403` for both | §7.5, §10.10 |
| 9 | `division` filter on students and classes, and `moved_on` on students | The screens filter by division; no filter was defined. A JHS head must be able to find past students. | — | §10.4, §11 |

**Part B: other gaps found on the same screens**

| # | Change | Why | Alternative not chosen | Where |
|---|---|---|---|---|
| 10 | Attendance `arrival_time` | The attendance screen records when a late student arrived | Drop it from the screen, or write it in the note | §9.17 |
| 11 | Subject `category` replaces `is_core` | SHS electives follow programmes | Keep only core or not core | §9.9 |
| 12 | Expose the `Retry-After` header | Browsers hide it from the app otherwise | Say "try again in a few minutes" | §6.10 |

**Part C: keeping student history**

| # | Change | Why | Alternative not chosen | Where |
|---|---|---|---|---|
| 13 | After a move from JHS to SHS, the student's history stays intact and readable: SHS reads all of it, JHS keeps read-only access to its own years | Schools need past records for reference | The JHS head loses access when the student moves | §7.5 |

Known limits:

- A JHS head cannot message only the staff of their own division; there is no such audience yet.
- A subject has one category, but some electives (for example Economics) belong to more than one programme. The school picks the main one.
- One set of grading settings per school may not suit combined schools. It is added to §18.

---

# 26. Changes in v1.5 (Change Proposal 005)

Requested on 2026-12-22 to close the gaps found while matching the screens to v1.4.

| # | Change | Why | Alternative not chosen | Where |
|---|---|---|---|---|
| 1 | A term belongs to one division, with a `sequence` and a `status` | JHS has three terms and SHS two semesters, on different dates. One shared list would be wrong in a combined school. | One term list per school | §9.6 |
| 2 | `/auth/me` returns `terms`, one active term per division; replaces `term` | JHS Term 1 and SHS Semester 1 run at the same time | Keep a single `term` | §6.5, §8.4 |
| 3 | `GET /academic-years` includes each year's terms | Screens need both together | A separate `/terms` endpoint | §10.17 |
| 4 | Results change only while their term is active | A closed term's results are official records | Allow changes at any time | §9.18 |
| 5 | Closed results keep their total and grade when the grading settings change | An old report card must not change | Recalculate every result | §9.18 |
| 6 | `GET /students/{id}/academic-record`, one year at a time | Defines how each division reads a student's history after a move | Separate results and attendance endpoints, or everything inside the student record | §10.2.2 |
| 7 | Class subjects return the teacher and `teacher_assignment_id` | Creating an assignment needs it | Let the backend look it up from the class subject | §10.5 |
| 8 | `PUT /class-subjects/{id}/teacher`, which keeps earlier teacher assignments | Same pattern as the class teacher; earlier work keeps its teacher | Full create, update and delete endpoints for teacher assignments | §9.11, §10.5 |
| 9 | Attachments include `file_id` | Without it an attachment cannot be downloaded | Return a link in every attachment, which would expire and could leak | §9.13, §9.15 |
| 10 | Downloads return a short-lived link | A plain web link cannot send the access token. The same answer works on mobile and with any storage provider. | Stream through the API, or redirect | §10.13 |

Known limits:

- One subject in a class has one teacher at a time. Shared teaching is not supported.
- In some SHS schools the forms attend on different dates within a semester. A term has one start and one end date, so it covers the widest span.

---

# 27. Changes in v1.6 (Change Proposal 006)

Raised on 2026-12-22 while building the create, edit and status buttons, and approved in full. The endpoints existed in v1.5, but these details did not.

| # | Change | Why | Where |
|---|---|---|---|
| 1 | `POST /teachers` takes `first_name`, `other_names`, `last_name`, `email`, `phone`, `staff_number`. All but `other_names` are required. | No request body is defined | §10.3 |
| 2 | `POST /teachers` also creates the user account and returns `{ "teacher": {…}, "account": { "username", "temporary_password" } }` once. The username is the teacher's email. `must_change_password` is set. | §6.9 defines accounts for students only | §6.9, §10.3 |
| 3 | `PATCH /teachers/{id}` takes any of the same fields. Changing `email` changes the sign-in address. | No request body is defined | §10.3 |
| 4 | `PATCH /students/{id}` takes any field of §10.2.1 except `enrollment`. The username does not change. | No request body is defined; §6.9 fixes the username | §10.2 |
| 5 | `PATCH /students/{id}/status` and `PATCH /teachers/{id}/status` take `{ "status" }`. Anything but `ACTIVE` ends the person's sessions and blocks sign-in. | §6.3 blocks inactive users, but does not say the student or teacher status sets the user's | §9.3, §9.4, §10.14 |
| 6 | A teacher can be made inactive or suspended while still assigned to classes. The assignments stay until someone changes them. | Refusing would leave a teacher who has left able to sign in | §10.14 |
| 7 | `POST /classes` takes `name`, `level`, `section`. `level` cannot change afterwards. Names are unique in a school. | No request body is defined; the level decides the division of every past record | §9.7, §10.4 |
| 8 | A class with active students cannot be made inactive (`409`). An inactive class takes no new students or subjects. | Otherwise students would sit in a class that is not in use | §9.7, §10.4 |
| 9 | `POST /class-subjects` takes `{ "class_id", "subject_id", "academic_year_id" }`. The subject must be active and of the class's division or `BOTH`. A repeat returns `409`. | No request body is defined | §9.10, §10.5 |
| 10 | `PATCH /subjects/{id}` takes any subject field and `status`. `level` cannot change while classes take the subject. Names and codes are unique in a school. | No request body is defined | §9.9, §10.5 |
| 11 | `PATCH /assignments/{id}` takes `title`, `instructions`, `category`, `max_score`, `deadline`. A closed assignment cannot change. `max_score` cannot change once work is graded. | A new maximum would alter grades already given | §9.12, §10.6 |

Left out, because each needs a decision first:

- Moving a student to another class, or up to the next year. `POST /enrollments` and `PATCH /enrollments/{id}` have no defined bodies or rules.
- Removing a subject from a class. There is no endpoint.
- Resetting a teacher's password. Now defined (§6.9).

# 28. Changes in v1.6 (Change Proposal 007)

Raised on 2026-12-22 while finishing the password screens, roll call, results publishing and exports, and approved in full.

| # | Change | Why | Where |
|---|---|---|---|
| 1 | `POST /auth/forgot-password` takes `{ "login" }` and always returns `204`, whether or not the account exists. If the account is active and has an email address, the backend emails a link. No access token is needed. | Self-service recovery is undefined (§18). A different answer would reveal who has an account. | §6.11, §10.1 |
| 2 | The link is `<web address>/reset-password#token=<random value>`. It works once, for 30 minutes, and a newer link cancels the older one. Only a hash of the token is stored. The part after `#` is never sent to a server or written to its logs. | A reset link is as powerful as a password | §6.11, §9.29 |
| 3 | `POST /auth/reset-password` takes `{ "token", "new_password" }` and returns `204`. It clears `must_change_password` and ends all of the user's sessions. The user then signs in. A used, expired or unknown link returns `422` with code `RESET_LINK_INVALID`. Password rules are those of §6.6. | Same | §6.11, §10.1 |
| 4 | At most 3 links per account in 15 minutes: further requests still return `204`, but send nothing. A limit per network address returns `429` with `Retry-After`. Requests and resets are recorded in the audit log. | Stops the form being used to flood an inbox | §6.11 |
| 5 | A student without an email address cannot use the link. Their school resets the password (§6.9). | Many students have no email | §6.9 |
| 6 | `POST /teachers/{id}/reset-password` works as it does for students (§6.9) and returns `{ "account": { "username", "temporary_password" } }` once. An admin of one division cannot reset a teacher who also teaches in the other (§7.5). A teacher who is not active returns `409`. | There is no endpoint, only one for students | §6.9, §10.3 |
| 7 | `POST /attendance/sessions` takes `{ "class_id", "date", "records": [{ "student_id", "status", "arrival_time", "note" }] }` and saves the register and its records together, or nothing. | Two separate calls could leave an empty register behind | §9.16, §10.7 |
| 8 | A daily register needs every active student on the class roll exactly once (`422`). A second register for the same class and date returns `409`, and a future date `422`. Corrections use `PATCH /attendance/records/{id}`. | No rules are defined | §9.16, §10.7 |
| 9 | `POST /results/releases` takes `{ "class_id", "term_id" }` and releases every subject. A term that has not started, or a class already released, returns `409`. Missing results do not block a release; the screen warns first. | No body or rules are defined | §9.26, §10.8 |
| 10 | `GET /results/summary` also returns `released_at` (null until released). | The screen cannot otherwise tell whether results are published | §10.8, §10.15 |
| 11 | Exports also exist for `/announcements`, `/assignments`, `/assignments/{id}/submissions`, `/results` and `/attendance/sessions/{id}`, each with `/export?format=csv`. | §10.16 names every resource, but the tables list only four | §10.6–§10.8, §10.10, §10.16 |
| 12 | CSV files are UTF-8 with a byte order mark. A text cell that starts with `=`, `+`, `-`, `@`, a tab or a line break gets a leading `'`, except a phone number. | Excel otherwise garbles names, and runs such text as a formula | §10.16 |

Changes 1 to 5 need an email service on the backend. Without one they cannot work, and passwords can be reset only by the school.

Left out, because nothing defines them: exporting the dashboard, exporting all timetables at once, and downloading an attachment from the dashboard. Their buttons were removed. A timetable can still be printed, and an attachment downloaded from the Announcements page.

# 29. Changes in v1.7 (Change Proposal 008)

Raised on 2026-12-22 during the audit before the backend, and approved in full. The web app already sends the key (change 1) and shows the reference (change 9).

**Idempotency: sending the same request twice saves it once**

A connection can drop after the backend has saved something but before the answer arrives. The user then presses the button again.

| # | Change | Why | Where |
|---|---|---|---|
| 1 | Every `POST` carries an `Idempotency-Key` header: a random value that stays the same while the same request is tried again. Without it the backend returns `400`. Exempt: `/auth/*`, `/files` and `/{resource}/{id}/reset-password`. | Without a key, the backend cannot tell a retry from a deliberate second request | §3.6 |
| 2 | The backend keeps the key with the user, method, path, a hash of the body and the successful answer, for 24 hours, saved in the same transaction as the change. A repeat returns the first answer and changes nothing. A refused or failed request keeps nothing, so it can be tried again. | Both must be saved or neither, or a crash in between would still save twice | §3.6, §9.30 |
| 3 | The same key with a different body returns `422` `IDEMPOTENCY_KEY_REUSED`. A repeat that arrives while the first is still running returns `409` `REQUEST_IN_PROGRESS`. | Shows a mistake in the app instead of hiding it, and stops a double click | §3.6, §5 |
| 4 | A stored answer never holds a password. Repeating `POST /students` or `POST /teachers` returns the same record with a newly issued temporary password, as long as the person still has `must_change_password`; after that it returns `409`. | §6.9 forbids storing the password in readable form, and the admin never saw the first one | §3.6, §6.9, §10.2.1, §10.3.1 |
| 5 | `PATCH` and `PUT` need no key: they set values, so a repeat gives the same result. | Keeps the rule small | §3.6 |

**Audit log: failed actions**

| # | Change | Why | Where |
|---|---|---|---|
| 6 | An audit entry gains `outcome` (`SUCCESS`, `REFUSED`, `FAILED`), `error_code` (nullable), `request_id` and `ip_address`. `entity_id` becomes nullable. | §9.23 can only describe what succeeded | §9.23 |
| 7 | Every change and export is recorded, including one that is refused with `403` or `409`, refused with `404` because it is outside the admin's scope, or fails with a `5xx`. Ordinary form mistakes (`422`) are not recorded. A repeat under change 2 is not recorded again. | Failures show misuse and faults. Typing mistakes would bury them. | §9.23 |
| 8 | A success is recorded in the same transaction as the change. A refusal or failure is recorded in a separate transaction. | A failed change is rolled back, and would take its own log entry with it | §9.23, §14 |
| 9 | Every response has an `X-Request-ID` header, exposed to the browser. The app shows it after a server error as "Reference: …". | A user can report a failure, and it can be found in the log | §3.7, §4.4, §6.10 |
| 10 | An entry names the fields that were sent, never their values. It never holds a password, a token or a reset link. Entries cannot be changed or deleted through the API. | The log must not become a second copy of student data | §9.23, §17 |

A request that never reaches the backend cannot be in its log. The app shows those to the user as a connection problem.

**Times**

| # | Change | Why | Where |
|---|---|---|---|
| 11 | Time-only values are `HH:mm`, not `HH:mm:ss`. | §3.5 says `HH:mm:ss`, but §10.7 and every screen use `HH:mm`. A school timetable has no seconds. | §3.5 |

Still to decide (§18): who may read the audit log on screen. §7.1 gives it to the Super Admin only, no endpoint is defined, and how long entries are kept is not set.

# 30. Changes in v1.8 (Change Proposal 009)

Raised on 2026-12-22 to give teachers screens on the website. Approved in full.

**Who uses which app**

| # | Change | Why | Where |
|---|---|---|---|
| 1 | The website serves school admins, teachers and the Super Admin. Students use the mobile app. On the website a student can only change a password. | Decided by the owner on 2026-12-22 | §2.1 |

**What a teacher may do**

"Their classes" means the classes they are class teacher of (§9.25), and the classes where they have an active teacher assignment (§9.11), in the active year.

| # | Change | Why | Where |
|---|---|---|---|
| 2 | **Classes.** A teacher reads their classes: the roll, the subjects with their teachers, and the timetable. They change none of it. | §7.3 names assigned classes, but not what can be done | §7.6 |
| 3 | **Students.** A teacher reads the students of their classes: name, admission number, photo, class and gender. The class teacher also sees contact and guardian details, attendance, and the results of every subject. A subject teacher sees results only for the subjects they teach. | Guardian contacts are private, and only the class teacher needs to reach the family | §7.6 |
| 4 | **Roll call.** The class teacher takes the daily register of their own class, for any date in the active term up to today, and corrects it (§10.7). An admin can too, for example when the class teacher is away. Subject teachers do not. | One person is responsible for the register | §7.6, §10.7 |
| 5 | **Assignments.** A teacher creates, changes, publishes, closes and marks the assignments of the class subjects they teach now. | The core of the teacher's work | §7.6, §10.6 |
| 6 | When a class subject gets a new teacher, the new one can also mark and close the assignments set before. The previous teacher can still read the ones they set, but not change them. | Otherwise nobody could finish marking | §7.6, §9.11 |
| 7 | **Results.** A teacher enters and changes results for the class subjects they teach now, while the term is `ACTIVE` and the class's results are not released. After release only an admin can correct them (`409` for a teacher). Only admins release. | Students must not see a published mark change without the school knowing | §7.6, §9.18, §9.26 |
| 8 | **Announcements.** A teacher can write to their own classes (`CLASS` only), and change or archive only what they wrote. Any other audience returns `403` `OUT_OF_SCOPE`. | §7.3 allows class communication | §7.6, §10.10 |
| 9 | **Exports.** A teacher can export the registers, submissions and results they can read. Student, teacher, class, subject and announcement lists stay with admins. | Large lists of personal details should not leave the school unnoticed | §7.6, §10.16 |
| 10 | Teachers can read academic years, periods and grading settings, but not change them. | Forms and timetables need them | §7.6 |
| 11 | Everything else returns `403`. A class, student or assignment that is not theirs returns `404`. One they may read but not change returns `403` `OUT_OF_SCOPE`. | Same behavior as for admins (§7.5) | §7.6 |

**Data the screens need**

| # | Change | Why | Where |
|---|---|---|---|
| 12 | Lists that teachers and admins share (`/classes`, `/assignments`, `/attendance/sessions`, `/results`, `/announcements`) return only what the teacher may see. No separate teacher endpoints. | One set of endpoints and screens | §7.6 |
| 13 | New `GET /me/classes` lists a teacher's classes with their role in each. | No endpoint says whether a teacher is the class teacher, or which subjects they teach there | §10.4 |
| 14 | `GET /me/timetable` returns `{ "periods": […], "entries": […] }`. For a teacher each entry also has `class`: `{ "id", "name" }`. | No response is defined | §10.9 |
| 15 | `GET /me/announcements` returns published announcements addressed to the user. For a teacher: `SCHOOL`, `STAFF`, the divisions they teach in, their classes, and themselves. For a teacher, `GET /announcements` lists the ones they wrote. | The recipients are not defined | §10.10 |
| 16 | In `/auth/me`, a teacher's `terms` holds the active term of each division they teach in. | "Belongs to" is not defined for teachers | §6.5 |
| 17 | `GET /dashboard/teacher` returns lessons, roll calls, work to mark and results progress. | §10.12 requires separate approval of each dashboard | §10.12 |

Left out, because each needs a decision first:

- **A head or administrator who also teaches.** A user has one role, so an admin account cannot be a class's subject teacher. This is common in smaller schools.
- **Lesson registers** taken by subject teachers. §9.16 leaves them for later.
- **Attaching files** to assignments (§18, deferred).

The Super Admin follows in a separate proposal.

# 31. Changes in v1.9 (Change Proposal 010)

Raised on 2026-12-22 to give the Super Admin screens on the website. Approved in full.

The Super Admin works for AkuClass, not for a school. They open schools and give each one its administrators. The school does the rest.

**What a Super Admin may do**

| # | Change | Why | Where |
|---|---|---|---|
| 1 | A Super Admin manages schools and school admins, and reads the audit log. Every endpoint that belongs to a school (students, teachers, classes, results and the others) returns `403` to them. They see how many students and teachers a school has, never who they are. | Records of children stay inside their school. A stolen Super Admin account then exposes no student. | §7.1, §8.3 |
| 2 | School admins manage the accounts of their own teachers and students, as now. Only a Super Admin manages school admins; a school admin cannot create or change another. | §7.1 says "user and permission administration" without saying whose | §7.1, §7.2 |
| 3 | Permissions are the four roles and an admin's scope. There is no screen for custom permissions. "System configuration" is removed from §7.1 until there is a setting to change. | Neither is defined anywhere, and no screen needs them | §7.1 |
| 4 | Super Admin accounts are created, disabled and given a new password only by a command on the server, never through the API. | Someone who takes over one Super Admin account cannot use it to make another | §6.9, §7.1 |

**Schools**

| # | Change | Why | Where |
|---|---|---|---|
| 5 | New endpoints to list, create, read and change schools, and to change their status. A school is never deleted. | §9.1 has the fields, but no endpoint exists | §10.18 |
| 6 | A school's `status` is `ACTIVE` or `SUSPENDED`. Suspending ends the sessions of all its users and blocks their sign-in (`ACCOUNT_INACTIVE`, §6.3). It changes no other record, so making the school `ACTIVE` again restores access exactly as it was. | §9.1 does not list the values | §9.1, §6.10 |
| 7 | `code` is 3 to 10 letters and digits, stored in capitals. It can be corrected until the school has its first student; after that a change returns `409`. | Usernames are built from it (§6.9), so it must stay short and hold no spaces or dots | §9.1 |
| 8 | Changing `school_type` follows §8.1 as it stands: adding a division is always allowed, and removing one can be refused with `409`. When a second division is added, the screen reminds the Super Admin to give one admin the scope `BOTH`. | The rule exists; only the request is missing | §10.18 |

**School admins**

| # | Change | Why | Where |
|---|---|---|---|
| 9 | New endpoints to list and create a school's admins, change them, change their status, and issue a new temporary password. | None exists | §10.19 |
| 10 | Accounts work as for teachers (§6.9): the email is the sign-in name, the temporary password is shown once, and it must be changed at first sign-in. A repeated create request follows the same rule as `POST /teachers`. A password reset for an admin who is not `ACTIVE` returns `409`. | One rule for all staff | §3.6, §6.9 |
| 11 | `administrative_scope` must fit the school type (§8.1). For a combined school the form starts on `BOTH`. Changing the scope ends the admin's sessions. | Their open screens would otherwise still show the old division | §8.1, §6.10 |
| 12 | The last active admin of a school can be disabled. The dashboard then lists the school as having no admin. | Refusing would keep an account open that must be closed at once, for example after someone leaves | §10.19 |

**Audit log**

| # | Change | Why | Where |
|---|---|---|---|
| 13 | Only a Super Admin reads the audit log, through `GET /audit-logs`. It shows who did what, when and with what result, and the names of the fields sent. It never shows their values or the name of the student or teacher concerned. | §7.1 already gives it to the Super Admin. School admins can be added later without changing what is stored. | §9.23, §10.20 |
| 14 | `school_id` is the school concerned, also when a Super Admin acts. It is `null` when there is none, for example a Super Admin's sign-in. | §9.23 does not say | §9.23 |
| 15 | Entries are kept for 24 months, then deleted automatically. | They name staff and hold network addresses, so they should not be kept forever. 24 months covers a whole school year and the one after. This is a suggestion: it has not been checked against the Data Protection Act, 2012 (Act 843). | §9.23 |

**Dashboard, and new schools**

| # | Change | Why | Where |
|---|---|---|---|
| 16 | `GET /dashboard/super-admin` returns totals and the schools that need attention. | §10.12 requires separate approval of each dashboard | §10.12 |
| 17 | A new school starts without periods or grading settings. `GET /grading-settings` returns `"data": null` until a school admin saves them, and entering a result before that returns `409`. | §9.27 fixes no default, and does not say what a new school receives | §9.27, §10.8 |

**Screens**

Dashboard, Schools (list, create, one school with its details and admins), Audit log, and the Super Admin's own password and theme. No student search and no notifications.

**What this does not solve**

- **A new school cannot start work on its own.** It has no academic year, and creating and opening years is deferred (§18). Registering a student needs a year (§10.2.1), and so do class teachers, subject teachers and results. Teachers and classes can be created without one. Until that is decided, a developer has to add each school's first year on the server. This should be decided before the second real school joins.
- **Signing in as a school's user** to help them. This would open student records, so it needs its own decision, with consent and logging.
- **A second step at sign-in** for Super Admins, such as a code from a phone. Recommended before real schools use the platform, but it is a separate change to §6.
- **The school's logo.** §12 covers profile photos only.
- **School admins editing their own school's address and phone.** For now they ask AkuClass.

---

# 32. Changes in v2.0 (Change Proposal 011)

Raised on 2026-12-22 to let schools enter and run their own academic calendar. Approved in full.

The Ghana Education Service (GES) sets the academic year and its dates. The school's admins enter them in AkuClass themselves and decide when a term opens and closes. AkuClass helps the school organise its work. It replaces nothing the school or GES already uses, and has no connection to GES.

**Who enters the calendar**

| # | Change | Why | Where |
|---|---|---|---|
| 1 | State the purpose above in the contract, and that a school's record in AkuClass is its own working record, not an official GES one. | Later decisions should follow it | §1 |
| 2 | The school's own admins create the academic year, its terms and semesters. The Super Admin does not. | The school runs itself, including its first year | §7.5, §10.17 |
| 3 | An admin who manages the whole school creates, changes, opens, closes and deletes the year. | Both divisions share one year | §7.5 |
| 4 | An admin does the same with the terms of the divisions they manage. A head of JHS or SHS therefore runs their own terms. Today only an admin who manages the whole school may. | The divisions follow different calendars, and each head decides for their own (§8.1) | §7.5, §9.6 |

**Creating and correcting**

| # | Change | Why | Where |
|---|---|---|---|
| 5 | New endpoints to create, change, open, close and delete years and terms (below). A new year or term starts as `PLANNED`. | Only reading exists | §10.17 |
| 6 | Year names are unique in a school (`409`), and years do not overlap (`422`). The rules for terms stay as they are in §9.6. | Every date must belong to one year | §9.5 |
| 7 | Names and dates can be changed at any time, except in a closed year, which must be opened again first. If registers or enrollments already recorded would fall outside the new dates, the backend returns `409` with code `RECORDS_OUTSIDE_DATES`. The admin can confirm and save anyway; no record is changed or removed. | GES sometimes changes the dates during the year. A mistyped date should still be noticed. | §9.5, §9.6 |
| 8 | A year or term can be deleted only while nothing is recorded in it; otherwise `409`. Deleting an empty year also deletes its empty terms. | Removes a mistake without risking records | §10.17 |

**Opening and closing**

| # | Change | Why | Where |
|---|---|---|---|
| 9 | An admin opens and closes a year or term. Nothing opens or closes by itself on a date. | Schools often need extra days to finish marking | §9.5, §9.6 |
| 10 | A year opens only when no other year is active. A term opens only in the active year, and when its division has no other active term. Otherwise `409`. A term may be opened before its first day, and earlier terms may be left `PLANNED`. | A school can join AkuClass in the middle of a year | §9.5, §9.6 |
| 11 | Before a term closes, the app lists the results still missing and the classes whose results are not released. The admin can close it anyway. | It should help, not block | §10.17 |
| 12 | A year closes only when none of its terms is active (`409`). | A term cannot run in a closed year | §9.5 |
| 13 | A year or term closed by mistake can be opened again, if no later one has been opened and rule 10 allows it. | Undoes a wrong click | §9.5, §9.6 |
| 14 | A register can be taken only while a term of the class's division is active, for a date from the term's first day up to today, also after its planned last day. After the term closes, the class teacher and admins can still correct a register (changed by the owner on 2026-12-22; it was admins only). | §7.6 says this for teachers without saying what happens after the last day; for admins nothing is said | §7.6, §10.7 |

**Correcting a result after its term is closed**

| # | Change | Why | Where |
|---|---|---|---|
| 15 | An admin corrects a single result, or enters a missing one, without opening the term again. They must give a reason. A teacher still gets `409`. This replaces "needs the term reopened" in §9.18. | Only one term per division can be active. Opening Term 1 again during Term 2 would stop the work of Term 2. | §9.18, §10.8 |
| 16 | When a term closes, the grading settings are kept with it, and corrections use those. Opening the term again removes the copy. | The grade must follow the scale the class was marked with | §9.18, §9.27 |
| 17 | Every correction keeps the old and new marks, the reason, who made it and when. Staff who may read the result can see its corrections. | The audit log never holds values (§9.23), and school admins cannot read it | §9.31 (new), §10.8 |
| 18 | A student who already sees the released result sees the corrected one at once. The change is not announced to them. | One result, one value | §9.26 |

As now, only an admin who manages both divisions can correct the JHS results of a student who has moved to SHS (§7.5).

**Screens**

- **Academic Calendar**, for admins: the years with their terms, and buttons to add, edit, open, close and delete.
- **A new school**: until a year is active, the dashboard shows the steps in order: add the year, open it, add the terms, open the first.
- **Results**: in a closed term, an admin gets a *Correct* button that asks for the reason, and can see earlier corrections.

**What this does not solve**

- **Starting a second year.** Enrollments, class teachers, subjects and subject teachers belong to one year, so on its own this section would open a second year with empty classes. §33 covers it.
- **Holidays and mid-term breaks.** The calendar holds only years and terms.
- **Separate dates per SHS form** stays deferred (§18).
- **Withdrawing a release of results** stays open (§18).
- **A combined school with two heads and nobody for both** cannot create its year until the Super Admin gives one of them the scope `BOTH`, as for its other shared settings (§8.1).

---

# 33. Changes in v2.0 (Change Proposal 012)

Raised on 2026-12-22 so that a new term or a new academic year starts from what the school already knows. It builds on §32. Approved in full.

When a new year is prepared, the admin sees last year's students and teachers and decides what continues: who moves up and to which class, who repeats, and which teacher still teaches which subject. AkuClass suggests and the admin decides.

**A new academic year: students**

| # | Change | Why | Where |
|---|---|---|---|
| 1 | Each student gets one outcome for the year that ends: `PROMOTED`, `REPEATED`, `COMPLETED` or `LEFT`, with the next class for the first two. It is stored on that year's enrollment. | The history then shows who moved where, and who repeated | §9.8 |
| 2 | `PROMOTED` needs a class one level up in the same division, and `REPEATED` a class of the same level. `COMPLETED` is only for JHS 3 and SHS 3. Anything else returns `422`. | Prevents a slip, such as JHS 1 to JHS 3 | §9.8 |
| 3 | The form suggests `PROMOTED` to the same section one level up (JHS 1A to JHS 2A), and `COMPLETED` for the last level. It shows each student's average and attendance beside it. The average never decides, and nothing is saved until the admin confirms the class. | Promotion is the school's decision | §10.21 (new) |
| 4 | A JHS 3 student is `COMPLETED`, also in a combined school. If they continue in the school's SHS, an admin who manages both divisions enrolls them in SHS 1, on the same record (§7.5). | Finishing JHS does not mean the student stays at the school | §9.8, §10.4 |
| 5 | Outcomes can be entered as soon as the next year exists, and changed until it opens. Opening it applies them all together: last year's enrollments end and the new ones begin. `COMPLETED` and `LEFT` students become `INACTIVE`; their records are kept. | Nobody sees half-moved classes, and a mistake can still be corrected | §9.8, §10.21 |
| 6 | Students without an outcome do not block the opening. They are listed as *Not placed* until an admin places them. | Some students return late, or the school is still deciding | §10.21 |
| 7 | After the opening, an outcome can still be corrected until the student has a register or a result in the new year. Then it returns `409`. | A wrong class is often noticed in the first days | §10.21 |

**A new academic year: teachers**

| # | Change | Why | Where |
|---|---|---|---|
| 8 | For each class the admin sees last year's class teacher, subjects and subject teachers, already filled in. They keep, change or remove each one, then confirm the class. | Most of it stays the same, so only the changes need work | §10.21 |
| 9 | A teacher who is no longer `ACTIVE` is not filled in. The place is shown as *Needs a teacher*. | They cannot teach the class | §10.21 |
| 10 | What is confirmed is stored for the new year and gives teachers no access until that year opens. A class not yet confirmed does not block the opening and stays listed. | Teachers' access follows the active year (§7.6) | §9.10, §9.11, §9.25 |

**A new term in the same year**

| # | Change | Why | Where |
|---|---|---|---|
| 11 | Students, class teachers and subject teachers continue without any work. | They belong to the year, not the term | §9.6 |
| 12 | When opening the term, the admin sees who teaches what, class by class, and where a teacher is missing or no longer `ACTIVE`. Changes use the existing requests. | One moment to check that it is still right | §10.21 |

**Who is told**

| # | Change | Why | Where |
|---|---|---|---|
| 13 | When a term opens, each teacher gets one notification with the classes and subjects they teach, and what is new or has ended since the last term. | They learn at once whether they still teach the same subject and class | §9.22 |
| 14 | When a teacher is changed during an active term, the new and the previous teacher are both notified. | Both need to know who marks the work | §9.22 |
| 15 | When a year opens, each placed student is notified of their new class. The message does not say that a student repeats. | The school should tell the student and the family itself | §9.22 |
| 16 | A class teacher sees where each student was last year, whether they were promoted or repeat, and their earlier results. A subject teacher sees last year's class and outcome, and earlier results in their own subject only. Other students never see an outcome. | Teachers need to know whom they are receiving | §7.6, §10.4 |

An admin with one division does this for their division only. Opening the year stays with an admin who manages the whole school (§32).

**Screens**

- **Prepare the new year**, from the Academic Calendar: one row per class with *Students* and *Teachers*, each showing whether it is confirmed.
- **Open a term**: the list of who teaches what, before the button to open.
- **Student profile**: the outcome of each year in the enrollment history, for example "2026/2027, JHS 1A, promoted to JHS 2A".
- **Teacher**: last year's class and outcome beside each student on the class roll.

**What this does not solve**

- **Moving a student to another class during the year** stays open (§18).
- **The timetable** of a new year starts empty. Copying last year's could follow later.
- **Messages to parents.** Notifications stay inside AkuClass, because parents have no accounts.

---

# 34. Changes in v2.1 (Change Proposal 013)

Raised on 2026-12-24 while trying subjects on the real backend. Approved.

| # | Change | Why | Where |
|---|---|---|---|
| 1 | A subject's `code` is optional. | Not every school uses codes | §9.9 |
| 2 | A subject's `level` is `JHS` or `SHS`. `BOTH` is removed. A subject taught in both divisions is entered once for each. | Each division sees and manages only its own subjects | §7.5, §9.9, §10.5 |
| 3 | Subject names and codes are unique within a division, not within the school. | Both divisions can have a subject called English | §9.9 |
| 4 | A `JHS` subject is always `CORE`. The form shows categories only for SHS. | The elective categories are SHS programmes | §9.9 |
| 5 | A class can take only subjects of its own division. | Follows from 2 | §10.5 |

In a combined school, an admin of both divisions chooses JHS or SHS for each subject. Everyone else has one division, so the form does not ask. This replaces what §25 and §27 say about subjects of level `BOTH`. Admin scopes and teacher levels keep `BOTH`.

---

**End of AkuClass Frontend–Backend API Contract — Version 2.1 Draft**
