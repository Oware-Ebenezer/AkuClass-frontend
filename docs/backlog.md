# AkuClass backlog

What is left, as of 2026-12-22. The agreed rules are in [api-contract.md](api-contract.md). Remove an item when it is done; do not record an answer here before it is in the contract.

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
| D13 | A second step at sign-in for Super Admins | Before real schools use it |

Smaller open points are listed in contract §18.

## 2. Backend, in this order

Each module is done only when it meets contract §21: the real endpoint, the web app connected to it, permissions, errors and tests.

| # | Module | Needs |
|---|---|---|
| B1 | Base: error format (§4), request ids (§3.7), audit log (§9.23), idempotency (§3.6), school and division limits (§7.5) | — |
| B2 | Sign-in, sessions, passwords (§6) | B1; D4 for emailed links |
| B2a | Schools, school admins, reading the audit log (§10.18–§10.20), and the server command for Super Admins (§6.9) | B2 |
| B3 | Years and terms, read only (§10.17), classes, subjects | B2 |
| B4 | Students and teachers, with their accounts | B3 |
| B5 | Class teachers and subject teachers | B4 |
| B6 | Attendance | B4 |
| B7 | Grading settings, results, release | B5 |
| B8 | Timetable and periods | B5 |
| B9 | Assignments and submissions | B5; D9 for attachments |
| B10 | Announcements and notifications | B4 |
| B11 | Exports | With each module |
| B12 | Dashboard and summaries | D7 |

## 3. Frontend

| # | Item | Why |
|---|---|---|
| F1 | Give up on a request that never answers. Only sign-in, refresh and sign-out have a time limit. | On a bad connection a form can stay on "Saving…" |
| F2 | Load each screen's code only when it is opened | The first download is over 500 kB |
| F3 | Treat "already removed" as success when removing a lesson or period again | A retry after a lost connection shows "not found" |
| F4 | Keep an unfinished roll call if the page is closed or reloaded | The marks exist only on the open screen |
| F5 | Run the automatic checks on GitHub for the first time | They have only run on this computer |
| F6 | Teacher screens on the website | Built on sample data (contract §7.6). Still to try against the real backend. |
| F7 | Super Admin screens on the website | Built on sample data (contract §7.1). Still to try against the real backend. |
| F8 | Academic calendar, preparing a new year, result corrections | Built on sample data (contract §10.17, §10.21, §9.31). Still to try against the real backend. |

Students use the mobile app, so the website gets no student screens (decided 2026-12-22).

## 4. Before a school uses it

- Try every screen against the real backend. So far all of them have run only on sample data.
- Test division limits with a JHS head and an SHS head on the backend, not only on screen.
- Set the production addresses, HTTPS and allowed origins (contract §6.10).
- Database backups, and one practised restore.
- Decide how long student records are kept, and check them against Ghana's Data Protection Act, 2012 (Act 843).
