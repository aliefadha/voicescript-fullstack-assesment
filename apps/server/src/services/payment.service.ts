import { db } from "@voicescript-fullstack-assesment/db";
import { payment } from "@voicescript-fullstack-assesment/db/schema/payments";
import { user } from "@voicescript-fullstack-assesment/db/schema/auth";
import { eq, desc } from "drizzle-orm";
import { AppError } from "@/errors/app-error";

export class PaymentService {
    static async getAll(userId: string) {
        // Fetch the user to determine role
        const foundUser = await db.query.user.findFirst({
            where: eq(user.id, userId),
        });

        if (!foundUser) {
            throw new AppError(404, "User not found");
        }

        if (foundUser.role === "ADMIN") {
            // ADMIN sees all payments
            return db.query.payment.findMany({
                with: {
                    job: {
                        columns: {
                            id: true,
                            caseName: true,
                        }
                    },
                    user: {
                        columns: {
                            id: true,
                            name: true,
                            email: true,
                        }
                    }
                },
                orderBy: [desc(payment.createdAt)],
            });
        } else {
            // Non-admin sees only their own payments
            return db.query.payment.findMany({
                where: eq(payment.userId, userId),
                with: {
                    job: {
                        columns: {
                            id: true,
                            caseName: true,
                        }
                    },
                    user: {
                        columns: {
                            id: true,
                            name: true,
                            email: true,
                        }
                    }
                },
                orderBy: [desc(payment.createdAt)],
            });
        }
    }
}
