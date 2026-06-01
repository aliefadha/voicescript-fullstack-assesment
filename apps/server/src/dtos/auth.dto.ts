import z from "zod";

export const userRoleValues = ["ADMIN", "EDITOR", "REPORTER"] as const

export const registerSchema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(1),
    location: z.string().min(1),
    role: z.enum(userRoleValues, {
        error: "invalid status"
    })
})

export type RegisterDto = z.infer<typeof registerSchema>