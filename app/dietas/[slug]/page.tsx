import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import AuthGuard from '@/components/auth/AuthGuard';
import dietasData from '@/public/data/dietas.json';
import recetasData from '@/public/data/recetas.json';
import './dieta.css';
import DietaViewer from './DietaViewer';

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

  const usedRecipeIds = new Set<string>();
  dieta.schedule?.forEach((stage) => {
    stage.meals?.forEach((meal) => {
      meal.recipeIds?.forEach((id) => usedRecipeIds.add(id));
    });
  });
  const scopedRecipes = recetasData.meals.filter((m) => usedRecipeIds.has(m.id));

  return (
    <AuthGuard>
      <div className="diet-page">
        <DietaViewer dieta={dieta} globalRecipes={scopedRecipes} />
      </div>
    </AuthGuard>
  );
}
