import type { ComponentPropsWithoutRef } from 'react'
import styles from './Button.module.css'

// Day 8 – union types: only these variants and sizes compile
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md'

// Day 8 – extending the built-in props: Button accepts every attribute a <button> does (onClick, disabled, type, aria-*…)
interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...rest }: ButtonProps) {
  // Day 9 – styles: CSS Modules turn these class names into unique ones, so they can't clash with other components
  const classes = [styles.button, styles[variant], styles[size], className].filter(Boolean).join(' ')

  // `type="button"` by default so a Button inside a <form> doesn't submit it by accident; `children` arrives inside ...rest
  return <button type={type} className={classes} {...rest} />
}
