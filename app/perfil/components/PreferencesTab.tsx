'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { BellRingIcon } from '@animateicons/react/lucide/bell-ring-icon';
import { ClockIcon } from '@animateicons/react/lucide/clock-icon';
import { CookieIcon } from '@animateicons/react/lucide/cookie-icon';
import { MailIcon } from '@animateicons/react/lucide/mail-icon';
import { PaletteIcon } from '@animateicons/react/lucide/palette-icon';
import { SquareIcon } from '@animateicons/react/lucide/square-icon';
import { Volume2Icon } from '@animateicons/react/lucide/volume-2-icon';
import { ZapIcon } from '@animateicons/react/lucide/zap-icon';
import {
  getConsentServerSnapshot,
  getConsentSnapshot,
  openCookieSettings,
  subscribeConsent,
} from '@/lib/consent';
import type {
  FieldErrors,
  ProfileDraft,
  ProfilePreferences,
} from '@/lib/user-profile';
import { VOICE_DEMO_TEXT } from '@/lib/routine-speech';
import {
  DEFAULT_VOICE,
  VoiceService,
  getVoicePreference,
  isVoiceId,
  setVoicePreference,
  subscribeVoicePreference,
  VOICE_OPTIONS,
} from '@/lib/voice';
import {
  DEFAULT_THEME,
  THEME_OPTIONS,
  getThemePreference,
  isThemePreference,
  setThemePreference,
  subscribeThemePreference,
} from '@/lib/theme';
import {
  DEFAULT_VISUAL_EFFECTS,
  VISUAL_EFFECTS_OPTIONS,
  getVisualEffectsPreference,
  isVisualEffectsMode,
  setVisualEffectsPreference,
  subscribeVisualEffectsPreference,
} from '@/lib/visual-effects';
import { Button } from '@/components/ui/Button';
import { ProfileSection, TextInput, Toggle } from './controls';
import { ChoiceCards } from '@/components/ui/FormControls';

