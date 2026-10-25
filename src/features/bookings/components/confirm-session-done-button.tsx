"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { confirmMySessionDone } from "@/features/bookings/consumer-status-actions";

export function ConfirmSessionDoneButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Confirm that this session took place?")) return;
        startTransition(async () => {
          const result = await confirmMySessionDone({ bookingId });
          if (!result.ok) toast.error(result.error);
          else {
            toast.success("Session marked done");
            router.refresh();
          }
        });
      }}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-900 disabled:opacity-60"
    >
      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
      {pending ? "Saving…" : "Mark session done"}
    </button>
  );
}
