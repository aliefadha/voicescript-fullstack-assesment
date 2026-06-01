import z from "zod";
import { userRoleValues } from "./auth.dto";


export const createUserSchema = z.object({
    name: z.string().min(1, { "message": "name required" }),
    email: z.string().email({ "message": "email required" }),
    password: z.string().min(8, { "message": "password must be atleast 8 characters" }),
    location: z.string().min(1, { "message": "location is required" }),
    role: z.enum(userRoleValues, {
        error: "invalid status"
    })
})

export const updateUserSchema = createUserSchema.partial()

export type CreateUserDto = z.infer<typeof createUserSchema>
export type UpdateUserDto = z.infer<typeof updateUserSchema>