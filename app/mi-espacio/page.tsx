import type { Metadata } from 'next';
import { Suspense } from 'react';
import MiEspacioClient from './client';
import rutinaData from '@/public/data/rutina.json';
import dietasData from '@/public/data/dietas.json';
import meditacionData from '@/public/data/meditaciones.json';
import lecturasData from '@/public/data/lecturas.json';

export const metadata: Metadata = {
  title: 'Vitalia | Mi Espacio',
  description: 'Tu espacio personal de bienestar. Accede a tus rutinas, meditaciones, recetas y lecturas personalizadas.',
  robots: { index: false, follow: false },
};

export default function MiEspacioPage() {
  return (
    <Suspense fallback={null}>
      <MiEspacioClient
        rutinas={rutinaData.rutinas}
        dietas={dietasData.dietas}
        meditaciones={meditacionData.meditaciones}
        lecturas={lecturasData.lecturas}
      />
    </Suspense>
  );
}
