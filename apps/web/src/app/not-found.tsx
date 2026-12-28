import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Logo } from "@/components/shared/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center py-16">
      <Container size="narrow">
        <Logo />
        <p className="eyebrow mt-16">
          Error 404
        </p>
        <h1 className="section-title mt-3">
          This page isn&rsquo;t on the map
        </h1>
        <p className="mt-4 max-w-md text-base text-muted-foreground">
          The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.
        </p>
        <Link href="/" className="btn-gold mt-8">
          <ArrowLeft size={17} aria-hidden="true" /> Back to Femxo
        </Link>
      </Container>
    </main>
  );
}
