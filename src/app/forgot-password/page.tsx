'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PasswordRecoveryPanel } from '@/components/password-recovery-panel';
import { supabase } from '@/integrations/supabase/client';

const requestSchema = z.object({ email: z.string().trim().email('Enter a valid email address.') });
type RequestValues = z.infer<typeof requestSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RequestValues>({ resolver: zodResolver(requestSchema) });

  async function requestReset({ email }: RequestValues) {
    setError('');
    try {
      const redirectTo = new URL('/reset-password', window.location.origin).href;
      const result = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (result.error && result.error.code !== 'user_not_found') throw result.error;
      setSent(true);
    } catch {
      setError('Unable to request a reset link right now. Please try again later.');
    }
  }

  return <PasswordRecoveryPanel title={sent ? 'Check your inbox.' : 'Forgot your password?'}>
    {sent ? <p role="status">If an account exists for that email address, Supabase will send a password reset link. Check your spam folder if it does not arrive.</p> : <>
      <p>Enter the email address you use for PFOS to request a reset link.</p>
      <form onSubmit={handleSubmit(requestReset)}>
        <label>Email address<input type="email" autoComplete="email" required {...register('email')}/></label>
        {(errors.email?.message || error) && <small className="notice-text" role="alert">{errors.email?.message || error}</small>}
        <button className="button button-navy" disabled={isSubmitting}>{isSubmitting ? 'Sending…' : 'Send reset link'} <ArrowRight size={15}/></button>
      </form>
    </>}
    <Link className="switch-auth text-center" href="/#member">Back to member sign-in</Link>
  </PasswordRecoveryPanel>;
}
