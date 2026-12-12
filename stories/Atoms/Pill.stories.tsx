import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ArrowRightIcon, ClockIcon } from '@animateicons/react/lucide';
import { Pill } from '@/components/ui/Pill';

const meta: Meta<typeof Pill> = {
  title: 'Atoms/Pill',
  component: Pill,
  tags: ['autodocs'],
  args: {
    children: 'Leer artículo',
    size: 'md',
    iconPosition: 'left',
  },
  argTypes: {
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
    },
    iconPosition: {
      control: 'inline-radio',
      options: ['left', 'right'],
    },
    icon: { control: false },
  },
  decorators: [
    (Story) => (
      <div style={{ background: '#f5f5f5', padding: '2rem', borderRadius: 16 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Pill>;

export const TextOnly: Story = {
  args: { children: 'Nuevo', icon: undefined },
};

export const WithLeftIcon: Story = {
  args: {
    children: '12 min',
    icon: <ClockIcon size={14} />,
    iconPosition: 'left',
  },
};

export const WithRightIcon: Story = {
  args: {
    children: 'Leer artículo',
    icon: <ArrowRightIcon size={14} />,
    iconPosition: 'right',
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
      <Pill size="sm" icon={<ArrowRightIcon size={14} />} iconPosition="right">
        Leer artículo
      </Pill>
      <Pill size="md" icon={<ClockIcon size={14} />} iconPosition="left">
        12 min
      </Pill>
    </div>
  ),
};
