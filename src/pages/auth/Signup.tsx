import * as React from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { authService } from '@/services/authService';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, USER_ROLES } from '@/types/user';
import { cn } from '@/lib/utils';

/**
 * Password policy, expressed once and used for both validation and the live
 * strength meter, so the rules the user is shown are exactly the rules enforced.
 */
const PASSWORD_RULES = [
  { id: 'length', label: 'At least 12 characters', test: (value: string) => value.length >= 12 },
  { id: 'upper', label: 'An uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { id: 'lower', label: 'A lowercase letter', test: (value: string) => /[a-z]/.test(value) },
  { id: 'digit', label: 'A number', test: (value: string) => /\d/.test(value) },
  { id: 'symbol', label: 'A symbol', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

const schema = z
  .object({
    name: z.string().min(2, 'Enter your full name.'),
    email: z
      .string()
      .min(1, 'Enter your work email address.')
      .email('That does not look like a valid email address.'),
    department: z.string().min(2, 'Enter your department.'),
    requestedRole: z.string().min(1, 'Select the role you need.'),
    password: z
      .string()
      .refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), {
        message: 'The password does not meet every requirement below.',
      }),
    confirmPassword: z.string().min(1, 'Re-enter the password.'),
    acceptedTerms: z.boolean().refine((value) => value, {
      message: 'You must accept the data handling policy to request access.',
    }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The two passwords do not match.',
  });

type FormValues = z.infer<typeof schema>;

export default function Signup() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      department: '',
      requestedRole: 'qa-engineer',
      password: '',
      confirmPassword: '',
      acceptedTerms: false,
    },
  });

  const password = watch('password');
  const role = watch('requestedRole');
  const acceptedTerms = watch('acceptedTerms');

  const onSubmit = async (values: FormValues) => {
    const result = await authService.signup(values);
    setSubmitted(result.email);
  };

  if (submitted) {
    return (
      <div>
        <div
          className="flex size-10 items-center justify-center rounded-full bg-healthy-soft text-healthy"
          aria-hidden="true"
        >
          <CheckCircle2 className="size-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Access requested</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We have sent your request to the platform administrators. You will receive an email at{' '}
          <span className="font-medium text-foreground">{submitted}</span> once your account is approved and
          your role is provisioned.
        </p>
        <Button asChild variant="outline" className="mt-6 w-full">
          <Link to="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">Request access</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        New accounts are approved by a platform administrator before activation.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <Field label="Full name" htmlFor="name" required error={errors.name?.message}>
          <Input id="name" autoComplete="name" invalid={Boolean(errors.name)} {...register('name')} />
        </Field>

        <Field label="Work email" htmlFor="email" required error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="name@nexgen-aero.com"
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>

        <Field label="Department" htmlFor="department" required error={errors.department?.message}>
          <Input
            id="department"
            placeholder="Environmental Test Lab"
            invalid={Boolean(errors.department)}
            {...register('department')}
          />
        </Field>

        <div className="space-y-1.5">
          <label htmlFor="requestedRole" className="text-xs font-medium">
            Requested role
            <span aria-hidden="true" className="ml-0.5 text-critical">
              *
            </span>
          </label>
          <Select value={role} onValueChange={(value) => setValue('requestedRole', value)}>
            <SelectTrigger id="requestedRole">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {USER_ROLES.filter((entry) => entry !== 'admin').map((entry) => (
                <SelectItem key={entry} value={entry}>
                  {ROLE_LABELS[entry]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {ROLE_DESCRIPTIONS[role as keyof typeof ROLE_DESCRIPTIONS] ?? ''}
          </p>
        </div>

        <Field label="Password" htmlFor="password" required error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
            {...register('password')}
          />
        </Field>

        <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(password ?? '');
            return (
              <li
                key={rule.id}
                className={cn(
                  'flex items-center gap-1.5 text-2xs',
                  met ? 'text-healthy' : 'text-muted-foreground',
                )}
              >
                <span
                  className={cn('size-1.5 shrink-0 rounded-full', met ? 'bg-healthy' : 'bg-border')}
                  aria-hidden="true"
                />
                {rule.label}
                <span className="sr-only">{met ? ' — met' : ' — not yet met'}</span>
              </li>
            );
          })}
        </ul>

        <Field
          label="Confirm password"
          htmlFor="confirmPassword"
          required
          error={errors.confirmPassword?.message}
        >
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
        </Field>

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed">
            <Checkbox
              className="mt-0.5"
              checked={acceptedTerms}
              onCheckedChange={(checked) => setValue('acceptedTerms', checked === true)}
            />
            <span>
              I understand that ESS measurement data is export-controlled and agree to the platform's data
              handling policy.
            </span>
          </label>
          {errors.acceptedTerms ? (
            <p role="alert" className="text-xs font-medium text-critical">
              {errors.acceptedTerms.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          <UserPlus aria-hidden="true" />
          Request access
        </Button>
      </form>

      <p className="mt-4 flex items-start gap-1.5 text-2xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
        Multi-factor authentication is enforced for all roles with write access.
      </p>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
