"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@animateicons/react/lucide/arrow-right-icon";
import { CheckIcon } from "@animateicons/react/lucide/check-icon";
import VitaliaShader, {
  type VitaliaShaderPaletteId,
  type VitaliaShaderVariant,
} from "./VitaliaShader";

type PlanVisual = {
  variant: VitaliaShaderVariant;
  palette?: VitaliaShaderPaletteId;
  speed: number;
  intensity: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  colorShift: number;
  shape?: number;
  spread?: number;
  waveAmp?: number;
  thickness?: number;
  depth?: number;
  grain?: number;
};

type PricingPlan = {
  id: string;
  name: string;
  price: string;
  priceIsWord?: boolean;
  period?: string;
  description: string;
  features: string[];
  buttonText: string;
  href: string;
  tone: "neutral" | "soft" | "primary";
};

const pricingData: PricingPlan[] = [
  {
    id: "esencial",
    name: "Esencial",
    price: "Gratis",
    priceIsWord: true,
    description:
      "Da tus primeros pasos hacia una vida más saludable, con un plan personalizado para comenzar.",
    features: [
      "Plan de bienestar personalizado",
      "Selección de rutinas, planes de alimentación y meditaciones",
      "Viti, tu guía virtual, para consultas puntuales",
      "Seguimiento de hábitos y constancia",
    ],
    buttonText: "Comenzar gratis",
    href: "/crear-cuenta",
    tone: "neutral",
  },
  {
    id: "equilibrio",
    name: "Equilibrio",
    price: "$19",
    period: "/mes",
    description:
      "Mayor personalización y acompañamiento para convertir tus avances en cambios duraderos.",
    features: [
      "Todo lo incluido en plan Esencial",
      "Acompañamiento ampliado con Viti.",
      "Recomendaciones adaptadas a tu energía y estado de ánimo.",
      "Historial detallado de tus hábitos y progreso.",
    ],
    buttonText: "Elegir Equilibrio",
    href: "/crear-cuenta",
    tone: "soft",
  },
  {
    id: "integral",
    name: "Integral",
    price: "$29",
    period: "/mes",
    description:
      "La experiencia de bienestar más completa, con acceso ilimitado a todos los recursos.",
    features: [
      "Todo lo incluido en plan Equilibrio.",
      "Acceso completo a la biblioteca de rutinas, alimentación y meditaciones",
      "Acompañamiento personalizado ilimitado con Viti",
      "Análisis completo de hábitos, constancia y evolución.",
    ],
    buttonText: "Elegir Integral",
    href: "/crear-cuenta",
    tone: "primary",
  },
];

const planVisuals: Record<"neutral" | "soft" | "primary", PlanVisual> = {
  neutral: {
    variant: "flowing-folds",
    palette: "monochrome-coral",
    speed: 1.5,
    intensity: 1.45,
    zoom: 1.25,
    offsetX: 0.0,
    offsetY: 0.0,
    colorShift: 0.1,
    shape: 0.55,
    spread: 0.55,
    waveAmp: 0.5,
    thickness: 1.05,
    depth: 1.1,
    grain: 0.9,
  },
  soft: {
    variant: "organic-bloom",
    palette: "glacial-duo",
    speed: 1.5,
    intensity: 1.35,
    zoom: 1.3,
    offsetX: 0.0,
    offsetY: 0.0,
    colorShift: -0.1,
    shape: 0.55,
    spread: 0.5,
    waveAmp: 0.45,
    grain: 0.9,
  },
  primary: {
    variant: "living-waves",
    palette: "monochrome-violet",
    speed: 1.5,
    intensity: 1.55,
    zoom: 1.2,
    offsetX: 0.0,
    offsetY: 0.0,
    colorShift: 0.2,
    shape: 0.55,
    spread: 0.5,
    waveAmp: 0,
    grain: 0.9,
  },
};

function PlanVisual({ plan }: { plan: PricingPlan }) {
  const visual = planVisuals[plan.tone];
  return (
    <div
      className={`pricing-card-visual pricing-card-visual--${plan.tone}`}
      aria-hidden="true"
    >
      <VitaliaShader
        variant={visual.variant}
        palette={visual.palette}
        speed={visual.speed}
        intensity={visual.intensity}
        zoom={visual.zoom}
        offsetX={visual.offsetX}
        offsetY={visual.offsetY}
        colorShift={visual.colorShift}
        shape={visual.shape}
        spread={visual.spread}
        waveAmp={visual.waveAmp}
        thickness={visual.thickness}
        depth={visual.depth}
        grain={visual.grain}
        priority={plan.tone === "primary" ? "content" : "ambient"}
        budgetGroup="pricing"
      />
    </div>
  );
}

function PricingCard({ plan }: { plan: PricingPlan }) {
  return (
    <article
      className={`pricing-card pricing-card--${plan.tone}`}
      aria-labelledby={`pricing-${plan.id}`}
    >
      <PlanVisual plan={plan} />
      <header className="pricing-card-head">
        <div>
          <h3 id={`pricing-${plan.id}`} className="pricing-card-name">
            {plan.name}
          </h3>
        </div>
        {plan.tone === "primary" ? (
          <span className="pricing-card-tag">el más completo</span>
        ) : null}
      </header>

      <div className="pricing-card-price">
        <span
          className={`pricing-card-amount${plan.priceIsWord ? " pricing-card-amount--word" : ""}`}
        >
          {plan.price}
        </span>
        {plan.period ? (
          <span className="pricing-card-period" aria-label="por mes">
            {plan.period}
          </span>
        ) : null}
      </div>

      <p className="pricing-card-desc">{plan.description}</p>

      <Link
        href={plan.href}
        className={`pricing-card-cta pricing-card-cta--${plan.tone}`}
      >
        <span>{plan.buttonText}</span>
        <ArrowRightIcon size={16} aria-hidden />
      </Link>

      <ul className="pricing-card-features">
        {plan.features.map((feature) => (
          <li key={feature} className="pricing-card-feature">
            <CheckIcon className="pricing-card-check" size={15} aria-hidden />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function PricingList() {
  return (
    <div className="container">
      <div className="pricing-grid">
        {pricingData.map((plan) => (
          <PricingCard key={plan.id} plan={plan} />
        ))}
      </div>
    </div>
  );
}
