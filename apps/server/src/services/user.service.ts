import type { CreateUserDto, UpdateUserDto } from "@/dtos/user.dto";
import { AppError } from "@/errors/app-error";
import { db } from "@voicescript-fullstack-assesment/db";
import { user } from "@voicescript-fullstack-assesment/db/schema/auth";
import argon2 from "argon2"
import {and, eq, ilike, isNull, sql} from "drizzle-orm";

export class UserService {
    static async getAll(role?: string, location?: string) {
        const conditions = [isNull(user.deletedAt)];

        if (role) {
            conditions.push(ilike(sql`${user.role}::text`, role));
        }

        if (location) {
            conditions.push(ilike(user.location, location));
        }

        const users = await db.select({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            location: user.location,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        })
            .from(user)
            .where(and(...conditions));
        return users;
    }

    static async getById(id: string) {
        const user_data = await db.query.user.findFirst({
            where: ((user, { eq }) =>
                and(
                    eq(user.id, id),
                    isNull(user.deletedAt)
                )),
            with: {
                reportedJobs: true,
                editedJobs: true,
                payments: {
                    with: {
                        job: {
                            columns: {
                                id: true,
                                caseName: true
                            }
                        }
                    }
                }
            }
        })
        if (!user_data) {
            throw new AppError(404, "User not found")
        }

        return user_data
    }

    static async create(data: CreateUserDto) {
        const hashedPassword = await argon2.hash(data.password, {
            type: argon2.argon2id
        })
        const created = await db.insert(user).values({
            name: data.name,
            email: data.email,
            password: hashedPassword,
            location: data.location,
            role: data.role,
        }).returning()

        return created[0]
    }

    static async update(id: string, data: UpdateUserDto) {
        try {
            const updated = await db
                .update(user)
                .set({
                    ...data,
                    updatedAt: new Date(),
                })
                .where(
                    and(
                        eq(user.id, id),
                        isNull(user.deletedAt)
                    )
                )
                .returning({
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    createdAt: user.createdAt,
                    updatedAt: user.updatedAt,
                });

            if (updated.length === 0) {
                throw new AppError(404, "User not found");
            }

            return updated[0];
        } catch (error: any) {
            if (error?.code === "23505") {
                throw new AppError(409, "Email has been used");
            }

            throw error;
        }
    }

    static async delete(id: string) {
        const deleted = await db
            .update(user)
            .set({
                deletedAt: new Date(),
                updatedAt: new Date(),
            })
            .where(
                and(
                    eq(user.id, id),
                    isNull(user.deletedAt)
                )
            )
            .returning();

        if (deleted.length === 0) {
            throw new AppError(404, "User not found");
        }

        return deleted[0];
    }
}
