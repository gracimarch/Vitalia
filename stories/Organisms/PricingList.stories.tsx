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
      <div className="landing-pricing" style={{ paddingBlock: '3rem' }}>
        <div
          className="landing-section-head landing-section-head--center landing-pricing-head"
          style={{ marginBottom: '2.5rem' }}
        >
          <h2 className="landing-section-title">
            Tu bienestar,{' '}
            <span className="landing-pricing-accent">a tu manera</span>
          </h2>
          <p className="landing-section-lead">
            Empieza gratis, avanza a tu ritmo y cambia cuando lo necesites.
          </p>
        </div>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof PricingList>;

export const Default: Story = {};
