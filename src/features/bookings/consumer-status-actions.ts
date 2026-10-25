"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { bookings, vendors } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";

const inputSchema = z.object({ bookingId: z.string().min(1) });

export async function confirmMySessionDone(input: unknown) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid session" };

  const user = await requireUser();
  const db = getDb();
  const now = new Date();
  const [row] = await db
    .select({ booking: bookings, vendorSlug: vendors.slug })
    .from(bookings)
    .innerJoin(vendors, eq(bookings.vendorId, vendors.id))
    .where(and(eq(bookings.id, parsed.data.bookingId), eq(bookings.userId, user.id)))
    .limit(1);

  if (!row) return { ok: false as const, error: "Session not found" };
  if (row.booking.status !== "confirmed") return { ok: false as const, error: "Only confirmed sessions can be marked done" };
  if (row.booking.startsAt > now) return { ok: false as const, error: "You can confirm the session after it starts" };

  const [updated] = await db
    .update(bookings)
    .set({
      status: "done",
      ...(row.booking.paymentMode === "pay_at_session" ? { paymentStatus: "paid" } : {}),
      updatedAt: now,
    })
    .where(and(eq(bookings.id, row.booking.id), eq(bookings.status, "confirmed")))
    .returning({ id: bookings.id });

  if (!updated) return { ok: false as const, error: "This session just changed. Refresh and try again." };
  revalidatePath("/app/bookings");
  revalidatePath(`/app/bookings/${row.booking.id}`);
  revalidatePath(`/merchant-panel/${row.vendorSlug}/bookings`);
  return { ok: true as const };
}
