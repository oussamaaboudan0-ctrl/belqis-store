'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { loginSchema } from '@/lib/validators';
import { loginAction } from '@/actions/auth';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';

type Values = z.infer<typeof loginSchema>;

export function LoginForm() {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: Values) => {
    setError('');
    setLoading(true);
    try {
      // On success the action redirects to the dashboard; it only returns when login failed.
      const res = await loginAction(values);
      if (res?.error) setError(res.error);
    } catch {
      /* redirect in progress */
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <Field label="E-mail" error={errors.email?.message}>
        <Input type="email" autoComplete="username" {...register('email')} />
      </Field>
      <Field label="Mot de passe" error={errors.password?.message}>
        <Input type="password" autoComplete="current-password" {...register('password')} />
      </Field>
      {error && (
        <p role="alert" className="bg-red-50 px-4 py-3 text-sm text-sale">
          {error}
        </p>
      )}
      <Button type="submit" variant="gold" loading={loading} className="w-full py-4">
        Se connecter
      </Button>
    </form>
  );
}
