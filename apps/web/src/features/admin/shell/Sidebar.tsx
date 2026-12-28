"use client";

import { ChevronsLeft, ChevronsRight, Shield } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePanel } from "@/features/panel/PanelContext";
import type { AccessSummary } from "@/features/auth/types/auth";
import { useNavBadges } from "./useNavBadges";
import { describeAccess } from "./useAccessSummary";

/**
 * The sidebar: brand, who you're signed in as, the module groups. As a
 * `rail` it shows only icons (labels stay for screen readers and tooltips).
 * The brand stays at the top and the toggle at the foot; the middle scrolls.
 */
export function Sidebar({
  access,
  onNavigate,
  rail = false,
  toggle,
}: {
  /** From GET /access/me; null while loading. */
  access: AccessSummary | null;
  onNavigate?: () => void;
  rail?: boolean;
  /** The expand / collapse button at the foot (left out in the drawer). */
  toggle?: { label: string; expand: boolean; onClick: () => void };
}) {
  const pathname = usePathname();
  const badges = useNavBadges(pathname);
  const { groups, panel, to } = usePanel();
  const who = describeAccess(access);
  const ToggleIcon = toggle?.expand ? ChevronsRight : ChevronsLeft;

  return (
    <div className="fx-sidebar flex h-full flex-col" data-rail={rail}>
      <Link
        href={to("/admin/dashboard")}
        className={cn("flex flex-none items-center gap-2.5 pb-2 pt-5", rail ? "justify-center px-2" : "px-6")}
        title={rail ? "Femxo · Dashboard" : undefined}
        onClick={onNavigate}
      >
        <span className="flex-none">
          <Image src="/images/femxo-mark.png" alt="" width={390} height={570} className="logo-mark-light h-8 w-auto" priority />
          <Image src="/images/femxo-mark-white.png" alt="" width={390} height={570} className="logo-mark-dark h-8 w-auto" priority />
        </span>
        {rail ? (
          <span className="sr-only">Femxo {who.role}</span>
        ) : (
          <span className="leading-none">
            <span className="fx-display block text-[19px] font-semibold">Femxo</span>
            <span className="mt-1 block text-[12px] text-[var(--fx-side-muted)]">{panel.name} panel</span>
          </span>
        )}
      </Link>

      <div className={cn("fx-scroll min-h-0 flex-1 pb-4", rail ? "px-2" : "pl-4 pr-2")}>
        {rail ? (
          <p className="mx-auto mt-4 grid h-9 w-9 place-items-center rounded-[10px] text-[var(--fx-side-muted)]" title={`Viewing as ${who.role} · ${who.scope}`}>
            <Shield size={16} aria-hidden="true" />
            <span className="sr-only">Viewing as {who.role}, {who.scope}</span>
          </p>
        ) : (
          <div className="fx-sidebar-card mt-4">
            <p className="text-[12px] text-[var(--fx-side-muted)]">Viewing as</p>
            <p className="mt-1 flex items-center gap-2 text-[13.5px] font-semibold">
              <Shield size={14} aria-hidden="true" />
              {who.role}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--fx-side-muted)]">{who.scope}</p>
          </div>
        )}

        <nav aria-label={`${panel.name} modules`} className="mt-2">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="fx-nav-group">{group.label}</p>
              <ul className="grid gap-0.5">
                {group.items.map((item) => {
                  const href = to(item.href);
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  const Icon = item.icon;
                  const badge = badges[item.key];
                  return (
                    <li key={item.key}>
                      <Link
                        href={href}
                        className="fx-nav-link"
                        aria-current={active ? "page" : undefined}
                        title={rail ? (badge ? `${item.label} · ${badge} waiting` : item.label) : undefined}
                        onClick={onNavigate}
                      >
                        <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                        <span className="fx-nav-label">{item.label}</span>
                        {badge ? (
                          <span className="fx-count">
                            {badge}
                            <span className="sr-only"> waiting</span>
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

      </div>

      {toggle ? (
        <div className={cn("flex-none border-t border-[var(--fx-side-line)] py-3", rail ? "px-2" : "px-4")}>
          <button
            type="button"
            className="fx-sidebar-toggle"
            aria-label={toggle.label}
            title={rail ? `${toggle.label} (Ctrl+B)` : undefined}
            onClick={toggle.onClick}
          >
            <ToggleIcon size={18} aria-hidden="true" />
            {rail ? null : (
              <>
                <span>{toggle.label}</span>
                <kbd className="ml-auto font-[inherit] text-[11px] text-[var(--fx-side-muted)]">Ctrl B</kbd>
              </>
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}
