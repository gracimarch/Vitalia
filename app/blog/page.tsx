import type { Metadata } from 'next';
import { Suspense } from 'react';
import BlogClient from './client';
import lecturas from '@/public/data/lecturas.json';
import { stripHtml } from '@/lib/content-helpers';

export const metadata: Metadata = {
  title: 'Vitalia | Blog de Bienestar y Salud',
  description:
    'Artículos sobre bienestar integral, salud mental, hábitos saludables, productividad y autocuidado. Descubre recursos de Vitalia para cuidar tu día a día.',
  keywords:
    'bienestar, salud mental, hábitos saludables, autocuidado, productividad, meditación, nutrición, vitalia',
  openGraph: {
    title: 'Blog Vitalia — Bienestar y Salud',
    description: 'Artículos y guías sobre bienestar integral, salud mental y hábitos saludables.',
    url: 'https://vitalia-selfcare.vercel.app/blog',
    type: 'website',
  },
  alternates: { canonical: 'https://vitalia-selfcare.vercel.app/blog' },
};

export default function BlogPage() {
  const articles = lecturas.lecturas.map((a) => ({
    slug: a.slug,
    title: a.title,
    category: a.category,
    readingTime: a.readingTime,
    description: a.description,
    image: a.image,
    introduction: stripHtml(a.introduction, 260),
  }));

  return (
    <Suspense fallback={null}>
      <BlogClient articles={articles} />
    </Suspense>
  );
}
