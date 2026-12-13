import type { Metadata } from 'next';
import { preload } from 'react-dom';
import CompletarPerfilClient from './client';

export const metadata: Metadata = {
  title: 'Vitalia | Completa tu perfil',
  description: 'Responde unas preguntas breves para personalizar tus rutinas, meditaciones y alimentación en Vitalia.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://vitalia-selfcare.vercel.app/completar-perfil' },
};

export default function CompletarPerfilPage() {
  preload('/assets/images/hero/baked/land_v1.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/land_v2.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/bell-flower_v1.34fd53ab.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/asset9.0a32523f.webp', { as: 'image', type: 'image/webp' });

  return <CompletarPerfilClient />;
}
