import { Bot, Database, Globe, GraduationCap } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";

const PILLARS = [
  { icon: Globe, title: "Online storefront", description: "Own catalogue and product listings" },
  { icon: Database, title: "Orders, stock, billing", description: "ERP built for small business" },
  { icon: Bot, title: "AI assistant", description: "Marketing, replies and reminders in Hindi and English" },
  { icon: GraduationCap, title: "Training and support", description: "Onboarding and guidance close to home" },
] as const;

const AGENT_STEPS = [
  { title: "Trigger", description: "A new order, low stock or a customer message arrives" },
  { title: "Agent decides", description: "Reads the data and picks the next best step" },
  { title: "Takes action", description: "Updates the ERP, drafts invoices, sends replies" },
  { title: "Owner approves", description: "Key decisions always wait for a person" },
] as const;

export function Platform() {
  return (
    <section id="platform" className="band section-padding scroll-mt-16">
      <Container>
        <SectionHeading
          eyebrow="Digital backbone"
          title="A strong digital system behind every entrepreneur"
          subtitle="Dealers, sub-dealers and shop owners all work in the same system, so an order placed in a village shows up everywhere it should, instantly."
        />

        <div className="mt-12 grid gap-8 border-t border-border pt-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <h3 className="font-display text-xl font-semibold text-foreground">Femxo Digital System</h3>
            <p className="mt-2 max-w-sm text-base leading-relaxed text-muted-foreground">
              One system for dealers, sub-dealers and entrepreneurs.
            </p>
          </div>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {PILLARS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-4">
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" className="mt-0.5 shrink-0 text-highlight" />
                <div>
                  <h4 className="font-display text-base font-semibold text-foreground">{title}</h4>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="eyebrow">Practical AI</p>
            <h3 className="mt-3 text-balance font-display text-2xl font-semibold leading-tight text-foreground sm:text-3xl">
              AI agents do the routine work. You stay in control.
            </h3>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Faster sales, smarter stock and simpler customer service, without handing your business over to a machine.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-background">
            <ol className="divide-y divide-border">
              {AGENT_STEPS.map(({ title, description }, i) => (
                <li key={title} className="grid grid-cols-[1.5rem_1fr] gap-x-3 px-5 py-4 text-sm sm:grid-cols-[1.5rem_9rem_1fr] sm:px-6">
                  <span className="tabular-nums text-muted-foreground">{i + 1}</span>
                  <span className="font-semibold text-foreground">{title}</span>
                  <span className="col-start-2 leading-relaxed text-muted-foreground sm:col-start-3">{description}</span>
                </li>
              ))}
            </ol>
            <p className="border-t border-border bg-secondary px-5 py-4 text-sm leading-relaxed text-foreground sm:px-6">
              <span className="font-semibold">Example:</span> a dealer&rsquo;s stock falls below the set limit. The agent
              checks recent sales, drafts a reorder and sends it to the owner for approval.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
