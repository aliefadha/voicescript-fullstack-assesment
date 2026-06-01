import { apiRequest } from "@/lib/api";

export interface Payment {
  id: string;
  jobId: string;
  userId: string;
  amount: number;
  type: "REPORTER" | "EDITOR";
  createdAt: string;
  job?: {
    id: string;
    caseName: string;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface PaymentsResponse {
  success: boolean;
  data: Payment[];
  message: string;
}

export const paymentApi = {
  getAll(): Promise<PaymentsResponse> {
    return apiRequest<PaymentsResponse>("/payments");
  },
};
