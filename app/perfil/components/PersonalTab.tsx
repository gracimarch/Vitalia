'use client';

import { useMemo } from 'react';
import {
  CalendarDaysIcon,
  ContactIcon,
  GlobeIcon,
  MailIcon,
  UserRoundIcon,
} from '@animateicons/react/lucide';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import {
  COUNTRY_OPTIONS,
  GENDER_OPTIONS,
  ensureOption,
  type FieldErrors,
  type ProfileDraft,
} from '@/lib/user-profile';
import {
  ChoicePills,
  Field,
  ProfileSection,
  TextInput,
} from './controls';

export type PersonalField =
  | 'firstName'
  | 'lastName'
  | 'country'
  | 'age'
  | 'gender';

export default function PersonalTab({
  draft,
  errors,
  email,
  memberSince,
  onChange,
}: {
  draft: ProfileDraft;
  errors: FieldErrors;
  email: string;
  memberSince: string;
  onChange: (field: PersonalField, value: string) => void;
}) {
  const countryOptions = useMemo(
    () => ensureOption(COUNTRY_OPTIONS, draft.country),
    [draft.country],
  );

  return (
    <>
      <ProfileSection
        icon={<UserRoundIcon size={17} />}
        title="Datos personales"
        description="Así te acompañamos y personalizamos tu experiencia en Vitalia."
        tone="purple"
      >
        <div className="profile-grid">
          <TextInput
            id="profile-first-name"
            label="Nombre"
            value={draft.firstName}
            onChange={(value) => onChange('firstName', value)}
            error={errors.firstName}
            hint="El nombre que verás en tu espacio personal."
            autoComplete="given-name"
            maxLength={60}
            required
          />

          <TextInput
            id="profile-last-name"
            label="Apellido"
            value={draft.lastName}
            onChange={(value) => onChange('lastName', value)}
            error={errors.lastName}
            hint="Opcional."
            autoComplete="family-name"
            maxLength={80}
          />

          <Field
            id="profile-country"
            label="País"
            error={errors.country}
            hint="Opcional."
          >
            <Select
              id="profile-country"
              value={draft.country}
              onValueChange={(value) => onChange('country', value)}
              hasError={Boolean(errors.country)}
            >
              <SelectTrigger aria-label="País">
                <span className="profile-select-leading" aria-hidden>
                  <GlobeIcon size={15} />
                </span>
                <SelectValue placeholder="Selecciona tu país (opcional)" />
              </SelectTrigger>
              <SelectContent>
                {countryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <TextInput
            id="profile-age"
            label="Edad"
            value={draft.age}
            onChange={(value) => onChange('age', value)}
            error={errors.age}
            hint="Nos ayuda a adaptar la intensidad de tus rutinas."
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="age"
            maxLength={3}
            required
          />

          <Field
            id="profile-gender"
            label="Género"
            error={errors.gender}
            hint="Opcional."
            group
            className="profile-field--full"
          >
            <ChoicePills
              name="gender"
              options={GENDER_OPTIONS}
              value={draft.gender}
              onChange={(value) => onChange('gender', value)}
              ariaLabel="Género"
            />
          </Field>
        </div>
      </ProfileSection>

      <ProfileSection
        icon={<MailIcon size={17} />}
        title="Cuenta vinculada"
        description="El correo y la fecha de alta se gestionan de forma segura desde tu cuenta."
        tone="teal"
      >
        <div className="profile-account-list">
          <div className="profile-account-row">
            <span className="profile-account-icon" aria-hidden>
              <MailIcon size={17} />
            </span>
            <div className="profile-account-info">
              <span className="profile-account-label">Correo electrónico</span>
              <span className="profile-account-value">{email || 'Sin correo asociado'}</span>
            </div>
            <span className="profile-readonly-tag">Gestionado por tu cuenta</span>
          </div>

          <div className="profile-account-row">
            <span className="profile-account-icon" aria-hidden>
              <CalendarDaysIcon size={17} />
            </span>
            <div className="profile-account-info">
              <span className="profile-account-label">Miembro desde</span>
              <span className="profile-account-value">{memberSince}</span>
            </div>
          </div>

          <div className="profile-account-row">
            <span className="profile-account-icon" aria-hidden>
              <ContactIcon size={17} />
            </span>
            <div className="profile-account-info">
              <span className="profile-account-label">Privacidad</span>
              <span className="profile-account-value">
                Tus datos se guardan de forma privada en tu cuenta Vitalia.
              </span>
            </div>
          </div>
        </div>
      </ProfileSection>
    </>
  );
}
