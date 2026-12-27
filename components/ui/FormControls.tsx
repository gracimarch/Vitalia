'use client';

import { useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { useIconHover } from '@animateicons/react';
import { CheckIcon } from '@animateicons/react/lucide/check-icon';
import { CircleAlertIcon } from '@animateicons/react/lucide/circle-alert-icon';
import { EyeIcon } from '@animateicons/react/lucide/eye-icon';
import { EyeOffIcon } from '@animateicons/react/lucide/eye-off-icon';
import { SpringCheckIndicator, SpringRadioIndicator } from './SpringCheck';
import './FormControls.css';

export interface ChoiceOption {
  value: string;
  label: string;
  description?: string;
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

export interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  /** Use for radio/checkbox groups where `id` is not a single form control. */
  group?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  group,
  className,
  children,
}: FieldProps) {
  const labelContent = (
    <>
      {label}
      {required ? (
        <span className="ui-required" aria-hidden>
          {' '}
          *
        </span>
      ) : null}
    </>
  );

  return (
    <div
      className={`ui-field${error ? ' has-error' : ''}${
        className ? ` ${className}` : ''
      }`}
    >
      {group ? (
        <span className="ui-label" id={`${id}-label`}>
          {labelContent}
        </span>
      ) : (
        <label className="ui-label" htmlFor={id}>
          {labelContent}
        </label>
      )}
      {children}
      {error ? (
        <div className="ui-error" role="alert">
          <CircleAlertIcon size={12} aria-hidden />
          {error}
        </div>
      ) : hint ? (
        <p className="ui-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function FieldError({
  message,
  className,
}: {
  message?: string;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p
      className={`ui-field-error${className ? ` ${className}` : ''}`}
      role="alert"
    >
      {message}
    </p>
  );
}

export type TextInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  successMessage?: string;
  hint?: string;
  required?: boolean;
  variant?: 'default' | 'floating';
  passwordToggle?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'value' | 'onChange' | 'className'
>;

export function TextInput({
  id,
  label,
  value,
  onChange,
  error,
  successMessage,
  hint,
  required,
  variant = 'default',
  passwordToggle = false,
  inputRef,
  className,
  type,
  placeholder,
  ...inputProps
}: TextInputProps) {
  const [showPw, setShowPw] = useState(false);
  const pwIconHover = useIconHover();

  const passwordToggleButton = passwordToggle ? (
    <button
      type="button"
      className="ui-toggle-pw"
      onClick={() => setShowPw((prev) => !prev)}
      aria-label={showPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      {...pwIconHover.triggerProps}
    >
      {showPw ? (
        <EyeOffIcon ref={pwIconHover.ref} size={20} aria-hidden />
      ) : (
        <EyeIcon ref={pwIconHover.ref} size={20} aria-hidden />
      )}
    </button>
  ) : null;

  if (variant === 'floating') {
    const resolvedType = passwordToggle ? (showPw ? 'text' : 'password') : type;
    const inputEl = (
      <input
        {...inputProps}
        ref={inputRef}
        id={id}
        type={resolvedType}
        placeholder={placeholder ?? ' '}
        className={`ui-input${error ? ' has-error' : ''}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        required={required}
      />
    );

    return (
      <div
        className={`ui-field ui-field--floating${error ? ' has-error' : ''}${
          className ? ` ${className}` : ''
        }`}
      >
        <div
          className={`ui-input-wrap${passwordToggle ? ' ui-input-wrap--pw' : ''}`}
        >
          {inputEl}
          <label htmlFor={id}>{label}</label>
          {passwordToggleButton}
        </div>
        <FieldError message={error} />
        {successMessage ? (
          <p className="ui-field-success" role="status">
            {successMessage}
          </p>
        ) : null}
      </div>
    );
  }

  const resolvedType = passwordToggle ? (showPw ? 'text' : 'password') : type;
  const inputEl = (
    <input
      {...inputProps}
      ref={inputRef}
      id={id}
      type={resolvedType}
      placeholder={placeholder}
      className={`ui-input${error ? ' has-error' : ''}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={error ? true : undefined}
      required={required}
    />
  );

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      {passwordToggle ? (
        <div className="ui-input-wrap ui-input-wrap--pw">
          {inputEl}
          {passwordToggleButton}
        </div>
      ) : (
        inputEl
      )}
    </Field>
  );
}

export function ChoiceCards({
  name,
  options,
  value,
  onChange,
  columns = 2,
  ariaLabel,
}: {
  name: string;
  options: ChoiceOption[];
  value: string;
  onChange: (value: string) => void;
  columns?: 1 | 2;
  ariaLabel?: string;
}) {
  return (
    <div
      className={`ui-choice-grid${columns === 1 ? ' is-one-col' : ''}`}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const id = `${name}-${slugify(option.value)}`;
        const checked = value === option.value;
        return (
          <label
            key={option.value}
            htmlFor={id}
            className={`ui-choice-card${checked ? ' is-checked' : ''}`}
          >
            <input
              type="radio"
              id={id}
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
            />
            <SpringRadioIndicator checked={checked} boxSize={20} className="ui-choice-marker--spring-radio" />
            <span className="ui-choice-body">
              <span className="ui-choice-title">{option.label}</span>
              {option.description ? (
                <span className="ui-choice-desc">{option.description}</span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function ChoicePills({
  name,
  options,
  value,
  onChange,
  ariaLabel,
}: {
  name: string;
  options: ChoiceOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="ui-pill-group" role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => {
        const id = `${name}-${slugify(option.value)}`;
        const checked = value === option.value;
        return (
          <label
            key={option.value}
            htmlFor={id}
            className={`ui-pill${checked ? ' is-checked' : ''}`}
          >
            <input
              type="radio"
              id={id}
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
            />
            {checked ? <CheckIcon size={12} isAnimated={false} aria-hidden /> : null}
            {option.label}
          </label>
        );
      })}
    </div>
  );
}

export function CheckboxCards({
  name,
  options,
  values,
  onToggle,
  columns = 2,
  ariaLabel,
}: {
  name: string;
  options: ChoiceOption[];
  values: string[];
  onToggle: (value: string) => void;
  columns?: 1 | 2;
  ariaLabel?: string;
}) {
  return (
    <div
      className={`ui-choice-grid${columns === 1 ? ' is-one-col' : ''}`}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const id = `${name}-${slugify(option.value)}`;
        const checked = values.includes(option.value);
        return (
          <label
            key={option.value}
            htmlFor={id}
            className={`ui-choice-card ui-choice-card--check${
              checked ? ' is-checked' : ''
            }`}
          >
            <input
              type="checkbox"
              id={id}
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onToggle(option.value)}
            />
            <SpringCheckIndicator
              checked={checked}
              boxSize={20}
              boxRadius={6}
              className="ui-choice-marker--spring"
            />
            <span className="ui-choice-body">
              <span className="ui-choice-title">{option.label}</span>
              {option.description ? (
                <span className="ui-choice-desc">{option.description}</span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function CheckboxChips({
  name,
  options,
  values,
  onToggle,
  ariaLabel,
}: {
  name: string;
  options: ChoiceOption[];
  values: string[];
  onToggle: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="ui-chip-grid" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const id = `${name}-${slugify(option.value)}`;
        const checked = values.includes(option.value);
        return (
          <label
            key={option.value}
            htmlFor={id}
            className={`ui-chip${checked ? ' is-checked' : ''}`}
          >
            <input
              type="checkbox"
              id={id}
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onToggle(option.value)}
            />
            <SpringCheckIndicator
              checked={checked}
              boxSize={16}
              boxRadius={5}
              className="ui-chip-marker--spring"
            />
            {option.label}
          </label>
        );
      })}
    </div>
  );
}

export function Toggle({
  id,
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`ui-toggle-row${disabled ? ' is-disabled' : ''}`}>
      <div className="ui-toggle-copy">
        <label className="ui-toggle-title" htmlFor={id}>
          {title}
        </label>
        <p className="ui-toggle-desc">{description}</p>
      </div>
      <label className="ui-switch" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
        />
        <span className="ui-switch-track" aria-hidden>
          <span className="ui-switch-thumb" />
        </span>
      </label>
    </div>
  );
}
