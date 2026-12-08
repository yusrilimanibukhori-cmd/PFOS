'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PasswordRecoveryPanel } from '@/components/password-recovery-panel';
import { passwordRecoveryUser, supabase } from '@/integrations/supabase/client';

const resetSchema = z.object({
  password: z.string().min(8, 'Choose a password with at least 8 characters.'),
  confirmation: z.string(),
}).refine(values => values.password === values.confirmation, { path: ['confirmation'], message: 'The passwords do not match.' });
type ResetValues = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const [recoveryUser, setRecoveryUser] = useState<string | null | undefined>(undefined);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) });

  useEffect(() => {
    let active = true;
    void passwordRecoveryUser.then(userId => { if (active) setRecoveryUser(userId); });
    return () => { active = false; };
  }, []);

  async function updatePassword({ password }: ResetValues) {
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!recoveryUser || session?.user.id !== recoveryUser) { setRecoveryUser(null); return; }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) { setError(updateError.message); return; }
      reset();
      setUpdated(true);
    } catch {
      setError('Unable to update your password right now. Please try again.');
    }
  }

  const message = errors.password?.message || errors.confirmation?.message || error;
  return <PasswordRecoveryPanel title={updated ? 'Password updated.' : 'Choose a new password.'}>
    {updated ? <>
      <p role="status">Your new password has been saved.</p>
      <Link className="button button-navy" href="/#member">Continue to workspace <ArrowRight size={15}/></Link>
    </> : recoveryUser === undefined ? <p role="status">Checking your reset link…</p> : !recoveryUser ? <>
      <p role="alert">This reset link is invalid or has expired. Request a new link to continue.</p>
      <Link className="button button-navy" href="/forgot-password">Request a new link <ArrowRight size={15}/></Link>
    </> : <>
      <p>Choose a password with at least 8 characters for your PFOS account.</p>
      <form onSubmit={handleSubmit(updatePassword)}>
        <label>New password<input type="password" autoComplete="new-password" required {...register('password')}/></label>
        <label>Confirm new password<input type="password" autoComplete="new-password" required {...register('confirmation')}/></label>
        {message && <small className="notice-text" role="alert">{message}</small>}
        <button className="button button-navy" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Update password'} <ArrowRight size={15}/></button>
      </form>
      <Link className="switch-auth text-center" href="/forgot-password">Request a new link</Link>
    </>}
  </PasswordRecoveryPanel>;
}
