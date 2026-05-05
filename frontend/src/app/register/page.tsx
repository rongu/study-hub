'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Button,
  Card,
  Container,
  TextField,
  Typography,
  Alert,
  Link as MuiLink,
  CircularProgress,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import * as api from '@/lib/api';
import { setAuth } from '@/lib/auth';

const schema = z.object({
  displayName: z.string().min(1, 'display_name_required').max(100),
  email: z.string().email('email_invalid'),
  password: z.string().min(6, 'password_min'),
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const registerMutation = useMutation({
    mutationFn: api.register,
    onSuccess: (res) => {
      setAuth(res.accessToken, res.user);
      router.push('/home');
      router.refresh();
    },
    onError: (err: any) => {
      setServerError(err?.response?.data?.message ?? t('auth.register_failed'));
    },
  });

  const onSubmit = (data: FormData) => {
    setServerError(null);
    registerMutation.mutate(data);
  };

  const tErr = (msg?: string) => {
    if (!msg) return undefined;
    if (msg === 'email_invalid') return t('auth.email_invalid');
    if (msg === 'password_min') return t('auth.password_min');
    if (msg === 'display_name_required') return t('auth.display_name_required');
    return msg;
  };

  return (
    <Box className="min-h-screen flex items-center justify-center" sx={{ bgcolor: '#F8F9FA' }}>
      <Container maxWidth="xs">
        <Card className="argon-card p-8" sx={{ p: 4, borderTop: '8px solid #4CAF50' }}>
          <Box className="text-center mb-6">
            <PersonAddIcon sx={{ fontSize: 48, color: '#4CAF50', mb: 1 }} />
            <Typography variant="h4" sx={{ color: '#344767', fontWeight: 700 }}>
              {t('auth.register_title')}
            </Typography>
          </Box>

          <Box component="form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <TextField
              label={t('auth.display_name_label')}
              fullWidth
              {...register('displayName')}
              error={!!errors.displayName}
              helperText={tErr(errors.displayName?.message)}
            />
            <TextField
              label={t('auth.email_label')}
              type="email"
              fullWidth
              {...register('email')}
              error={!!errors.email}
              helperText={tErr(errors.email?.message)}
            />
            <TextField
              label={t('auth.password_label_with_min')}
              type="password"
              fullWidth
              {...register('password')}
              error={!!errors.password}
              helperText={tErr(errors.password?.message)}
            />

            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Button
              type="submit"
              className="argon-button-gradient"
              disabled={registerMutation.isPending}
              sx={{ py: 1.5, textTransform: 'none', fontSize: 16 }}
            >
              {registerMutation.isPending ? (
                <CircularProgress size={20} sx={{ color: '#fff' }} />
              ) : (
                t('auth.register_btn')
              )}
            </Button>
          </Box>

          <Box className="text-center mt-4">
            <Typography variant="body2" sx={{ color: '#7B809A' }}>
              {t('auth.have_account')}{' '}
              <MuiLink
                component="button"
                onClick={() => router.push('/login')}
                sx={{ color: '#1A73E8', fontWeight: 600 }}
              >
                {t('auth.login_title')}
              </MuiLink>
            </Typography>
            <MuiLink
              component="button"
              onClick={() => router.push('/')}
              sx={{ color: '#7B809A', fontSize: 14, mt: 1, display: 'block' }}
            >
              {'<- '}{t('auth.back_home')}
            </MuiLink>
          </Box>
        </Card>
      </Container>
    </Box>
  );
}