import { db } from "@voicescript-fullstack-assesment/db";
import { user } from "@voicescript-fullstack-assesment/db/schema/auth";
import { eq } from "drizzle-orm";
import argon2 from "argon2";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(".env") });

async function seed() {
  const adminEmail = process.env.ADMIN_EMAIL || "superadmin@mail.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "12345678";
  const adminName = process.env.ADMIN_NAME || "Super Admin";
  const adminLocation = process.env.ADMIN_LOCATION || "Jakarta";

  console.log(`[Seed] Checking if admin user exists with email: ${adminEmail}...`);

  try {
    const existingUser = await db.query.user.findFirst({
      where: eq(user.email, adminEmail),
    });

    if (existingUser) {
      console.log(`[Seed] Admin user already exists with ID: ${existingUser.id}`);
      process.exit(0);
    }

    const hashedPassword = await argon2.hash(adminPassword, {
      type: argon2.argon2id,
    });

    const result = await db
      .insert(user)
      .values({
        name: adminName,
        email: adminEmail,
        password: hashedPassword,
        location: adminLocation,
        role: "ADMIN",
      })
      .returning();

    const createdUser = result[0];
    if (!createdUser) {
      throw new Error("Failed to create admin user");
    }

    console.log(`[Seed] Success! Created Admin User:
  - ID: ${createdUser.id}
  - Name: ${createdUser.name}
  - Email: ${createdUser.email}
  - Role: ${createdUser.role}
`);
    process.exit(0);
  } catch (error) {
    console.error("[Seed] Error during seeding:", error);
    process.exit(1);
  }
}

seed();
