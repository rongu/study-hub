'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Container, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import Navbar from '@/components/ui/Navbar';
import Footer from '@/components/ui/Footer';
import CourseCard from '@/components/ui/CourseCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ContactModal from '@/components/features/enrollment/ContactModal';
import { useCourses } from '@/hooks/useCourses';
import { useMyEnrollments } from '@/hooks/useEnrollments';
import { useCurrentUser } from '@/hooks/useCurrentUser';

export default function LandingPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const { data: courses, isLoading } = useCourses();
  const { data: enrollments } = useMyEnrollments(!!user);
  const [contactOpen, setContactOpen] = useState(false);

  const enrolledIds = new Set(enrollments?.map((e) => e.courseId) ?? []);
  const handleCardClick = (id: number) => router.push(`/detail/${id}`);

  return (
    <Box className="min-h-screen flex flex-col">
      <Navbar />

      <Box
        className="text-center py-16 px-4"
        sx={{ background: 'linear-gradient(135deg, #F8F9FA 0%, #E3F2FD 100%)' }}
      >
        <Container maxWidth="md">
          <Typography
            variant="h2"
            sx={{ color: '#344767', fontWeight: 700, mb: 2, fontSize: { xs: 32, md: 48 } }}
          >
            {t('landing.hero_title')}
          </Typography>
          <Typography variant="h6" sx={{ color: '#7B809A', fontWeight: 400 }}>
            {t('landing.hero_subtitle')}
          </Typography>
        </Container>
      </Box>

      <Box className="flex-1 py-10 px-4" sx={{ bgcolor: '#F8F9FA' }}>
        <Container maxWidth="lg">
          {isLoading ? (
            <LoadingSpinner />
          ) : !courses || courses.length === 0 ? (
            <Box className="text-center py-16">
              <Typography variant="h6" sx={{ color: '#7B809A' }}>
                {t('landing.empty')}
              </Typography>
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
              {courses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  enrolled={enrolledIds.has(course.id)}
                  onClick={() => handleCardClick(course.id)}
                />
              ))}
            </Box>
          )}
        </Container>
      </Box>

      <Footer />

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </Box>
  );
}