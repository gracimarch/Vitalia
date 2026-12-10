import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import FaqList from '@/components/ui/FaqList';
import '@/app/landing.css';

const meta: Meta<typeof FaqList> = {
  title: 'Organisms/FaqList',
  component: FaqList,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '1rem' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof FaqList>;

export const Default: Story = {};
