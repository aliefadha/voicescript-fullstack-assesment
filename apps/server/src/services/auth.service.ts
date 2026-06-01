import { db } from "@voicescript-fullstack-assesment/db";
import {and, eq, isNull} from "drizzle-orm";
import { refreshToken, user } from "@voicescript-fullstack-assesment/db/schema/auth";
import argon2 from "argon2"
import { AppError } from "@/errors/app-error";
import jwt from "jsonwebtoken"

export class AuthService {
    static async login(email: string, password: string) {
        try {
            const userData = await db.select().from(user).where(eq(user.email, email))

            const foundUser = userData[0]
            if (!foundUser) {
                throw new AppError(401, "Invalid credentials");
            }

            const checkPassword = await argon2.verify(foundUser.password, password)

            if (!checkPassword) {
                throw new AppError(401, "Invalid credentials");
            }

            const accessToken = jwt.sign(
                {id: foundUser.id, sub: foundUser.id, email: foundUser.email},
                process.env.JWT_SECRET!,
                {expiresIn: "15m"}
            );

            const refreshTokenValue = jwt.sign(
                {sub: foundUser.id},
                process.env.JWT_SECRET!,
                {expiresIn: "7d"}
            );

            await db.insert(refreshToken).values({
                token: refreshTokenValue,
                userId: foundUser.id,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                revokedAt: null,
            });

            return {
                accessToken,
                refreshToken: refreshTokenValue,
            }
        } catch (error) {
            throw error;
        }
    }

    static async refresh(token: string) {

        const tokenRows = await db
            .select({
                tokenId: refreshToken.id,
                userId: refreshToken.userId,
                expiresAt: refreshToken.expiresAt,
                revokedAt: refreshToken.revokedAt,
                email: user.email,
            })
            .from(refreshToken)
            .innerJoin(user, eq(refreshToken.userId, user.id))
            .where(eq(refreshToken.token, token));

        const foundToken = tokenRows[0];

        if (!foundToken) {
            throw new AppError(401, "Invalid refresh token");
        }

        if (foundToken.revokedAt) {
            throw new AppError(401, "Refresh token revoked");
        }

        if (foundToken.expiresAt && foundToken.expiresAt < new Date()) {
            throw new AppError(401, "Refresh token expired");
        }

        const accessToken = jwt.sign(
            {
                id: foundToken.userId,
                sub: foundToken.userId,
                email: foundToken.email,
            },
            process.env.JWT_SECRET!,
            {expiresIn: "15m"}
        );

        return {
            accessToken
        };
    }

    static async logout(token: string) {
        if (!token) {
            throw new AppError(400, "Refresh token is required");
        }

        const existingToken = await db
            .select()
            .from(refreshToken)
            .where(
                and(
                    eq(refreshToken.token, token),
                    isNull(refreshToken.revokedAt)
                )
            );

        const foundToken = existingToken[0];

        if (!foundToken) {
            throw new AppError(401, "Invalid refresh token");
        }

        await db
            .update(refreshToken)
            .set({
                revokedAt: new Date(),
                updatedAt: new Date(),
            })
            .where(eq(refreshToken.id, foundToken.id));

        return {
            message: "Logout successful",
        };
    }
}