import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import Header from '@/components/layout/Header';

const meta: Meta<typeof Header> = {
  title: 'Organisms/Header',
  component: Header,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof Header>;

export const DefaultCream: Story = {
  parameters: {
    nextjs: {
      navigation: {
        pathname: '/blog',
      },
    },
  },
};

export const TransparentLandingHero: Story = {
  parameters: {
    nextjs: {
      navigation: {
        pathname: '/',
      },
    },
  },
  decorators: [
    (Story) => (
      <div
        style={{
          minHeight: 240,
          background: 'linear-gradient(160deg, #7b46b8 0%, #c96f5e 100%)',
        }}
      >
        <Story />
      </div>
    ),
  ],
};
