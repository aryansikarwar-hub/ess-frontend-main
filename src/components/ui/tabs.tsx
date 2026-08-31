import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

const Tabs = TabsPrimitive.Root;

/**
 * Two visual treatments:
 *  - `underline` for page-level navigation (Lot Details, Component Details)
 *  - `pill` for in-panel switches (chart range, model selection)
 */
const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & { variant?: 'underline' | 'pill' }
>(({ className, variant = 'underline', ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    data-variant={variant}
    className={cn(
      'no-scrollbar flex items-center overflow-x-auto',
      variant === 'underline' && 'h-10 gap-1 border-b border-border',
      variant === 'pill' && 'h-8 gap-0.5 rounded-md border border-border bg-muted p-0.5',
      className,
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap text-sm font-medium',
      'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      'disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
      // Underline — the parent list carries `data-variant`, so each trigger
      // styles itself from the ancestor rather than needing its own prop.
      '[[data-variant=underline]_&]:relative [[data-variant=underline]_&]:h-10 [[data-variant=underline]_&]:rounded-none',
      '[[data-variant=underline]_&]:border-b-2 [[data-variant=underline]_&]:border-transparent',
      '[[data-variant=underline]_&]:px-3 [[data-variant=underline]_&]:pb-2.5 [[data-variant=underline]_&]:pt-2',
      '[[data-variant=underline]_&]:text-muted-foreground [[data-variant=underline]_&:hover]:text-foreground',
      '[[data-variant=underline]_&[data-state=active]]:border-primary [[data-variant=underline]_&[data-state=active]]:text-foreground',
      // Pill
      '[[data-variant=pill]_&]:h-7 [[data-variant=pill]_&]:rounded [[data-variant=pill]_&]:px-2.5',
      '[[data-variant=pill]_&]:text-xs [[data-variant=pill]_&]:text-muted-foreground',
      '[[data-variant=pill]_&[data-state=active]]:bg-card [[data-variant=pill]_&[data-state=active]]:text-foreground',
      '[[data-variant=pill]_&[data-state=active]]:shadow-sm',
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn('focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

/** Small count chip rendered inside a tab label. */
function TabCount({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-0.5 rounded bg-muted px-1 py-px text-2xs font-semibold text-muted-foreground">
      {children}
    </span>
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, TabCount };
