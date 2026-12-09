import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { VitaliaAvatar } from '@/components/ui/VitaliaAvatar';

const meta: Meta<typeof VitaliaAvatar> = {
  title: 'Atoms/VitaliaAvatar',
  component: VitaliaAvatar,
  tags: ['autodocs'],
  args: {
    seed: 'vitalia-sofia-2026',
    size: 96,
  },
  argTypes: {
    seed: { control: 'text', description: 'Deterministic seed (typically user.uid)' },
    size: { control: { type: 'range', min: 24, max: 200, step: 4 } },
  },
};

export default meta;
type Story = StoryObj<typeof VitaliaAvatar>;

export const Default: Story = {};

export const SizeScale: Story = {
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
      {[32, 44, 64, 96, 128].map((sz) => (
        <VitaliaAvatar
          key={sz}
          seed="vitalia-sofia-2026"
          size={sz}
          style={{ borderRadius: '50%' }}
        />
      ))}
    </div>
  ),
};

export const SeedGallery: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
      {['ana', 'lucas', 'camila', 'mateo', 'valentina', 'diego'].map((s) => (
        <VitaliaAvatar key={s} seed={s} size={72} style={{ borderRadius: '50%' }} />
      ))}
    </div>
  ),
};
