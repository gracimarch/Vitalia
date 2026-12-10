import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ClockIcon } from '@animateicons/react/lucide';
import { ContentCard, ContentHubShell } from '@/components/ui/ContentHub';

const meta: Meta<typeof ContentHubShell> = {
  title: 'Organisms/ContentHubShell',
  component: ContentHubShell,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    title: 'Planes de Nutrición',
    subtitle:
      'Cuida tu alimentación con calma y equilibrio. Explora el plan que mejor se adapte a tus gustos y necesidades.',
    sectionLabel: 'Planes de nutrición',
  },
};

export default meta;
type Story = StoryObj<typeof ContentHubShell>;

export const DefaultGrid: Story = {
  render: (args) => (
    <ContentHubShell {...args}>
      <div className="hub-grid">
        {[
          { title: 'Energía y Vitalidad', duration: '7 días' },
          { title: 'Días Ocupados', duration: '5 días' },
          { title: 'Calma Digestiva', duration: '14 días' },
        ].map((item, i) => (
          <ContentCard
            key={item.title}
            index={i}
            title={item.title}
            excerpt="Plan equilibrado con recetas prácticas y adaptables a tu ritmo diario."
            accentColor="#E1947F"
            badge={item.duration}
            meta={`Plan de ${item.duration}`}
            metaIcon={<ClockIcon size={14} aria-hidden />}
            href="/dietas"
            ctaLabel="Ver plan"
            image="https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=600&auto=format&fit=crop"
          />
        ))}
      </div>
    </ContentHubShell>
  ),
};
