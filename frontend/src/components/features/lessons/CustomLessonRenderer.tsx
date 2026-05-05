'use client';
import { useState } from 'react';
import {
  Box,
  Card,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  Collapse,
  Button,
} from '@mui/material';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import { useTranslation } from 'react-i18next';
import type {
  LessonBlock,
  BlockAudio,
  BlockVideo,
  BlockImage,
  BlockVocabularyGroup,
  BlockGrammar,
  BlockQuiz,
} from '@/types';

interface Props {
  blocks?: LessonBlock[];
  renderMarkdown?: (text: string) => React.ReactNode;
}

const isJapanese = (s: string) => /[\u3040-\u30ff\u3400-\u9fff]/.test(s);

function speak(word: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = isJapanese(word) ? 'ja-JP' : 'en-US';
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

export default function CustomLessonRenderer({ blocks, renderMarkdown }: Props) {
  const { t } = useTranslation();
  if (!blocks || blocks.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: '#7B809A' }}>
        {t('lesson.custom_empty')}
      </Typography>
    );
  }
  return (
    <Box className="flex flex-col" sx={{ gap: 6 }}>
      {blocks.map((block, idx) => (
        <BlockView key={block.id ?? idx} block={block} renderMarkdown={renderMarkdown} />
      ))}
    </Box>
  );
}

function BlockView({
  block,
  renderMarkdown,
}: {
  block: LessonBlock;
  renderMarkdown?: (text: string) => React.ReactNode;
}) {
  return (
    <Box>
      {block.description && (
        <Box sx={{ mb: 3 }}>
          {renderMarkdown ? (
            renderMarkdown(block.description)
          ) : (
            <Typography variant="body1" sx={{ color: '#344767', whiteSpace: 'pre-wrap' }}>
              {block.description}
            </Typography>
          )}
        </Box>
      )}

      {block.videos && block.videos.length > 0 && (
        <Box className="flex flex-col gap-3" sx={{ mb: 3 }}>
          {block.videos.map((v) => (
            <VideoItem key={v.id} video={v} />
          ))}
        </Box>
      )}

      {block.vocabularyGroups && block.vocabularyGroups.length > 0 && (
        <Box className="flex flex-col gap-2" sx={{ mb: 3 }}>
          {block.vocabularyGroups.map((g) =>
            g.vocabularies.length > 0 ? <VocabularySection key={g.id} group={g} /> : null,
          )}
        </Box>
      )}

      {block.grammars && block.grammars.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <GrammarSection grammars={block.grammars} title={block.grammarTitle} />
        </Box>
      )}

      {block.audios && block.audios.length > 0 && (
        <Box className="flex flex-col gap-2" sx={{ mb: 3 }}>
          {block.audios.map((a) => (
            <AudioItem key={a.id} audio={a} />
          ))}
        </Box>
      )}

      {block.images && block.images.length > 0 && (
        <Box className="flex flex-col gap-3" sx={{ mb: 3 }}>
          {block.images.map((img) => (
            <ExpandableImage key={img.id} image={img} />
          ))}
        </Box>
      )}

      {block.quizzes && block.quizzes.length > 0 && (
        <Box className="flex flex-col gap-3">
          {block.quizzes.map((q, i) => (
            <InlineQuizItem key={q.id} quiz={q} index={i} />
          ))}
        </Box>
      )}
    </Box>
  );
}

function VideoItem({ video }: { video: BlockVideo }) {
  return (
    <Box>
      <video controls style={{ width: '100%', borderRadius: 8, background: '#000' }} src={video.url} />
      <Typography variant="caption" sx={{ color: '#7B809A', mt: 0.5, display: 'block' }}>
        {video.name}
      </Typography>
    </Box>
  );
}

