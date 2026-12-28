"use client";

import {
  BarChart3,
  Check,
  ClipboardList,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingCart,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/shared/Container";
import { Logo } from "@/components/shared/Logo";
import { CONTACT } from "@/lib/constants";
import { primaryRole, type RoleModule } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { authApi } from "../services/auth-api";
import type { AccessSummary, AuthUser, TerritoryTrail } from "../types/auth";
import { groupPermissions, territoryTypeLabel } from "../utils/permissions";
import { FormAlert } from "./AuthFormParts";
import { useAuthSession } from "./AuthSessionProvider";
import { RequireSession } from "./RequireSession";

/** Breadcrumbs for at most this many assigned territories; the rest are listed by ID. */
const MAX_TRAILS = 6;

// For a role the site doesn't recognise (admins can name roles freely).
const GENERIC_WORKSPACE = {
  workspace: "Femxo Workspace",
  tagline: "Your tools, shaped by your role and your area.",
  modules: [
    { icon: ShoppingCart, title: "Orders", description: "Place and track orders" },
    { icon: ClipboardList, title: "Products", description: "Prices and stock at a glance" },
    { icon: Users, title: "Your network", description: "The people you work with" },
    { icon: BarChart3, title: "Reports", description: "How your area is doing" },
  ] as readonly RoleModule[],
};

const LAUNCH_PHASES = ["Prepare", "Pilot", "Learn and improve", "Expand"] as const;

type Territory = { id: string; trail: TerritoryTrail | null };

const placeName = ({ id, trail }: Territory) =>
  trail ? [...trail.ancestors, trail.territory].map((place) => place.name).join(" › ") : id;

/**
 * What a signed-in user sees today: their role's workspace, announced as
 * coming soon, plus what their role and territory already grant.
 */
export function AccountOverview({ user }: { user: AuthUser }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signOut } = useAuthSession();
  const [access, setAccess] = useState<AccessSummary | null>(null);
  const [territories, setTerritories] = useState<Territory[]>([]);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const summary = await authApi.access();
        if (!active) return;
        setAccess(summary);
        // Names come from the territory tree; sales territories need
        // territory.view to look up, so those are shown by type only.
        const resolved = await Promise.all(
          summary.territoryIds.map(async (id, index) => ({
            id,
            trail:
              index < MAX_TRAILS && !id.startsWith("sales:")
                ? await authApi.territory(id).catch(() => null)
                : null,
          }))
        );
        if (active) setTerritories(resolved);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "We couldn't load your access.");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    setIsSigningOut(true);
    await signOut();
    router.replace("/login");
  }

  const role = access ? primaryRole(access.isSuperAdmin, access.roles) : null;
  const experience = role ?? GENERIC_WORKSPACE;
  const RoleIcon = role?.icon ?? UserRound;
  const firstName = user.name.split(/\s+/)[0] || user.name;
  const shownTerritories = territories.length
    ? territories
    : (access?.territoryIds ?? []).map((id) => ({ id, trail: null }));
  const areaLabel = access?.isSuperAdmin
    ? "Every state"
    : shownTerritories[0]
      ? (shownTerritories[0].trail?.territory.name ?? territoryTypeLabel(shownTerritories[0].id))
      : role?.scope === "Self"
        ? "Your own account"
        : null;

  return (
    <div className="min-h-svh">
      {/* Top bar */}
      <header className="border-b border-border bg-card">
        <Container className="flex h-16 items-center justify-between gap-3">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label="Sign out"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {isSigningOut ? <Loader2 size={16} aria-hidden="true" className="animate-spin" /> : <LogOut size={16} aria-hidden="true" />}
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </Container>
      </header>

      <Container className="space-y-6 py-6 sm:py-10">
        {searchParams.get("passwordChanged") && (
          <FormAlert tone="success">Password changed. You&rsquo;ve been signed out on your other devices.</FormAlert>
        )}
        {error && <FormAlert>{error}</FormAlert>}

        {/* The role's workspace, announced */}
        <section aria-labelledby="workspace-heading" className="panel px-6 py-8 sm:px-10 sm:py-10">
          <p className="eyebrow">Coming soon{role ? ` · ${role.name} workspace` : ""}</p>
          {access ? (
            <h1 id="workspace-heading" className="mt-3 max-w-3xl text-balance font-display text-3xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-4xl">
              Namaste {firstName}, your {experience.workspace} is almost here
            </h1>
          ) : (
            <div className="mt-4 space-y-3" aria-hidden="true">
              <div className="skeleton h-9 w-4/5 rounded-lg" />
              <div className="skeleton h-9 w-3/5 rounded-lg" />
            </div>
          )}
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            {experience.tagline} We&rsquo;re building it now. Your account is ready for the day it opens.
          </p>

          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground">
            {role && (
              <li className="inline-flex items-center gap-2">
                <RoleIcon size={16} strokeWidth={1.6} aria-hidden="true" className="text-muted-foreground" /> {role.name}
              </li>
            )}
            {areaLabel && (
              <li className="inline-flex items-center gap-2">
                <MapPin size={16} strokeWidth={1.6} aria-hidden="true" className="text-muted-foreground" /> {areaLabel}
              </li>
            )}
            <li className="inline-flex min-w-0 items-center gap-2">
              <ShieldCheck size={16} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-muted-foreground" />
              <span className="truncate">{user.email}</span>
            </li>
          </ul>

          {/* Launch phases, from the roadmap */}
          <ol className="mt-8 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
            {LAUNCH_PHASES.map((phase, i) => (
              <li
                key={phase}
                aria-current={i === 0 ? "step" : undefined}
                className={cn("border-t-2 pt-3 text-sm", i === 0 ? "border-primary font-semibold text-foreground" : "border-border text-muted-foreground")}
              >
                {phase}
                {i === 0 && <span className="block font-normal text-muted-foreground">We are here</span>}
              </li>
            ))}
          </ol>
        </section>

        {/* What the workspace will hold */}
        <section aria-labelledby="modules-heading" className="py-4">
          <h2 id="modules-heading" className="font-display text-xl font-semibold text-foreground">
            What your {experience.workspace} will do
          </h2>
          <ul className="mt-4 grid gap-x-10 border-t border-border sm:grid-cols-2">
            {experience.modules.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-4 border-b border-border py-4">
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" className="mt-0.5 shrink-0 text-highlight" />
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* What the account already grants */}
        <section aria-labelledby="access-heading" className="grid gap-4 lg:grid-cols-[1fr_1fr_0.8fr]">
          <h2 id="access-heading" className="sr-only">
            Your access today
          </h2>
          <div className="panel p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <ShieldCheck size={18} aria-hidden="true" className="text-highlight" /> What you can do
            </h3>
            {!access ? (
              !error && <Loading />
            ) : access.isSuperAdmin ? (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Everything. Super Admins hold every permission, including creating roles and assigning territories.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {(role?.can ?? []).map((item) => (
                  <li key={item} className="flex gap-2 text-sm text-foreground">
                    <Check size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-highlight" />
                    {item}
                  </li>
                ))}
                {groupPermissions(access.permissions).flatMap((group) =>
                  group.permissions.map((permission) => (
                    <li key={permission.name} className="flex gap-2 text-sm text-foreground">
                      <Check size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-highlight" />
                      {permission.description}
                    </li>
                  ))
                )}
                {!role && access.permissions.length === 0 && (
                  <li className="text-sm leading-relaxed text-muted-foreground">
                    No permissions yet; ask your admin to assign you a role.
                  </li>
                )}
              </ul>
            )}
          </div>

          <div className="panel p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <MapPin size={18} aria-hidden="true" className="text-highlight" /> Where
            </h3>
            {!access ? (
              !error && <Loading />
            ) : access.isSuperAdmin ? (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Every state and every record.</p>
            ) : shownTerritories.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {role?.scope === "Self"
                  ? "Your own orders and account."
                  : role?.id === "warehouse"
                    ? "Your warehouse, once it's set up in Femxo."
                    : "No territory assigned yet. Your admin assigns territories."}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {shownTerritories.map((territory) => (
                  <li key={territory.id} className="border-t border-border pt-2 first:border-t-0 first:pt-0">
                    <p className="text-xs text-muted-foreground">
                      {territoryTypeLabel(territory.id)}
                    </p>
                    <p className="text-sm font-semibold text-foreground">{placeName(territory)}</p>
                  </li>
                ))}
                <li className="text-xs text-muted-foreground">…and everything inside.</li>
              </ul>
            )}
          </div>

          <div className="panel flex flex-col gap-3 p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-foreground">Account</h3>
            <p className="text-sm text-muted-foreground">
              {user.name}
              <br />
              {user.email}
            </p>
            <div className="mt-auto grid gap-2">
              <Link href="/change-password" className="btn-outline h-11">
                <KeyRound size={16} aria-hidden="true" /> Change password
              </Link>
              <a href={CONTACT.phoneHref} className="btn-outline h-11">
                <Phone size={16} aria-hidden="true" /> Talk to Femxo
              </a>
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
}

function Loading() {
  return (
    <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 size={15} aria-hidden="true" className="animate-spin" /> Loading…
    </p>
  );
}

/** The account page body: needs a session with a permanent password. */
export function AccountView() {
  return (
    <RequireSession pendingClassName="flex min-h-svh items-center justify-center px-4">
      {(user) => (
        <Suspense>
          <AccountOverview user={user} />
        </Suspense>
      )}
    </RequireSession>
  );
}
