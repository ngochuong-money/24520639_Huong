import type {
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';

import styles from './Button.module.css';

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
}

export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[
        styles.button,
        styles[variant],
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
