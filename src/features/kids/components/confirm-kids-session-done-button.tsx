"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { confirmKidsSessionDone } from "@/features/kids/guardian-actions";

export function ConfirmKidsSessionDoneButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Confirm that this class or session took place?")) return;
        startTransition(async () => {
          const result = await confirmKidsSessionDone({ bookingId });
          if (!result.ok) toast.error(result.error);
          else {
            toast.success("Session marked done");
            router.refresh();
          }
        });
      }}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 disabled:opacity-60"
    >
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      {pending ? "Saving…" : "Mark session done"}
    </button>
  );
}
