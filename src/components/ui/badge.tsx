import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-2xs font-semibold ' +
    'leading-none transition-colors [&_svg]:size-3 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        'primary-soft': 'border-primary-border bg-primary-soft text-primary',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'border-border bg-transparent text-foreground',
        muted: 'border-transparent bg-muted text-muted-foreground',
        healthy: 'border-healthy-border bg-healthy-soft text-healthy',
        warning: 'border-warning-border bg-warning-soft text-warning',
        critical: 'border-critical-border bg-critical-soft text-critical',
        'critical-solid': 'border-critical bg-critical text-critical-foreground',
        info: 'border-info-border bg-info-soft text-info',
        ai: 'border-ai-border bg-ai-soft text-ai',
      },
      size: {
        default: 'h-5',
        sm: 'h-[1.125rem] px-1',
        lg: 'h-6 px-2 text-xs',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
