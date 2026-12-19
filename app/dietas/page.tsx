import type { Metadata } from 'next';
import DietasClient from './client';
import dietasData from '@/public/data/dietas.json';
import { stripHtml } from '@/lib/content-helpers';

export const metadata: Metadata = {
  title: 'Vitalia | Dietas y Nutrición',
  description: 'Planes nutricionales adaptados a tus objetivos: energía, reducción de estrés, opciones vegetarianas y más.',
};

export default function DietasPage() {
  const dietas = dietasData.dietas.map((d) => ({
    slug: d.slug,
    title: d.title,
    type: d.type,
    duration: d.duration,
    introduction: stripHtml(d.introduction),
    image: d.image,
  }));

  return <DietasClient dietas={dietas} />;
}
