import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { TextInput } from '@/components/ui/FormControls';

const meta: Meta<typeof TextInput> = {
  title: 'Atoms/TextInput',
  component: TextInput,
  tags: ['autodocs'],
  args: {
    id: 'story-input',
    label: 'Nombre',
    value: '',
    placeholder: 'Ej. Sofía',
    variant: 'default',
    required: false,
    disabled: false,
    passwordToggle: false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['default', 'floating'] },
    error: { control: 'text' },
    hint: { control: 'text' },
    successMessage: { control: 'text' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    passwordToggle: { control: 'boolean' },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 420 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof TextInput>;

export const Default: Story = {
  render: function Render(args) {
    const [val, setVal] = useState(args.value);
    return <TextInput {...args} value={val} onChange={setVal} />;
  },
};

export const WithHintAndRequired: Story = {
  args: {
    id: 'story-hint',
    label: 'Correo electrónico',
    hint: 'Usaremos este correo para enviarte tu plan semanal.',
    required: true,
    placeholder: 'tu@correo.com',
  },
  render: function Render(args) {
    const [val, setVal] = useState('');
    return <TextInput {...args} value={val} onChange={setVal} />;
  },
};

export const WithError: Story = {
  args: {
    id: 'story-error',
    label: 'Edad',
    value: '10',
    error: 'Debes tener al menos 13 años para registrarte.',
    required: true,
  },
};

export const FloatingAuthInput: Story = {
  args: {
    id: 'story-floating-email',
    label: 'Correo electrónico',
    variant: 'floating',
    type: 'email',
  },
  render: function Render(args) {
    const [val, setVal] = useState('');
    return <TextInput {...args} value={val} onChange={setVal} />;
  },
};

export const FloatingPasswordToggle: Story = {
  args: {
    id: 'story-floating-pw',
    label: 'Contraseña (mínimo 8 caracteres)',
    variant: 'floating',
    passwordToggle: true,
  },
  render: function Render(args) {
    const [val, setVal] = useState('secreto123');
    return <TextInput {...args} value={val} onChange={setVal} />;
  },
};

export const FloatingWithSuccess: Story = {
  args: {
    id: 'story-floating-success',
    label: 'Correo electrónico',
    variant: 'floating',
    value: 'ana@vitalia.app',
    successMessage: 'Revisa tu bandeja de entrada para restablecer tu contraseña.',
  },
};
