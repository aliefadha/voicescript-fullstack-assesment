import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@voicescript-fullstack-assesment/ui/components/card";
import { Skeleton } from "@voicescript-fullstack-assesment/ui/components/skeleton";
import { DollarSign, Wallet } from "lucide-react";

import { usePayments } from "@/hooks/use-payments";
import { useUser } from "@/hooks/use-users";
import { authStore } from "@/lib/auth-store";

export const Route = createFileRoute("/_authenticated/payments/")({
  component: PaymentsPage,
});

function PaymentsPage() {
  const { data: payments, isLoading, isError } = usePayments();

  const getLoggedInUserId = (): string | null => {
    const token = authStore.getAccessToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split(".")[1])) as { id?: string; userId?: string; sub?: string };
      return payload.id || payload.userId || payload.sub || null;
    } catch {
      return null;
    }
  };

  const loggedInId = getLoggedInUserId();
  const { data: currentUser } = useUser(loggedInId || "");

  const isAdmin = currentUser?.role === "ADMIN";

  return (
    <div className="p-8 max-w-7xl">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          Payment History
        </h1>
      </div>

      <Card className="rounded-xl">
        <CardHeader className="border-b px-5 py-4">
          <div>
            <CardTitle className="text-sm font-semibold">All Payments</CardTitle>
            <CardDescription>
              {payments ? `${payments.length} transactions` : "Loading…"}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Loading */}
          {isLoading && (
            <div className="divide-y">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex flex-col gap-1.5 flex-1">
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-2.5 w-32" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {isError && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-xl mb-1">
                <DollarSign size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">Failed to load payments</p>
              <p className="text-muted-foreground text-xs">
                Check your connection or try again later.
              </p>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !isError && payments?.length === 0 && (
            <div className="flex flex-col items-center text-center gap-2 py-10 px-5">
              <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-xl mb-1">
                <Wallet size={22} />
              </div>
              <p className="text-foreground text-sm font-medium">No payments yet</p>
              <p className="text-muted-foreground text-xs">
                Payments will appear here when jobs are completed.
              </p>
            </div>
          )}

          {/* List */}
          {!isLoading && payments && payments.length > 0 && (
            <div className="divide-y">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                >
                  {/* Job Case Name Link & Info */}
                  <div className="flex flex-col min-w-0 flex-1">
                    <Link
                      to="/jobs/$jobId"
                      params={{ jobId: p.jobId }}
                      className="text-foreground text-xs font-semibold hover:underline truncate text-primary"
                    >
                      {p.job?.caseName || "Job Link"}
                    </Link>
                    <span className="text-muted-foreground text-[11px] truncate">
                      {p.type} {isAdmin && p.user && ` · Recipient: ${p.user.name || p.user.email}`}
                    </span>
                  </div>

                  {/* Payment date */}
                  <span className="text-muted-foreground text-[11px] shrink-0 hidden sm:block">
                    {new Date(p.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>

                  {/* Paid Amount */}
                  <span className="text-foreground text-sm font-bold shrink-0 pl-3">
                    IDR {p.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
export default PaymentsPage;
