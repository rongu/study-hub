'use client';
import { useEffect, useState } from 'react';
import { Button } from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';
import { useTranslation } from 'react-i18next';

/**
 * Per BasicDesign/require-language.md:
 *  - Toggle only between VI <-> JA.
 *  - When current = en/other, label shows "VN" and click goes to "ja".
 */
export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Always render the same label on the server to avoid hydration mismatch.
  const lang = mounted ? i18n.language : 'vi';
  const label = lang === 'ja' ? 'JA' : 'VN';
  const next = lang === 'vi' ? 'ja' : 'vi';

  const onClick = () => {
    i18n.changeLanguage(next);
  };

  return (
    <Button
      onClick={onClick}
      size="small"
      startIcon={<LanguageIcon fontSize="small" />}
      sx={{
        color: '#344767',
        textTransform: 'none',
        minWidth: 60,
        fontWeight: 600,
      }}
    >
      {label}
    </Button>
  );
}
