'use client';
import { useState, useRef } from 'react';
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
  CircularProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import * as api from '@/lib/api';
import { useCreateCourse, useUpdateCourse } from '@/hooks/useCourses';
import type { Course } from '@/types';

const schema = z.object({
  titleVi: z.string().min(1, 'title_vi_required').max(200),
  titleJa: z.string().max(200).optional(),
  descriptionVi: z.string().max(5000).optional(),
  descriptionJa: z.string().max(5000).optional(),
});

type FormData = z.infer<typeof schema>;

interface CourseModalProps {
  open: boolean;
  onClose: () => void;
  course?: Course | null;
}

export default function CourseModal({ open, onClose, course }: CourseModalProps) {
  const { t } = useTranslation();
  const isEdit = !!course;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState(course?.imageUrl ?? '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createMut = useCreateCourse();
  const updateMut = useUpdateCourse();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    values: {
      titleVi: course?.titleVi ?? '',
      titleJa: course?.titleJa ?? '',
      descriptionVi: course?.descriptionVi ?? '',
      descriptionJa: course?.descriptionJa ?? '',
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await api.uploadCourseImage(file);
      setImageUrl(res.url);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('course_form.upload_failed'));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    setError(null);
    // Per spec 3.4: if titleJa/descriptionJa empty, fallback to VI value.
    const titleJa = data.titleJa && data.titleJa.trim() ? data.titleJa : data.titleVi;
    const descriptionJa =
      data.descriptionJa && data.descriptionJa.trim()
        ? data.descriptionJa
        : data.descriptionVi ?? '';
    const payload = {
      titleVi: data.titleVi,
      titleJa,
      descriptionVi: data.descriptionVi,
      descriptionJa,
      imageUrl,
    };
    try {
      if (isEdit && course) {
        await updateMut.mutateAsync({ id: course.id, dto: payload });
      } else {
        await createMut.mutateAsync(payload);
      }
      reset();
      setImageUrl('');
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('course_form.error_generic'));
    }
  };

  const loading = createMut.isPending || updateMut.isPending;

  // Map zod error keys -> translated messages.
  const titleViError = errors.titleVi?.message
    ? errors.titleVi.message === 'title_vi_required'
      ? t('course_form.title_vi_required')
      : errors.titleVi.message
    : undefined;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle className="flex justify-between items-center" sx={{ color: '#344767', fontWeight: 600 }}>
        {isEdit ? t('course_form.edit_title') : t('course_form.create_title')}
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Box component="form" id="course-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 pt-2">
          <TextField
            label={t('course_form.title_vi')}
            fullWidth
            {...register('titleVi')}
            error={!!errors.titleVi}
            helperText={titleViError}
          />
          <TextField
            label={t('course_form.title_ja')}
            fullWidth
            {...register('titleJa')}
            error={!!errors.titleJa}
            helperText={errors.titleJa?.message}
          />
          <TextField
            label={t('course_form.description_vi')}
            fullWidth
            multiline
            rows={4}
            {...register('descriptionVi')}
          />
          <TextField
            label={t('course_form.description_ja')}
            fullWidth
            multiline
            rows={3}
            {...register('descriptionJa')}
          />

          <Box>
            <Button
              startIcon={<UploadFileIcon />}
              variant="outlined"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              sx={{ textTransform: 'none' }}
            >
              {uploading ? t('course_form.uploading') : t('course_form.upload_cover')}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleImageUpload}
            />
            {imageUrl && (
              <Box sx={{ mt: 2 }}>
                <img
                  src={imageUrl}
                  alt="preview"
                  style={{ maxWidth: 240, maxHeight: 160, borderRadius: 8 }}
                />
              </Box>
            )}
          </Box>

          {error && <Alert severity="error">{error}</Alert>}
        </Box>
      </DialogContent>

      <DialogActions className="px-6 pb-4">
        <Button onClick={onClose} disabled={loading} sx={{ textTransform: 'none' }}>
          {t('course_form.cancel')}
        </Button>
        <Button
          type="submit"
          form="course-form"
          className="argon-button-gradient"
          disabled={loading}
          sx={{ textTransform: 'none' }}
        >
          {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : t('course_form.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}