import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import ResourceCard from '@/components/mi-espacio/ResourceCard';
import '@/app/mi-espacio/espacio.css';

const meta: Meta<typeof ResourceCard> = {
  title: 'Molecules/ResourceCard',
  component: ResourceCard,
  tags: ['autodocs'],
  args: {
    kind: 'routine',
    title: 'Cuerpo completo en casa',
    meta: '20 min',
    href: '/rutinas/cuerpo-completo-en-casa',
    ctaLabel: 'Abrir',
    index: 0,
  },
  argTypes: {
    kind: { control: 'inline-radio', options: ['routine', 'diet', 'reading'] },
    index: { control: { type: 'number', min: 0, max: 2 } },
  },
};

export default meta;
type Story = StoryObj<typeof ResourceCard>;

export const AllKinds: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1rem',
        maxWidth: 820,
      }}
    >
      <ResourceCard
        kind="routine"
        title="Cuerpo completo en casa"
        meta="20 min"
        href="/rutinas/cuerpo-completo-en-casa"
        index={0}
      />
      <ResourceCard
        kind="diet"
        title="Energía y vitalidad"
        meta="7 días"
        href="/dietas/energia-y-vitalidad"
        index={1}
      />
      <ResourceCard
        kind="reading"
        title="Pausas activas en el trabajo"
        meta="5 min"
        href="/blog/pausas-activas"
        index={2}
      />
    </div>
  ),
};
