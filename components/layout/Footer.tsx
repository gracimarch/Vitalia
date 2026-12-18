'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useIconHover } from '@animateicons/react';
import { FacebookIcon } from '@animateicons/react/lucide/facebook-icon';
import { InstagramIcon } from '@animateicons/react/lucide/instagram-icon';
import { MailIcon } from '@animateicons/react/lucide/mail-icon';
import { useAuth, isLocalDev } from '@/lib/auth-context';
import { openCookieSettings } from '@/lib/consent';
import { VitaliaShader } from '@/components/ui/VitaliaShader';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const router = useRouter();
  const { user, emailVerified, hasProfile } = useAuth();
  const fbHover = useIconHover();
  const igHover = useIconHover();
  const mailHover = useIconHover();

  /** Si no está logueado y no está en modo dev local, abre el modal en vez de navegar */
  const handleEspacioClick = (e: React.MouseEvent) => {
    if (!user && !isLocalDev()) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('vitalia:open-interstitial'));
      return;
    }
    if (user && !emailVerified) {
      e.preventDefault();
      router.push('/verificar-correo?redirect=%2Fmi-espacio');
      return;
    }
    if (user && emailVerified && hasProfile === false) {
      e.preventDefault();
      router.push('/completar-perfil?redirect=%2Fmi-espacio');
    }
  };

  return (
    <footer className="footer">
      <div className="footer-shader" aria-hidden="true">
        <VitaliaShader
          variant="organic-bloom"
          palette="monochrome-violet"
          speed={0}
          intensity={0.7}
          grain={0.2}
          zoom={1.15}
          priority="ambient"
          budgetGroup="footer"
        />
      </div>
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="footer-brand-link">
              <Image src="/assets/images/ui/vitalia-logo.svg" alt="Logo de Vitalia" className="footer-logo" width={160} height={37} />
            </Link>
            <div className="footer-socials">
              <a href="https://www.facebook.com/profile.php?id=61565298270139" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Facebook de Vitalia" {...fbHover.triggerProps}>
                <FacebookIcon ref={fbHover.ref} size={15} aria-hidden />
              </a>
              <a href="https://www.instagram.com/vitalia.web" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Instagram de Vitalia" {...igHover.triggerProps}>
                <InstagramIcon ref={igHover.ref} size={15} aria-hidden />
              </a>
              <a href="mailto:vitalia.selfcare@gmail.com?subject=Consulta%20-%20Vitalia&body=Me%20comunicaba%20porque..." target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="E-mail de Vitalia" {...mailHover.triggerProps}>
                <MailIcon ref={mailHover.ref} size={15} aria-hidden />
              </a>
            </div>
            <p className="footer-tagline">
              Acompañando tu bienestar diario con pequeños pasos a tu ritmo.
            </p>
          </div>

          {/* Vitalia */}
          <div className="footer-col footer-col--first">
            <h3 className="footer-heading">Vitalia</h3>
            <ul className="footer-nav-list">
              <li className="footer-nav-item"><Link href="/#que-es-vitalia" className="footer-nav-link">¿Qué es Vitalia?</Link></li>
              <li className="footer-nav-item"><Link href="/#preguntas-frecuentes" className="footer-nav-link">FAQ</Link></li>
              <li className="footer-nav-item"><Link href="/#premium" className="footer-nav-link">Planes Premium</Link></li>
            </ul>
          </div>

          {/* Blog */}
          <div className="footer-col">
            <h3 className="footer-heading">Blog</h3>
            <ul className="footer-nav-list">
              <li className="footer-nav-item"><Link href="/blog?categoria=Productividad" className="footer-nav-link">Productividad</Link></li>
              <li className="footer-nav-item"><Link href="/blog?categoria=Actividad%20f%C3%ADsica%20y%20movilidad" className="footer-nav-link">Actividad física</Link></li>
              <li className="footer-nav-item"><Link href="/blog?categoria=H%C3%A1bitos%20alimenticios" className="footer-nav-link">Hábitos alimenticios</Link></li>
              <li className="footer-nav-item"><Link href="/blog?categoria=Salud%20mental%20y%20bienestar" className="footer-nav-link">Salud mental</Link></li>
            </ul>
          </div>

          {/* Mi espacio */}
          <div className="footer-col">
            <h3 className="footer-heading">Mi espacio</h3>
            <ul className="footer-nav-list">
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=lecturas" className="footer-nav-link" onClick={handleEspacioClick}>Artículos</Link></li>
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=ejercicios" className="footer-nav-link" onClick={handleEspacioClick}>Rutinas</Link></li>
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=meditaciones" className="footer-nav-link" onClick={handleEspacioClick}>Meditaciones</Link></li>
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=alimentaciones" className="footer-nav-link" onClick={handleEspacioClick}>Planes</Link></li>
            </ul>
          </div>

          <div className="footer-bottom-wrap">
            <div className="footer-bottom">
              <p>&copy; <span suppressHydrationWarning>{currentYear}</span> Vitalia. Todos los derechos reservados.</p>
              <div className="footer-legal-links">
                <Link href="/privacidad" className="footer-legal-link">Privacidad</Link>
                <Link href="/terminos" className="footer-legal-link">Términos</Link>
                <button
                  type="button"
                  className="footer-legal-link footer-legal-btn"
                  onClick={openCookieSettings}
                >
                  Gestionar cookies
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
