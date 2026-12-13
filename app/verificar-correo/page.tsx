import type { Metadata } from 'next';
import { preload } from 'react-dom';
import VerificarCorreoClient from './client';

export const metadata: Metadata = {
  title: 'Vitalia | Verifica tu correo',
  description: 'Verifica tu correo electrónico para activar tu cuenta y acceder a tu espacio en Vitalia.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://vitalia-selfcare.vercel.app/verificar-correo' },
};

export default function VerificarCorreoPage() {
  preload('/assets/images/hero/baked/land_v1.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/land_v2.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/bell-flower_v1.34fd53ab.webp', { as: 'image', type: 'image/webp' });
  preload('/assets/images/hero/baked/asset9.0a32523f.webp', { as: 'image', type: 'image/webp' });

  return <VerificarCorreoClient />;
}
