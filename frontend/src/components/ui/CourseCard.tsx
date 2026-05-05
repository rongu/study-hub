'use client';
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, Typography } from '@mui/material';
import PlayCircleIcon from '@mui/icons-material/PlayCircleOutline';
import { useTranslation } from 'react-i18next';
import ProgressBar from './ProgressBar';
import { trCoursePair } from '@/lib/multilingual';
import type { Course } from '@/types';

interface CourseCardProps {
  course: Course;
  onClick: () => void;
  enrolled?: boolean;
  progressPercent?: number;
  rightAction?: React.ReactNode;
}

export default function CourseCard({
  course,
  onClick,
  enrolled,
  progressPercent,
  rightAction,
}: CourseCardProps) {
  const { t, i18n } = useTranslation();
  const title = trCoursePair(course.titleVi, course.titleJa, i18n.language);
  const description = trCoursePair(course.descriptionVi, course.descriptionJa, i18n.language);

  const imageUrl =
    course.imageUrl || `https://placehold.co/600x400/1A73E8/FFFFFF?text=${encodeURIComponent(title)}`;

  return (
    <Card className="argon-card argon-card-hover overflow-hidden h-full flex flex-col">
      <CardActionArea onClick={onClick} className="flex-1 flex flex-col">
        <Box sx={{ position: 'relative' }}>
          <CardMedia
            component="img"
            image={imageUrl}
            alt={title}
            sx={{ height: 180, objectFit: 'cover' }}
          />
          <Chip
            icon={<PlayCircleIcon sx={{ fontSize: 16 }} />}
            label={`${course.videoCount} ${t('landing.lessons')}`}
            size="small"
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              bgcolor: 'rgba(255,255,255,0.95)',
              color: '#344767',
              fontWeight: 500,
            }}
          />
          {enrolled && (
            <Chip
              label={t('common.enrolled')}
              size="small"
              sx={{
                position: 'absolute',
                top: 12,
                right: 12,
                bgcolor: '#4CAF50',
                color: '#fff',
                fontWeight: 500,
              }}
            />
          )}
        </Box>
        <CardContent className="flex-1 flex flex-col">
          <Typography variant="h6" className="font-semibold mb-1" sx={{ color: '#344767', fontWeight: 600 }}>
            {title}
          </Typography>
          {description && (
            <Typography
              variant="body2"
              sx={{
                color: '#7B809A',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                mb: 2,
              }}
            >
              {description.replace(/[#*_`]/g, '')}
            </Typography>
          )}
          {progressPercent !== undefined && (
            <Box className="mt-auto">
              <Box className="flex justify-between mb-1">
                <Typography variant="caption" sx={{ color: '#7B809A' }}>
                  {t('home.progress')}
                </Typography>
                <Typography variant="caption" sx={{ color: '#1A73E8', fontWeight: 600 }}>
                  {progressPercent}%
                </Typography>
              </Box>
              <ProgressBar percent={progressPercent} />
            </Box>
          )}
        </CardContent>
      </CardActionArea>
      {rightAction && (
        <Box className="px-4 pb-3 flex justify-end gap-2">{rightAction}</Box>
      )}
    </Card>
  );
}