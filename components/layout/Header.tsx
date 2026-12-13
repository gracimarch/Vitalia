'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth, isLocalDev } from '@/lib/auth-context';
import { FADE_EXIT, SPRING_MODAL, SPRING_POPOVER, SPRING_SHEET } from '@/lib/ease';
import VitaliaAvatar from '@/components/ui/VitaliaAvatar';
import { ToggleSelection } from '@/components/ui/ToggleSelection';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { useIconHover } from '@animateicons/react';
import {
  HouseIcon,
  PanelLeftIcon,
  LayoutGridIcon,
  LogOutIcon,
  XIcon,
  StarIcon,
  HeartIcon,
  UserIcon,
} from '@animateicons/react/lucide';

export default function Header() {
  const { user, emailVerified, hasProfile, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [interstitialOpen, setInterstitialOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const dropConfigHover = useIconHover();
  const dropPlanHover = useIconHover();
  const dropLogoutHover = useIconHover();
  const mobileCloseHover = useIconHover();
  const mobileHomeHover = useIconHover();
  const mobileBlogHover = useIconHover();
  const mobileEspacioHover = useIconHover();
  const mobileConfigHover = useIconHover();
  const mobilePlanHover = useIconHover();
  const mobileLogoutHover = useIconHover();
  const interstitialCloseHover = useIconHover();

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setDropdownOpen(false);
    setInterstitialOpen(false);
  }

  const handleLogout = useCallback(async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await logout();
    if (pathname !== '/iniciar-sesion') {
      router.replace('/iniciar-sesion');
    }
  }, [logout, pathname, router]);

  // Scroll handler
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Bloquear scroll cuando el panel móvil está abierto
  useEffect(() => {
    document.body.classList.toggle('no-scroll', mobileOpen || interstitialOpen);
    return () => document.body.classList.remove('no-scroll');
  }, [mobileOpen, interstitialOpen]);

  // Cerrar con Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setDropdownOpen(false);
        setInterstitialOpen(false);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // Abrir interstitial desde el Footer (custom event)
  useEffect(() => {
    const handler = () => setInterstitialOpen(true);
    window.addEventListener('vitalia:open-interstitial', handler);
    return () => window.removeEventListener('vitalia:open-interstitial', handler);
  }, []);

  const isLanding = pathname === '/';
  const shortName = user?.displayName
    ? user.displayName.split(' ')[0]
    : user?.email?.split('@')[0] ?? '';

  const isActive = useCallback(
    (href: string) => {
      if (!pathname) return false;
      if (href === '/') return pathname === '/';
      return pathname.startsWith(href);
    },
    [pathname]
  );

  const isAuthPage =
    pathname?.startsWith('/iniciar-sesion') ||
    pathname?.startsWith('/crear-cuenta') ||
    pathname?.startsWith('/verificar-correo') ||
    pathname?.startsWith('/completar-perfil');

  if (isAuthPage) return null;

  const handleEspacioClick = (e: React.MouseEvent) => {
    if (!user && !isLocalDev()) {
      e.preventDefault();
      setInterstitialOpen(true);
      setMobileOpen(false);
      return;
    }
    if (user && !emailVerified) {
      e.preventDefault();
      setMobileOpen(false);
      router.push('/verificar-correo?redirect=%2Fmi-espacio');
      return;
    }
    if (user && emailVerified && hasProfile === false) {
      e.preventDefault();
      setMobileOpen(false);
      router.push('/completar-perfil?redirect=%2Fmi-espacio');
    }
  };

  const headerClass = `header${isLanding && !scrolled ? ' header--transparent' : ''}`;


  return (
    <>
      <header className={headerClass} id="site-header">
        <a href="#main-content" className="skip-to-content">Saltar al contenido</a>

        <div className="header-inner">
          {/* Logo */}
          <Link className="navbar-brand" href="/" aria-label="Vitalia — Inicio">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/images/ui/vitalia-logo.svg" alt="Vitalia Logo" className="logo" width={130} height={30} />
          </Link>

          {/* Nav desktop */}
          <ToggleSelection
            className="header-nav"
            ariaLabel="Navegación principal"
            itemClassName="header-nav-link"
            activeClassName="active"
            items={[
              {
                id: 'inicio',
                label: 'Inicio',
                href: '/',
                active: isActive('/'),
                icon: (ref) => <HouseIcon ref={ref} size={18} aria-hidden />,
              },
              {
                id: 'blog',
                label: 'Blog',
                href: '/blog',
                active: isActive('/blog'),
                icon: (ref) => <PanelLeftIcon ref={ref} size={18} aria-hidden />,
              },
              {
                id: 'mi-espacio',
                label: 'Mi espacio',
                href: '/mi-espacio',
                active: isActive('/mi-espacio'),
                className: `header-nav-link--espacio${!user ? ' is-guest' : ''}`,
                onClick: handleEspacioClick,
                icon: (ref) => <LayoutGridIcon ref={ref} size={18} aria-hidden className="espacio-icon" />,
              },
            ]}
          />

          {/* Auth zone */}
          <div className="header-auth">
            <ThemeToggle variant="icon" />
            {!loading && (
              <>
                {!user ? (
                  <div className="nav-guest-btns">
                    <Link className="nav-login-link" href="/iniciar-sesion">Iniciar sesión</Link>
                    <Link className="nav-btn-signup" href="/crear-cuenta">Crear cuenta</Link>
                  </div>
                ) : (
                  <div className="nav-user-menu" ref={dropdownRef}>
                    <button
                      className="nav-avatar-btn"
                      aria-expanded={dropdownOpen}
                      aria-haspopup="true"
                      aria-label="Menú de usuario"
                      onClick={() => setDropdownOpen((o) => !o)}
                    >
                      <VitaliaAvatar seed={user.uid} size={44} style={{ borderRadius: '50%' }} />
                    </button>
                    <AnimatePresence>
                      {dropdownOpen ? (
                        <motion.div
                          className="nav-user-dropdown is-open"
                          role="menu"
                          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={
                            reduce
                              ? { opacity: 0 }
                              : { opacity: 0, y: -4, scale: 0.98, transition: FADE_EXIT }
                          }
                          transition={reduce ? { duration: 0 } : SPRING_POPOVER}
                          style={{ transformOrigin: 'top right' }}
                        >
                          <div className="nav-dropdown-header">
                            <VitaliaAvatar seed={user.uid} size={40} style={{ borderRadius: '50%' }} />
                            <div className="nav-dropdown-info">
                              <span className="nav-dropdown-eyebrow">Tu cuenta</span>
                              <span className="nav-dropdown-name">{shortName || 'Tu perfil'}</span>
                              <span className="nav-dropdown-email">{user.email}</span>
                            </div>
                          </div>

                          <div className="nav-dropdown-actions">
                            <Link
                              className="nav-dropdown-item"
                              href={
                                !emailVerified
                                  ? '/verificar-correo'
                                  : hasProfile === false
                                    ? '/completar-perfil'
                                    : '/perfil'
                              }
                              role="menuitem"
                              onClick={() => setDropdownOpen(false)}
                              {...dropConfigHover.triggerProps}
                            >
                              <span className="nav-dropdown-item-icon" aria-hidden>
                                <UserIcon ref={dropConfigHover.ref} size={16} />
                              </span>
                              <span className="nav-dropdown-item-text">
                                {!emailVerified
                                  ? 'Verificar correo'
                                  : hasProfile === false
                                    ? 'Completar perfil'
                                    : 'Configuración'}
                              </span>
                            </Link>

                            <Link className="nav-dropdown-item nav-dropdown-item--plan" href="/#premium" role="menuitem" onClick={() => setDropdownOpen(false)} {...dropPlanHover.triggerProps}>
                              <span className="nav-dropdown-item-icon nav-dropdown-item-icon--plan" aria-hidden>
                                <StarIcon ref={dropPlanHover.ref} size={15} className="nav-plan-icon" />
                              </span>
                              <span className="nav-dropdown-item-text">
                                <span className="nav-dropdown-item-label">Mejorar plan</span>
                                <span className="nav-dropdown-item-sub">Desbloquea más bienestar</span>
                              </span>
                            </Link>
                          </div>

                          <div className="nav-dropdown-divider" />
                          <div className="nav-dropdown-actions nav-dropdown-actions--footer">
                            <button className="nav-dropdown-item nav-dropdown-item--danger" role="menuitem" onClick={handleLogout} {...dropLogoutHover.triggerProps}>
                              <span className="nav-dropdown-item-icon nav-dropdown-item-icon--danger" aria-hidden>
                                <LogOutIcon ref={dropLogoutHover.ref} size={16} />
                              </span>
                              <span className="nav-dropdown-item-text">Cerrar sesión</span>
                            </button>
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Hamburger */}
          <button
            className={`nav-hamburger${mobileOpen ? ' is-open' : ''}`}
            aria-expanded={mobileOpen}
            aria-controls="nav-mobile-panel"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <span className="hamburger-bar" />
            <span className="hamburger-bar" />
            <span className="hamburger-bar" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            className="nav-mobile-overlay is-open"
            aria-hidden
            onClick={() => setMobileOpen(false)}
            initial={reduce ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.2 }}
          />
        ) : null}
      </AnimatePresence>

      {/* Mobile panel is mounted on open so desktop renders skip duplicate DOM & avatars. */}
      <AnimatePresence>
      {mobileOpen && (
        <motion.aside
          className="nav-mobile-panel is-open"
          id="nav-mobile-panel"
          aria-label="Menú de navegación móvil"
          initial={reduce ? { opacity: 0 } : { x: '100%' }}
          animate={reduce ? { opacity: 1 } : { x: 0 }}
          exit={reduce ? { opacity: 0 } : { x: '100%' }}
          transition={reduce ? { duration: 0 } : SPRING_SHEET}
        >
        <div className="nav-mobile-panel-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/images/ui/vitalia-logo.svg" alt="Vitalia" className="nav-mobile-logo" width={110} height={28} />
          <button className="nav-mobile-close" aria-label="Cerrar menú" onClick={() => setMobileOpen(false)} {...mobileCloseHover.triggerProps}>
            <XIcon ref={mobileCloseHover.ref} size={20} aria-hidden />
          </button>
        </div>

        {!loading && user ? (
          <div className="nav-mobile-user-block" style={{ display: 'block' }}>
            <div className="nav-mobile-user-inner">
              <div className="nav-mobile-avatar-wrap">
                <VitaliaAvatar seed={user.uid} size={42} style={{ borderRadius: '50%' }} />
              </div>
              <div className="nav-mobile-user-info">
                <span className="nav-mobile-user-name">{shortName || user.email}</span>
                <span className="nav-mobile-user-email">{user.email}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="nav-mobile-guest-block">
            <Link className="nav-mobile-btn nav-mobile-btn--primary" href="/crear-cuenta">Crear cuenta</Link>
            <Link className="nav-mobile-btn nav-mobile-btn--ghost" href="/iniciar-sesion">Iniciar sesión</Link>
          </div>
        )}

        <div className="nav-mobile-divider" />

        <div className="nav-mobile-theme-row">
          <span className="nav-mobile-theme-label">Apariencia</span>
          <ThemeToggle variant="segmented" />
        </div>

        <div className="nav-mobile-divider" />

        <nav className="nav-mobile-nav" aria-label="Navegación móvil">
          <Link className={`nav-mobile-link${isActive('/') ? ' active' : ''}`} href="/" {...mobileHomeHover.triggerProps}>
            <HouseIcon ref={mobileHomeHover.ref} size={20} aria-hidden />
            Inicio
          </Link>
          <Link className={`nav-mobile-link${isActive('/blog') ? ' active' : ''}`} href="/blog" {...mobileBlogHover.triggerProps}>
            <PanelLeftIcon ref={mobileBlogHover.ref} size={20} aria-hidden />
            Blog
          </Link>
          <Link
            className={`nav-mobile-link nav-mobile-link--espacio${isActive('/mi-espacio') ? ' active' : ''}`}
            href="/mi-espacio"
            onClick={handleEspacioClick}
            {...mobileEspacioHover.triggerProps}
          >
            <LayoutGridIcon ref={mobileEspacioHover.ref} size={20} aria-hidden className="espacio-icon" />
            Mi espacio
          </Link>
        </nav>

        {!loading && user && (
          <>
            <div className="nav-mobile-divider" />

        <div className="nav-mobile-theme-row">
          <span className="nav-mobile-theme-label">Apariencia</span>
          <ThemeToggle variant="segmented" />
        </div>

        <div className="nav-mobile-divider" />
            <div className="nav-mobile-user-actions" style={{ display: 'flex' }}>
              <Link
                className="nav-mobile-link"
                href={
                  !emailVerified
                    ? '/verificar-correo'
                    : hasProfile === false
                      ? '/completar-perfil'
                      : '/perfil'
                }
                {...mobileConfigHover.triggerProps}
              >
                <UserIcon ref={mobileConfigHover.ref} size={20} aria-hidden />
                {!emailVerified
                  ? 'Verificar correo'
                  : hasProfile === false
                    ? 'Completar perfil'
                    : 'Configuración'}
              </Link>
              <Link
                className="nav-mobile-link nav-mobile-link--plan"
                href="/#premium"
                onClick={() => setMobileOpen(false)}
                {...mobilePlanHover.triggerProps}
              >
                <StarIcon ref={mobilePlanHover.ref} size={18} aria-hidden />
                Mejorar plan
              </Link>
              <button className="nav-mobile-link nav-mobile-link--danger" onClick={handleLogout} {...mobileLogoutHover.triggerProps}>
                <LogOutIcon ref={mobileLogoutHover.ref} size={20} aria-hidden />
                Cerrar sesión
              </button>
            </div>
          </>
        )}
        </motion.aside>
      )}
      </AnimatePresence>

      {/* Intersticial Mi Espacio */}
      <AnimatePresence>
      {interstitialOpen && (
        <motion.div
          className="espacio-interstitial is-open"
          aria-modal="true"
          role="dialog"
          aria-labelledby="espacio-interstitial-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.2 }}
        >
          <motion.div
            className="espacio-interstitial-backdrop"
            onClick={() => setInterstitialOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.2 }}
          />
          <motion.div
            className="espacio-interstitial-card"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97, transition: FADE_EXIT }}
            transition={reduce ? { duration: 0 } : SPRING_MODAL}
          >
            <button
              className="espacio-interstitial-close"
              aria-label="Cerrar"
              onClick={() => setInterstitialOpen(false)}
              {...interstitialCloseHover.triggerProps}
            >
              <XIcon ref={interstitialCloseHover.ref} size={20} aria-hidden />
            </button>
            <div className="espacio-interstitial-icon" aria-hidden>
              <HeartIcon size={24} />
            </div>
            <h2 className="espacio-interstitial-title" id="espacio-interstitial-title">Tu espacio personalizado te espera</h2>
            <p className="espacio-interstitial-desc">Accede a lecturas, rutinas de ejercicio, meditaciones y planes de alimentación diseñados especialmente para ti.</p>
            <div className="espacio-interstitial-actions">
              <Link className="espacio-btn espacio-btn--primary" href="/crear-cuenta">Crear cuenta gratis</Link>
              <Link className="espacio-btn espacio-btn--ghost" href="/iniciar-sesion">Ya tengo cuenta</Link>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
