import React from "react";
import { preload } from "react-dom";
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import HeroCtaLink from "@/components/ui/HeroCtaLink";
import HeroSecondaryCta from "@/components/ui/HeroSecondaryCta";
import RotatingText from "@/components/ui/RotatingText";
import HeroBotanicalLandscape from "@/components/ui/HeroBotanicalLandscape";
import "./landing.css";

const MagicBento = dynamic(() => import("@/components/ui/MagicBento"));
const FaqList = dynamic(() => import("@/components/ui/FaqList"));
const PricingList = dynamic(() => import("@/components/ui/PricingList"));

export const metadata: Metadata = {
  alternates: {
    canonical: "https://vitalia-selfcare.vercel.app/",
  },
};

export default function Home() {
  preload("/assets/images/hero/baked/land_v1.webp", {
    as: "image",
    type: "image/webp",
  });
  preload("/assets/images/hero/baked/land_v2.webp", {
    as: "image",
    type: "image/webp",
  });
  preload("/assets/images/hero/baked/bell-flower_v1.34fd53ab.webp", {
    as: "image",
    type: "image/webp",
  });
  preload("/assets/images/hero/baked/tulip_v1.aaf538f9.webp", {
    as: "image",
    type: "image/webp",
  });
  preload("/assets/images/hero/baked/asset9.0a32523f.webp", {
    as: "image",
    type: "image/webp",
  });

  return (
    <div className="page-landing">
      {/* Hero section */}
      <div className="landing-hero-shell">
        <div className="welcome hero-composition">
          {/* Interactive Botanical Landscape Background */}
          <HeroBotanicalLandscape />

          <div className="hero-content">
            <div className="text-main">
              <h1>
                Vitalia, el cambio que <br /> <RotatingText /> en tu vida
              </h1>
              <h4>
                Planes de bienestar que evolucionan contigo hacia una vida
                saludable.
              </h4>
              <div className="hero-cta-group">
                <HeroCtaLink />
                <HeroSecondaryCta />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Magic Bento Section */}
      <div id="magic-bento-root">
        <div className="container landing-bento-inner">
          <div className="reading-section landing-bento-header">
            <p className="reading-subtext">¿Qué ofrece Vitalia?</p>
            <div>
              <h2 className="reading-heading wobble gradient-txt-vitalia">
                Todo lo que te acompaña
              </h2>
            </div>
          </div>
          <MagicBento />
        </div>
      </div>

      {/* FAQs */}
      <section id="preguntas-frecuentes" className="reading">
        <div className="container landing-faq-container">
          <div className="landing-faq-grid">
            {/* Left Column: Title & Subtitle */}
            <div>
              <div
                className="reading-section"
                style={{ textAlign: "left", padding: 0 }}
              >
                <p className="reading-subtext">Preguntas frecuentes</p>
                <div>
                  <h2 className="reading-heading wobble gradient-txt-vitalia">
                    ¿Tienes dudas? Aquí te las resolvemos
                  </h2>
                </div>
              </div>
            </div>

            {/* Right Column: Questions */}
            <div>
              <FaqList />
            </div>
          </div>
        </div>
      </section>

      {/* Premium */}
      <section className="reading" id="premium">
        <div className="container">
          <div
            className="reading-section"
            style={{ textAlign: "center", margin: "0 auto" }}
          >
            <p className="reading-subtext">Planes de suscripción</p>
            <div>
              <h2 className="reading-heading wobble gradient-txt-vitalia">
                Elige cómo quieres avanzar
              </h2>
            </div>
          </div>
        </div>
      </section>

      <section className="pricing-section">
        <PricingList />
      </section>
    </div>
  );
}
