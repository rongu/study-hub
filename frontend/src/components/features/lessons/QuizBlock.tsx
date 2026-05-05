'use client';
import { useState } from 'react';
import { Box, Typography, Card, Radio, RadioGroup, FormControlLabel, Button, Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { BlockQuiz } from '@/types';

interface QuizBlockProps {
  quiz: BlockQuiz;
}

export default function QuizBlock({ quiz }: QuizBlockProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isCorrect = selected === quiz.correctIndex;

  return (
    <Card className="argon-card" sx={{ p: 3, my: 2 }}>
      <Typography variant="h6" sx={{ color: '#344767', mb: 2, fontWeight: 600 }}>
        {quiz.question}
      </Typography>

      <RadioGroup value={selected ?? ''} onChange={(e) => setSelected(Number(e.target.value))}>
        {quiz.answers.map((ans, idx) => {
          const showCorrect = submitted && idx === quiz.correctIndex;
          const showWrong = submitted && idx === selected && idx !== quiz.correctIndex;
          return (
            <FormControlLabel
              key={idx}
              value={idx}
              disabled={submitted}
              control={<Radio />}
              label={ans}
              sx={{
                py: 0.5,
                px: 1,
                m: 0,
                borderRadius: 1,
                bgcolor: showCorrect ? '#E8F5E9' : showWrong ? '#FFEBEE' : 'transparent',
              }}
            />
          );
        })}
      </RadioGroup>

      {!submitted ? (
        <Button
          onClick={() => setSubmitted(true)}
          disabled={selected === null}
          className="argon-button-gradient"
          sx={{ mt: 2, textTransform: 'none' }}
        >
          {t('quiz.submit')}
        </Button>
      ) : (
        <Box sx={{ mt: 2 }}>
          <Alert severity={isCorrect ? 'success' : 'error'}>
            {isCorrect ? t('quiz.correct') : t('quiz.incorrect')}
            {!isCorrect && <strong>{quiz.answers[quiz.correctIndex]}</strong>}
          </Alert>
          {quiz.explanation && (
            <Typography variant="body2" sx={{ color: '#7B809A', mt: 1 }}>
              {quiz.explanation}
            </Typography>
          )}
          <Button
            onClick={() => {
              setSubmitted(false);
              setSelected(null);
            }}
            sx={{ mt: 1, textTransform: 'none' }}
          >
            {t('quiz.retry')}
          </Button>
        </Box>
      )}
    </Card>
  );
}