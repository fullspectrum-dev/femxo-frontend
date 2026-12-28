import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { CAPABILITIES } from "@/lib/constants";
import { BiharMap } from "./BiharMap";

const HERO_STATS = [
  { value: "1,00,000", label: "Businesses targeted" },
  { value: "38", label: "Districts of Bihar" },
  { value: "AI + ERP", label: "Digital backbone" },
] as const;

export function Hero() {
  return (
    <section className="pt-24 lg:pt-28" aria-labelledby="hero-heading">
      <Container>
        <div className="grid min-w-0 items-center gap-10 pb-12 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
          <div className="min-w-0">
            <p className="eyebrow">Femxo Consultancy Services · Startup Bihar</p>

            <h1
              id="hero-heading"
              className="mt-4 text-balance font-display text-[2.5rem] font-semibold leading-[1.04] tracking-tight text-foreground sm:text-6xl"
            >
              Digitising Bihar&rsquo;s local businesses
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Femxo takes Bihar&rsquo;s local businesses digital: distribution, ERP and AI in one connected system,
              built to help 1,00,000 businesses grow, from Patna to the smallest village.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="#entrepreneurs" className="btn-gold">
                Explore the network
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="#contact" className="btn-outline">
                Become a partner
              </Link>
            </div>
          </div>

          <BiharMap className="h-auto w-full" />
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-6 border-t border-border py-6 lg:grid-cols-4">
          <dl className="contents">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums text-foreground">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <Link href="#tech" className="group flex flex-col gap-1">
            <span className="flex items-center gap-2 font-display text-2xl font-semibold text-foreground group-hover:text-highlight">
              Femxo Tech
              <ArrowRight size={18} aria-hidden="true" />
            </span>
            <span className="text-sm text-muted-foreground">Web, apps and AI</span>
          </Link>
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border py-5 text-sm text-muted-foreground" aria-label="What Femxo works on">
          {CAPABILITIES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
