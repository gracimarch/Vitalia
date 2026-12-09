import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ClockIcon, SearchIcon } from '@animateicons/react/lucide';
import { Button } from '@/components/ui/Button';
import { ContentCard, ContentEmptyState } from '@/components/ui/ContentHub';

const meta: Meta<typeof ContentCard> = {
  title: 'Molecules/ContentCard',
  component: ContentCard,
  tags: ['autodocs'],
  args: {
    title: 'Energía y Vitalidad',
    excerpt:
      'Un plan equilibrado con alimentos frescos para sostener tu energía durante toda la jornada sin picos ni pesadez.',
    accentColor: '#E1947F',
    badge: '7 días',
    meta: 'Plan de 7 días',
    metaIcon: <ClockIcon size={14} aria-hidden />,
    href: '/dietas/energia-y-vitalidad',
    ctaLabel: 'Ver plan',
    image:
      'https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=600&auto=format&fit=crop',
    fallbackImage:
      'https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=600&auto=format&fit=crop',
  },
  argTypes: {
    accentColor: { control: 'color' },
    title: { control: 'text' },
    excerpt: { control: 'text' },
    badge: { control: 'text' },
    meta: { control: 'text' },
    ctaLabel: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 380 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ContentCard>;

export const NutritionPlan: Story = {};

export const RoutineCard: Story = {
  args: {
    title: 'Entrenamiento en 15 minutos',
    excerpt:
      'Secuencia suave de movilidad y activación muscular pensada para mañanas ocupadas.',
    accentColor: '#B571DE',
    badge: 'Principiante',
    meta: '15 min',
    href: '/rutinas/entrenamiento-en-15-minutos',
    ctaLabel: 'Ver rutina',
    image:
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=600&auto=format&fit=crop',
  },
};

export const TextOnlyVariant: Story = {
  args: {
    title: 'Respiración consciente para pausar',
    excerpt:
      'Tómate diez minutos para soltar la tensión acumulada y volver a tu centro.',
    accentColor: '#80CACD',
    image: undefined,
    fallbackImage: undefined,
    badge: undefined,
    meta: '10 min',
    href: '/meditaciones',
    ctaLabel: 'Escuchar',
  },
};

export const EmptyState: Story = {
  render: () => (
    <ContentEmptyState
      icon={<SearchIcon size={48} aria-hidden />}
      title="No se encontraron resultados"
      description="Prueba limpiando los filtros para explorar todo el catálogo."
      action={
        <Button variant="primary" shape="pill">
          Ver todos
        </Button>
      }
    />
  ),
};
