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
import { useCreateSession } from '@/hooks/useSessions';

interface SessionModalProps {
  open: boolean;
  onClose: () => void;
  courseId: number;
  nextOrderIndex: number;
}

export default function SessionModal({ open, onClose, courseId, nextOrderIndex }: SessionModalProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createMut = useCreateSession(courseId);
  const nextDisplayIndex = nextOrderIndex + 1;

  const handleSubmit = async () => {
    setError(null);
    if (!title.trim()) {
      setError(t('session_modal.err_title'));
      return;
    }
    try {
      await createMut.mutateAsync({ title: title.trim(), orderIndex: nextOrderIndex });
      setTitle('');
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('session_modal.err_generic'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle className="flex justify-between items-center" sx={{ color: '#344767', fontWeight: 600 }}>
        {t('session_modal.title_with_index', { n: nextDisplayIndex })}
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box className="flex flex-col gap-3 pt-2">
          <TextField
            label={t('session_modal.title_field')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            fullWidth
            autoFocus
          />
          <Alert severity="info" sx={{ '& .MuiAlert-message': { fontSize: 13 } }}>
            {t('session_modal.case_index_hint', { n: nextDisplayIndex })}
          </Alert>
          {error && <Alert severity="error">{error}</Alert>}
        </Box>
      </DialogContent>
      <DialogActions className="px-6 pb-4">
        <Button onClick={onClose} sx={{ textTransform: 'none' }}>
          {t('session_modal.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          className="argon-button-gradient"
          disabled={createMut.isPending}
          sx={{ textTransform: 'none' }}
        >
          {createMut.isPending ? t('session_modal.saving') : t('session_modal.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
