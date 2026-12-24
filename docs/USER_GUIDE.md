# User guide

Everyone signs in on the same page and lands on the dashboard for their role. There is no public sign-up: an admin creates each account and hands over the first password.

## For everyone

- **Notifications:** the bell at the top right. Admins see overdue fees and exams without results, faculty see today's classes and pending marks, students see fees due, upcoming exams and new results.
- **Name and password:** open the menu at the top right. Only an admin can change a sign-in email.
- **Forgot your password?** Ask an admin to set a new one on your profile.

## Admin

### Set up the institute

Add records in this order, because each one needs the one before it.

1. **Faculty:** name, email, qualification, salary, subjects and a first password.
2. **Batches:** subject, teacher, class time and days. The timetable slots are created for you.
3. **Students:** contact details, batch, roll number and a first password. The app suggests a password and a roll number.

![Students](screenshots/students.webp)

### Timetable

Pick a batch to see its week. Use **+** on an empty day to add an extra class. A slot is refused if the teacher or the batch is already busy at that time.

If you change a batch's time, days or teacher, its regular slots are rebuilt. Extra slots you added by hand stay.

### Fees

1. Select **Add Fee** and enter the student, amount and due date.
2. When money comes in, select **Mark Paid**. For a part payment, enter the smaller amount.
3. The fee shows as `PARTIAL` with the balance left, until the rest is paid.

You cannot record more than the balance, and only an unpaid fee with no payments can be deleted.

![Fees](screenshots/fees.webp)

### Exams and results

Schedule an exam for a batch, then enter marks under **Results**. Grades are worked out from the percentage:

| A+ | A | B+ | B | C | D | F |
|---|---|---|---|---|---|---|
| 90 and up | 80 | 70 | 60 | 50 | 40 | below 40 |

### Deleting

| To delete | First |
|---|---|
| A student | Type their name to confirm. Their attendance, fees and results are deleted too |
| A batch | Move or delete its students. Its attendance and exams are deleted too |
| A faculty member | Give their batches and timetable slots to someone else. Past exams stay |

## Faculty

- **Attendance:** choose a batch and a date, select **Mark All Present**, change the exceptions, then **Save Attendance**. You can correct a past day, but not mark a future one. The monthly report is below.
- **Exams:** schedule exams for your batches and select **Enter Marks** once they are over.
- **Timetable:** your classes for the week.

You only see the batches you teach.

![Attendance](screenshots/attendance.webp)

## Student

- **Dashboard:** attendance, next fee, last grade, today's classes and upcoming exams.
- **Attendance, Fees, Timetable, Results:** the details of each. **Export to PDF** on Results opens the print window, where you can save a PDF.
- **Ask Nova:** a study companion for explanations, practice questions and study plans. Nova does not answer questions about fees or other people. It can make mistakes, so check important answers with your teacher.

Only days marked present count towards the attendance percentage. Late days do not.

![Nova](screenshots/nova-chat.webp)
