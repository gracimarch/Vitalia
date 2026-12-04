'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useAuth, isLocalDev } from '@/lib/auth-context';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { user } = useAuth();

  /** Si no está logueado y no está en modo dev local, abre el modal en vez de navegar */
  const handleEspacioClick = (e: React.MouseEvent) => {
    if (!user && !isLocalDev()) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('vitalia:open-interstitial'));
    }
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="row">
          <div className="col-12 col-lg-4 col-md-6 mb-3 footer-brand">
            <Link href="/" className="d-flex align-items-center mb-3 link-body-emphasis text-decoration-none">
              <Image src="/assets/images/ui/vitalia-logo.svg" alt="Logo de Vitalia" className="footer-logo" width={160} height={37} />
            </Link>
            <div className="footer-socials">
              <a href="https://www.facebook.com/profile.php?id=61565298270139" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Facebook de Vitalia">
                <svg width="15" height="15" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
                  <path d="M512 256C512 114.6 397.4 0 256 0S0 114.6 0 256C0 376 82.7 476.8 194.2 504.5V334.2H141.4V256h52.8V222.3c0-87.1 39.4-127.5 125-127.5c16.2 0 44.2 3.2 55.7 6.4V172c-6-.6-16.5-1-29.6-1c-42 0-58.2 15.9-58.2 57.2V256h83.6l-14.4 78.2H287V510.1C413.8 494.8 512 386.9 512 256h0z" />
                </svg>
              </a>
              <a href="https://www.instagram.com/vitalia.web" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Instagram de Vitalia">
                <svg width="15" height="15" viewBox="0 0 448 512" fill="currentColor" aria-hidden="true">
                  <path d="M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z" />
                </svg>
              </a>
              <a href="mailto:vitalia.selfcare@gmail.com?subject=Consulta%20-%20Vitalia&body=Me%20comunicaba%20porque..." target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="E-mail de Vitalia">
                <svg width="15" height="15" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
                  <path d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48L48 64zM0 176L0 384c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-208L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z" />
                </svg>
              </a>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', marginTop: '1rem' }}>
              Transformando tu bienestar diario con pequeños cambios significativos.
            </p>
          </div>

          {/* Spacer col */}
          <div className="col-lg-1 d-none d-lg-block"></div>

          {/* Vitalia */}
          <div className="col-6 col-lg-2 col-md-6 mb-3 div-space">
            <h3 className="footer-heading">Vitalia</h3>
            <ul className="footer-nav-list">
              <li className="footer-nav-item"><Link href="/#que-es-vitalia" className="footer-nav-link">¿Qué es Vitalia?</Link></li>
              <li className="footer-nav-item"><Link href="/#preguntas-frecuentes" className="footer-nav-link">FAQ</Link></li>
              <li className="footer-nav-item"><Link href="/#premium" className="footer-nav-link">Planes Premium</Link></li>
            </ul>
          </div>

          {/* Blog */}
          <div className="col-6 col-lg-2 col-md-6 mb-3">
            <h3 className="footer-heading">Blog</h3>
            <ul className="footer-nav-list">
              <li className="footer-nav-item"><Link href="/blog?categoria=Productividad" className="footer-nav-link">Productividad</Link></li>
              <li className="footer-nav-item"><Link href="/blog?categoria=Actividad%20f%C3%ADsica%20y%20movilidad" className="footer-nav-link">Actividad física</Link></li>
              <li className="footer-nav-item"><Link href="/blog?categoria=H%C3%A1bitos%20alimenticios" className="footer-nav-link">Hábitos alimenticios</Link></li>
              <li className="footer-nav-item"><Link href="/blog?categoria=Salud%20mental%20y%20bienestar" className="footer-nav-link">Salud mental</Link></li>
            </ul>
          </div>

          {/* Mi espacio */}
          <div className="col-6 col-lg-2 col-md-6 mb-3">
            <h3 className="footer-heading">Mi espacio</h3>
            <ul className="footer-nav-list">
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=lecturas" className="footer-nav-link" onClick={handleEspacioClick}>Artículos</Link></li>
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=ejercicios" className="footer-nav-link" onClick={handleEspacioClick}>Rutinas</Link></li>
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=meditaciones" className="footer-nav-link" onClick={handleEspacioClick}>Meditaciones</Link></li>
              <li className="footer-nav-item"><Link href="/mi-espacio?tab=alimentaciones" className="footer-nav-link" onClick={handleEspacioClick}>Planes</Link></li>
            </ul>
          </div>

          <div className="col-12 mt-4">
            <div className="footer-bottom">
              <p className="mb-0">&copy; <span suppressHydrationWarning>{currentYear}</span> Vitalia. Todos los derechos reservados.</p>
              <div className="footer-legal-links">
                <Link href="/privacidad" className="footer-legal-link">Privacidad</Link>
                <Link href="/terminos" className="footer-legal-link">Términos</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
