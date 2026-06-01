import { relations } from "drizzle-orm";
import { pgEnum, pgTable, timestamp, uuid, varchar, integer } from "drizzle-orm/pg-core";
import { job } from "./jobs";

export const roleEnum = pgEnum("role", ["ADMIN", "EDITOR", "REPORTER"])

export const user = pgTable("users", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    location: varchar("location", { length: 255 }),
    email: varchar("email", { length: 255 }).notNull().unique(),
    password: varchar("password", { length: 255 }).notNull(),
    role: roleEnum().notNull(),
    balance: integer("balance").default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { mode: 'date', precision: 3 }).$onUpdate(() => new Date()),
    deletedAt: timestamp('deleted_at')
});

export const refreshToken = pgTable("refresh_tokens", {
    id: uuid("id").primaryKey().defaultRandom(),
    token: varchar({ length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { mode: 'date', precision: 3 }).$onUpdate(() => new Date()),
    expiresAt: timestamp('expires_at'),
    revokedAt: timestamp('revoked_at'),
    userId: uuid("user_id").references(() => user.id, { onDelete: 'cascade' }).notNull(),
    deletedAt: timestamp('deleted_at')
});

export const userRelations = relations(user, ({ many }) => ({
    refreshTokens: many(refreshToken),
    reportedJobs: many(job, { relationName: "reporterJobs" }),
    editedJobs: many(job, { relationName: "editorJobs" }),
}))

export const refreshTokenRelations = relations(refreshToken, ({ one }) => ({
    user: one(user, {
        fields: [refreshToken.userId],
        references: [user.id],
    }),
}))
