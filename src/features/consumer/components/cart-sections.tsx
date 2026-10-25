"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Checkout } from "@/features/consumer/components/checkout";
import { cartCount, useCart } from "@/features/consumer/components/cart-store";
function EmptyCart({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return <div className="rounded-2xl border border-dashed border-black/10 bg-white px-5 py-7 text-center"><ShoppingBag className="mx-auto h-7 w-7 text-neutral-400" aria-hidden="true" /><p className="mt-2 font-semibold text-ink">{title}</p><p className="mt-1 text-sm text-neutral-500">{description}</p><Link href={href} className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-ink px-4 text-sm font-semibold text-white">{action}</Link></div>;
}
export function CartSections({ address, name, onlineEnabled }: { address: string | null; name: string | null; onlineEnabled: boolean }) {
  const daily = useCart("daily"), kids = useCart("kids");
  return <div className="space-y-8 px-4 pb-24 pt-3">
    <section id="daily-cart" className="space-y-3"><div><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold text-ink">Daily essentials</h2><span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-600">{cartCount(daily)} items</span></div><p className="mt-1 text-sm text-neutral-500">Tiffins, groceries and water cans.</p></div>{daily ? <Checkout address={address} name={name} onlineEnabled={onlineEnabled} cartType="daily" embedded hideWhenEmpty /> : <EmptyCart title="Your Daily cart is empty" description="Add tiffins, groceries or water from nearby stores." href="/app" action="Explore daily essentials" />}</section>
    <section id="kids-cart" className="space-y-3"><div><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold text-ink">Kids</h2><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">{cartCount(kids)} items</span></div><p className="mt-1 text-sm text-neutral-500">Learning kits and products for children.</p></div>{kids ? <Checkout address={address} name={name} onlineEnabled={onlineEnabled} cartType="kids" embedded hideWhenEmpty /> : <EmptyCart title="Your Kids cart is empty" description="Explore learning kits for your child. Class bookings stay in Kids bookings." href="/app/kids/kits" action="Explore Kids kits" />}</section>
  </div>;
}