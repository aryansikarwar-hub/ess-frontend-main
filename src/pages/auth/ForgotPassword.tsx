import * as React from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, MailCheck, SendHorizonal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { authService } from '@/services/authService';

const schema = z.object({
  email: z.string().min(1, 'Enter your work email address.').email('That does not look like a valid email address.'),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPassword() {
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const onSubmit = async (values: FormValues) => {
    await authService.forgotPassword(values);
    // Always report success, whether or not the address exists. Confirming
    // which emails have accounts is an account-enumeration vulnerability.
    setSentTo(values.email);
  };

  if (sentTo) {
    return (
      <div>
        <div
          className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary"
          aria-hidden="true"
        >
          <MailCheck className="size-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Check your inbox</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If an account exists for <span className="font-medium text-foreground">{sentTo}</span>, we have sent
          a reset link. It expires in 30 minutes.
        </p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Nothing arrived? Check your spam folder, or contact your platform administrator — reset emails are
          suppressed for suspended accounts.
        </p>

        <div className="mt-6 space-y-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void onSubmit({ email: getValues('email') })}
          >
            Resend link
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link to="/login">
              <ArrowLeft aria-hidden="true" />
              Back to sign in
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter your work email and we will send you a link to set a new password.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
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

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          <SendHorizonal aria-hidden="true" />
          Send reset link
        </Button>
      </form>

      <Button asChild variant="ghost" className="mt-4 w-full">
        <Link to="/login">
          <ArrowLeft aria-hidden="true" />
          Back to sign in
        </Link>
      </Button>
    </div>
  );
}
