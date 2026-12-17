import type {
  HTMLAttributes,
} from 'react';

import styles from './Card.module.css';

type CardProps = HTMLAttributes<HTMLElement>;

export default function Card({
  children,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      role={props['aria-label'] || props['aria-labelledby'] ? 'region' : undefined}
      {...props}
      className={`${styles.card} ${className}`}
    >
      {children}
    </div>
  );
}
