'use client';
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <Box
      component="footer"
      className="text-center py-6 border-t border-gray-200"
      sx={{ borderTop: '1px solid #E9ECEF', mt: 4 }}
    >
      <Typography variant="body2" sx={{ color: '#7B809A' }}>
        © 2026 {t('footer.slogan')}
      </Typography>
    </Box>
  );
}