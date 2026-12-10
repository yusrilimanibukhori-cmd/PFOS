'use client';

import { useLanguage } from '@/components/language-provider';

export function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  return <label className="language-selector"><span className="sr-only">Language</span><select aria-label="Language" value={language} onChange={event => setLanguage(event.target.value as 'en' | 'id')}><option value="en">🇬🇧 English</option><option value="id">🇮🇩 Bahasa Indonesia</option></select></label>;
}
