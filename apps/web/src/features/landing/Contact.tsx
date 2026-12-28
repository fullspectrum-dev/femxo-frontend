import { Phone } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { CONTACT } from "@/lib/constants";

const DETAILS = [
  { label: "Management and directors", value: CONTACT.directors },
  { label: "Registered address", value: CONTACT.registeredAddress },
  { label: "Corporate office", value: CONTACT.corporateOffice },
] as const;

export function Contact() {
  return (
    <section id="contact" className="band section-padding scroll-mt-16">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="section-title lg:text-5xl">One connected ecosystem. More empowered local businesses.</h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
              Dealers, partners and entrepreneurs: talk to us about joining the Femxo network in your district.
            </p>
            <a href={CONTACT.phoneHref} className="btn-gold mt-8">
              <Phone size={16} aria-hidden="true" />
              Call {CONTACT.phone}
            </a>
          </div>

          <dl className="divide-y divide-border border-y border-border">
            {DETAILS.map(({ label, value }) => (
              <div key={label} className="py-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-base font-medium leading-relaxed text-foreground">{value}</dd>
              </div>
            ))}
            <div className="py-4">
              <dt className="text-sm text-muted-foreground">Phone</dt>
              <dd className="mt-1 text-base font-medium text-foreground">
                <a href={CONTACT.phoneHref} className="underline-offset-4 hover:underline">
                  {CONTACT.phone}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </Container>
    </section>
  );
}
