import type { Metadata } from "next";
import { og } from "@/lib/site";
import { PageHero } from "@/components/PageHero";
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
      <PageHero
        crumb="Free 3D mockup"
        title="Free 3D mockup of your custom box."
        lede="Pick a box style, add your size, colour and logo, and see it in 3D right here. Turn it around, open it, download a picture, then send it to us for a free quote."
      />
      <MockupStudio />
      <MockupBand />
      <Process />
      <QuoteSection title="Ready for a price too?" />
    </>
  );
}
