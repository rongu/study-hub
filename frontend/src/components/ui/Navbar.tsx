'use client';
import { useRouter } from 'next/navigation';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import LogoutIcon from '@mui/icons-material/Logout';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clearAuth } from '@/lib/auth';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher';

export default function Navbar() {
  const router = useRouter();
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleLogout = () => {
    clearAuth();
    router.push('/');
    router.refresh();
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      className="bg-white border-b border-gray-200"
      sx={{ backgroundColor: '#fff', borderBottom: '1px solid #E9ECEF' }}
    >
      <Toolbar>
        <Box
          className="flex items-center cursor-pointer flex-1"
          onClick={() => router.push('/')}
        >
          <SchoolIcon className="text-argon-blue mr-2" sx={{ color: '#1A73E8', mr: 1 }} />
          <Typography variant="h6" className="font-bold" sx={{ color: '#344767', fontWeight: 700 }}>
            VIDEOHUB
          </Typography>
        </Box>

        <Box className="flex items-center gap-2">
          <LanguageSwitcher />

          {!user && (
            <>
              <Button
                onClick={() => router.push('/login')}
                sx={{ color: '#344767', textTransform: 'none' }}
              >
                {t('nav.login')}
              </Button>
              <Button
                onClick={() => router.push('/register')}
                className="argon-button-gradient"
                sx={{ textTransform: 'none' }}
              >
                {t('nav.register')}
              </Button>
            </>
          )}

          {user && (
            <>
              <Button
                onClick={() => router.push('/home')}
                sx={{ color: '#344767', textTransform: 'none' }}
              >
                {t('nav.my_courses')}
              </Button>
              {user.role === 'admin' && (
                <Button
                  startIcon={<AdminPanelSettingsIcon />}
                  onClick={() => router.push('/admin')}
                  sx={{ color: '#1A73E8', textTransform: 'none' }}
                >
                  {t('nav.admin')}
                </Button>
              )}
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
                <Avatar sx={{ bgcolor: '#1A73E8', width: 32, height: 32, fontSize: 14 }}>
                  {user.displayName.charAt(0).toUpperCase()}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
              >
                <MenuItem disabled>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {user.displayName}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#7B809A' }}>
                      {user.email}
                    </Typography>
                  </Box>
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                  <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                  {t('nav.logout')}
                </MenuItem>
              </Menu>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}