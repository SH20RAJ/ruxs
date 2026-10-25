"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { kidsServiceBookings, vendors } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";

const inputSchema = z.object({ bookingId: z.string().uuid() });

export async function confirmKidsSessionDone(input: unknown) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid session" };

  const user = await requireUser();
  const db = getDb();
  const now = new Date();
  const [booking] = await db
    .select({
      id: kidsServiceBookings.id,
      status: kidsServiceBookings.bookingStatus,
      startsAt: kidsServiceBookings.startsAt,
      paymentStatus: kidsServiceBookings.paymentStatus,
      vendorSlug: vendors.slug,
    })
    .from(kidsServiceBookings)
    .innerJoin(vendors, eq(kidsServiceBookings.vendorId, vendors.id))
    .where(and(eq(kidsServiceBookings.id, parsed.data.bookingId), eq(kidsServiceBookings.guardianUserId, user.id)))
    .limit(1);

  if (!booking) return { ok: false as const, error: "Session not found" };
  if (booking.status !== "confirmed") return { ok: false as const, error: "Only confirmed sessions can be marked done" };
  if (booking.startsAt > now) return { ok: false as const, error: "You can confirm the session after it starts" };

  const [updated] = await db
    .update(kidsServiceBookings)
    .set({ bookingStatus: "completed", ...(booking.paymentStatus === "unpaid" ? { paymentStatus: "paid" } : {}), updatedAt: now })
    .where(and(eq(kidsServiceBookings.id, booking.id), eq(kidsServiceBookings.bookingStatus, "confirmed")))
    .returning({ id: kidsServiceBookings.id });

  if (!updated) return { ok: false as const, error: "This session just changed. Refresh and try again." };
  revalidatePath("/app/kids/bookings");
  revalidatePath("/app/plans");
  revalidatePath(`/merchant-panel/${booking.vendorSlug}/kids`);
  revalidatePath(`/merchant-panel/${booking.vendorSlug}/bookings`);
  return { ok: true as const };
}
