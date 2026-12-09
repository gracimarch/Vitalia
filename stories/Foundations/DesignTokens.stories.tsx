import type { Meta, StoryObj } from '@storybook/nextjs-vite';

const BRAND_COLORS = [
  { name: '--purple', value: '#7b46b8', role: 'Primary brand & interactive' },
  { name: '--purple-hover', value: '#9e5bc4', role: 'Primary hover state' },
  { name: '--purple-light', value: '#ae7dd7', role: 'Focus outlines & highlights' },
  { name: '--purple-dark', value: '#693a87', role: 'Gradient end & dark accents' },
  { name: '--purple-soft', value: '#b38ddc', role: 'Neutral mood & soft accents' },
  { name: '--turquoise', value: '#58afbd', role: 'Secondary accent (alias: --cyan)' },
  { name: '--teal', value: '#2bc4bc', role: 'Success, energy & wellness' },
  { name: '--teal-dark', value: '#264653', role: 'Deep teal contrast' },
  { name: '--navy', value: '#1d3557', role: 'Footer & mental health category' },
  { name: '--orange', value: '#da7b64', role: 'Nutrition & warm accent' },
  { name: '--orange-soft', value: '#f4a261', role: 'Warm gradient & low-energy mood' },
  { name: '--gold', value: '#e8a010', role: 'Premium / streak highlights' },
];

const SURFACE_AND_TEXT = [
  { name: '--bg-main', value: '#fcfbfd', role: 'Primary app canvas' },
  { name: '--bg-cream', value: '#fefbf3', role: 'Header & warm surfaces' },
  { name: '--bg-login', value: '#f0eef8', role: 'Auth backdrop' },
  { name: '--bg-input', value: '#faf9fc', role: 'Form input surface' },
  { name: '--surface-white', value: '#ffffff', role: 'Cards & elevated panels' },
  { name: '--text-color', value: '#333333', role: 'Primary body text' },
  { name: '--text-muted', value: '#707070', role: 'Secondary / helper text' },
  { name: '--border-color', value: '#dddddd', role: 'Neutral dividers' },
  { name: '--purple-border', value: '#e0dced', role: 'Input & card borders' },
  { name: '--color-danger', value: '#d73a3a', role: 'Destructive actions' },
  { name: '--color-error', value: '#e53e5a', role: 'Validation errors' },
  { name: '--color-success', value: '#20885a', role: 'Success feedback' },
];

const RADII = [
  { name: '--radius-sm', value: '8px' },
  { name: '--radius-md', value: '12px' },
  { name: '--radius-lg', value: '20px' },
  { name: '--radius-xl', value: '28px' },
  { name: '--radius-full', value: '50px' },
  { name: '--radius-pill', value: '9999px' },
];

const SHADOWS = [
  { name: '--shadow-sm', value: '0 2px 12px rgba(0, 0, 0, 0.06)' },
  { name: '--shadow-md', value: '0 4px 20px rgba(0, 0, 0, 0.08)' },
  { name: '--shadow-purple', value: '0 6px 24px rgba(181, 113, 222, 0.35)' },
  { name: '--shadow-cyan', value: '0 4px 14px rgba(43, 196, 188, 0.3)' },
];

const Z_LAYERS = [
  { name: '--z-base', value: '1' },
  { name: '--z-sticky', value: '90' },
  { name: '--z-dropdown', value: '100' },
  { name: '--z-header', value: '1000' },
  { name: '--z-overlay', value: '1100' },
  { name: '--z-drawer', value: '1200' },
  { name: '--z-modal', value: '2000' },
  { name: '--z-toast', value: '4000' },
  { name: '--z-popover', value: '9999' },
  { name: '--z-skip', value: '10000' },
];

