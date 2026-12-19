import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { ArrowRightIcon, SaveIcon, SparklesIcon, Trash2Icon } from '@animateicons/react/lucide';
import { Button } from '@/components/ui/Button';

const meta: Meta<typeof Button> = {
  title: 'Atoms/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    children: 'Guardar cambios',
    variant: 'primary',
    tone: 'violet',
    size: 'md',
    shape: 'pill',
    fullWidth: false,
    loading: false,
    disabled: false,
    onClick: fn(),
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'gradient', 'secondary', 'soft', 'ghost', 'danger'],
      description: 'Visual hierarchy variant',
    },
    tone: {
      control: 'select',
      options: [
        'violet',
        'turquoise',
        'orange',
        'white',
        'black',
        'violet-orange',
        'violet-turquoise',
      ],
      description: 'Gradient color tone (used when variant="gradient")',
    },
    size: {
      control: 'inline-radio',
      options: ['xs', 'sm', 'md', 'lg'],
    },
    shape: {
      control: 'inline-radio',
      options: ['pill', 'rounded'],
    },
    fullWidth: { control: 'boolean' },
    loading: { control: 'boolean' },
    loadingText: { control: 'text' },
    disabled: { control: 'boolean' },
    href: { control: 'text', description: 'Renders as Next.js Link when provided' },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {};

export const Gradient: Story = {
  args: {
    variant: 'gradient',
    children: (
      <>
        <SaveIcon size={16} aria-hidden />
        Guardar cambios
      </>
    ),
  },
};

export const Secondary: Story = {
  args: { variant: 'secondary', shape: 'rounded', children: 'Atrás' },
};

export const Soft: Story = {
  args: {
    variant: 'soft',
    children: (
      <>
        <SparklesIcon size={15} aria-hidden />
        Mejorar plan
      </>
    ),
  },
};

export const Ghost: Story = {
  args: { variant: 'ghost', children: 'Descartar' },
};

export const Danger: Story = {
  args: {
    variant: 'danger',
    children: (
      <>
        <Trash2Icon size={15} aria-hidden />
        Cerrar sesión
      </>
    ),
  },
};

export const Loading: Story = {
  args: {
    variant: 'primary',
    loading: true,
    loadingText: 'Iniciando...',
  },
};

export const Disabled: Story = {
  args: {
    variant: 'primary',
    disabled: true,
    children: 'No disponible',
  },
};

export const AsLink: Story = {
  args: {
    variant: 'primary',
    href: '/crear-cuenta',
    children: (
      <>
        Crear mi plan gratis
        <ArrowRightIcon size={16} aria-hidden />
      </>
    ),
  },
};

export const GradientTones: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
        <Button variant="gradient" tone="violet" size="lg">
          Violet
          <ArrowRightIcon size={16} aria-hidden />
        </Button>
        <Button variant="gradient" tone="turquoise" size="lg">
          Turquoise
          <ArrowRightIcon size={16} aria-hidden />
        </Button>
        <Button variant="gradient" tone="orange" size="lg">
          Orange
          <ArrowRightIcon size={16} aria-hidden />
        </Button>
        <Button variant="gradient" tone="white" size="lg">
          White
          <ArrowRightIcon size={16} aria-hidden />
        </Button>
        <Button variant="gradient" tone="black" size="lg">
          Black
          <ArrowRightIcon size={16} aria-hidden />
        </Button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
        <Button variant="gradient" tone="violet-orange" size="lg">
          Violet + Orange
          <SparklesIcon size={16} aria-hidden />
        </Button>
        <Button variant="gradient" tone="violet-turquoise" size="lg">
          Violet + Turquoise
          <SparklesIcon size={16} aria-hidden />
        </Button>
        <Button variant="gradient" tone="violet-turquoise" size="lg" loading loadingText="Cargando…">
          Loading
        </Button>
      </div>
    </div>
  ),
};

export const AllVariantsMatrix: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
      <Button variant="primary">Primary</Button>
      <Button variant="gradient">Gradient</Button>
      <Button variant="secondary" shape="rounded">
        Secondary
      </Button>
      <Button variant="soft">Soft</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Danger</Button>
      <Button variant="primary" loading loadingText="Cargando…">
        Submit
      </Button>
      <Button variant="primary" disabled>
        Disabled
      </Button>
    </div>
  ),
};
