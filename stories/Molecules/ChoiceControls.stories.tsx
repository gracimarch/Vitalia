import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import {
  CheckboxCards,
  CheckboxChips,
  ChoiceCards,
  ChoicePills,
  type ChoiceOption,
} from '@/components/ui/FormControls';

const ACTIVITY_OPTIONS: ChoiceOption[] = [
  {
    value: 'Sedentario',
    label: 'Muy poca actividad',
    description: 'Paso gran parte del día sentado o en reposo.',
  },
  {
    value: 'En transición',
    label: 'En transición',
    description: 'Quiero retomar o empezar de a poco.',
  },
  {
    value: 'Moderado',
    label: 'Actividad moderada',
    description: 'Camino o entreno 2-3 veces por semana.',
  },
  {
    value: 'Activo',
    label: 'Actividad frecuente',
    description: 'Me muevo casi todos los días.',
  },
];

const GOALS_OPTIONS: ChoiceOption[] = [
  { value: 'estres', label: 'Reducir el estrés' },
  { value: 'sueno', label: 'Mejorar el sueño' },
  { value: 'energia', label: 'Aumentar mi energía' },
  { value: 'movilidad', label: 'Ganar movilidad' },
];

const meta: Meta<typeof ChoiceCards> = {
  title: 'Molecules/ChoiceControls',
  component: ChoiceCards,
  tags: ['autodocs'],
  args: {
    name: 'activity',
    options: ACTIVITY_OPTIONS,
    value: 'Moderado',
    columns: 2,
  },
  argTypes: {
    columns: { control: 'inline-radio', options: [1, 2] },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ChoiceCards>;

export const SingleChoiceCards: Story = {
  render: function Render(args) {
    const [val, setVal] = useState(args.value);
    return <ChoiceCards {...args} value={val} onChange={setVal} />;
  },
};

export const SingleChoicePills: Story = {
  render: function Render() {
    const [val, setVal] = useState('energia');
    return (
      <ChoicePills
        name="story-pills"
        options={GOALS_OPTIONS}
        value={val}
        onChange={setVal}
      />
    );
  },
};

export const MultiCheckboxCards: Story = {
  render: function Render() {
    const [vals, setVals] = useState(['estres', 'sueno']);
    const toggle = (v: string) =>
      setVals((prev) =>
        prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v],
      );
    return (
      <CheckboxCards
        name="story-check-cards"
        options={GOALS_OPTIONS}
        values={vals}
        onToggle={toggle}
      />
    );
  },
};

export const MultiCheckboxChips: Story = {
  render: function Render() {
    const [vals, setVals] = useState(['estres']);
    const toggle = (v: string) =>
      setVals((prev) =>
        prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v],
      );
    return (
      <CheckboxChips
        name="story-chips"
        options={GOALS_OPTIONS}
        values={vals}
        onToggle={toggle}
      />
    );
  },
};
