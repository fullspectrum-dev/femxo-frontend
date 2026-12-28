"use client";

import { Crown, Heart, LifeBuoy, MapPin, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { isPrimeMember } from "@femxo/shared/contracts";
import { Button, Card } from "@femxo/ui";
import { RequireCustomer } from "@/features/auth/components/Guards";
import { useSession } from "@/features/auth/components/SessionProvider";

const SECTIONS: { href: string; label: string; hint: string; icon: ReactNode }[] = [
  { href: "/orders", label: "Orders", hint: "Track or cancel", icon: <Package size={20} strokeWidth={1.8} aria-hidden="true" /> },
  { href: "/wishlist", label: "Wishlist", hint: "Things you've saved", icon: <Heart size={20} strokeWidth={1.8} aria-hidden="true" /> },
  { href: "/prime", label: "Prime", hint: "Your plan and member prices", icon: <Crown size={20} strokeWidth={1.8} aria-hidden="true" /> },
  { href: "/account/addresses", label: "Addresses", hint: "Where we deliver", icon: <MapPin size={20} strokeWidth={1.8} aria-hidden="true" /> },
  { href: "/account/profile", label: "Profile", hint: "Name and email", icon: <UserRound size={20} strokeWidth={1.8} aria-hidden="true" /> },
  { href: "/account/support", label: "Help & support", hint: "Ask us anything", icon: <LifeBuoy size={20} strokeWidth={1.8} aria-hidden="true" /> },
];

/** The account home: who is signed in, and the way to every part of the account. */
export function AccountHome() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 [&>*]:max-w-3xl">
      <RequireCustomer>
        <Welcome />
      </RequireCustomer>
    </section>
  );
}

function Welcome() {
  const { user, signOut } = useSession();
  const router = useRouter();
  return (
    <div className="grid gap-5">
      <Card className="grid gap-1">
        <h1 className="font-display text-2xl font-semibold">{user?.name ? `Hello, ${user.name}` : "Hello"}</h1>
        <p className="text-sm text-ink-muted">
          +91 {user?.phone}
          {isPrimeMember(user) ? " · Prime member" : ""}
        </p>
      </Card>

      <nav aria-label="Your account">
        <ul className="grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((section) => (
            <li key={section.href}>
              <Link href={section.href} className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-focus">
                <span className="flex-none text-primary">{section.icon}</span>
                <span>
                  <span className="block font-semibold">{section.label}</span>
                  <span className="block text-sm text-ink-muted">{section.hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Button
        variant="secondary"
        className="w-max"
        onClick={async () => {
          // The session must be gone before we leave, or a quick reload could find it alive.
          await signOut();
          router.replace("/");
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
