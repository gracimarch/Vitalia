import React from "react";
import { preload } from "react-dom";
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import HeroCtaLink from "@/components/ui/HeroCtaLink";
import HeroSecondaryCta from "@/components/ui/HeroSecondaryCta";
import HeroScrollFrame from "@/components/ui/HeroScrollFrame";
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
  preload("/assets/images/hero/baked/bell-flower_v1.webp", {
    as: "image",
    type: "image/webp",
  });
  preload("/assets/images/hero/baked/tulip_v1.webp", {
    as: "image",
    type: "image/webp",
  });
  preload("/assets/images/hero/baked/asset9.webp", {
    as: "image",
    type: "image/webp",
  });

  return (
    <div className="page-landing">
      {/* Hero section */}
      <HeroScrollFrame>
        <div className="welcome hero-composition">
          {/* Interactive Botanical Landscape Background */}
          <HeroBotanicalLandscape />

          <div className="hero-content">
            <div className="text-main">
              <h1>
                Vitalia, el cambio que <br /> <RotatingText />{" "}
                <br className="hero-mobile-break" />
                en tu vida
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
      </HeroScrollFrame>

      {/* Magic Bento Section */}
      <section id="magic-bento-root" className="landing-section">
        <div className="container landing-bento-inner">
          <div className="landing-section-head landing-section-head--center">
            <h2 className="landing-section-title">Todo lo que te acompaña</h2>
            <p className="landing-section-lead">
              Herramientas, contenidos y guía para cuidar de ti con calma, a tu
              propio ritmo.
            </p>
          </div>
          <MagicBento />
        </div>
      </section>

      {/* FAQs */}
      <section
        id="preguntas-frecuentes"
        className="landing-section landing-section--faq"
      >
        <div className="container landing-faq-container">
          <div className="landing-faq-grid">
            <div className="landing-section-head landing-section-head--left">
              <h2 className="landing-section-title">
                ¿Tienes dudas? Aquí te las resolvemos
              </h2>
              <p className="landing-section-lead">
                Respondemos las preguntas más frecuentes.
              </p>
            </div>

            <div className="landing-faq-list-wrap">
              <FaqList />
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="landing-pricing" id="premium">
        <div className="container">
          <div className="landing-section-head landing-section-head--center landing-pricing-head">
            <h2 className="landing-section-title">Tu bienestar, a tu manera</h2>
            <p className="landing-section-lead">
              Empieza gratis, avanza a tu ritmo y cambia cuando lo necesites.
            </p>
          </div>
        </div>
        <PricingList />
      </section>
    </div>
  );
}
