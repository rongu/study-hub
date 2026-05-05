'use client';
import { Box, Typography } from '@mui/material';
import QuizBlock from './QuizBlock';
import CustomLessonRenderer from './CustomLessonRenderer';
import { useTranslation } from 'react-i18next';
import type { Lesson, QuizData } from '@/types';

interface LessonContentProps {
  lesson: Lesson | null;
}

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const out: React.ReactNode[] = [];
  let inCode = false;
  let codeBuf: string[] = [];

  lines.forEach((line, i) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        out.push(
          <pre
            key={`c${i}`}
            style={{
              background: '#1e293b',
              color: '#e2e8f0',
              padding: 12,
              borderRadius: 8,
              overflow: 'auto',
              fontSize: 14,
            }}
          >
            <code>{codeBuf.join('\n')}</code>
          </pre>,
        );
        codeBuf = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }
    if (inCode) {
      codeBuf.push(line);
      return;
    }

    const html = line
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:0.9em">$1</code>');

    if (line.startsWith('# ')) {
      out.push(
        <Typography key={i} variant="h4" sx={{ color: '#344767', fontWeight: 700, mt: 2, mb: 1 }}>
          {line.slice(2)}
        </Typography>,
      );
    } else if (line.startsWith('## ')) {
      out.push(
        <Typography key={i} variant="h5" sx={{ color: '#344767', fontWeight: 600, mt: 2, mb: 1 }}>
          {line.slice(3)}
        </Typography>,
      );
    } else if (line.startsWith('- ')) {
      out.push(
        <li key={i} style={{ color: '#344767', marginLeft: 24 }}>
          <span dangerouslySetInnerHTML={{ __html: html.slice(2) }} />
        </li>,
      );
    } else if (line.trim() === '') {
      out.push(<Box key={i} sx={{ height: 8 }} />);
    } else {
      out.push(
        <Typography
          key={i}
          variant="body1"
          sx={{ color: '#344767', mb: 1 }}
          dangerouslySetInnerHTML={{ __html: html }}
        />,
      );
    }
  });

  return out;
}

export default function LessonContent({ lesson }: LessonContentProps) {
  const { t } = useTranslation();

  if (!lesson) {
    return (
      <Box className="text-center py-16">
        <Typography variant="h6" sx={{ color: '#7B809A' }}>
          {t('lesson.empty')}
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ color: '#344767', fontWeight: 700, mb: 3 }}>
        {lesson.title}
      </Typography>

      {lesson.type === 'video' && lesson.videoUrl && (
        <Box sx={{ mb: 3, borderRadius: 2, overflow: 'hidden' }}>
          <video
            src={lesson.videoUrl}
            controls
            style={{ width: '100%', maxHeight: 500, background: '#000' }}
          />
        </Box>
      )}

      {lesson.type === 'audio' && lesson.audioUrl && (
        <Box sx={{ mb: 3 }}>
          <audio src={lesson.audioUrl} controls style={{ width: '100%' }} />
        </Box>
      )}

      {(lesson.type === 'text' || lesson.type === 'audio') && lesson.content && (
        <Box>{renderMarkdown(lesson.content)}</Box>
      )}

      {lesson.type === 'quiz' && lesson.quizData && (
        <Box>
          {(() => {
            try {
              const parsed: QuizData = JSON.parse(lesson.quizData);
              return parsed.questions.map((q, i) => (
                <QuizBlock key={i} quiz={{ ...q, id: q.id ?? `q${i}` }} />
              ));
            } catch {
              return <Typography color="error">{t('lesson.quiz_invalid')}</Typography>;
            }
          })()}
        </Box>
      )}

      {lesson.type === 'custom' && (
        <CustomLessonRenderer blocks={lesson.blockData} renderMarkdown={renderMarkdown} />
      )}
    </Box>
  );
}
