import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { formatINR } from "@/core/money";
import { isLate } from "@/core/cutoff";
import { addDaysIST, istDateTime, weekdayIST } from "@/core/time";
import { getMyPlans } from "@/features/consumer/queries";
import { getCategoryMap } from "@/features/platform/queries";
import { PayDuesButton } from "@/features/payments/components/pay-buttons";
import { getMyBookings } from "@/features/bookings/queries";
import { getMyKidsBookings, getMyKidsEnrollments } from "@/features/kids/queries";
import { ConfirmKidsSessionDoneButton } from "@/features/kids/components/confirm-kids-session-done-button";
import { CancelBookingButton } from "@/features/bookings/components/booking-buttons";
import { MODE_LABEL, canCancelBooking, formatSlotTime } from "@/core/booking";
import { dayLabelIST, todayIST } from "@/core/time";
import { PageHeader } from "@/features/consumer/components/page-header";
import { StoreCover } from "@/features/consumer/components/store-cover";
import { EndPlanButton, PlanDays, type PlanDay } from "@/features/consumer/components/plan-days";
import { TodayPlansOffControl, type ScheduledTodayPlan } from "@/features/consumer/components/today-plans-off-control";

export const metadata = { title: "Plans" };

const dayNumFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric" });

export default async function PlansPage() {
  const now = new Date();
  const [{ today, plans }, category, sessions, kidsBookings, kidsEnrollments] = await Promise.all([getMyPlans(), getCategoryMap(), getMyBookings(), getMyKidsBookings(), getMyKidsEnrollments()]);
  const upcoming = sessions.filter((s) => s.booking.endsAt > now && (s.booking.status === "confirmed" || s.booking.status === "held"));
  const dates = Array.from({ length: 7 }, (_, i) => addDaysIST(today, i));
  const weekday = weekdayIST(today);

  const scheduledTodayItems: ScheduledTodayPlan[] = plans
    .filter((p) => p.sub.days.includes(weekday) && p.sub.startsOn <= today && (!p.sub.endsOn || p.sub.endsOn >= today))
    .map((p) => {
      const change = p.changes.find((c) => c.serviceDate === today);
      return {
        subscriptionId: p.sub.id,
        productName: p.product.name,
        vendorName: p.vendorName,
        kind: p.product.kind,
        qty: change?.kind === "extra" ? p.sub.qty + change.qty : change?.kind === "qty" ? change.qty : p.sub.qty,
        unit: p.product.assetName ?? "unit",
        cutoffAt: p.product.cutoffAt,
        skipped: change?.kind === "skip",
        locked: isLate(now, today, p.product.cutoffAt),
      };
    });

  // One "pay balance" button per store, not per plan.
  const balances = new Map<string, { vendorId: string; name: string; balancePaise: number }>();
  for (const p of plans) balances.set(p.vendorId, { vendorId: p.vendorId, name: p.vendorName, balancePaise: p.balancePaise });

  return (
    <div className="min-h-dvh bg-neutral-50 pb-20">
      <PageHeader title="Your plans" subtitle="Daily deliveries and Kids classes in one place" />
      <div className="grid grid-cols-2 gap-2 px-4 pt-4">
        <Link href="#daily-plans" className="rounded-2xl border border-black/5 bg-white p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <span className="block text-sm font-bold text-ink">Daily plans</span>
          <span className="mt-0.5 block text-xs text-neutral-500">{plans.length} active plans</span>
        </Link>
        <Link href="#kids-plans" className="rounded-2xl border border-kids-ink/10 bg-white p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
          <span className="block text-sm font-bold text-kids-ink">Kids</span>
          <span className="mt-0.5 block text-xs text-neutral-500">{kidsBookings.length + kidsEnrollments.length} classes and camps</span>
        </Link>
      </div>
      {plans.length > 0 && <TodayPlansOffControl items={scheduledTodayItems} today={today} />}
      {upcoming.length > 0 && (
        <section className="space-y-2 px-4 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">Upcoming sessions</h2>
            <Link href="/app/bookings" className="text-xs font-semibold text-accent">All bookings →</Link>
          </div>
          <ul className="space-y-2">
            {upcoming.map(({ booking, vendorName, serviceName, cancelCutoffHours }) => (
              <li key={booking.id} className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{serviceName ?? "Session"}</p>
                    <p className="truncate text-sm text-neutral-500">{vendorName} · {MODE_LABEL[booking.mode] ?? booking.mode}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-ink">{dayLabelIST(todayIST(booking.startsAt))}</p>
                    <p className="text-sm text-neutral-500">{formatSlotTime(booking.startsAt)}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <Link href={`/app/bookings/${booking.id}`} className="font-semibold text-accent">{booking.status === "held" ? "Pay to confirm →" : "Details →"}</Link>
                  {canCancelBooking(booking.startsAt, now, cancelCutoffHours) && <CancelBookingButton bookingId={booking.id} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section id="kids-plans" className="space-y-3 px-4 pt-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-kids-ink">Kids plans & sessions</h2>
            <p className="mt-1 text-sm text-neutral-500">Classes, teacher home visits and workshops for your child.</p>
          </div>
          <Link href="/app/kids/bookings" className="shrink-0 text-xs font-semibold text-accent">All Kids bookings →</Link>
        </div>
        {kidsBookings.length === 0 && kidsEnrollments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-kids-ink/15 bg-white p-5">
            <p className="font-semibold text-kids-ink">No Kids sessions yet</p>
            <p className="mt-1 text-sm text-neutral-500">Find a teacher, home visit, workshop or learning kit for your child.</p>
            <Link href="/app/kids" className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-kids-ink px-4 text-sm font-semibold text-white">Explore Kids</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {kidsBookings.slice(0, 4).map(({ booking, service, child, vendor }) => {
              const started = booking.startsAt <= now;
              const mode = booking.deliveryMode === "home" ? "Teacher visits your home" : booking.deliveryMode === "studio" ? "At the teacher’s location" : "Online session";
              return (
                <article key={booking.id} className="rounded-2xl border border-kids-ink/10 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-kids-ink">{service?.title ?? "Kids session"}</h3>
                      <p className="mt-0.5 text-sm text-neutral-500">With {vendor.name} · {child.displayName}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-kids-sunny/80 px-2.5 py-1 text-[11px] font-semibold capitalize text-kids-ink">{booking.bookingStatus === "held" ? "Awaiting teacher" : booking.bookingStatus}</span>
                  </div>
                  <p className="mt-2 text-xs text-neutral-500">{dayLabelIST(todayIST(booking.startsAt))} · {formatSlotTime(booking.startsAt)} · {mode}</p>
                  {booking.address && <p className="mt-1 text-xs text-neutral-500">{booking.address}</p>}
                  {booking.bookingStatus === "confirmed" && started && <div className="mt-3"><ConfirmKidsSessionDoneButton bookingId={booking.id} /></div>}
                </article>
              );
            })}
            {kidsEnrollments.slice(0, 3).map(({ enrollment, workshop, child, vendor }) => (
              <article key={enrollment.id} className="rounded-2xl border border-kids-ink/10 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-kids-ink">{workshop.title}</h3>
                    <p className="mt-0.5 text-sm text-neutral-500">With {vendor.name} · {child.displayName}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-emerald-800">{enrollment.status}</span>
                </div>
                <p className="mt-2 text-xs text-neutral-500">{workshop.startDate} – {workshop.endDate}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="daily-plans" className="space-y-4 pt-5">
        <h2 className="px-4 text-xl font-bold tracking-tight text-ink">Daily plans</h2>
      {plans.length === 0 ? (
        <div className="flex flex-col items-center px-6 pt-24 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-mint">
            <CalendarCheck className="h-9 w-9 text-good" aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-xl font-semibold text-ink">No plans yet</h2>
          <p className="mt-1.5 max-w-xs text-sm text-neutral-500">Subscribe to a daily tiffin or water can and manage every delivery from here.</p>
          <Link href="/app" className="mt-6 inline-flex h-12 items-center rounded-xl bg-accent px-6 font-semibold text-white">Find a plan</Link>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {plans.map((p) => {
            const days: PlanDay[] = dates.map((date) => {
              const weekday = weekdayIST(date);
              const scheduled =
                p.sub.days.includes(weekday) && date >= p.sub.startsOn && (!p.sub.endsOn || date <= p.sub.endsOn);
              const change = p.changes.find((c) => c.serviceDate === date);
              return {
                date,
                weekday: weekday.slice(0, 3),
                dayNum: dayNumFmt.format(istDateTime(date, "12:00")),
                scheduled,
                skipped: change?.kind === "skip",
                locked: isLate(now, date, p.product.cutoffAt) && (p.product.lateRule === "locked" || change?.kind === "skip"),
              };
            });
            return (
              <section key={p.sub.id} className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <div className="flex items-center gap-3">
                  <StoreCover cover={category(p.product.kind)} alt="" className="h-14 w-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold text-ink">{p.product.name}</h2>
                    <p className="truncate text-sm text-neutral-500">
                      <Link href={`/app/store/${p.vendorSlug}`} className="hover:underline">{p.vendorName}</Link> · {p.sub.qty} × {formatINR(p.product.pricePaise)}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <PlanDays subscriptionId={p.sub.id} days={days} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
                  <span>
                    {p.sub.startsOn > today ? `Starts ${p.sub.startsOn}` : "Active"}
                    {p.sub.endsOn ? ` · ends ${p.sub.endsOn}` : ""} · change by {p.product.cutoffAt}
                  </span>
                  {!p.sub.endsOn && <EndPlanButton subscriptionId={p.sub.id} />}
                </div>
              </section>
            );
          })}

          {Array.from(balances.values())
            .filter((b) => b.balancePaise > 0)
            .map((b) => (
              <section key={b.name} className="flex items-center justify-between rounded-2xl bg-ink p-4 text-white">
                <div>
                  <p className="text-xs opacity-80">Due to {b.name}</p>
                  <p className="text-xl font-bold tabular-nums">{formatINR(b.balancePaise)}</p>
                </div>
                <PayDuesButton vendorId={b.vendorId} label="Pay online" />
              </section>
            ))}
        </div>
      )}
      </section>
    </div>
  );
}
