'use client';
import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  IconButton,
  Box,
  Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslation } from 'react-i18next';
import { useCreateUser } from '@/hooks/useUsers';

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateUserModal({ open, onClose }: CreateUserModalProps) {
  const { t } = useTranslation();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createMut = useCreateUser();

  const handleSubmit = async () => {
    setError(null);
    if (!displayName || !email || password.length < 6) {
      setError(t('admin_create_user.validation'));
      return;
    }
    try {
      await createMut.mutateAsync({ displayName, email, password });
      setDisplayName('');
      setEmail('');
      setPassword('');
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('admin_create_user.error_generic'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle className="flex justify-between items-center" sx={{ color: '#344767', fontWeight: 600 }}>
        {t('admin_create_user.title')}
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box className="flex flex-col gap-3 pt-2">
          <TextField
            label={t('admin_create_user.display_name')}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            fullWidth
          />
          <TextField
            label={t('admin_create_user.email')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fullWidth
          />
          <TextField
            label={t('admin_create_user.password')}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            fullWidth
          />
          {error && <Alert severity="error">{error}</Alert>}
        </Box>
      </DialogContent>
      <DialogActions className="px-6 pb-4">
        <Button onClick={onClose} disabled={createMut.isPending} sx={{ textTransform: 'none' }}>
          {t('admin_create_user.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          className="argon-button-gradient"
          disabled={createMut.isPending}
          sx={{ textTransform: 'none' }}
        >
          {createMut.isPending ? t('admin_create_user.submitting') : t('admin_create_user.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
