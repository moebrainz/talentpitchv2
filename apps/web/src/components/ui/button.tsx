import { cva, type VariantProps } from 'class-variance-authority';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/format';

export const buttonStyles = cva(
  'inline-flex items-center justify-center gap-2 rounded-control text-center font-semibold leading-tight transition-colors disabled:opacity-55 aria-disabled:opacity-55 [&_svg]:size-[1.15em] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-pitch-700 text-white hover:bg-pitch-800',
        secondary: 'border border-field bg-white text-ink hover:border-ink hover:bg-wash',
        ghost: 'text-pitch-700 hover:bg-pitch-50',
        danger: 'bg-danger-700 text-white hover:bg-danger-700/90',
        onDark: 'bg-white text-pitch-900 hover:bg-pitch-100',
        outlineOnDark: 'border border-white/60 text-white hover:border-white hover:bg-white/10',
      },
      size: {
        sm: 'min-h-10 px-3.5 py-1.5 text-sm',
        md: 'min-h-11 px-5 py-2',
        lg: 'min-h-13 px-6 py-3 text-lg',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
type Styles = VariantProps<typeof buttonStyles>;

export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & Styles) {
  return <button type={type} className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Styles) {
  return <Link className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
