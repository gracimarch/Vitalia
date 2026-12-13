import type { Metadata } from 'next';
import { preload } from 'react-dom';
import IniciarSesionClient from './client';

export const metadata: Metadata = {
  title: 'Vitalia | Iniciar sesión',
  description: 'Inicia sesión en Vitalia y retoma tu plan de bienestar personalizado a tu ritmo.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://vitalia-selfcare.vercel.app/iniciar-sesion' },
};

export default function IniciarSesionPage() {
  preload('/assets/images/hero/baked/land_v1.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/land_v2.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/bell-flower_v1.34fd53ab.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/asset9.0a32523f.webp', { as: 'image', type: 'image/webp' });

  return <IniciarSesionClient />;
}
