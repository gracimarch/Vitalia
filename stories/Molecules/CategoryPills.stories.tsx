import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import CategoryPills from '@/components/blog/CategoryPills';
import '@/app/blog/blog.css';

const meta: Meta<typeof CategoryPills> = {
  title: 'Molecules/CategoryPills',
  component: CategoryPills,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Standard filter badge pattern across Vitalia (badge with circular gradient icon `.pill-icon` + `.pill-text`, styled via `components/ui/FilterPills.css`). Used in Blog category filters, "Mi plan" resource filters, and `MoodCheckIn`.',
      },
    },
  },
  args: {
    activeCategoryId: null,
    showCount: true,
    showAllOption: true,
    counts: {
      productividad: 4,
      actividad: 5,
      alimentacion: 3,
      salud: 6,
    },
  },
  argTypes: {
    showCount: { control: 'boolean' },
    showAllOption: { control: 'boolean' },
    activeCategoryId: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof CategoryPills>;

export const Interactive: Story = {
  render: (args) => {
    const [active, setActive] = useState<string | null>(args.activeCategoryId ?? null);
    return (
      <CategoryPills
        {...args}
        activeCategoryId={active}
        onSelectCategory={setActive}
      />
    );
  },
};

export const WithoutCountsOrAll: Story = {
  args: {
    showCount: false,
    showAllOption: false,
    activeCategoryId: 'actividad',
  },
  render: (args) => {
    const [active, setActive] = useState<string | null>(args.activeCategoryId ?? null);
    return (
      <CategoryPills
        {...args}
        activeCategoryId={active}
        onSelectCategory={setActive}
      />
    );
  },
};
