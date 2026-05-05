'use client';
import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Card,
  List,
  ListItemButton,
  ListItemText,
  Chip,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import { useTranslation } from 'react-i18next';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import CreateUserModal from './CreateUserModal';
import { useUsers } from '@/hooks/useUsers';
import { useCourses } from '@/hooks/useCourses';
import {
  useEnrollUser,
  useUnenrollUser,
  useUserEnrollments,
} from '@/hooks/useEnrollments';
import { trCoursePair } from '@/lib/multilingual';
import type { AppUser } from '@/types';

export default function UserManagement() {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<AppUser | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { data: users, isLoading } = useUsers(search);
  const { data: courses } = useCourses();
  const { data: userEnrollments } = useUserEnrollments(selectedUser?.id ?? null);

  const enrollMut = useEnrollUser();
  const unenrollMut = useUnenrollUser();

  const enrolledIds = new Set(userEnrollments?.map((e) => e.courseId) ?? []);

  const handleToggle = async (courseId: number) => {
    if (!selectedUser) return;
    if (enrolledIds.has(courseId)) {
      await unenrollMut.mutateAsync({ userId: selectedUser.id, courseId });
    } else {
      await enrollMut.mutateAsync({ userId: selectedUser.id, courseId });
    }
  };

  return (
    <Box>
      <Box className="flex justify-between items-center mb-6">
        <Typography variant="h5" sx={{ color: '#344767', fontWeight: 700 }}>
          {t('admin_users.title')}
        </Typography>
        <Button
          startIcon={<PersonAddIcon />}
          onClick={() => setCreateModalOpen(true)}
          className="argon-button-gradient"
          sx={{ textTransform: 'none' }}
        >
          {t('admin_users.create_user')}
        </Button>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '320px 1fr' },
          gap: 3,
        }}
      >
        <Card className="argon-card" sx={{ p: 2 }}>
          <TextField
            size="small"
            fullWidth
            placeholder={t('admin_users.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 2 }}
          />
          {isLoading ? (
            <LoadingSpinner />
          ) : (
            <List dense disablePadding sx={{ maxHeight: 500, overflow: 'auto' }}>
              {users?.slice(0, 20).map((u) => (
                <ListItemButton
                  key={u.id}
                  selected={selectedUser?.id === u.id}
                  onClick={() => setSelectedUser(u)}
                  sx={{
                    borderRadius: 1,
                    mb: 0.5,
                    '&.Mui-selected': { bgcolor: '#E3F2FD' },
                  }}
                >
                  <ListItemText
                    primary={u.displayName}
                    secondary={u.email}
                    primaryTypographyProps={{ color: '#344767', fontWeight: 600, fontSize: 14 }}
                    secondaryTypographyProps={{ fontSize: 12 }}
                  />
                  <Chip
                    label={u.role}
                    size="small"
                    sx={{
                      bgcolor: u.role === 'admin' ? '#1A73E8' : '#E9ECEF',
                      color: u.role === 'admin' ? '#fff' : '#344767',
                      fontSize: 10,
                      textTransform: 'uppercase',
                    }}
                  />
                </ListItemButton>
              ))}
              {users?.length === 0 && (
                <Typography sx={{ color: '#7B809A', textAlign: 'center', py: 4 }}>
                  {t('admin_users.empty')}
                </Typography>
              )}
            </List>
          )}
        </Card>

        <Card className="argon-card" sx={{ p: 3 }}>
          {!selectedUser ? (
            <Typography sx={{ color: '#7B809A', textAlign: 'center', py: 8 }}>
              {t('admin_users.select_user')}
            </Typography>
          ) : (
            <>
              <Box className="flex justify-between items-center mb-3">
                <Box>
                  <Typography variant="h6" sx={{ color: '#344767', fontWeight: 600 }}>
                    {selectedUser.displayName}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#7B809A' }}>
                    {selectedUser.email}
                  </Typography>
                </Box>
                <Chip
                  label={t('admin_users.enrolled_count', {
                    enrolled: enrolledIds.size,
                    total: courses?.length ?? 0,
                  })}
                  sx={{ bgcolor: '#1A73E8', color: '#fff', fontWeight: 600 }}
                />
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                  gap: 2,
                }}
              >
                {courses?.map((c) => {
                  const enrolled = enrolledIds.has(c.id);
                  const processing =
                    (enrollMut.isPending || unenrollMut.isPending) &&
                    (enrollMut.variables?.courseId === c.id ||
                      unenrollMut.variables?.courseId === c.id);
                  return (
                    <Card
                      key={c.id}
                      onClick={() => !processing && handleToggle(c.id)}
                      className="argon-card-hover cursor-pointer"
                      sx={{
                        p: 2,
                        cursor: processing ? 'wait' : 'pointer',
                        border: enrolled ? '2px solid #4CAF50' : '1px solid #E9ECEF',
                        opacity: processing ? 0.6 : 1,
                      }}
                    >
                      <Box className="flex justify-between items-center">
                        <Box className="flex-1">
                          <Typography sx={{ color: '#344767', fontWeight: 600 }}>
                            {trCoursePair(c.titleVi, c.titleJa, i18n.language)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#7B809A' }}>
                            {t('admin_users.lessons_count', { count: c.videoCount })}
                          </Typography>
                        </Box>
                        {enrolled ? (
                          <CheckCircleIcon sx={{ color: '#4CAF50' }} />
                        ) : (
                          <AddCircleOutlineIcon sx={{ color: '#7B809A' }} />
                        )}
                      </Box>
                    </Card>
                  );
                })}
              </Box>
            </>
          )}
        </Card>
      </Box>

      <CreateUserModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} />
    </Box>
  );
}
