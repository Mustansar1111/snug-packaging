import type { Metadata } from "next";
import { og } from "@/lib/site";
import { MockupHero } from "@/components/MockupHero";
import { MockupStudio } from "@/components/MockupStudio";
import { MockupBand, Process, QuoteSection } from "@/components/sections";

export const metadata: Metadata = {
  title: "Free 3D Packaging Mockup Tool",
  description:
    "Design your custom box in 3D: pick a mailer, tuck end, rigid or shipping box, add your size, colour and logo, and turn it around in your browser. Free, no account needed.",
  alternates: { canonical: "/free-mockup" },
  openGraph: og("/free-mockup"),
};

export default function FreeMockupPage() {
  return (
    <>
      <MockupHero />
      <MockupStudio />
      <MockupBand />
      <Process />
      <QuoteSection title="Ready for a price too?" />
    </>
  );
}
