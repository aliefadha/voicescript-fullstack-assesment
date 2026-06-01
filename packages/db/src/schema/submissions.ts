import { pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { job } from "./jobs";
import { user } from "./auth";

export const submissionStatusEnum = pgEnum("submission_status", [
    "PENDING",
    "APPROVED",
    "REJECTED",
]);

export const submission = pgTable("submissions", {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id").references(() => job.id, { onDelete: "restrict" }).notNull(),
    submittedById: uuid("submitted_by_id").references(() => user.id, { onDelete: "restrict" }).notNull(),
    reviewedById: uuid("reviewed_by_id").references(() => user.id, { onDelete: "restrict" }),
    documentUrl: varchar("document_url"),
    notes: text("notes"),
    status: submissionStatusEnum().default("PENDING").notNull(),
    idempotencyKey: varchar("idempotency_key", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", precision: 3 }).$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at"),
});

export const submissionRelations = relations(submission, ({ one }) => ({
    job: one(job, {
        fields: [submission.jobId],
        references: [job.id],
    }),
    submittedBy: one(user, {
        fields: [submission.submittedById],
        references: [user.id],
        relationName: "submittedSubmissions",
    }),
    reviewedBy: one(user, {
        fields: [submission.reviewedById],
        references: [user.id],
        relationName: "reviewedSubmissions",
    }),
}));

// Extend job's relations to include submissions (declared here to avoid circular import)
export const jobSubmissionsRelation = relations(job, ({ many }) => ({
    submissions: many(submission),
}));

// Extend user's relations to include submissions (declared here to avoid circular import)
export const userSubmissionsRelation = relations(user, ({ many }) => ({
    submittedSubmissions: many(submission, { relationName: "submittedSubmissions" }),
    reviewedSubmissions: many(submission, { relationName: "reviewedSubmissions" }),
}));