export default function PreferencesTab({
  draft,
  errors,
  onChange,
}: {
  draft: ProfileDraft;
  errors: FieldErrors;
  onChange: (
    key: keyof ProfilePreferences,
    value: boolean | string,
  ) => void;
}) {
  const { preferences } = draft;
  const voice = useSyncExternalStore(
    subscribeVoicePreference,
    getVoicePreference,
    () => DEFAULT_VOICE,
  );
  const theme = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    () => DEFAULT_THEME,
  );
  const visualEffects = useSyncExternalStore(
    subscribeVisualEffectsPreference,
    getVisualEffectsPreference,
    () => DEFAULT_VISUAL_EFFECTS,
  );
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  );
  const canPersistDevicePreferences = Boolean(consent?.preferences);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  useEffect(() => {
    VoiceService.onSpeakingStateChange = setIsPreviewPlaying;
    return () => {
      if (VoiceService.onSpeakingStateChange === setIsPreviewPlaying) {
        VoiceService.onSpeakingStateChange = null;
      }
      VoiceService.stop();
    };
  }, []);

  const changeVoice = (value: string) => {
    if (!isVoiceId(value)) return;
    if (isPreviewPlaying) {
      VoiceService.stop();
    }
    setVoicePreference(value);
  };

  const changeTheme = (value: string) => {
    if (!isThemePreference(value)) return;
    setThemePreference(value);
  };

  const changeVisualEffects = (value: string) => {
    if (!isVisualEffectsMode(value)) return;
    setVisualEffectsPreference(value);
  };

  const handleToggleVoicePreview = () => {
    if (isPreviewPlaying) {
      VoiceService.stop();
      setIsPreviewPlaying(false);
    } else {
      VoiceService.speak(VOICE_DEMO_TEXT);
    }
  };

  return (
    <>
      <ProfileSection
        icon={<BellRingIcon size={17} />}
        title="Recordatorios"
        description="Elige cuándo quieres que te animemos a volver a tu bienestar."
        tone="teal"
      >
        <div className="profile-toggle-list">
          <Toggle
            id="pref-daily-reminder"
            title="Recordatorio diario"
            description="Una señal amable para reservar un momento para ti cada día."
            checked={preferences.dailyReminder}
            onChange={(checked) => onChange('dailyReminder', checked)}
          />

          {preferences.dailyReminder ? (
            <div className="profile-time-row">
              <span className="profile-time-icon" aria-hidden>
                <ClockIcon size={17} />
              </span>
              <TextInput
                id="pref-reminder-time"
                label="Hora del recordatorio"
                type="time"
                value={preferences.reminderTime}
                onChange={(value) => onChange('reminderTime', value)}
                error={errors.reminderTime}
                className="profile-time-field"
              />
            </div>
          ) : null}

          <Toggle
            id="pref-weekly-summary"
            title="Resumen semanal"
            description="Un repaso de tus objetivos, hábitos y pequeños avances."
            checked={preferences.weeklySummary}
            onChange={(checked) => onChange('weeklySummary', checked)}
          />
        </div>
      </ProfileSection>

      <ProfileSection
        icon={<ClockIcon size={17} />}
        title="Horarios de comida"
        description="Personaliza la hora habitual de cada comida para verla reflejada en tus planes de dieta."
        tone="teal"
      >
        <div className="profile-grid">
          <TextInput
            id="pref-breakfast-time"
            label="Desayuno"
            type="time"
            value={preferences.breakfastTime}
            onChange={(value) => onChange('breakfastTime', value)}
            error={errors.breakfastTime}
          />
          <TextInput
            id="pref-lunch-time"
            label="Almuerzo"
            type="time"
            value={preferences.lunchTime}
            onChange={(value) => onChange('lunchTime', value)}
            error={errors.lunchTime}
          />
          <TextInput
            id="pref-snack-time"
            label="Snack"
            type="time"
            value={preferences.snackTime}
            onChange={(value) => onChange('snackTime', value)}
            error={errors.snackTime}
          />
          <TextInput
            id="pref-dinner-time"
            label="Cena"
            type="time"
            value={preferences.dinnerTime}
            onChange={(value) => onChange('dinnerTime', value)}
            error={errors.dinnerTime}
          />
        </div>
      </ProfileSection>

      <ProfileSection
        icon={<MailIcon size={17} />}
        title="Contenido y comunicaciones"
        description="Decide qué tipo de mensajes y sugerencias quieres recibir."
        tone="purple"
      >
        <div className="profile-toggle-list">
          <Toggle
            id="pref-personalized-tips"
            title="Consejos personalizados"
            description="Recomendaciones adaptadas a tus objetivos y a tu momento actual."
            checked={preferences.personalizedTips}
            onChange={(checked) => onChange('personalizedTips', checked)}
          />

          <Toggle
            id="pref-newsletter"
            title="Novedades por correo"
            description="Nuevos recursos, artículos y experiencias de Vitalia."
            checked={preferences.newsletter}
            onChange={(checked) => onChange('newsletter', checked)}
          />
        </div>
      </ProfileSection>

      <ProfileSection
        icon={<Volume2Icon size={17} />}
        title="Voz de las rutinas"
        description="Elige quién te acompaña durante el entrenamiento."
        tone="gold"
      >
        <ChoiceCards
          name="voice"
          options={VOICE_OPTIONS.map((option) => ({
            value: option.id,
            label: option.label,
            description: option.description,
          }))}
          value={voice}
          onChange={changeVoice}
          ariaLabel="Voz de las rutinas"
        />

        <div className="profile-voice-row">
          <Button
            type="button"
            variant="soft"
            size="sm"
            onClick={handleToggleVoicePreview}
            aria-pressed={isPreviewPlaying}
          >
            {isPreviewPlaying ? (
              <SquareIcon size={14} aria-hidden />
            ) : (
              <Volume2Icon size={15} aria-hidden />
            )}
            {isPreviewPlaying ? 'Detener muestra' : 'Escuchar muestra'}
          </Button>
          <span className="profile-inline-note">
            {canPersistDevicePreferences
              ? 'Se guarda en este dispositivo y se aplica al instante.'
              : 'Se aplica durante esta sesión. Activa la categoría Preferencias en cookies para recordarla en este dispositivo.'}
          </span>
        </div>
      </ProfileSection>

      <ProfileSection
        icon={<PaletteIcon size={17} />}
        title="Apariencia"
        description="Elige cómo se ve Vitalia en este dispositivo."
        tone="purple"
      >
        <ChoiceCards
          name="theme"
          options={THEME_OPTIONS.map((option) => ({
            value: option.id,
            label: option.label,
            description: option.description,
          }))}
          value={theme}
          onChange={changeTheme}
          ariaLabel="Tema de apariencia"
        />
        {!canPersistDevicePreferences && (
          <p className="profile-inline-note" style={{ marginTop: '0.65rem' }}>
            Se aplica durante esta sesión. Activa la categoría Preferencias en cookies para recordarla en este dispositivo.
          </p>
        )}
      </ProfileSection>

      <ProfileSection
        icon={<ZapIcon size={17} />}
        title="Efectos visuales y rendimiento"
        description="Desactiva shaders WebGL y animaciones pesadas para mejorar la fluidez en dispositivos de menor potencia."
        tone="orange"
      >
        <ChoiceCards
          name="visual-effects"
          options={VISUAL_EFFECTS_OPTIONS.map((option) => ({
            value: option.id,
            label: option.label,
            description: option.description,
          }))}
          value={visualEffects}
          onChange={changeVisualEffects}
          ariaLabel="Efectos visuales y rendimiento"
        />
        {!canPersistDevicePreferences && (
          <p className="profile-inline-note" style={{ marginTop: '0.65rem' }}>
            Se aplica durante esta sesión. Activa la categoría Preferencias en cookies para recordarla en este dispositivo.
          </p>
        )}
      </ProfileSection>

      <ProfileSection
        icon={<CookieIcon size={17} />}
        title="Privacidad y cookies"
        description="Revisa o modifica el consentimiento para preferencias locales y analítica anónima."
        tone="teal"
      >
        <div className="profile-setting-row">
          <div className="profile-setting-copy">
            <strong>Estado actual del consentimiento</strong>
            <p>
              Necesarias: activas · Preferencias:{' '}
              {consent?.preferences ? 'activas' : 'desactivadas'} · Analítica:{' '}
              {consent?.analytics ? 'activa' : 'desactivada'}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={openCookieSettings}
          >
            <CookieIcon size={15} aria-hidden />
            Gestionar cookies
          </Button>
        </div>
      </ProfileSection>
    </>
  );
}
