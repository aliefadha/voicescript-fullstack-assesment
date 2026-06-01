import { integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { job } from "./jobs";
import { relations } from "drizzle-orm";

export const payment = pgTable("payments", {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id").references(() => job.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
    amount: integer("amount").notNull(),
    type: varchar("type", { length: 50 }).notNull(), // "REPORTER" | "EDITOR"
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const paymentRelations = relations(payment, ({ one }) => ({
    job: one(job, {
        fields: [payment.jobId],
        references: [job.id],
    }),
    user: one(user, {
        fields: [payment.userId],
        references: [user.id],
    }),
}));

export const jobPaymentsRelations = relations(job, ({ many }) => ({
    payments: many(payment),
}));

export const userPaymentsRelations = relations(user, ({ many }) => ({
    payments: many(payment),
}));
