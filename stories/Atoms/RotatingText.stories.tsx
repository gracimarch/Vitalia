import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import RotatingText from '@/components/ui/RotatingText';

const meta: Meta<typeof RotatingText> = {
  title: 'Atoms/RotatingText',
  component: RotatingText,
  tags: ['autodocs'],
  parameters: {
    backgrounds: { default: 'dark' },
    chromatic: { disableSnapshot: true },
  },
  decorators: [
    (Story) => (
      <div
        style={{
          fontSize: '2.5rem',
          fontWeight: 700,
          color: '#ffffff',
          textAlign: 'center',
          padding: '2rem',
        }}
      >
        Vitalia, el cambio que <Story /> en tu vida
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof RotatingText>;

export const Default: Story = {};
