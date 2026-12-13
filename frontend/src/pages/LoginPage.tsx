import { Link, Navigate, type To, useLocation } from 'react-router';

import { useAuth } from '../auth/authContext';
import { validateLogin } from '../auth/validation';
import { Page } from '../components/layout/Page';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Field';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';

export function LoginPage() {
  const { user, login } = useAuth();
  const state = useLocation().state as { from?: To } | null;
  const { form, field, formError, isSending } = useForm({
    initialValues: { email: '', password: '' },
    validate: validateLogin,
    send: ({ email, password }) => login({ email: email.trim(), password }),
  });

  // The route guards remember the page that the person wanted.
  if (user) return <Navigate to={state?.from ?? '/'} replace />;

  return (
    <Page title="Log in" data-testid="login-page">
      <Card className="max-w-md">
        <form {...form} className="grid gap-5">
          <FormError data-testid="login-error">{formError}</FormError>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            data-testid="login-email"
            {...field('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            data-testid="login-password"
            {...field('password')}
          />
          <Button type="submit" loading={isSending} data-testid="login-submit">
            Log in
          </Button>
        </form>
        <p className="mt-6">
          New here?{' '}
          <Link
            to="/register"
            state={state}
            className="font-semibold text-cobalt-deep underline underline-offset-4"
            data-testid="login-register-link"
          >
            Create an account
          </Link>
        </p>
      </Card>
    </Page>
  );
}
