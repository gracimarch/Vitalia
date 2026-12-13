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
  return (
    <Suspense fallback={null}>
      <MiEspacioClient
        rutinas={rutinaData.rutinas as RutinaItem[]}
        dietas={dietasData.dietas as DietaItem[]}
        meditaciones={meditacionData.meditaciones as MeditacionItem[]}
        lecturas={lecturasData.lecturas as LecturaItem[]}
        recetas={recetasData.meals as { id: string; name?: string; title?: string; time?: string }[]}
      />
    </Suspense>
  );
}
