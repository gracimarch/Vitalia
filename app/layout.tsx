import type { Metadata } from 'next';
import { Inter, Zilla_Slab } from 'next/font/google';
// Fraunces is kept here for reference; Zilla Slab is used instead.
// import { Inter, Fraunces } from 'next/font/google';
import { AuthProvider } from '@/lib/auth-context';
import Header from '@/components/layout/Header';
import FooterWrapper from '@/components/layout/FooterWrapper';
import MainWrapper from '@/components/layout/MainWrapper';
import IconHoverBridge from '@/components/ui/IconHoverBridge';
import NavigationHistory from '@/components/layout/NavigationHistory';
import BackToEspacio from '@/components/layout/BackToEspacio';
import CookieConsent from '@/components/consent/CookieConsent';
import ConsentAnalytics from '@/components/analytics/ConsentAnalytics';
import ThemeSync from '@/components/layout/ThemeSync';
import '@/styles/globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

// Fraunces is kept here for reference; Zilla Slab is used instead.
// const fraunces = Fraunces({
//   subsets: ["latin"],
//   weight: ["400", "500", "600", "700"],
//   style: ["normal", "italic"],
//   variable: "--font-fraunces",
//   display: "swap",
// });

const zillaSlab = Zilla_Slab({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-zilla-slab",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vitalia | Tu Web de Bienestar",
  description:
    "Tu espacio de bienestar físico y mental con recomendaciones personalizadas. Te ayudamos a transformar tu calidad de vida de forma efectiva y adaptada a ti.",
  keywords: "Bienestar, Salud mental, Blog, Meditación, Fitness, Nutrición",
  openGraph: {
    title: "Vitalia | Tu Web de Bienestar",
    description:
      "Tu espacio de bienestar físico y mental con recomendaciones personalizadas. Te ayudamos a transformar tu calidad de vida de forma efectiva y adaptada a ti.",
    url: "https://vitalia-selfcare.vercel.app/",
    type: "website",
    images: [
      {
        url: "https://vitalia-selfcare.vercel.app/assets/images/ui/og-vitalia.jpg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vitalia | Tu Web de Bienestar",
    description:
      "Tu espacio de bienestar físico y mental con recomendaciones personalizadas. Te ayudamos a transformar tu calidad de vida de forma efectiva y adaptada a ti.",
    images: [
      "https://vitalia-selfcare.vercel.app/assets/images/ui/og-vitalia.jpg",
    ],
  },
  icons: {
    icon: [
      { url: "/assets/favicons/vitalia-favicon.svg", type: "image/svg+xml" },
      { url: "/assets/favicons/vitalia-favicon.png", type: "image/png" },
    ],
    apple: "/assets/favicons/vitalia-favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const themeInitScript = `
    (function() {
      try {
        var pref = 'light';
        var fx = 'full';
        var match = document.cookie.match(/(?:^|; )vitalia_consent=([^;]*)/);
        if (match && match[1]) {
          var consent = JSON.parse(decodeURIComponent(match[1]));
          if (consent && consent.preferences === true) {
            var stored = window.localStorage.getItem('vitalia-theme');
            if (stored === 'light' || stored === 'dark' || stored === 'system') {
              pref = stored;
            }
            var storedFx = window.localStorage.getItem('vitalia-visual-effects');
            if (storedFx === 'full' || storedFx === 'reduced') {
              fx = storedFx;
            }
          }
        }
        var resolved = pref === 'system'
          ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
          : pref;
        var root = document.documentElement;
        root.dataset.theme = resolved;
        root.dataset.themePreference = pref;
        root.dataset.visualEffects = fx;
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', resolved === 'dark' ? '#131215' : '#B571DE');
      } catch (e) {}
    })();
  `;

  return (
    <html lang="es" className={`${inter.variable} ${zillaSlab.variable}`} style={{ scrollBehavior: 'smooth' }} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#B571DE" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeSync />
        <AuthProvider>
          <NavigationHistory />
          <BackToEspacio />
          <Header />
          <MainWrapper>{children}</MainWrapper>
          <FooterWrapper />
          <CookieConsent />
        </AuthProvider>
        <IconHoverBridge />
        <ConsentAnalytics />
      </body>
    </html>
  );
}
