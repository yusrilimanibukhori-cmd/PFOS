'use client';

import { FormEvent, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function ContactLeadForm() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true); setNotice('');
    const { error } = await supabase.from('contact_leads').insert({
      name: String(form.get('name') ?? '').trim(),
      email: String(form.get('email') ?? '').trim(),
      organization: String(form.get('organization') ?? '').trim() || null,
      phone: String(form.get('phone') ?? '').trim() || null,
      message: String(form.get('message') ?? '').trim(),
    });
    if (error) setNotice('We could not save your enquiry. Please try again or email info@kccspi.com.');
    else { formElement.reset(); setNotice('Thank you for reaching out. Our team will be in touch to continue the conversation.'); }
    setBusy(false);
  }

  return <form className="contact-form" onSubmit={submit}>
    <label>Your name<input required name="name" placeholder="Full name" maxLength={160}/></label>
    <label>Work email<input required type="email" name="email" placeholder="name@organisation.com" maxLength={320}/></label>
    <label>Organization<input name="organization" placeholder="Company or organisation" maxLength={200}/></label>
    <label>Phone<input type="tel" name="phone" placeholder="Include country code" maxLength={40}/></label>
    <label>A little about your enquiry<textarea required name="message" rows={3} placeholder="Share a few details about your project or enquiry" maxLength={5000}/></label>
    <button className="button button-navy" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'} <ArrowRight size={15}/></button>
    {notice && <small className="notice-text" role="status">{notice}</small>}
    <small>By submitting, you agree that KCCSPI may contact you about this enquiry.</small>
  </form>;
}
