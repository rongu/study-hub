'use client';
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import VideocamIcon from '@mui/icons-material/Videocam';
import ArticleIcon from '@mui/icons-material/Article';
import QuizIcon from '@mui/icons-material/Quiz';
import HeadphonesIcon from '@mui/icons-material/Headphones';
import ExtensionIcon from '@mui/icons-material/Extension';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ExpandLess from '@mui/icons-material/ExpandLess';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Lesson, LessonType, Session } from '@/types';

const TYPE_ICONS: Record<LessonType, React.ReactNode> = {
  video: <VideocamIcon fontSize="small" />,
  text: <ArticleIcon fontSize="small" />,
  quiz: <QuizIcon fontSize="small" />,
  audio: <HeadphonesIcon fontSize="small" />,
  custom: <ExtensionIcon fontSize="small" />,
};

interface LessonSidebarProps {
  sessions: Session[];
  lessons: Lesson[];
  selectedLessonId: number | null;
  completedLessonIds: Set<number>;
  onSelectLesson: (lesson: Lesson) => void;
}

export default function LessonSidebar({
  sessions,
  lessons,
  selectedLessonId,
  completedLessonIds,
  onSelectLesson,
}: LessonSidebarProps) {
  const { t } = useTranslation();
  const [openMap, setOpenMap] = useState<Record<number, boolean>>(
    sessions.reduce((acc, s) => ({ ...acc, [s.id]: true }), {}),
  );

  const toggle = (id: number) => setOpenMap((m) => ({ ...m, [id]: !m[id] }));

  return (
    <Box
      className="argon-card"
      sx={{ p: 2, height: 'fit-content', position: 'sticky', top: 80 }}
    >
      <Typography variant="h6" sx={{ color: '#344767', fontWeight: 600, mb: 2, px: 1 }}>
        {t('lesson.sidebar_title')}
      </Typography>

      <List dense disablePadding>
        {sessions.map((session, idx) => {
          const sessionLessons = lessons
            .filter((l) => l.sessionId === session.id)
            .sort((a, b) => a.orderIndex - b.orderIndex);
          const isOpen = openMap[session.id] ?? true;

          return (
            <Box key={session.id} sx={{ mb: 1 }}>
              <ListItemButton onClick={() => toggle(session.id)} sx={{ borderRadius: 1 }}>
                <ListItemText
                  primary={`${t('admin_videos.session_prefix', { n: idx + 1 })}: ${session.title}`}
                  primaryTypographyProps={{
                    fontWeight: 600,
                    color: '#344767',
                    fontSize: 14,
                  }}
                />
                {isOpen ? <ExpandLess /> : <ExpandMore />}
              </ListItemButton>

              <Collapse in={isOpen}>
                <List dense disablePadding>
                  {sessionLessons.map((lesson) => {
                    const completed = completedLessonIds.has(lesson.id);
                    const selected = selectedLessonId === lesson.id;
                    return (
                      <ListItemButton
                        key={lesson.id}
                        onClick={() => onSelectLesson(lesson)}
                        sx={{
                          pl: 4,
                          borderRadius: 1,
                          bgcolor: selected ? '#E3F2FD' : 'transparent',
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          {completed ? (
                            <CheckCircleIcon fontSize="small" sx={{ color: '#4CAF50' }} />
                          ) : (
                            <RadioButtonUncheckedIcon fontSize="small" sx={{ color: '#7B809A' }} />
                          )}
                        </ListItemIcon>
                        <ListItemIcon sx={{ minWidth: 28, color: '#7B809A' }}>
                          {TYPE_ICONS[lesson.type]}
                        </ListItemIcon>
                        <ListItemText
                          primary={lesson.title}
                          primaryTypographyProps={{
                            fontSize: 13,
                            color: selected ? '#1A73E8' : '#344767',
                            fontWeight: selected ? 600 : 400,
                          }}
                        />
                      </ListItemButton>
                    );
                  })}
                </List>
              </Collapse>
            </Box>
          );
        })}
      </List>
    </Box>
  );
}