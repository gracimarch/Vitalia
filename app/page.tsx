import React from "react";
import { preload } from "react-dom";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import { UilArrowRight } from "@iconscout/react-unicons";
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
      <div className="container-fluid p-0">
        <div className="text-center bg-image welcome hero-composition">
          {/* Interactive Botanical Landscape Background */}
          <HeroBotanicalLandscape />

          <div className="hero-content d-flex justify-content-center align-items-center">
            <div className="text-white text-main px-3">
              <h1 className="mb-3">
                Vitalia, el cambio que <br /> <RotatingText /> en tu vida
              </h1>
              <h4 className="mb-3">
                Planes de bienestar que evolucionan contigo hacia una vida
                saludable.
              </h4>
              <Link href="/crear-cuenta" className="btn-hero">
                Crear mi plan gratis
                <UilArrowRight
                  size={20}
                  className="btn-hero-arrow"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Magic Bento Section */}
      <div id="magic-bento-root" className="mb-3">
        <div
          className="container py-5"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            className="reading-section text-center p-0 mb-5"
            style={{ textAlign: "center" }}
          >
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
        <div className="container pt-3 pb-4">
          <div className="row">
            {/* Left Column: Title & Subtitle */}
            <div className="col-lg-5 col-md-5 mb-4 mb-md-0">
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
            <div className="col-lg-7 col-md-7">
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
