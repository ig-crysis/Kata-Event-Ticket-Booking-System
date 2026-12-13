import { Link, Navigate, useLocation } from 'react-router';

import { useAuth } from '../auth/authContext';
import { validateRegistration } from '../auth/validation';
import { Page } from '../components/layout/Page';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Field';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';

export function RegisterPage() {
  const { user, register } = useAuth();
  const location = useLocation();
  const { form, field, formError, isSending } = useForm({
    initialValues: { name: '', email: '', password: '', confirmPassword: '' },
    validate: validateRegistration,
    send: ({ name, email, password }) =>
      register({ name: name.trim(), email: email.trim(), password }),
    fieldOfCode: { EMAIL_TAKEN: 'email' },
  });

  if (user) return <Navigate to="/" replace />;

  return (
    <Page title="Create an account" data-testid="register-page">
      <Card className="max-w-md">
        <form {...form} className="grid gap-5">
          <FormError data-testid="register-error">{formError}</FormError>
          <Input label="Name" autoComplete="name" data-testid="register-name" {...field('name')} />
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            data-testid="register-email"
            {...field('email')}
          />
          <Input
            label="Password"
            type="password"
            hint="At least 8 characters"
            autoComplete="new-password"
            data-testid="register-password"
            {...field('password')}
          />
          <Input
            label="Repeat password"
            type="password"
            autoComplete="new-password"
            data-testid="register-confirm-password"
            {...field('confirmPassword')}
          />
          <Button type="submit" loading={isSending} data-testid="register-submit">
            Create account
          </Button>
        </form>
        <p className="mt-6">
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state as unknown} // The page to return to after the login.
            className="font-semibold text-cobalt-deep underline underline-offset-4"
            data-testid="register-login-link"
          >
            Log in
          </Link>
        </p>
      </Card>
    </Page>
  );
}
