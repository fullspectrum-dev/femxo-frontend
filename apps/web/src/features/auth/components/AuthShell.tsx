import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Logo } from "@/components/shared/Logo";
import { ROLES } from "@/lib/roles";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /** Wider card for the account overview. */
  wide?: boolean;
}

export function AuthShell({ eyebrow, title, description, children, wide }: AuthShellProps) {
  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      {/* Brand panel: one sign-in, and the role decides what you see. */}
      <aside className="hidden border-r border-border bg-card lg:flex lg:flex-col lg:justify-between lg:gap-10 lg:p-12 xl:p-14">
        <Logo />

        <div className="max-w-md">
          <h2 className="section-title">Your role decides what you see</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Everyone signs in here. Your role sets what you can do, and your territory sets
            where, from the whole state down to a single village.
          </p>

          <ul className="mt-8 divide-y divide-border border-y border-border">
            {ROLES.map(({ icon: Icon, name, scope }) => (
              <li key={name} className="flex items-center gap-3 py-2.5 text-sm">
                <Icon size={16} strokeWidth={1.6} aria-hidden="true" className="text-muted-foreground" />
                <span className="font-medium text-foreground">{name}</span>
                <span className="ml-auto text-muted-foreground">{scope}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock size={13} aria-hidden="true" />
          Sessions are kept in a secure cookie and can be ended from any device.
        </p>
      </aside>

      {/* Form side */}
      <div className="relative flex min-w-0 flex-col px-4 py-5 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Back to Femxo</span>
            <span className="sm:hidden">Home</span>
          </Link>
          <Logo className="lg:hidden" />
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <section
            aria-labelledby="auth-title"
            className={cn(
              "w-full animate-in fade-in slide-in-from-bottom-2 duration-500",
              wide ? "max-w-2xl" : "max-w-md"
            )}
          >
            <p className="eyebrow">{eyebrow}</p>
            <h1 id="auth-title" className="mt-3 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>
            {description && <div className="mt-3 text-base leading-relaxed text-muted-foreground">{description}</div>}

            <div className="mt-8">{children}</div>
          </section>
        </div>
      </div>
    </main>
  );
}
