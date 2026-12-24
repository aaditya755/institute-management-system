import { z } from "zod";
import { isDateKey, toDateKey } from "@/lib/dates";

export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const text = (min: number) => z.string().trim().min(min);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "must be a time such as 09:30");
const email = z.string().trim().toLowerCase().email("must be a valid email");
const password = z.string().min(8, "must be at least 8 characters").max(72, "must be at most 72 characters");
const phone = z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "must be a valid phone number");
export const dateKey = z.string().refine(isDateKey, "must be a valid date");

const endsAfterStart = (value: { startTime: string; endTime: string }) => value.endTime > value.startTime;
const endsAfterStartMessage = { message: "must be after the start time", path: ["endTime"] };

const studentFields = z.object({
  name: text(2),
  email,
  rollNo: text(3),
  batchId: z.string().min(1),
  phone,
  parentPhone: phone,
  address: text(8),
});
export const createStudentSchema = studentFields.extend({ password });
export const updateStudentSchema = studentFields.extend({ password: password.optional() });

const facultyFields = z.object({
  name: text(2),
  email,
  qualification: text(3),
  salary: z.number().positive(),
  subjects: z.array(text(1)).min(1),
});
export const createFacultySchema = facultyFields.extend({ password });
export const updateFacultySchema = facultyFields.extend({ password: password.optional() });

export const batchSchema = z
  .object({
    name: text(2),
    subject: text(1),
    facultyId: z.string().min(1),
    startTime: time,
    endTime: time,
    days: z.array(z.enum(weekDays)).min(1),
  })
  .refine(endsAfterStart, endsAfterStartMessage);

export const slotSchema = z
  .object({
    batchId: z.string().min(1),
    facultyId: z.string().min(1),
    day: z.enum(weekDays),
    startTime: time,
    endTime: time,
    subject: text(1),
  })
  .refine(endsAfterStart, endsAfterStartMessage);

export const examSchema = z.object({
  name: text(2),
  batchId: z.string().min(1),
  subject: text(1),
  date: dateKey,
  totalMarks: z.number().int().positive(),
});

export const attendanceSchema = z.object({
  batchId: z.string().min(1),
  date: dateKey.refine((value) => value <= toDateKey(), "cannot be in the future"),
  records: z
    .array(z.object({ studentId: z.string().min(1), status: z.enum(["PRESENT", "ABSENT", "LATE"]) }))
    .min(1, "mark at least one student"),
});

export const resultsSchema = z.object({
  examId: z.string().min(1),
  results: z
    .array(
      z.object({
        studentId: z.string().min(1),
        marksObtained: z.number().min(0),
        remarks: z.string().trim().max(500).optional(),
      }),
    )
    .min(1, "enter marks for at least one student"),
});

export const feeSchema = z.object({
  studentId: z.string().min(1),
  amount: z.number().positive(),
  dueDate: dateKey,
  description: z.string().trim().max(200).optional(),
});

export const paymentSchema = z.object({
  amount: z.number().positive().optional(),
  paidDate: dateKey.refine((value) => value <= toDateKey(), "cannot be in the future").optional(),
});

export const accountSchema = z.object({ name: text(2) });
export const passwordChangeSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
