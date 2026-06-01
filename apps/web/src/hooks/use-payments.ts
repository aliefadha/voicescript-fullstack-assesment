import { useQuery } from "@tanstack/react-query";
import { paymentApi } from "@/services/payment.service";

export const paymentKeys = {
  all: ["payments"] as const,
  lists: () => [...paymentKeys.all, "list"] as const,
};

export function usePayments() {
  return useQuery({
    queryKey: paymentKeys.lists(),
    queryFn: () => paymentApi.getAll().then((res) => res.data),
  });
}