function AudioItem({ audio }: { audio: BlockAudio }) {
  return (
    <Box
      sx={{
        bgcolor: '#EEF2FF',
        border: '1px solid #C7D2FE',
        borderRadius: 2,
        p: 1.5,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <VolumeUpIcon sx={{ color: '#3730A3' }} />
      <Typography
        variant="body2"
        sx={{
          fontWeight: 600,
          color: '#312E81',
          flexShrink: 0,
          maxWidth: 200,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {audio.name}
      </Typography>
      <audio controls controlsList="nodownload" src={audio.url} style={{ flex: 1, height: 32 }} />
    </Box>
  );
}

function ExpandableImage({ image }: { image: BlockImage }) {
  const isDefaultHidden = !!image.isSpoiler;
  const [expanded, setExpanded] = useState(!isDefaultHidden);
  const hasCaption = !!image.caption;

  return (
    <Box sx={{ borderRadius: 2, overflow: 'hidden', border: '1px solid #E9ECEF' }}>
      <Box
        onClick={() => setExpanded((v) => !v)}
        sx={{
          bgcolor: '#1E293B',
          color: '#fff',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          '&:hover': { bgcolor: '#334155' },
        }}
      >
        <Typography variant="body2">
          {hasCaption ? image.caption : <Box component="span" sx={{ opacity: 0.6 }}>-----</Box>}
        </Typography>
        <IconButton size="small" sx={{ color: '#fff' }}>
          {expanded ? <RemoveIcon fontSize="small" /> : <AddIcon fontSize="small" />}
        </IconButton>
      </Box>
      <Collapse in={expanded} timeout={300}>
        <Box sx={{ bgcolor: '#fff' }}>
          <img src={image.url} alt={image.caption ?? ''} style={{ width: '100%', display: 'block' }} />
        </Box>
      </Collapse>
    </Box>
  );
}

function VocabularySection({ group }: { group: BlockVocabularyGroup }) {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const showJa = i18n.language === 'ja';

  const title = group.title || `Vocabulary (${group.vocabularies.length})`;

  return (
    <Card variant="outlined" sx={{ overflow: 'hidden' }}>
      <Box
        onClick={() => setExpanded((v) => !v)}
        sx={{
          bgcolor: '#3B82F6',
          color: '#fff',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          '&:hover': { bgcolor: '#2563EB' },
        }}
      >
        <Box className="flex items-center gap-1">
          <LibraryBooksIcon fontSize="small" />
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            {title} ({group.vocabularies.length})
          </Typography>
        </Box>
        <IconButton size="small" sx={{ color: '#fff' }}>
          {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>
      <Collapse in={expanded}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ bgcolor: '#F8F9FA', fontWeight: 600 }}>
                {t('custom_block.vocab_word')} / {t('custom_block.vocab_ipa')}
              </TableCell>
              <TableCell sx={{ bgcolor: '#F8F9FA', fontWeight: 600 }}>
                {showJa ? t('custom_block.vocab_meaning_ja') : t('custom_block.vocab_meaning_vi')}
              </TableCell>
              <TableCell sx={{ bgcolor: '#F8F9FA', fontWeight: 600 }}>
                {t('custom_block.vocab_note')}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {group.vocabularies.map((v) => {
              const meaning =
                (showJa ? v.meaningJa : v.meaningVi) || v.meaningVi || v.meaningJa || '';
              return (
                <TableRow key={v.id}>
                  <TableCell sx={{ verticalAlign: 'top' }}>
                    <Box className="flex items-center gap-1">
                      <Typography sx={{ fontWeight: 700, color: '#1E40AF' }}>{v.word}</Typography>
                      <IconButton size="small" onClick={() => speak(v.word)} title="TTS">
                        <VolumeUpIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    {v.ipa && (
                      <Typography
                        sx={{ fontFamily: 'monospace', fontSize: 11, color: '#7B809A' }}
                      >
                        /{v.ipa}/
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ verticalAlign: 'top' }}>{meaning}</TableCell>
                  <TableCell sx={{ verticalAlign: 'top', fontStyle: 'italic', color: '#7B809A' }}>
                    {v.note}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Collapse>
    </Card>
  );
}

function GrammarSection({ grammars, title }: { grammars: BlockGrammar[]; title?: string }) {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const showJa = i18n.language === 'ja';
  const headerTitle = title || 'Grammar';

  return (
    <Card variant="outlined" sx={{ overflow: 'hidden' }}>
      <Box
        onClick={() => setExpanded((v) => !v)}
        sx={{
          bgcolor: '#FFF7ED',
          color: '#9A3412',
          p: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          '&:hover': { bgcolor: '#FFEDD5' },
        }}
      >
        <Box className="flex items-center gap-1">
          <MenuBookIcon fontSize="small" />
          <Typography variant="subtitle2" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
            {headerTitle} ({grammars.length})
          </Typography>
        </Box>
        <IconButton size="small" sx={{ color: '#9A3412' }}>
          {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>
      <Collapse in={expanded}>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ minWidth: 600 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ bgcolor: '#F8F9FA', fontWeight: 600 }}>
                  {t('custom_block.grammar_usage')}
                </TableCell>
                <TableCell sx={{ bgcolor: '#F8F9FA', fontWeight: 600 }}>
                  {t('custom_block.grammar_explanation')}
                </TableCell>
                <TableCell sx={{ bgcolor: '#F8F9FA', fontWeight: 600 }}>
                  {t('custom_block.grammar_example')}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {grammars.map((g) => {
                const expl = (showJa ? g.explanationJa : g.explanationVi) || g.explanationVi || g.explanationJa;
                return (
                  <TableRow key={g.id}>
                    <TableCell sx={{ verticalAlign: 'top', fontWeight: 600, color: '#1E40AF' }}>
                      {g.usage}
                    </TableCell>
                    <TableCell sx={{ verticalAlign: 'top', whiteSpace: 'pre-line' }}>{expl}</TableCell>
                    <TableCell sx={{ verticalAlign: 'top' }}>
                      <Box
                        sx={{
                          fontFamily: 'monospace',
                          fontSize: 12,
                          bgcolor: '#F8F9FA',
                          p: 1,
                          borderRadius: 1,
                          border: '1px solid #E9ECEF',
                          whiteSpace: 'pre-line',
                        }}
                      >
                        {g.example}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </Collapse>
    </Card>
  );
}

function InlineQuizItem({ quiz, index }: { quiz: BlockQuiz; index: number }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const styleFor = (i: number) => {
    if (!submitted) {
      if (selected === i)
        return { borderColor: '#1A73E8', bgcolor: '#EFF6FF', color: '#1E3A8A' };
      return { borderColor: '#CBD5E1' };
    }
    if (i === quiz.correctIndex) return { borderColor: '#10B981', bgcolor: '#D1FAE5', color: '#065F46' };
    if (i === selected) return { borderColor: '#EF4444', bgcolor: '#FEE2E2', color: '#991B1B' };
    return { borderColor: '#E5E7EB', opacity: 0.5 };
  };

  const correct = submitted && selected === quiz.correctIndex;

  return (
    <Card variant="outlined" sx={{ p: 2, bgcolor: '#FAFAFA' }}>
      <Typography sx={{ fontWeight: 600, color: '#344767', mb: 1.5 }}>
        Q.{index + 1} {quiz.question}
      </Typography>
      <Box className="flex flex-col gap-1">
        {quiz.answers.map((ans, i) => {
          const s = styleFor(i);
          return (
            <Box
              key={i}
              onClick={() => !submitted && setSelected(i)}
              sx={{
                p: 1,
                border: '2px solid',
                borderRadius: 1,
                cursor: submitted ? 'default' : 'pointer',
                ...s,
              }}
            >
              {ans}
            </Box>
          );
        })}
      </Box>

      {!submitted && selected !== null && (
        <Button
          variant="contained"
          size="small"
          onClick={() => setSubmitted(true)}
          className="argon-button-gradient"
          sx={{ mt: 1.5, textTransform: 'none' }}
        >
          {t('custom_block.quiz_check')}
        </Button>
      )}

      {submitted && (
        <Box
          sx={{
            mt: 1.5,
            p: 1.5,
            borderRadius: 1,
            bgcolor: correct ? '#D1FAE5' : '#FEE2E2',
            color: correct ? '#065F46' : '#991B1B',
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {correct ? t('custom_block.quiz_correct_msg') : t('custom_block.quiz_incorrect_msg')}
          </Typography>
          {quiz.explanation && (
            <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
              {quiz.explanation}
            </Typography>
          )}
        </Box>
      )}
    </Card>
  );
}
