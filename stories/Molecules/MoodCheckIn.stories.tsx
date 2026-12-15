import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import MoodCheckIn from '@/components/mi-espacio/MoodCheckIn';
import type { MoodValue } from '@/components/mi-espacio/types';
import '@/app/mi-espacio/espacio.css';

const meta: Meta<typeof MoodCheckIn> = {
  title: 'Molecules/MoodCheckIn',
  component: MoodCheckIn,
  tags: ['autodocs'],
  args: {
    mood: null,
  },
  argTypes: {
    mood: {
      control: 'select',
      options: [null, 'energia', 'bien', 'neutral', 'baja_energia', 'dificil'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof MoodCheckIn>;

export const Interactive: Story = {
  render: function Render(args) {
    const [mood, setMood] = useState<MoodValue | null>(args.mood);
    return <MoodCheckIn mood={mood} onSelect={setMood} />;
  },
};

export const SelectedState: Story = {
  args: { mood: 'bien' },
  render: function Render(args) {
    const [mood, setMood] = useState<MoodValue | null>(args.mood);
    return <MoodCheckIn mood={mood} onSelect={setMood} />;
  },
};
