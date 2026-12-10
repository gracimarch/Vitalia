import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { SaveBar } from '@/app/perfil/components/controls';
import '@/app/perfil/profile.css';

const meta: Meta<typeof SaveBar> = {
  title: 'Organisms/SaveBar',
  component: SaveBar,
  tags: ['autodocs'],
  args: {
    dirty: false,
    saving: false,
    errorCount: 0,
    onReset: fn(),
  },
  argTypes: {
    dirty: { control: 'boolean' },
    saving: { control: 'boolean' },
    errorCount: { control: { type: 'number', min: 0, max: 10 } },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 760, margin: '0 auto', minHeight: 120 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SaveBar>;

export const Clean: Story = {};

export const Dirty: Story = {
  args: { dirty: true },
  parameters: {
    chromatic: { disableSnapshot: true },
  },
};

export const DirtyWithErrors: Story = {
  args: { dirty: true, errorCount: 2 },
  parameters: {
    chromatic: { disableSnapshot: true },
  },
};

export const Saving: Story = {
  args: { dirty: true, saving: true },
  parameters: {
    chromatic: { disableSnapshot: true },
  },
};
