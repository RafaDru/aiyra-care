import type { ButtonHTMLAttributes } from 'react'
import './context-help-button.css'

export type ContextHelpButtonProps = {
  'aria-label': string
  onClick: () => void
  title?: string
  className?: string
} & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'children' | 'onClick' | 'aria-label' | 'className' | 'title'
>

/** Circular ? chip for contextual help (disclaimer, hints) — app-wide. */
export function ContextHelpButton({
  'aria-label': ariaLabel,
  onClick,
  title,
  className,
  ...rest
}: ContextHelpButtonProps) {
  return (
    <button
      type="button"
      className={['context-help-button', className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      title={title ?? ariaLabel}
      onClick={onClick}
      {...rest}
    >
      ?
    </button>
  )
}