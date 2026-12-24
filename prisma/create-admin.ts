import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();

async function main() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_NAME: name } = z
    .object({
      ADMIN_EMAIL: z.string().trim().toLowerCase().email(),
      ADMIN_PASSWORD: z.string().min(8).max(72),
      ADMIN_NAME: z.string().min(2).default("Admin"),
    })
    .parse(process.env);

  await prisma.user.create({
    data: { name, email, password: await bcrypt.hash(password, 10), role: "ADMIN" },
  });
  console.log(`Admin account created for ${email}`);
}

main()
  .catch((error) => {
    console.error("Could not create the admin account:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
