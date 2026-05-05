'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  IconButton,
  Box,
  MenuItem,
  Alert,
  CircularProgress,
  ToggleButtonGroup,
  ToggleButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { useTranslation } from 'react-i18next';
import * as api from '@/lib/api';
import { useCreateLesson, useUpdateLesson } from '@/hooks/useLessons';
import { useSessions } from '@/hooks/useSessions';
import CustomLessonBuilder from './CustomLessonBuilder';
import type { Lesson, LessonType, LessonBlock } from '@/types';

interface LessonModalProps {
  open: boolean;
  onClose: () => void;
  courseId: number;
  lesson?: Lesson | null;
}

export default function LessonModal({ open, onClose, courseId, lesson }: LessonModalProps) {
  const { t } = useTranslation();
  const isEdit = !!lesson;
  const { data: sessions } = useSessions(courseId);
  const createMut = useCreateLesson(courseId);
  const updateMut = useUpdateLesson(courseId);
  const fileRef = useRef<HTMLInputElement>(null);

  const TYPES = useMemo<{ value: LessonType; label: string }[]>(
    () => [
      { value: 'video', label: t('lesson_modal.type_video') },
      { value: 'text', label: t('lesson_modal.type_text') },
      { value: 'quiz', label: t('lesson_modal.type_quiz') },
      { value: 'audio', label: t('lesson_modal.type_audio') },
      { value: 'custom', label: t('lesson_modal.type_custom') },
    ],
    [t],
  );

  // Lessons can only be assigned to leaf sessions (no children). Show breadcrumb path for clarity.
  const leafSessions = useMemo(() => {
    if (!sessions) return [];
    const map = new Map(sessions.map((s) => [s.id, s]));
    const hasChildren = new Set<number>();
    sessions.forEach((s) => {
      if (s.parentId) hasChildren.add(s.parentId);
    });
    const buildPath = (id: number): string => {
      const parts: string[] = [];
      let cur = map.get(id);
      while (cur) {
        parts.unshift(cur.title);
        cur = cur.parentId ? map.get(cur.parentId) : undefined;
      }
      return parts.join(' / ');
    };
    return sessions
      .filter((s) => !hasChildren.has(s.id))
      .map((s) => ({ id: s.id, path: buildPath(s.id) }));
  }, [sessions]);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<LessonType>('video');
  const [sessionId, setSessionId] = useState<number | ''>('');
  const [content, setContent] = useState('');
  const [quizData, setQuizData] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [storagePath, setStoragePath] = useState('');
  const [blockData, setBlockData] = useState<LessonBlock[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lesson) {
      setTitle(lesson.title);
      setType(lesson.type);
      setSessionId(lesson.sessionId);
      setContent(lesson.content ?? '');
      setQuizData(lesson.quizData ?? '');
      setVideoUrl(lesson.videoUrl ?? '');
      setAudioUrl(lesson.audioUrl ?? '');
      setStoragePath(lesson.storagePath ?? '');
      setBlockData(lesson.blockData ?? []);
    } else {
      setTitle('');
      setType('video');
      setSessionId(leafSessions[0]?.id ?? '');
      setContent('');
      setQuizData('');
      setVideoUrl('');
      setAudioUrl('');
      setStoragePath('');
      setBlockData([]);
    }
    setError(null);
  }, [lesson, sessions, leafSessions, open]);

  const handleFileUpload = async (kind: 'video' | 'audio', file: File) => {
    setUploading(true);
    setError(null);
    try {
      if (kind === 'video') {
        const res = await api.uploadLessonVideo(file);
        setVideoUrl(res.url);
        setStoragePath(res.storagePath);
      } else {
        const res = await api.uploadLessonAudio(file);
        setAudioUrl(res.url);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('lesson_modal.upload_failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (!sessionId) {
      setError(t('lesson_modal.err_session'));
      return;
    }
    if (!title.trim()) {
      setError(t('lesson_modal.err_title'));
      return;
    }
    if (type === 'video' && !videoUrl) {
      setError(t('lesson_modal.err_video'));
      return;
    }
    if (type === 'audio' && !audioUrl) {
      setError(t('lesson_modal.err_audio'));
      return;
    }

    const dto = {
      sessionId: Number(sessionId),
      title: title.trim(),
      type,
      content: content || undefined,
      quizData: quizData || undefined,
      videoUrl: videoUrl || undefined,
      audioUrl: audioUrl || undefined,
      storagePath: storagePath || undefined,
      blockData: type === 'custom' ? blockData : undefined,
    };

    try {
      if (isEdit && lesson) {
        await updateMut.mutateAsync({ id: lesson.id, dto });
      } else {
        await createMut.mutateAsync(dto);
      }
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? t('lesson_modal.err_generic'));
    }
  };

  const loading = createMut.isPending || updateMut.isPending;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle className="flex justify-between items-center" sx={{ color: '#344767', fontWeight: 600 }}>
        {isEdit ? t('lesson_modal.edit_title') : t('lesson_modal.create_title')}
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Box className="flex flex-col gap-4 pt-2">
          <TextField
            select
            label={t('lesson_modal.session')}
            value={sessionId}
            onChange={(e) => setSessionId(Number(e.target.value))}
            fullWidth
          >
            <MenuItem value="" disabled>
              {t('lesson_modal.select_session')}
            </MenuItem>
            {leafSessions.map((s, idx) => (
              <MenuItem key={s.id} value={s.id}>
                {t('lesson_modal.session_option', { n: idx + 1, title: s.path })}
              </MenuItem>
            ))}
          </TextField>

          <Box>
            <Box sx={{ mb: 1, fontSize: 13, color: '#7B809A' }}>
              {t('lesson_modal.type_label')}
            </Box>
            <ToggleButtonGroup
              value={type}
              exclusive
              onChange={(_, v) => v && setType(v as LessonType)}
              size="small"
            >
              {TYPES.map((tt) => (
                <ToggleButton key={tt.value} value={tt.value} sx={{ textTransform: 'none' }}>
                  {tt.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>

          <TextField
            label={t('lesson_modal.title_field')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            fullWidth
          />

          {type === 'video' && (
            <Box>
              <Button
                startIcon={<UploadFileIcon />}
                variant="outlined"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                sx={{ textTransform: 'none' }}
              >
                {uploading ? t('lesson_modal.uploading') : t('lesson_modal.upload_video')}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="video/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload('video', f);
                }}
              />
              {videoUrl && (
                <Box sx={{ mt: 2 }}>
                  <video src={videoUrl} controls style={{ maxWidth: 480 }} />
                </Box>
              )}
            </Box>
          )}

          {type === 'audio' && (
            <Box>
              <Button
                startIcon={<UploadFileIcon />}
                variant="outlined"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                sx={{ textTransform: 'none' }}
              >
                {uploading ? t('lesson_modal.uploading') : t('lesson_modal.upload_audio')}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload('audio', f);
                }}
              />
              {audioUrl && (
                <audio src={audioUrl} controls style={{ marginTop: 8, width: '100%' }} />
              )}
              <TextField
                label={t('lesson_modal.audio_content')}
                multiline
                rows={4}
                fullWidth
                sx={{ mt: 2 }}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </Box>
          )}

          {type === 'text' && (
            <TextField
              label={t('lesson_modal.text_content')}
              multiline
              rows={8}
              fullWidth
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          )}

          {type === 'quiz' && (
            <TextField
              label={t('lesson_modal.quiz_json')}
              multiline
              rows={8}
              fullWidth
              value={quizData}
              onChange={(e) => setQuizData(e.target.value)}
            />
          )}

          {type === 'custom' && (
            <CustomLessonBuilder value={blockData} onChange={setBlockData} />
          )}

          {error && <Alert severity="error">{error}</Alert>}
        </Box>
      </DialogContent>

      <DialogActions className="px-6 pb-4">
        <Button onClick={onClose} disabled={loading} sx={{ textTransform: 'none' }}>
          {t('lesson_modal.cancel')}
        </Button>
        <Button
          onClick={handleSubmit}
          className="argon-button-gradient"
          disabled={loading || uploading}
          sx={{ textTransform: 'none' }}
        >
          {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : t('lesson_modal.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
