import type { NextFunction, Request, Response } from "express";
import { PaymentService } from "@/services/payment.service";

export class PaymentController {
    static async getAll(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = (req as any).token?.id || (req as any).token?.sub;
            if (!userId) {
                return res.status(401).json({
                    success: false,
                    data: null,
                    message: "Unauthorized",
                });
            }

            const payments = await PaymentService.getAll(userId);

            return res.status(200).json({
                success: true,
                data: payments,
                message: "retrieved successfully",
            });
        } catch (error) {
            next(error);
        }
    }
}
