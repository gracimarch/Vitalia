import type { Metadata } from 'next';
import { preload } from 'react-dom';
import CrearCuentaClient from './client';

export const metadata: Metadata = {
  title: 'Vitalia | Crear cuenta',
  description: 'Crea tu cuenta en Vitalia y recibe un plan de bienestar personalizado. Responde unas preguntas breves y accede a rutinas, meditaciones y nutrición adaptadas a ti.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://vitalia-selfcare.vercel.app/crear-cuenta' },
  openGraph: {
    title: 'Crear cuenta en Vitalia | Plan de Bienestar Personalizado',
    description: 'Crea tu cuenta en Vitalia y recibe un plan de bienestar personalizado.',
    url: 'https://vitalia-selfcare.vercel.app/crear-cuenta',
  },
};

export default function CrearCuentaPage() {
  preload('/assets/images/hero/baked/land_v1.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/land_v2.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/bell-flower_v1.34fd53ab.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/asset9.0a32523f.webp', { as: 'image', type: 'image/webp' });

  return <CrearCuentaClient />;
}
