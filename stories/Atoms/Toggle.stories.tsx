import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { Toggle } from '@/components/ui/FormControls';

const meta: Meta<typeof Toggle> = {
  title: 'Atoms/Toggle',
  component: Toggle,
  tags: ['autodocs'],
  args: {
    id: 'story-toggle',
    title: 'Recordatorios suaves',
    description: 'Recibe un aviso diario a tu hora preferida sin presión.',
    checked: false,
    disabled: false,
  },
  decorators: [
    (Story) => (
      <div
        style={{
          maxWidth: 480,
          background: '#fff',
          padding: '1rem',
          borderRadius: 16,
          cornerShape: 'squircle',
        }}
      >
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Toggle>;

export const Interactive: Story = {
  render: function Render(args) {
    const [checked, setChecked] = useState(args.checked);
    return <Toggle {...args} checked={checked} onChange={setChecked} />;
  },
};

export const Checked: Story = {
  args: { checked: true },
};

export const Disabled: Story = {
  args: { checked: true, disabled: true },
};
