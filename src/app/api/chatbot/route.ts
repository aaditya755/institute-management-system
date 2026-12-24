import { z } from "zod";
import { ApiError, parseBody, requireUser, route } from "@/lib/api";
import prisma from "@/lib/prisma";

const ADAPTION_URL = "https://api.prod.adaptionlabs.ai/api/v1/chat/completions";

// Leaves time for a long answer when deployed on Vercel.
export const maxDuration = 60;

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

  const apiKey = process.env.ADAPTION_API_KEY;
  const model = process.env.ADAPTION_MODEL || "glm-5.3-flash";
  if (!apiKey) throw new ApiError(503, "Nova is not configured. Please contact admin.");

  const body = await parseBody(request, chatbotSchema);
  // The model expects the conversation to start with the student.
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

  const response = await fetch(ADAPTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      // Includes any thinking the model does before it answers.
      max_completion_tokens: 4096,
      temperature: 0.4,
      top_p: 0.8,
    }),
    signal: AbortSignal.timeout(55_000),
  }).catch((error: unknown) => {
    console.error("Adaption request failed", error);
    throw new ApiError(502, "Nova is temporarily unavailable. Please try again later.");
  });

  if (!response.ok) {
    console.error("Adaption request failed", response.status, await response.text().catch(() => ""));
    throw new ApiError(502, "Nova is temporarily unavailable. Please try again later.");
  }

  const completion = (await response.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  } | null;
  const text = completion?.choices?.[0]?.message?.content?.trim() ?? "";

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
