'use client';
import { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Card,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import FolderIcon from '@mui/icons-material/Folder';
import { useTranslation } from 'react-i18next';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import LessonModal from '@/components/features/lessons/LessonModal';
import SessionModal from '@/components/features/sessions/SessionModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import SessionTreeNode, {
  buildSessionTree,
  type SessionTreeItem,
} from './SessionTreeNode';
import { useLessons, useDeleteLesson } from '@/hooks/useLessons';
import {
  useSessions,
  useDeleteSession,
  useSwapSessionOrder,
  useUpdateSession,
  useCreateSession,
} from '@/hooks/useSessions';
import { trCoursePair } from '@/lib/multilingual';
import type { Course, Lesson } from '@/types';

interface VideoManagerProps {
  course: Course;
  onBack: () => void;
}

export default function VideoManager({ course, onBack }: VideoManagerProps) {
  const { t, i18n } = useTranslation();
  const { data: sessions, isLoading: loadingSessions } = useSessions(course.id);
  const { data: lessons, isLoading: loadingLessons } = useLessons(course.id);
  const deleteLessonMut = useDeleteLesson(course.id);
  const deleteSessionMut = useDeleteSession(course.id);
  const swapSessionMut = useSwapSessionOrder(course.id);
  const updateSessionMut = useUpdateSession(course.id);
  const createSessionMut = useCreateSession(course.id);

  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [confirmDeleteLesson, setConfirmDeleteLesson] = useState<Lesson | null>(null);
  const [confirmDeleteSession, setConfirmDeleteSession] = useState<{ id: number; title: string } | null>(null);

  const loading = loadingSessions || loadingLessons;
  const courseTitle = trCoursePair(course.titleVi, course.titleJa, i18n.language);

  const tree = useMemo<SessionTreeItem[]>(() => {
    if (!sessions) return [];
    return buildSessionTree(sessions) as SessionTreeItem[];
  }, [sessions]);

  const rootCount = useMemo(
    () => sessions?.filter((s) => !s.parentId).length ?? 0,
    [sessions],
  );

  const busy =
    deleteSessionMut.isPending ||
    swapSessionMut.isPending ||
    updateSessionMut.isPending ||
    createSessionMut.isPending;

  const handleMove = (node: SessionTreeItem, direction: 'up' | 'down') => {
    if (!sessions) return;
    // BR-S05: only swap within siblings (same parentId)
    const siblings = sessions
      .filter((s) => (s.parentId ?? null) === (node.parentId ?? null))
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const idx = siblings.findIndex((s) => s.id === node.id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= siblings.length) return;
    const target = siblings[targetIdx];
    swapSessionMut.mutate({
      a: { id: node.id, orderIndex: node.orderIndex },
      b: { id: target.id, orderIndex: target.orderIndex },
    });
  };

  const handleRename = async (id: number, title: string) => {
    await updateSessionMut.mutateAsync({ id, dto: { title } });
  };

  const handleAddChild = async (parentId: number, title: string, orderIndex: number) => {
    await createSessionMut.mutateAsync({ title, orderIndex, parentId });
  };

  return (
    <Box>
      <Box className="flex items-center gap-2 mb-4">
        <IconButton onClick={onBack}>
          <ArrowBackIcon />
        </IconButton>
        <Box className="flex-1">
          <Typography variant="h5" sx={{ color: '#344767', fontWeight: 700 }}>
            {t('admin_videos.title', { course: courseTitle })}
          </Typography>
          <Typography variant="body2" sx={{ color: '#7B809A' }}>
            {t('admin_videos.subtitle', {
              count: course.videoCount,
              sessions: sessions?.length ?? 0,
            })}
          </Typography>
        </Box>
        <Button
          startIcon={<FolderIcon />}
          variant="outlined"
          onClick={() => setSessionModalOpen(true)}
          sx={{ textTransform: 'none' }}
        >
          {t('admin_videos.add_session')}
        </Button>
        <Button
          startIcon={<AddIcon />}
          onClick={() => {
            setEditingLesson(null);
            setLessonModalOpen(true);
          }}
          className="argon-button-gradient"
          sx={{ textTransform: 'none' }}
        >
          {t('admin_videos.add_lesson')}
        </Button>
      </Box>

      {loading ? (
        <LoadingSpinner />
      ) : tree.length === 0 ? (
        <Card className="argon-card text-center" sx={{ p: 6 }}>
          <Typography sx={{ color: '#7B809A', mb: 2 }}>
            {t('admin_videos.no_session_title')}
          </Typography>
          <Button
            startIcon={<FolderIcon />}
            onClick={() => setSessionModalOpen(true)}
            className="argon-button-gradient"
            sx={{ textTransform: 'none' }}
          >
            {t('admin_videos.create_session')}
          </Button>
        </Card>
      ) : (
        <Card className="argon-card" sx={{ p: 0, overflow: 'hidden' }}>
          {tree.map((root, idx) => (
            <SessionTreeNode
              key={root.id}
              node={root}
              level={0}
              isFirst={idx === 0}
              isLast={idx === tree.length - 1}
              lessons={lessons ?? []}
              loading={busy}
              onRename={handleRename}
              onDelete={(id, title) => setConfirmDeleteSession({ id, title })}
              onAddChild={handleAddChild}
              onMove={handleMove}
              onEditLesson={(lesson) => {
                setEditingLesson(lesson);
                setLessonModalOpen(true);
              }}
              onDeleteLesson={(lesson) => setConfirmDeleteLesson(lesson)}
            />
          ))}
        </Card>
      )}

      <LessonModal
        open={lessonModalOpen}
        courseId={course.id}
        lesson={editingLesson}
        onClose={() => {
          setLessonModalOpen(false);
          setEditingLesson(null);
        }}
      />

      <SessionModal
        open={sessionModalOpen}
        courseId={course.id}
        nextOrderIndex={rootCount}
        onClose={() => setSessionModalOpen(false)}
      />

      <ConfirmDialog
        open={!!confirmDeleteLesson}
        title={t('admin_videos.delete_lesson')}
        message={t('admin_videos.delete_lesson_msg', { title: confirmDeleteLesson?.title ?? '' })}
        loading={deleteLessonMut.isPending}
        onClose={() => setConfirmDeleteLesson(null)}
        onConfirm={async () => {
          if (!confirmDeleteLesson) return;
          await deleteLessonMut.mutateAsync(confirmDeleteLesson.id);
          setConfirmDeleteLesson(null);
        }}
      />

      <ConfirmDialog
        open={!!confirmDeleteSession}
        title={t('admin_videos.delete_session')}
        message={t('admin_videos.delete_session_msg', { title: confirmDeleteSession?.title ?? '' })}
        loading={deleteSessionMut.isPending}
        onClose={() => setConfirmDeleteSession(null)}
        onConfirm={async () => {
          if (!confirmDeleteSession) return;
          await deleteSessionMut.mutateAsync(confirmDeleteSession.id);
          setConfirmDeleteSession(null);
        }}
      />
    </Box>
  );
}
