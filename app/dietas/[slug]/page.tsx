import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ClockIcon,
  ListIcon,
  ArrowLeftIcon,
} from '@animateicons/react/lucide';
import dietasData from '@/public/data/dietas.json';
import recetasData from '@/public/data/recetas.json';
import './dieta.css';
import DietaViewer from './DietaViewer';
import AuthWrapper from './AuthWrapper';

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return dietasData.dietas.map((d) => ({
    slug: d.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const dieta = dietasData.dietas.find((d) => d.slug === resolvedParams.slug);
  if (!dieta) return { title: 'Dieta no encontrada' };

  return {
    title: `${dieta.title} | Vitalia`,
    description: dieta.type,
  };
}

export default async function DietaPage({ params }: Props) {
  const resolvedParams = await params;
  const dieta = dietasData.dietas.find((d) => d.slug === resolvedParams.slug);

  if (!dieta) {
    notFound();
  }

  const imgUrl =
    dieta.image.startsWith('http') || dieta.image.startsWith('/')
      ? dieta.image
      : `/${dieta.image.replace(/^\.\.\//, '')}`;

  const scheduleCount = dieta.schedule?.length || 0;
  const isSinglePlanDiario =
    scheduleCount === 1 && dieta.schedule[0]?.name?.toLowerCase() === 'plan diario';
  const stageCountLabel = isSinglePlanDiario
    ? `${dieta.schedule[0]?.meals?.length || 0} comidas`
    : scheduleCount > 1 && ['lunes', 'sábado', 'sabado'].includes(dieta.schedule[0]?.name?.toLowerCase())
      ? `${scheduleCount} días`
      : `${scheduleCount} comidas`;

  return (
    <AuthWrapper>
      <div className="diet-page">
        <section className="diet-hero">
          <img className="diet-hero__img" src={imgUrl} alt={dieta.title} />
          <div className="diet-hero__overlay" />

          <Link href="/dietas" className="diet-back-btn" aria-label="Volver a Dietas">
            <ArrowLeftIcon size={20} aria-hidden />
          </Link>

          <div className="diet-hero__content">
            {dieta.type && <p className="diet-hero__type">{dieta.type}</p>}
            <h1 className="diet-hero__title">{dieta.title}</h1>
            <div className="diet-hero__badges">
              {dieta.duration && (
                <span className="diet-badge">
                  <ClockIcon size={15} aria-hidden />
                  <span>{dieta.duration}</span>
                </span>
              )}
              {scheduleCount > 0 && (
                <span className="diet-badge">
                  <ListIcon size={15} aria-hidden />
                  <span>{stageCountLabel}</span>
                </span>
              )}
            </div>
          </div>
        </section>

        <DietaViewer dieta={dieta} globalRecipes={recetasData.meals} />
      </div>
    </AuthWrapper>
  );
}
