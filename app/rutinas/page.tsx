import type { Metadata } from 'next';
import RutinasClient from './client';
import rutinaData from '@/public/data/rutina.json';
import { stripHtml } from '@/lib/content-helpers';

export const metadata: Metadata = {
  title: 'Vitalia | Rutinas de Ejercicio',
  description: 'Descubre rutinas de ejercicio adaptadas a tu nivel y necesidades, desde fuerza en casa hasta movilidad suave.',
};

export default function RutinasPage() {
  const rutinas = rutinaData.rutinas.map((r) => ({
    slug: r.slug,
    title: r.title,
    level: r.level,
    duration: r.duration,
    introduction: stripHtml(r.introduction),
    image: r.image,
  }));

  return <RutinasClient rutinas={rutinas} />;
}
