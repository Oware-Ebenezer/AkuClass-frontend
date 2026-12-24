# AkuClass backlog

What is left, as of 2026-12-24. The agreed rules are in [api-contract.md](api-contract.md). Remove an item when it is done; do not record an answer here before it is in the contract.

## 1. Decisions needed from the owner

| # | Decision | Blocks |
|---|---|---|
| D2 | Whether school admins may read their own school’s audit log, and whether 24 months is right under the Data Protection Act | Before real schools use it |
| D4 | Which email service sends password links | Forgot password only |
| D5a | Moving a student to another class during the year | Correcting a class later in the year |
| D6 | Removing a subject from a class | Correcting a wrong assignment |
| D7 | What each dashboard receives from the backend | Connecting the dashboard |
| D9 | Deferred: how files are attached, and which types and sizes | Attachments on assignments, submissions and announcements |
| D10 | Deferred: separate dates per SHS form | Correct SHS semester dates |
| D11 | A head or administrator who also teaches: one account has one role | Small schools |
| D14 | Where uploaded files are stored (contract §18) | Student photos |
| D13 | A second step at sign-in for Super Admins | Before real schools use it |

Smaller open points are listed in contract §18.

## 2. Backend, in this order

Each module is done only when it meets contract §21: the real endpoint, the web app connected to it, permissions, errors and tests.

| # | Module | Needs |
|---|---|---|
| B2 | Links to choose a new password (§6.11). The rest of sign-in is done. | D4 |
| B5 | Class teachers and subject teachers. Then also: showing them on classes, subjects and the term-opening window, letting teachers read their classes, subjects and years (§7.6), preparing a new year (§10.21), class teachers in a student's enrollment history, teachers' level, subjects and classes (§10.3), and refusing to let the head of one division change a teacher who also teaches in the other (§7.5). | — |
| B6 | Attendance. Then also: refusing to delete a term with registers (§9.6), counting registers in the warning about records outside new dates (§9.5), and the attendance figures of students, classes and the student summary, which are `null` until then. | — |
| B7 | Grading settings, results, release. Then also: the closing check, keeping the grading settings when a term closes (§9.18), and refusing to delete a term with results (§9.6), and the results in a student's academic record (§10.2.2). | B5 |
| B8 | Timetable and periods | B5 |
| B9 | Assignments and submissions | B5; D9 for attachments |
| B10 | Announcements and notifications. Then also: telling teachers when a term opens (§9.22). | — |
| B11 | Exports | With each module |
| B12 | Dashboard and summaries | D7 |
| B13 | Files: student photos (§12). Until then a student is saved only without a photo. | D14 |

## 3. Frontend

| # | Item | Why |
|---|---|---|
| F1 | Give up on a request that never answers. Only sign-in, refresh and sign-out have a time limit. | On a bad connection a form can stay on "Saving…" |
| F2 | Load each screen's code only when it is opened | The first download is over 500 kB |
| F3 | Treat "already removed" as success when removing a lesson or period again | A retry after a lost connection shows "not found" |
| F4 | Keep an unfinished roll call if the page is closed or reloaded | The marks exist only on the open screen |
| F6 | Teacher screens on the website | Built on sample data (contract §7.6). Still to try against the real backend. |
| F8 | Academic calendar, preparing a new year, result corrections | The calendar works with the real backend. Preparing a year and result corrections are built on sample data and still to try (contract §10.21, §9.31). |

Students use the mobile app, so the website gets no student screens (decided 2026-12-22).

## 4. Before a school uses it

- Try every screen against the real backend. So far sign-in, the Super Admin screens, the academic calendar, classes, subjects, students and teachers have been.
- Test division limits with a JHS head and an SHS head on the backend, not only on screen. Done for the calendar, classes, subjects, students and teachers.
- Set the production addresses, HTTPS and allowed origins (contract §6.10).
- Database backups, and one practised restore.
- Decide how long student records are kept, and check them against Ghana's Data Protection Act, 2012 (Act 843).
