import { integer, pgEnum, pgTable, timestamp, uuid, varchar, boolean } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { relations } from "drizzle-orm";

export const statusEnum = pgEnum("status", ["NEW", "ASSIGNED", "TRANSCRIBED", "REVIEWED", "COMPLETED"],)

export const job = pgTable("jobs", {
    id: uuid("id").primaryKey().defaultRandom(),
    caseName: varchar("case_name", { length: 255 }).notNull().unique(),
    duration: integer("duration").notNull(),
    location: varchar("location").notNull(),
    isRemote: boolean("is_remote").default(false).notNull(),
    status: statusEnum().default("NEW"),
    reporterId: uuid("reporter_id").references(() => user.id, { onDelete: "restrict" }),
    editorId: uuid("editor_id").references(() => user.id, { onDelete: "restrict" }),
    reporterPayment: integer("reporter_payment").default(0).notNull(),
    editorPayment: integer("editor_payment").default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { mode: 'date', precision: 3 }).$onUpdate(() => new Date()),
    audioUrl: varchar("audio_url"),
    idempotencyKey: varchar("idempotency_key", { length: 255 }),
    deletedAt: timestamp('deleted_at')
})

// jobRelations is defined in submissions.ts to avoid circular imports
export const jobRelations = relations(job, ({ one }) => ({
    reporter: one(user, {
        fields: [job.reporterId],
        references: [user.id],
        relationName: "reporterJobs",
    }),
    editor: one(user, {
        fields: [job.editorId],
        references: [user.id],
        relationName: "editorJobs",
    }),
}))