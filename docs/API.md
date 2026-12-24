# API reference

All endpoints are under `/api`, use JSON, and need a signed-in session cookie. Errors look like this:

```json
{ "error": "Only 2000 is left to pay on this fee" }
```

| Status | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Not signed in |
| 403 | Signed in, but not allowed |
| 404 | Not found |
| 409 | Conflicts with existing data |
| 500 | Unexpected error |
| 502, 503 | Nova is unavailable or not set up |

Dates are `YYYY-MM-DD`, times are `HH:MM` in 24-hour format, and days are `Mon` to `Sat`. "Own" means the batches or exams the faculty member runs, or the student's own records.

## Students

| Method and path | Who | Input |
|---|---|---|
| `GET /students` | Admin | Query: `search`, `batchId`, `page`, `limit` |
| `POST /students` | Admin | `name`, `email`, `password`, `rollNo`, `batchId`, `phone`, `parentPhone`, `address` |
| `GET /students/:id` | Admin | |
| `PUT /students/:id` | Admin | Same as `POST`, `password` optional |
| `DELETE /students/:id` | Admin | |

## Faculty

| Method and path | Who | Input |
|---|---|---|
| `GET /faculty` | Admin, faculty (own) | |
| `POST /faculty` | Admin | `name`, `email`, `password`, `qualification`, `salary`, `subjects[]` |
| `GET /faculty/:id` | Admin | |
| `PUT /faculty/:id` | Admin | Same as `POST`, `password` optional |
| `DELETE /faculty/:id` | Admin | |

## Batches and timetable

| Method and path | Who | Input |
|---|---|---|
| `GET /batches` | Admin, faculty (own) | |
| `POST /batches` | Admin | `name`, `subject`, `facultyId`, `startTime`, `endTime`, `days[]` |
| `GET /batches/:id` | Admin, faculty (own) | |
| `PUT /batches/:id` | Admin | Same as `POST` |
| `DELETE /batches/:id` | Admin | |
| `GET /timetable` | Admin, faculty (own), student (own) | Query, admin only: `batchId`, `facultyId` |
| `POST /timetable` | Admin | `batchId`, `facultyId`, `day`, `startTime`, `endTime`, `subject` |
| `PUT /timetable?id=` | Admin | Same as `POST` |
| `DELETE /timetable?id=` | Admin | |

## Attendance

| Method and path | Who | Input |
|---|---|---|
| `GET /attendance` | Admin, faculty (own) | Query: `batchId`, `date` for one class |
| `GET /attendance` | Admin, faculty (own), student (own) | Query: `month`, `year`, and `studentId` unless you are the student |
| `POST /attendance` | Admin, faculty (own) | `batchId`, `date`, `records[]` of `studentId` and `status` (`PRESENT`, `ABSENT`, `LATE`) |
| `GET /attendance/report` | Admin, faculty (own) | Query: `batchId`, `month`, `year` |

## Fees

| Method and path | Who | Input |
|---|---|---|
| `GET /fees` | Admin, student (own) | Query: `status` (`PAID`, `UNPAID`, `PARTIAL`), and `studentId` for admins |
| `POST /fees` | Admin | `studentId`, `amount`, `dueDate`, optional `description` |
| `PATCH /fees/:id/pay` | Admin | Optional `amount` (default: the full balance) and `paidDate` (default: today) |
| `DELETE /fees/:id` | Admin | Only an unpaid fee with no payments |

## Exams and results

| Method and path | Who | Input |
|---|---|---|
| `GET /exams` | Admin, faculty (own) | Query, admin only: `batchId`, `facultyId` |
| `POST /exams` | Admin, faculty (own) | `name`, `batchId`, `subject`, `date`, `totalMarks` |
| `GET /exams/:id` | Admin, faculty (own) | |
| `PUT /exams/:id` | Admin, faculty (own) | Same as `POST` |
| `DELETE /exams/:id` | Admin, faculty (own) | |
| `GET /results` | Admin, faculty (own), student (own) | Query: `examId` or `studentId` |
| `POST /results` | Admin, faculty (own) | `examId`, `results[]` of `studentId`, `marksObtained`, optional `remarks` |

## Everything else

| Method and path | Who | Input |
|---|---|---|
| `GET /dashboard/stats` | Admin | |
| `GET /notifications` | Everyone (own) | |
| `PUT /account` | Everyone | `name` |
| `PUT /account/password` | Everyone | `currentPassword`, `newPassword` |
| `POST /chatbot` | Student | `messages[]` of `role` (`user`, `assistant`) and `content`, at most 20 |

`POST /chatbot` replies as an event stream: one `data: {"text": "..."}` line with the full answer, then `data: [DONE]`.

Passwords need 8 to 72 characters.
