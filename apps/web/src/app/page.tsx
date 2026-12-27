import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/features/landing/Hero";
import { WhyFemxo } from "@/features/landing/WhyFemxo";
import { Entrepreneurs } from "@/features/landing/Entrepreneurs";
import { Platform } from "@/features/landing/Platform";
import { FemxoTech } from "@/features/landing/FemxoTech";
import { TechVideos } from "@/features/landing/TechVideos";
import { Women } from "@/features/landing/Women";
import { Roadmap } from "@/features/landing/Roadmap";
import { Contact } from "@/features/landing/Contact";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <WhyFemxo />
        <Entrepreneurs />
        <Platform />
        <FemxoTech />
        <TechVideos />
        <Women />
        <Roadmap />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