function SwatchGrid({
  title,
  items,
}: {
  title: string;
  items: { name: string; value: string; role: string }[];
}) {
  return (
    <section style={{ marginBottom: '2.5rem' }}>
      <h2
        style={{
          fontFamily: 'var(--font-secondary)',
          fontSize: '1.35rem',
          marginBottom: '1rem',
        }}
      >
        {title}
      </h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {items.map((item) => (
          <div
            key={item.name}
            style={{
              background: '#fff',
              border: '1px solid var(--purple-border)',
              borderRadius: 'var(--radius-md)',
              cornerShape: 'squircle',
              padding: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                cornerShape: 'squircle',
                background: `var(${item.name})`,
                border: '1px solid rgba(0,0,0,0.08)',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                <code>{item.name}</code>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {item.value} · {item.role}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TokensShowcase() {
  return (
    <div style={{ padding: '1rem', maxWidth: 1100 }}>
      <SwatchGrid title="Brand & Accent Palette" items={BRAND_COLORS} />
      <SwatchGrid title="Surfaces, Text & Semantic Feedback" items={SURFACE_AND_TEXT} />

      <section style={{ marginBottom: '2.5rem' }}>
        <h2
          style={{
            fontFamily: 'var(--font-secondary)',
            fontSize: '1.35rem',
            marginBottom: '1rem',
          }}
        >
          Typography
        </h2>
        <div
          style={{
            display: 'grid',
            gap: '1rem',
            background: '#fff',
            border: '1px solid var(--purple-border)',
            borderRadius: 'var(--radius-md)',
            cornerShape: 'squircle',
            padding: '1.25rem',
          }}
        >
          <div>
            <code style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              --font-primary (Inter)
            </code>
            <p style={{ fontFamily: 'var(--font-primary)', fontSize: '1.15rem', fontWeight: 500 }}>
              Planes de bienestar que evolucionan contigo hacia una vida saludable.
            </p>
          </div>
          <div>
            <code style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              --font-secondary (Fraunces)
            </code>
            <p
              style={{
                fontFamily: 'var(--font-secondary)',
                fontSize: '1.65rem',
                fontWeight: 700,
              }}
            >
              Tu bienestar, a tu ritmo
            </p>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2
          style={{
            fontFamily: 'var(--font-secondary)',
            fontSize: '1.35rem',
            marginBottom: '1rem',
          }}
        >
          Radii & Shadows
        </h2>
        <p
          style={{
            margin: '0 0 1rem',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          Every radius is rendered with{' '}
          <code>corner-shape: var(--corner-squircle)</code> so corners are
          continuous squircles, not plain rounded arcs.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: '0.85rem',
            marginBottom: '1.25rem',
          }}
        >
          {RADII.map((r) => (
            <div
              key={r.name}
              style={{
                background: '#fff',
                border: '1.5px solid var(--purple)',
                borderRadius: `var(${r.name})`,
                cornerShape: 'squircle',
                padding: '1rem',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                <code>{r.name}</code>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{r.value}</div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          {SHADOWS.map((s) => (
            <div
              key={s.name}
              style={{
                background: '#fff',
                borderRadius: 'var(--radius-md)',
                cornerShape: 'squircle',
                padding: '1rem',
                boxShadow: `var(${s.name})`,
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                <code>{s.name}</code>
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{s.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2
          style={{
            fontFamily: 'var(--font-secondary)',
            fontSize: '1.35rem',
            marginBottom: '1rem',
          }}
        >
          Z-Index Scale
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {Z_LAYERS.map((z) => (
            <span
              key={z.name}
              style={{
                background: '#fff',
                border: '1px solid var(--purple-border)',
                borderRadius: 'var(--radius-pill)',
                cornerShape: 'squircle',
                padding: '0.35rem 0.75rem',
                fontSize: '0.75rem',
              }}
            >
              <code>{z.name}</code>: <strong>{z.value}</strong>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

const meta: Meta<typeof TokensShowcase> = {
  title: 'Foundations/Design Tokens',
  component: TokensShowcase,
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof TokensShowcase>;

export const AllTokens: Story = {};
