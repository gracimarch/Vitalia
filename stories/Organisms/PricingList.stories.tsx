import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import PricingList from '@/components/ui/PricingList';
import '@/app/landing.css';

const meta: Meta<typeof PricingList> = {
  title: 'Organisms/PricingList',
  component: PricingList,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => (
      <div style={{ paddingBlock: '2rem' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof PricingList>;

export const Default: Story = {};
