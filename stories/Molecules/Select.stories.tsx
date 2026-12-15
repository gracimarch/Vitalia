import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';

const COUNTRIES = [
  'Argentina',
  'Chile',
  'Colombia',
  'España',
  'México',
  'Perú',
  'Uruguay',
];

const meta: Meta<typeof Select> = {
  title: 'Molecules/Select',
  component: Select,
  tags: ['autodocs'],
  args: {
    disabled: false,
    hasError: false,
    required: false,
  },
  argTypes: {
    disabled: { control: 'boolean' },
    hasError: { control: 'boolean' },
    required: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360, minHeight: 280 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Select>;

export const Default: Story = {
  render: function Render(args) {
    const [value, setValue] = useState('Argentina');
    return (
      <Select {...args} value={value} onValueChange={setValue}>
        <SelectTrigger aria-label="País">
          <SelectValue placeholder="Selecciona tu país" />
        </SelectTrigger>
        <SelectContent>
          {COUNTRIES.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  },
};

export const PlaceholderAndError: Story = {
  args: { hasError: true },
  render: function Render(args) {
    const [value, setValue] = useState('');
    return (
      <Select {...args} value={value} onValueChange={setValue}>
        <SelectTrigger aria-label="País">
          <SelectValue placeholder="Selecciona tu país" />
        </SelectTrigger>
        <SelectContent>
          {COUNTRIES.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => (
    <Select {...args} value="España" onValueChange={() => {}}>
      <SelectTrigger aria-label="País">
        <SelectValue placeholder="Selecciona tu país" />
      </SelectTrigger>
      <SelectContent>
        {COUNTRIES.map((c) => (
          <SelectItem key={c} value={c}>
            {c}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
};
