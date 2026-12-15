import { useEffect, type ReactNode } from 'react';
import type { Preview } from '@storybook/nextjs-vite';
import { Inter, Fraunces } from 'next/font/google';
import { AuthProvider } from '@/lib/auth-context';
import '@/styles/globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  display: 'swap',
});

/**
 * next/font exposes the font families through CSS variables on a class.
 * The design tokens resolve `--font-primary` / `--font-secondary` at `:root`,
 * so the variables must live on <html> — the same way `app/layout.tsx` does it.
 * Putting them on a wrapper <div> leaves the root tokens invalid and Storybook
 * falls back to Times.
 */
function FontVariables({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add(inter.variable, fraunces.variable);
    return () => {
      root.classList.remove(inter.variable, fraunces.variable);
    };
  }, []);

  return <>{children}</>;
}

const preview: Preview = {
  parameters: {
    nextjs: {
      appDirectory: true,
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
      expanded: true,
    },
    backgrounds: {
      default: 'vitalia-main',
      values: [
        { name: 'vitalia-main', value: '#fcfbfd' },
        { name: 'vitalia-cream', value: '#fefbf3' },
        { name: 'vitalia-login', value: '#f0eef8' },
        { name: 'white', value: '#ffffff' },
        { name: 'dark', value: '#120f18' },
      ],
    },
    chromatic: {
      modes: {
        mobile: { viewport: 390 },
        tablet: { viewport: 768 },
        desktop: { viewport: 1280 },
      },
    },
    a11y: {
      test: 'todo',
    },
  },
  decorators: [
    (Story, context) => {
      const bg = context.globals?.backgrounds?.value;
      const theme = bg === '#120f18' || bg === '#1a1a1a' ? 'dark' : 'light';
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = theme;
      }
      return (
        <FontVariables>
          <AuthProvider>
            <div
              style={{
                fontFamily: 'var(--font-primary)',
                color: 'var(--text-color)',
              }}
            >
              <Story />
            </div>
          </AuthProvider>
        </FontVariables>
      );
    },
  ],
};

export default preview;
