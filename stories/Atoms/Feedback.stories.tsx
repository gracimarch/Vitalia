import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { Banner, Toast } from '@/components/ui/Feedback';

const meta: Meta<typeof Banner> = {
  title: 'Atoms/Feedback',
  component: Banner,
  tags: ['autodocs'],
  args: {
    tone: 'info',
    title: 'Modo de demostración',
    children: 'Tus cambios se guardarán localmente en este dispositivo.',
  },
  argTypes: {
    tone: {
      control: 'select',
      options: ['info', 'success', 'warning', 'error'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Banner>;

export const InfoBanner: Story = {};

export const AllBannerTones: Story = {
  render: () => (
    <div style={{ maxWidth: 540 }}>
      <Banner tone="info" title="Información">
        Puedes actualizar tus preferencias en cualquier momento.
      </Banner>
      <Banner tone="success" title="Perfil actualizado">
        Tus recomendaciones ya reflejan tus nuevos objetivos.
      </Banner>
      <Banner tone="warning" title="Revisa tu horario">
        Los recordatorios requieren permisos de notificación.
      </Banner>
      <Banner tone="error" title="No pudimos guardar">
        Verifica tu conexión a internet e inténtalo de nuevo.
      </Banner>
    </div>
  ),
};

export const ToastVariants: StoryObj<typeof Toast> = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: 200 }}>
      <div style={{ position: 'relative', height: 56 }}>
        <Toast
          type="success"
          message="Cambios guardados correctamente."
          onClose={fn()}
        />
      </div>
    </div>
  ),
};
