'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import PeopleIcon from '@mui/icons-material/People';
import HomeIcon from '@mui/icons-material/Home';
import LogoutIcon from '@mui/icons-material/Logout';
import { useTranslation } from 'react-i18next';
import CourseManagement from '@/components/features/admin/CourseManagement';
import UserManagement from '@/components/features/admin/UserManagement';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';
import { clearAuth } from '@/lib/auth';
import { useCurrentUser } from '@/hooks/useCurrentUser';

type Tab = 'courses' | 'users';

export default function AdminPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const [tab, setTab] = useState<Tab>('courses');

  const handleLogout = () => {
    clearAuth();
    router.push('/');
    router.refresh();
  };

  const navItem = (
    key: Tab,
    icon: React.ReactNode,
    label: string,
  ) => (
    <Box
      onClick={() => setTab(key)}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        py: 1.5,
        mx: 1.5,
        my: 0.5,
        borderRadius: 1,
        cursor: 'pointer',
        bgcolor: tab === key ? 'rgba(255,255,255,0.15)' : 'transparent',
        color: '#fff',
        transition: 'all 0.2s',
        '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
      }}
    >
      {icon}
      <Typography sx={{ fontSize: 14, fontWeight: tab === key ? 600 : 400 }}>
        {label}
      </Typography>
    </Box>
  );

  return (
    <Box className="min-h-screen flex" sx={{ bgcolor: '#F8F9FA' }}>
      <Box className="argon-sidebar flex flex-col" sx={{ position: 'sticky', top: 0, height: '100vh' }}>
        <Box className="flex items-center gap-2 px-5 py-5 border-b border-white/10">
          <SchoolIcon sx={{ color: '#fff' }} />
          <Typography sx={{ color: '#fff', fontWeight: 700 }}>VIDEOHUB</Typography>
        </Box>

        <Typography
          variant="caption"
          sx={{ color: 'rgba(255,255,255,0.5)', px: 3, pt: 3, pb: 1, textTransform: 'uppercase', fontSize: 11 }}
        >
          {t('admin.section_label')}
        </Typography>

        {navItem('courses', <LibraryBooksIcon fontSize="small" />, t('admin.courses_tab'))}
        {navItem('users', <PeopleIcon fontSize="small" />, t('admin.users_tab'))}

        <Box sx={{ mt: 'auto', mb: 2, mx: 1.5 }}>
          <Box
            onClick={() => router.push('/')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              px: 2,
              py: 1.5,
              borderRadius: 1,
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.8)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', color: '#fff' },
            }}
          >
            <HomeIcon fontSize="small" />
            <Typography sx={{ fontSize: 14 }}>{t('admin.home_link')}</Typography>
          </Box>

          <Box
            sx={{
              mt: 2,
              p: 2,
              borderRadius: 1,
              bgcolor: 'rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Box className="flex-1 overflow-hidden">
              <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.displayName ?? t('admin.role_label')}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                {t('admin.role_label')}
              </Typography>
            </Box>
            <Tooltip title={t('nav.logout')}>
              <IconButton size="small" onClick={handleLogout} sx={{ color: 'rgba(255,255,255,0.8)' }}>
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Box>

      <Box sx={{ flex: 1, p: { xs: 2, md: 4 } }}>
        <Box className="flex justify-between items-center mb-6">
          <Typography variant="h4" sx={{ color: '#344767', fontWeight: 700 }}>
            {t('admin.dashboard_title')}
          </Typography>
          <LanguageSwitcher />
        </Box>

        {tab === 'courses' && <CourseManagement />}
        {tab === 'users' && <UserManagement />}
      </Box>
    </Box>
  );
}