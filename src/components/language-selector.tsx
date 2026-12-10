'use client';

import { useLanguage } from '@/components/language-provider';

export function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();
  return <label className="language-selector"><span className="sr-only">{t('language')}</span><select aria-label={t('language')} value={language} onChange={event => setLanguage(event.target.value as 'en' | 'id')}><option value="en">{t('english')}</option><option value="id">{t('indonesian')}</option></select></label>;
}
