import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import InlineAudioPlayer from '@/components/mi-espacio/InlineAudioPlayer';
import '@/app/mi-espacio/espacio.css';

const SAMPLE_MEDITATION = {
  id: 'calma-manana',
  title: 'Respiración para empezar el día',
  description: 'Una pausa breve para soltar prisa y enfocar tu atención.',
  duration: '8 min',
  src: '/assets/audios/meditaciones/calma-manana.mp3',
  color: '#80CACD',
};

const meta: Meta<typeof InlineAudioPlayer> = {
  title: 'Molecules/InlineAudioPlayer',
  component: InlineAudioPlayer,
  tags: ['autodocs'],
  args: {
    meditation: SAMPLE_MEDITATION,
    compact: false,
    embedded: false,
    hideEyebrow: false,
    index: 0,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof InlineAudioPlayer>;

export const Default: Story = {};

export const Compact: Story = {
  args: { compact: true },
};
