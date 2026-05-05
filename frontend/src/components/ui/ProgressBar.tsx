'use client';
import { Box } from '@mui/material';

export default function ProgressBar({ percent }: { percent: number }) {
  return (
    <Box className="argon-progress-bar w-full">
      <Box className="argon-progress-fill" sx={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </Box>
  );
}
