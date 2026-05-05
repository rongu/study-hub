'use client';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Box, Container, Typography, Button, IconButton, Alert } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { useTranslation } from 'react-i18next';
import Navbar from '@/components/ui/Navbar';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProgressBar from '@/components/ui/ProgressBar';
import LessonSidebar from '@/components/features/lessons/LessonSidebar';
import LessonContent from '@/components/features/lessons/LessonContent';
import ContactModal from '@/components/features/enrollment/ContactModal';
import { useCourse } from '@/hooks/useCourses';
import { useMyProgress, useProgressSummary, useToggleProgress } from '@/hooks/useProgress';
import { useMyEnrollments } from '@/hooks/useEnrollments';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { trCoursePair } from '@/lib/multilingual';
import type { Lesson } from '@/types';

export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const courseId = Number(params.courseId);

  const { user } = useCurrentUser();
  const { data: course, isLoading } = useCourse(courseId);
  const { data: enrollments } = useMyEnrollments(!!user);
  const { data: progress } = useMyProgress(user ? courseId : null);
  const { data: summary } = useProgressSummary(user ? courseId : null);
  const toggleProgress = useToggleProgress(courseId);

  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [contactOpen, setContactOpen] = useState(false);

  const isEnrolled = !!user && (enrollments?.some((e) => e.courseId === courseId) ?? false);
  const completedIds = useMemo(
    () => new Set(progress?.filter((p) => p.completed).map((p) => p.lessonId) ?? []),
    [progress],
  );

  const sessions = course?.sessions ?? [];
  const lessons = course?.lessons ?? [];

  useEffect(() => {
    if (!selectedLesson && lessons.length > 0) {
      setSelectedLesson(lessons[0]);
    }
  }, [lessons, selectedLesson]);

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (!course) return null;

  const isCompleted = selectedLesson ? completedIds.has(selectedLesson.id) : false;
  const courseTitle = trCoursePair(course.titleVi, course.titleJa, i18n.language);

  const handleSelectLesson = (lesson: Lesson) => {
    if (!isEnrolled && lesson !== lessons[0]) {
      if (!user) {
        router.push('/login');
        return;
      }
      setContactOpen(true);
      return;
    }
    setSelectedLesson(lesson);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleComplete = () => {
    if (!selectedLesson || !isEnrolled) return;
    toggleProgress.mutate({
      lessonId: selectedLesson.id,
      completed: !isCompleted,
    });
  };

  return (
    <Box className="min-h-screen flex flex-col">
      <Navbar />

      <Box
        className="border-b border-gray-200"
        sx={{ bgcolor: '#fff', borderBottom: '1px solid #E9ECEF', py: 2 }}
      >
        <Container maxWidth="xl">
          <Box className="flex items-center gap-4">
            <IconButton onClick={() => router.back()}>
              <ArrowBackIcon />
            </IconButton>
            <Box className="flex-1">
              <Typography variant="h6" sx={{ color: '#344767', fontWeight: 600 }}>
                {courseTitle}
              </Typography>
              {summary && summary.total > 0 && (
                <Box className="flex items-center gap-2 mt-1">
                  <Box sx={{ flex: 1, maxWidth: 240 }}>
                    <ProgressBar percent={summary.percent} />
                  </Box>
                  <Typography variant="caption" sx={{ color: '#1A73E8', fontWeight: 600 }}>
                    {t('detail.completed_count', {
                      percent: summary.percent,
                      done: summary.completedCount,
                      total: summary.total,
                    })}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '320px 1fr' },
            gap: 3,
          }}
        >
          <LessonSidebar
            sessions={sessions}
            lessons={lessons}
            selectedLessonId={selectedLesson?.id ?? null}
            completedLessonIds={completedIds}
            onSelectLesson={handleSelectLesson}
          />

          <Box className="argon-card" sx={{ p: { xs: 2, md: 4 } }}>
            {!isEnrolled && (
              <Alert
                severity="info"
                sx={{ mb: 3 }}
                action={
                  <Button
                    size="small"
                    onClick={() => (user ? setContactOpen(true) : router.push('/login'))}
                  >
                    {user ? t('detail.contact_admin_btn') : t('detail.login_register_btn')}
                  </Button>
                }
              >
                {t('detail.locked_desc')}
              </Alert>
            )}

            <LessonContent lesson={selectedLesson} />

            {selectedLesson && isEnrolled && (
              <Box sx={{ mt: 4, pt: 3, borderTop: '1px solid #E9ECEF' }}>
                <Button
                  startIcon={
                    isCompleted ? <CheckCircleIcon /> : <RadioButtonUncheckedIcon />
                  }
                  onClick={handleToggleComplete}
                  variant={isCompleted ? 'contained' : 'outlined'}
                  color={isCompleted ? 'success' : 'primary'}
                  disabled={toggleProgress.isPending}
                  sx={{ textTransform: 'none' }}
                >
                  {isCompleted ? t('detail.completed') : t('detail.mark_complete')}
                </Button>
              </Box>
            )}
          </Box>
        </Box>
      </Container>

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </Box>
  );
}