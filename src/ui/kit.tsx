/**
 * Shared building blocks. Tailwind classes for repeated controls live here
 * (instead of @apply), so every screen gets the same touch sizes and states.
 */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

/** Join class names, skipping falsy values. */
export const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ')

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  type?: 'button' | 'submit'
}

/** Text button, at least 48px tall. */
export function Button({
  variant = 'default',
  size = 'md',
  type,
  className,
  ...props
}: ButtonProps & { variant?: 'default' | 'primary' | 'danger'; size?: 'md' | 'sm' }) {
  return (
    <button
      type={type === 'submit' ? 'submit' : 'button'}
      className={cx(
        'rounded-card border font-semibold active:brightness-[0.92] disabled:opacity-40',
        size === 'md' ? 'min-h-12 px-[18px]' : 'min-h-10 px-3 text-sm',
        variant === 'primary' ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface',
        variant === 'danger' && 'text-danger',
        className,
      )}
      {...props}
    />
  )
}

/** Square 48px icon button; always give it an aria-label. */
export function IconButton({
  className,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & { 'aria-label': string }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-12 min-w-12 items-center justify-center rounded-card text-[1.2rem] active:bg-line disabled:opacity-30',
        className,
      )}
      {...props}
    />
  )
}

/** Pill toggle; pressed state comes from aria-pressed. */
export function Chip({
  className,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'>) {
  return (
    <button
      type="button"
      className={cx(
        'min-h-12 min-w-12 rounded-full border border-line bg-surface px-4',
        'aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent',
        className,
      )}
      {...props}
    />
  )
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>
}

/** Amount pill like "2×" or "500 g". */
export function AmountBadge({ children }: { children: ReactNode }) {
  return (
    <span
      data-testid="amount"
      className="ml-2 flex-none whitespace-nowrap rounded-full border border-line bg-bg px-2 py-0.5 text-sm font-semibold tabular-nums"
    >
      {children}
    </span>
  )
}

/** Count pill used on tabs and jump chips. */
export function CountBadge({
  tone = 'accent',
  children,
  ...props
}: {
  tone?: 'accent' | 'needed'
  children: ReactNode
  'data-testid'?: string
}) {
  return (
    <span
      className={cx(
        'min-w-[22px] rounded-full px-1.5 text-center text-xs leading-[22px] font-bold',
        tone === 'accent' ? 'bg-accent text-on-accent' : 'bg-needed-line text-white',
      )}
      {...props}
    >
      {children}
    </span>
  )
}

/** Bordered text input, 48px tall. */
export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        'h-12 min-w-0 flex-1 rounded-card border-2 border-line bg-surface px-3 focus:border-accent focus:outline-none',
        className,
      )}
      {...props}
    />
  )
}

/** Labelled group of controls (tag pickers, amount). */
export function Field({ legend, children }: { legend: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-2 font-semibold">{legend}</legend>
      {children}
    </fieldset>
  )
}

/**
 * Uppercase section header row. `sticky` pins it under the app's sticky top
 * bar (whose height App publishes as --sticky-h) while its section scrolls.
 */
export function SectionHeader({
  title,
  sub,
  aside,
  sticky,
}: {
  title: ReactNode
  sub?: ReactNode
  aside?: ReactNode
  sticky?: boolean
}) {
  return (
    <header
      data-section-header
      className={cx(
        'flex min-h-11 items-center gap-2 px-1',
        sticky && 'sticky top-(--sticky-h) z-[5] bg-bg',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col py-1">
        <h2 className="truncate text-base font-bold tracking-[0.04em] text-muted uppercase">
          {title}
        </h2>
        {sub && <span className="text-sm text-muted">{sub}</span>}
      </div>
      {aside}
    </header>
  )
}

/** White rounded list container. */
export function Card({ children }: { children: ReactNode }) {
  return <ul className="overflow-hidden rounded-card border border-line bg-surface">{children}</ul>
}
