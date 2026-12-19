import type { Metadata } from 'next';
import { Suspense } from 'react';
import MiEspacioClient from './client';
import type {
  DietaItem,
  LecturaItem,
  MeditacionItem,
  RutinaItem,
} from '@/components/mi-espacio/types';
import rutinaData from '@/public/data/rutina.json';
import dietasData from '@/public/data/dietas.json';
import meditacionData from '@/public/data/meditaciones.json';
import lecturasData from '@/public/data/lecturas.json';
import recetasData from '@/public/data/recetas.json';

export const metadata: Metadata = {
  title: 'Vitalia | Mi Espacio',
  description: 'Tu espacio personal de bienestar. Accede a tus rutinas, meditaciones, recetas y lecturas personalizadas.',
  robots: { index: false, follow: false },
};

export default function MiEspacioPage() {
  const rutinas: RutinaItem[] = rutinaData.rutinas.map((r) => ({
    slug: r.slug,
    title: r.title,
    level: r.level,
    duration: r.duration,
  }));

  const dietas: DietaItem[] = (dietasData.dietas as DietaItem[]).map((d) => ({
    slug: d.slug,
    title: d.title,
    type: d.type,
    duration: d.duration,
    schedule: d.schedule?.map((day) => ({
      name: day.name,
      meals: day.meals?.map((meal) => ({
        type: meal.type,
        name: meal.name,
        recipeIds: meal.recipeIds,
      })),
    })),
    recipes: d.recipes?.map((rec) => ({
      id: rec.id,
      name: rec.name,
      title: rec.title,
      time: rec.time,
    })),
  }));

  const meditaciones: MeditacionItem[] = meditacionData.meditaciones.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description,
    duration: m.duration,
    src: m.src,
    color: m.color,
  }));

  const lecturas: LecturaItem[] = lecturasData.lecturas.map((l) => ({
    slug: l.slug,
    title: l.title,
    category: l.category,
    readingTime: l.readingTime,
  }));

  const recetas = (
    recetasData.meals as { id: string; name?: string; title?: string; time?: string }[]
  ).map((m) => ({
    id: m.id,
    name: m.name,
    title: m.title,
    time: m.time,
  }));

  return (
    <Suspense fallback={null}>
      <MiEspacioClient
        rutinas={rutinas}
        dietas={dietas}
        meditaciones={meditaciones}
        lecturas={lecturas}
        recetas={recetas}
      />
    </Suspense>
  );
}
