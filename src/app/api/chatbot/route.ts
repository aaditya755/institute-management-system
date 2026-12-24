import { z } from "zod";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";

const chatbotSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().min(1).max(20000),
    }),
  ).min(1).max(20),
});

export const POST = route(async (request) => {
  const user = await requireUser("STUDENT");

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  if (!apiKey) throw new ApiError(503, "Nova is not configured. Please contact admin.");

  const body = await parseBody(request, chatbotSchema);
  // Gemini expects the conversation to start with the student.
  const messages = body.messages.slice(body.messages.findIndex((message) => message.role === "user"));
  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    select: { batch: { select: { name: true, subject: true } } },
  });
  if (!student) throw new ApiError(404, "Student not found");

  const systemPrompt = `You are Nova, the AI study companion for Milestone Coaches — a premium coaching center.
Your mission is to help students learn, understand concepts, and excel academically.
Student: ${user.name} | Batch: ${student.batch.name} | Subjects: ${student.batch.subject}.
Personality: warm, encouraging, concise, academically rigorous.
Help with: concept explanations, problem solving, study planning, exam tips, practice questions.
Format responses clearly: use bullet points, numbered steps, bold key terms, code blocks for formulas.
Keep responses focused and not too long unless the topic requires depth.
NEVER discuss: fees, other students, staff details, or anything non-academic.
If asked off-topic: gently say 'I am here only to help with your studies 😊'`;

  const payload = {
    system_instruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    })),
    generationConfig: {
      // Newer Gemini models spend part of this limit on thinking before they answer.
      maxOutputTokens: 4096,
      temperature: 0.4,
      topP: 0.8,
    },
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
    },
  );

  const geminiData = (await response.json().catch(() => null)) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
    error?: { message?: string };
  } | null;

  if (!response.ok || !geminiData) {
    console.error("Gemini request failed", response.status, geminiData?.error?.message);
    throw new ApiError(502, "Nova is temporarily unavailable. Please try again later.");
  }

  const text =
    geminiData.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    throw new ApiError(502, "Nova could not generate a response right now.");
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
});
