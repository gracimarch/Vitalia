import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import MagicBento from '@/components/ui/MagicBento';

const meta: Meta<typeof MagicBento> = {
  title: 'Organisms/MagicBento',
  component: MagicBento,
  tags: ['autodocs'],
  args: {
    textAutoHide: true,
    enableStars: true,
    enableSpotlight: true,
    enableBorderGlow: true,
    disableAnimations: false,
    particleCount: 12,
    spotlightRadius: 300,
    enableTilt: false,
    clickEffect: true,
    enableMagnetism: false,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1152, margin: '0 auto', padding: '1rem' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof MagicBento>;

export const Default: Story = {};

export const ReducedMotion: Story = {
  args: {
    disableAnimations: true,
  },
};
