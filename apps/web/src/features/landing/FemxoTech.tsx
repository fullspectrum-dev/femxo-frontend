import { ArrowRight, Phone } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CONTACT } from "@/lib/constants";

// The eight services from the Femxo pitch, grouped by what they do for a business.
const PILLARS = [
  {
    label: "Build",
    title: "Get your business online",
    services: [
      { name: "Web development", description: "Fast, secure websites and web platforms" },
      { name: "App development", description: "Android and iOS apps for you and your customers" },
      { name: "ERP and business software", description: "Orders, inventory, billing and reports in one system" },
    ],
  },
  {
    label: "Intelligence",
    title: "Put AI to work",
    services: [
      { name: "AI integration", description: "Add AI to the products and tools you already use" },
      { name: "Agentic AI and automation", description: "Agents that plan, act and handle routine work" },
      { name: "Data and analytics", description: "Dashboards and insights from your business data" },
    ],
  },
  {
    label: "Run",
    title: "Keep it running",
    services: [
      { name: "Cloud and infrastructure", description: "Hosting, security, networks and DevOps set-up" },
      { name: "Support and maintenance", description: "Upgrades, monitoring and a help desk" },
    ],
  },
] as const;

const PROCESS = ["Understand", "Design", "Build", "Launch", "Support"] as const;

export function FemxoTech() {
  return (
    <section id="tech" className="section-padding scroll-mt-16">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <SectionHeading
            eyebrow="Femxo Tech"
            title="Technology that takes businesses digital"
            subtitle="The technology arm of Femxo Consultancy Services Private Limited. We build for businesses in the Femxo network and beyond."
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href="#contact" className="btn-gold">
              Discuss a project <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a href={CONTACT.phoneHref} className="btn-outline">
              <Phone size={16} aria-hidden="true" /> {CONTACT.phone}
            </a>
          </div>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-8">
          {PILLARS.map((pillar) => (
            <article key={pillar.label} className="border-t-2 border-foreground pt-5">
              <p className="text-sm text-highlight">{pillar.label}</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-foreground">{pillar.title}</h3>
              <ul className="mt-5 divide-y divide-border border-t border-border">
                {pillar.services.map((service) => (
                  <li key={service.name} className="py-4">
                    <p className="text-sm font-semibold text-foreground">{service.name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="panel mt-10 px-5 py-5 sm:flex sm:items-center sm:gap-10 sm:px-6">
          <h3 className="shrink-0 text-sm font-semibold text-foreground">How a project runs</h3>
          <ol className="mt-4 flex flex-1 flex-wrap gap-x-8 gap-y-2 text-sm text-foreground sm:mt-0 sm:justify-between">
            {PROCESS.map((step, i) => (
              <li key={step}>
                <span className="mr-2 tabular-nums text-muted-foreground">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
