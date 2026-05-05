'use client';
import { Box, CircularProgress } from '@mui/material';

export default function LoadingSpinner({ fullScreen }: { fullScreen?: boolean }) {
  return (
    <Box
      className="flex justify-center items-center"
      sx={{ minHeight: fullScreen ? '60vh' : 200 }}
    >
      <CircularProgress sx={{ color: '#1A73E8' }} />
    </Box>
  );
}
