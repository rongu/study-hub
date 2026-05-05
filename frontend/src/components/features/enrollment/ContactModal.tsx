'use client';
import { Dialog, DialogContent, DialogTitle, IconButton, Typography, Box, Button } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import EmailIcon from '@mui/icons-material/Email';
import { useTranslation } from 'react-i18next';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ContactModal({ open, onClose }: ContactModalProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle className="flex justify-between items-center" sx={{ color: '#344767', fontWeight: 600 }}>
        {t('detail.register_modal_title')}
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box className="text-center py-4">
          <EmailIcon sx={{ fontSize: 48, color: '#1A73E8', mb: 2 }} />
          <Typography sx={{ color: '#344767', mb: 2 }}>
            {t('detail.register_modal_desc')}
          </Typography>
          <Typography variant="body2" sx={{ color: '#7B809A', mb: 3 }}>
            {t('detail.contact_email_label')}: <strong>admin@videohub.com</strong>
          </Typography>
          <Button onClick={onClose} className="argon-button-gradient" sx={{ textTransform: 'none' }}>
            {t('detail.understood')}
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}