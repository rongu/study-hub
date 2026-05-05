'use client';
import { useRouter } from 'next/navigation';
import { Box, Container, Typography, Button } from '@mui/material';
import ExploreIcon from '@mui/icons-material/Explore';
import { useTranslation } from 'react-i18next';
import Navbar from '@/components/ui/Navbar';
import Footer from '@/components/ui/Footer';
import CourseCard from '@/components/ui/CourseCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useCourses } from '@/hooks/useCourses';
import { useMyEnrollments } from '@/hooks/useEnrollments';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useQueries } from '@tanstack/react-query';
import * as api from '@/lib/api';

export default function HomePage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const { data: courses } = useCourses();
  const { data: enrollments, isLoading } = useMyEnrollments();

  const enrolledIds = new Set(enrollments?.map((e) => e.courseId) ?? []);
  const myCourses = courses?.filter((c) => enrolledIds.has(c.id)) ?? [];

  const summaries = useQueries({
    queries: myCourses.map((c) => ({
      queryKey: ['progress', 'summary', c.id],
      queryFn: () => api.getProgressSummary(c.id),
      enabled: !!user,
    })),
  });

  return (
    <Box className="min-h-screen flex flex-col">
      <Navbar />

      <Container maxWidth="lg" className="flex-1 py-8 px-4">
        <Box className="mb-8">
          <Typography variant="h4" sx={{ color: '#344767', fontWeight: 700, mb: 1 }}>
            {t('home.welcome_title')}
          </Typography>
          <Typography variant="body1" sx={{ color: '#7B809A' }}>
            {t('home.enrolled_msg', { count: myCourses.length })}
          </Typography>
        </Box>

        {isLoading ? (
          <LoadingSpinner />
        ) : myCourses.length === 0 ? (
          <Box
            className="argon-card text-center"
            sx={{ p: 6, bgcolor: '#fff', borderRadius: 2 }}
          >
            <ExploreIcon sx={{ fontSize: 64, color: '#7B809A', mb: 2 }} />
            <Typography variant="h6" sx={{ color: '#344767', mb: 1 }}>
              {t('home.no_course')}
            </Typography>
            <Typography variant="body2" sx={{ color: '#7B809A', mb: 3 }}>
              {t('home.no_course_desc')}
            </Typography>
            <Button
              onClick={() => router.push('/')}
              className="argon-button-gradient"
              sx={{ textTransform: 'none' }}
            >
              {t('home.explore_btn')}
            </Button>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: 3,
            }}
          >
            {myCourses.map((course, idx) => (
              <CourseCard
                key={course.id}
                course={course}
                enrolled
                progressPercent={summaries[idx]?.data?.percent ?? 0}
                onClick={() => router.push(`/detail/${course.id}`)}
              />
            ))}
          </Box>
        )}
      </Container>

      <Footer />
    </Box>
  );
}