"use client";

import AuthGuard from "@/components/auth/AuthGuard";
import {
  ContentCard,
  ContentEmptyState,
  ContentHubShell,
} from "@/components/ui/ContentHub";
import { stripHtml } from "@/lib/content-helpers";
import { AnnoyedIcon } from "@animateicons/react/lucide/annoyed-icon";
import { ClockIcon } from "@animateicons/react/lucide/clock-icon";

interface Dieta {
  slug: string;
  title: string;
  type: string;
  duration: string;
  introduction: string;
  image: string;
}

interface Props {
  dietas: Dieta[];
}

const NUTRITION_ACCENT = "#B84C32"; // --accent-nutrition (deep, AA on white)
const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=600&auto=format&fit=crop";

function formatDietType(type: string): string {
  const raw = type.includes(":")
    ? type.split(":").slice(1).join(":").trim()
    : type.trim();
  if (!raw) return "Nutrición";
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export default function DietasClient({ dietas }: Props) {
  return (
    <AuthGuard>
      <ContentHubShell
        library
        title="Planes de Nutrición"
        subtitle="Cuida tu alimentación con calma y equilibrio. Explora el plan que mejor se adapte a tus gustos y necesidades."
        sectionLabel="Planes de nutrición"
        toolbar={
          dietas.length > 0 ? (
            <p className="hub-count" style={{ paddingLeft: 24, marginLeft: 8 }}>
              <strong>{dietas.length}</strong>{" "}
              {dietas.length === 1 ? " plan disponible" : " planes disponibles"}
            </p>
          ) : undefined
        }
      >
        {dietas.length > 0 ? (
          <div
            className="hub-grid hub-grid--photo"
            role="feed"
            aria-busy="false"
          >
            {dietas.map((dieta, i) => (
              <ContentCard
                key={dieta.slug}
                index={i}
                title={dieta.title}
                excerpt={`${stripHtml(dieta.introduction)}…`}
                accentColor={NUTRITION_ACCENT}
                image={dieta.image}
                fallbackImage={FALLBACK_IMG}
                badge={formatDietType(dieta.type)}
                meta={dieta.duration}
                metaIcon={<ClockIcon size={14} aria-hidden />}
                href={`/dietas/${dieta.slug}`}
                ctaLabel="Ver plan"
                linkAriaLabel={`Ver plan: ${dieta.title}`}
              />
            ))}
          </div>
        ) : (
          <ContentEmptyState
            icon={<AnnoyedIcon size={48} aria-hidden />}
            title="Aún no hay planes disponibles"
            description="Estamos preparando nuevas opciones para ti. Vuelve pronto."
          />
        )}
      </ContentHubShell>
    </AuthGuard>
  );
}
