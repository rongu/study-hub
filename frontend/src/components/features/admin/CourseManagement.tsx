'use client';
import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  IconButton,
  InputAdornment,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import SearchIcon from '@mui/icons-material/Search';
import { useTranslation } from 'react-i18next';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import CourseCard from '@/components/ui/CourseCard';
import CourseModal from '@/components/features/courses/CourseModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import VideoManager from './VideoManager';
import { useCourses, useDeleteCourse } from '@/hooks/useCourses';
import { trCoursePair } from '@/lib/multilingual';
import type { Course } from '@/types';

export default function CourseManagement() {
  const { t, i18n } = useTranslation();
  const { data: courses, isLoading } = useCourses();
  const deleteMut = useDeleteCourse();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Course | null>(null);
  const [managingVideos, setManagingVideos] = useState<Course | null>(null);

  const filtered =
    courses?.filter((c) => {
      const q = search.toLowerCase();
      return (
        c.titleVi.toLowerCase().includes(q) ||
        (c.titleJa ?? '').toLowerCase().includes(q)
      );
    }) ?? [];

  if (managingVideos) {
    return <VideoManager course={managingVideos} onBack={() => setManagingVideos(null)} />;
  }

  return (
    <Box>
      <Box className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center mb-6">
        <Typography variant="h5" sx={{ color: '#344767', fontWeight: 700 }}>
          {t('admin_courses.title')}
        </Typography>
        <Box className="flex gap-2 items-center flex-1 md:max-w-md md:ml-auto">
          <TextField
            size="small"
            placeholder={t('admin_courses.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <Button
            startIcon={<AddIcon />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="argon-button-gradient"
            sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}
          >
            {t('admin_courses.create')}
          </Button>
        </Box>
      </Box>

      {isLoading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <Typography sx={{ color: '#7B809A', textAlign: 'center', py: 6 }}>
          {t('admin_courses.empty')}
        </Typography>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {filtered.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onClick={() => setManagingVideos(course)}
              rightAction={
                <>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditing(course);
                      setModalOpen(true);
                    }}
                    sx={{ color: '#1A73E8' }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDelete(course);
                    }}
                    sx={{ color: '#F44336' }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                  <Button
                    size="small"
                    startIcon={<VideoLibraryIcon fontSize="small" />}
                    onClick={(e) => {
                      e.stopPropagation();
                      setManagingVideos(course);
                    }}
                    sx={{ textTransform: 'none', ml: 'auto' }}
                  >
                    {t('admin_courses.manage_videos')}
                  </Button>
                </>
              }
            />
          ))}
        </Box>
      )}

      <CourseModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        course={editing}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        title={t('admin_courses.delete_title')}
        message={t('admin_courses.delete_message', {
          title: confirmDelete
            ? trCoursePair(confirmDelete.titleVi, confirmDelete.titleJa, i18n.language)
            : '',
        })}
        loading={deleteMut.isPending}
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          await deleteMut.mutateAsync(confirmDelete.id);
          setConfirmDelete(null);
        }}
      />
    </Box>
  );
}
