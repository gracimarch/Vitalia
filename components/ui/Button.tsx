'use client';

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import './Button.css';

export type ButtonVariant =
  | 'primary'
  | 'gradient'
  | 'secondary'
  | 'soft'
  | 'ghost'
  | 'danger';

export type ButtonTone =
  | 'violet'
  | 'turquoise'
  | 'orange'
  | 'white'
  | 'black'
  | 'violet-orange'
  | 'violet-turquoise';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';
export type ButtonShape = 'pill' | 'rounded';

interface BaseButtonProps {
  variant?: ButtonVariant;
  tone?: ButtonTone;
  size?: ButtonSize;
  shape?: ButtonShape;
  fullWidth?: boolean;
  loading?: boolean;
  loadingText?: string;
  className?: string;
  children: ReactNode;
}

type NativeButtonProps = BaseButtonProps & {
  href?: undefined;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>;

type LinkButtonProps = BaseButtonProps & {
  href: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>;

export type ButtonProps = NativeButtonProps | LinkButtonProps;

function buildClasses({
  variant = 'primary',
  tone = 'violet',
  size = 'md',
  shape = 'pill',
  fullWidth = false,
  className,
}: Pick<BaseButtonProps, 'variant' | 'tone' | 'size' | 'shape' | 'fullWidth' | 'className'>) {
  return [
    'ui-btn',
    `ui-btn--${variant}`,
    variant === 'gradient' ? `ui-btn--tone-${tone}` : '',
    `ui-btn--${size}`,
    `ui-btn--${shape}`,
    fullWidth ? 'ui-btn--full' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    tone = 'violet',
    size = 'md',
    shape = 'pill',
    fullWidth = false,
    loading = false,
    loadingText,
    className,
    children,
    ...rest
  } = props;

  const classes = buildClasses({ variant, tone, size, shape, fullWidth, className });

  if (typeof props.href === 'string') {
    const { href, ...anchorProps } = rest as Omit<
      LinkButtonProps,
      keyof BaseButtonProps
    >;

    return (
      <Link href={href} className={classes} {...anchorProps}>
        {children}
      </Link>
    );
  }

  const {
    href: _unusedHref,
    type = 'button',
    disabled,
    ...buttonProps
  } = rest as Omit<NativeButtonProps, keyof BaseButtonProps> & { href?: undefined };
  void _unusedHref;

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...buttonProps}
    >
      {loading ? (
        <>
          <span className="ui-btn-spinner" aria-hidden />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export default Button;
