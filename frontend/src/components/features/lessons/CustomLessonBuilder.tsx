'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Divider,
  IconButton,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Checkbox,
  FormControlLabel,
  CircularProgress,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import { useTranslation } from 'react-i18next';
import * as api from '@/lib/api';
import type {
  LessonBlock,
  BlockAudio,
  BlockVideo,
  BlockImage,
  BlockVocabulary,
  BlockVocabularyGroup,
  BlockGrammar,
  BlockQuiz,
} from '@/types';

interface CustomLessonBuilderProps {
  value: LessonBlock[];
  onChange: (next: LessonBlock[]) => void;
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const CLIPBOARD_TYPES = {
  VOCAB_GROUP: 'VIDEO_HUB_VOCAB_GROUP',
  GRAMMAR_LIST: 'VIDEO_HUB_GRAMMAR_LIST',
} as const;

const emptyBlock = (): LessonBlock => ({
  id: uid(),
  description: '',
  audios: [],
  videos: [],
  images: [],
  vocabularyGroups: [],
  grammars: [],
  grammarTitle: '',
  quizzes: [],
});

function migrateBlocks(blocks: LessonBlock[]): LessonBlock[] {
  return blocks.map((b) => {
    const hasLegacy = b.vocabularies && b.vocabularies.length > 0;
    const hasGroups = b.vocabularyGroups && b.vocabularyGroups.length > 0;
    if (hasLegacy && !hasGroups) {
      return {
        ...b,
        vocabularies: [],
        vocabularyListTitle: '',
        vocabularyGroups: [
          {
            id: uid(),
            title: b.vocabularyListTitle || 'Vocabulary',
            vocabularies: b.vocabularies ?? [],
          },
        ],
      };
    }
    if (!b.vocabularyGroups) return { ...b, vocabularyGroups: [] };
    return b;
  });
}

export default function CustomLessonBuilder({ value, onChange }: CustomLessonBuilderProps) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);

  const migrated = useMemo(() => migrateBlocks(value ?? []), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (migrated !== value) onChange(migrated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blocks = value ?? [];

  const updateBlock = (id: string, patch: Partial<LessonBlock>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };
  const addBlock = () => onChange([...blocks, emptyBlock()]);
  const removeBlock = (id: string) => {
    if (!window.confirm(t('custom_block.delete_block_confirm'))) return;
    onChange(blocks.filter((b) => b.id !== id));
  };
  const swap = (idx: number, dir: 'up' | 'down') => {
    const j = dir === 'up' ? idx - 1 : idx + 1;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[idx], next[j]] = [next[j], next[idx]];
    onChange(next);
  };

  const handleUpload = async (
    file: File,
    kind: 'audio' | 'video' | 'image',
    blockId: string,
  ) => {
    setUploading(true);
    try {
      const block = blocks.find((b) => b.id === blockId);
      if (!block) return;
      if (kind === 'audio') {
        const res = await api.uploadLessonAudio(file);
        const item: BlockAudio = { id: uid(), url: res.url, name: file.name };
        updateBlock(blockId, { audios: [...(block.audios ?? []), item] });
      } else if (kind === 'video') {
        const res = await api.uploadLessonVideo(file);
        const item: BlockVideo = { id: uid(), url: res.url, name: file.name };
        updateBlock(blockId, { videos: [...(block.videos ?? []), item] });
      } else {
        const res = await api.uploadLessonImage(file);
        const item: BlockImage = {
          id: uid(),
          url: res.url,
          caption: '',
          isSpoiler: false,
        };
        updateBlock(blockId, { images: [...(block.images ?? []), item] });
      }
    } catch {
      alert(t('custom_block.upload_failed'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box className="flex flex-col gap-3">
      {blocks.length === 0 && (
        <Box
          sx={{
            border: '1px dashed #CBD5E1',
            borderRadius: 1,
            p: 3,
            textAlign: 'center',
            color: '#7B809A',
          }}
        >
          {t('custom_block.empty')}
        </Box>
      )}

      {blocks.map((block, idx) => (
        <BlockCard
          key={block.id}
          block={block}
          idx={idx}
          total={blocks.length}
          uploading={uploading}
          onUpdate={(patch) => updateBlock(block.id, patch)}
          onRemove={() => removeBlock(block.id)}
          onSwap={(dir) => swap(idx, dir)}
          onUpload={(file, kind) => handleUpload(file, kind, block.id)}
        />
      ))}

      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={addBlock}
        sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
      >
        {t('custom_block.add_block')}
      </Button>
    </Box>
  );
}

function BlockCard({
  block,
  idx,
  total,
  uploading,
  onUpdate,
  onRemove,
  onSwap,
  onUpload,
}: {
  block: LessonBlock;
  idx: number;
  total: number;
  uploading: boolean;
  onUpdate: (patch: Partial<LessonBlock>) => void;
  onRemove: () => void;
  onSwap: (dir: 'up' | 'down') => void;
  onUpload: (file: File, kind: 'audio' | 'video' | 'image') => void;
}) {
  const { t } = useTranslation();

  return (
    <Card className="argon-card" sx={{ p: 2 }}>
      <Box className="flex items-center justify-between" sx={{ mb: 1 }}>
        <Typography sx={{ color: '#1A73E8', fontWeight: 600 }}>
          {t('custom_block.section_title', { n: idx + 1 })}
        </Typography>
        <Box>
          <IconButton size="small" disabled={idx === 0} onClick={() => onSwap('up')} title={t('custom_block.move_up')}>
            <KeyboardArrowUpIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            disabled={idx === total - 1}
            onClick={() => onSwap('down')}
            title={t('custom_block.move_down')}
          >
            <KeyboardArrowDownIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" sx={{ color: '#F44336' }} onClick={onRemove} title={t('custom_block.delete')}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      <TextField
        label={t('custom_block.description_label')}
        placeholder={t('custom_block.description_placeholder')}
        multiline
        rows={2}
        fullWidth
        size="small"
        value={block.description ?? ''}
        onChange={(e) => onUpdate({ description: e.target.value })}
        sx={{ mb: 2 }}
      />

      <Box className="grid grid-cols-1 md:grid-cols-3 gap-3" sx={{ mb: 2 }}>
        <MediaSection
          title={t('custom_block.audios_title')}
          accept="audio/*"
          uploading={uploading}
          uploadLabel={t('custom_block.upload_audio')}
          items={block.audios ?? []}
          onUpload={(f) => onUpload(f, 'audio')}
          onRemove={(id) =>
            onUpdate({ audios: (block.audios ?? []).filter((a) => a.id !== id) })
          }
          renderItem={(a) => <Typography variant="body2">{(a as BlockAudio).name}</Typography>}
          color="indigo"
        />
        <MediaSection
          title={t('custom_block.videos_title')}
          accept="video/*"
          uploading={uploading}
          uploadLabel={t('custom_block.upload_video')}
          items={block.videos ?? []}
          onUpload={(f) => onUpload(f, 'video')}
          onRemove={(id) =>
            onUpdate({ videos: (block.videos ?? []).filter((v) => v.id !== id) })
          }
          renderItem={(v) => <Typography variant="body2">{(v as BlockVideo).name}</Typography>}
          color="pink"
        />
        <ImageSection block={block} onUpdate={onUpdate} onUpload={(f) => onUpload(f, 'image')} uploading={uploading} />
      </Box>

      <VocabularySection block={block} onUpdate={onUpdate} />
      <GrammarSection block={block} onUpdate={onUpdate} />
      <QuizSection block={block} onUpdate={onUpdate} />
    </Card>
  );
}

function MediaSection<T extends { id: string }>({
  title,
  accept,
  uploading,
  uploadLabel,
  items,
  onUpload,
  onRemove,
  renderItem,
  color,
}: {
  title: string;
  accept: string;
  uploading: boolean;
  uploadLabel: string;
  items: T[];
  onUpload: (file: File) => void;
  onRemove: (id: string) => void;
  renderItem: (item: T) => React.ReactNode;
  color: 'indigo' | 'pink' | 'blue';
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const borderClass =
    color === 'indigo'
      ? 'border-indigo-300'
      : color === 'pink'
      ? 'border-pink-300'
      : 'border-blue-300';

  return (
    <Box>
      <Typography variant="caption" sx={{ color: '#7B809A', fontWeight: 600, textTransform: 'uppercase' }}>
        {title}
      </Typography>
      <Box className="flex flex-col gap-1" sx={{ mt: 1, mb: 1 }}>
        {items.map((it) => (
          <Box
            key={it.id}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#F8F9FA', p: 0.5, borderRadius: 1 }}
          >
            <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {renderItem(it)}
            </Box>
            <IconButton size="small" sx={{ color: '#F44336' }} onClick={() => onRemove(it.id)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
        ))}
      </Box>
      <Button
        component="label"
        variant="outlined"
        size="small"
        fullWidth
        disabled={uploading}
        startIcon={uploading ? <CircularProgress size={14} /> : <UploadFileIcon />}
        className={`border-dashed ${borderClass}`}
        sx={{ textTransform: 'none' }}
      >
        {uploadLabel}
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
            if (fileRef.current) fileRef.current.value = '';
          }}
        />
      </Button>
    </Box>
  );
}

function ImageSection({
  block,
  onUpdate,
  onUpload,
  uploading,
}: {
  block: LessonBlock;
  onUpdate: (patch: Partial<LessonBlock>) => void;
  onUpload: (file: File) => void;
  uploading: boolean;
}) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const images = block.images ?? [];

  const updateImg = (id: string, patch: Partial<BlockImage>) =>
    onUpdate({ images: images.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
  const remove = (id: string) => onUpdate({ images: images.filter((it) => it.id !== id) });

  return (
    <Box>
      <Typography variant="caption" sx={{ color: '#7B809A', fontWeight: 600, textTransform: 'uppercase' }}>
        {t('custom_block.images_title')}
      </Typography>
      <Box className="flex flex-col gap-2" sx={{ mt: 1, mb: 1 }}>
        {images.map((img) => (
          <Box key={img.id} sx={{ position: 'relative', border: '1px solid #E9ECEF', borderRadius: 1, p: 1 }}>
            <IconButton
              size="small"
              sx={{
                position: 'absolute',
                top: -10,
                right: -10,
                bgcolor: '#F44336',
                color: '#fff',
                '&:hover': { bgcolor: '#d32f2f' },
                width: 22,
                height: 22,
              }}
              onClick={() => remove(img.id)}
            >
              <DeleteIcon sx={{ fontSize: 14 }} />
            </IconButton>
            <img
              src={img.url}
              alt=""
              style={{ width: '100%', height: 80, objectFit: 'contain', background: '#fff', borderRadius: 4 }}
            />
            <FormControlLabel
              sx={{ mt: 0.5 }}
              control={
                <Checkbox
                  size="small"
                  checked={!!img.isSpoiler}
                  onChange={(e) => updateImg(img.id, { isSpoiler: e.target.checked })}
                />
              }
              label={
                <Typography variant="caption">{t('custom_block.image_spoiler')}</Typography>
              }
            />
          </Box>
        ))}
      </Box>
      <Button
        component="label"
        variant="outlined"
        size="small"
        fullWidth
        disabled={uploading}
        startIcon={uploading ? <CircularProgress size={14} /> : <UploadFileIcon />}
        className="border-dashed border-blue-300"
        sx={{ textTransform: 'none' }}
      >
        {t('custom_block.upload_image')}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
            if (fileRef.current) fileRef.current.value = '';
          }}
        />
      </Button>
    </Box>
  );
}

function VocabularySection({
  block,
  onUpdate,
}: {
  block: LessonBlock;
  onUpdate: (patch: Partial<LessonBlock>) => void;
}) {
  const { t } = useTranslation();
  const groups = block.vocabularyGroups ?? [];
  const [bulkGroupId, setBulkGroupId] = useState<string | null>(null);
  const [bulkText, setBulkText] = useState('');

  const setGroups = (next: BlockVocabularyGroup[]) => onUpdate({ vocabularyGroups: next });

  const addGroup = () =>
    setGroups([...groups, { id: uid(), title: '', vocabularies: [] }]);

  const updateGroup = (gid: string, patch: Partial<BlockVocabularyGroup>) =>
    setGroups(groups.map((g) => (g.id === gid ? { ...g, ...patch } : g)));

  const removeGroup = (gid: string) => {
    if (!window.confirm(t('custom_block.vocab_delete_group_confirm'))) return;
    setGroups(groups.filter((g) => g.id !== gid));
  };

  const addVocab = (gid: string) => {
    const word = window.prompt(t('custom_block.vocab_prompt_word'));
    if (!word) return;
    const ipa = window.prompt(t('custom_block.vocab_prompt_ipa'), '') ?? '';
    const meaningVi = window.prompt(t('custom_block.vocab_prompt_vi'), '') ?? '';
    const meaningJa = window.prompt(t('custom_block.vocab_prompt_ja'), '') ?? '';
    const note = window.prompt(t('custom_block.vocab_prompt_note'), '') ?? '';
    const item: BlockVocabulary = { id: uid(), word, ipa, meaningVi, meaningJa, note };
    const target = groups.find((g) => g.id === gid);
    if (!target) return;
    updateGroup(gid, { vocabularies: [...target.vocabularies, item] });
  };

  const removeVocab = (gid: string, vid: string) => {
    const target = groups.find((g) => g.id === gid);
    if (!target) return;
    updateGroup(gid, { vocabularies: target.vocabularies.filter((v) => v.id !== vid) });
  };

  const updateVocab = (gid: string, vid: string, patch: Partial<BlockVocabulary>) => {
    const target = groups.find((g) => g.id === gid);
    if (!target) return;
    updateGroup(gid, {
      vocabularies: target.vocabularies.map((v) => (v.id === vid ? { ...v, ...patch } : v)),
    });
  };

  const applyBulkImport = (gid: string) => {
    const target = groups.find((g) => g.id === gid);
    if (!target) return;
    const lines = bulkText.split('\n');
    const added: BlockVocabulary[] = [];
    for (const raw of lines) {
      const line = raw.trim().replace(/^\||\|$/g, '');
      if (!line) continue;
      const parts = line.split('|').map((s) => s.trim());
      if (!parts[0]) continue;
      added.push({
        id: uid(),
        word: parts[0],
        ipa: parts[1] ?? '',
        meaningVi: parts[2] ?? '',
        meaningJa: parts[3] ?? '',
        note: parts[4] ?? '',
      });
    }
    updateGroup(gid, { vocabularies: [...target.vocabularies, ...added] });
    setBulkGroupId(null);
    setBulkText('');
  };

  const copyGroup = async (g: BlockVocabularyGroup) => {
    const payload = JSON.stringify({ type: CLIPBOARD_TYPES.VOCAB_GROUP, data: g });
    try {
      await navigator.clipboard.writeText(payload);
      alert(t('custom_block.copy_vocab_done'));
    } catch {
      alert(t('custom_block.copy_vocab_done'));
    }
  };

  const pasteGroup = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = JSON.parse(text);
      if (parsed.type !== CLIPBOARD_TYPES.VOCAB_GROUP) {
        alert(t('custom_block.paste_wrong_type_vocab'));
        return;
      }
      const src: BlockVocabularyGroup = parsed.data;
      const newGroup: BlockVocabularyGroup = {
        id: uid(),
        title: (src.title ?? '') + ' (Copy)',
        vocabularies: src.vocabularies.map((v) => ({ ...v, id: uid() })),
      };
      setGroups([...groups, newGroup]);
    } catch {
      alert(t('custom_block.paste_invalid'));
    }
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Divider sx={{ mb: 1 }} />
      <Typography
        variant="caption"
        sx={{ color: '#7B809A', fontWeight: 600, textTransform: 'uppercase', display: 'block', mb: 1 }}
      >
        {t('custom_block.vocab_title')}
      </Typography>

      <Box className="flex flex-col gap-2">
        {groups.map((g) => (
          <Card key={g.id} variant="outlined" sx={{ p: 1.5 }}>
            <Box className="flex items-center gap-1" sx={{ mb: 1 }}>
              <TextField
                size="small"
                variant="standard"
                fullWidth
                placeholder={t('custom_block.vocab_group_placeholder')}
                value={g.title ?? ''}
                onChange={(e) => updateGroup(g.id, { title: e.target.value })}
              />
              <IconButton size="small" title={t('custom_block.copy')} onClick={() => copyGroup(g)}>
                <ContentCopyIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" sx={{ color: '#F44336' }} onClick={() => removeGroup(g.id)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>

            {g.vocabularies.length > 0 && (
              <Box sx={{ maxHeight: 240, overflowY: 'auto', mb: 1 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('custom_block.vocab_word')} / {t('custom_block.vocab_ipa')}</TableCell>
                      <TableCell>{t('custom_block.vocab_meaning_vi')} / {t('custom_block.vocab_meaning_ja')}</TableCell>
                      <TableCell>{t('custom_block.vocab_note')}</TableCell>
                      <TableCell width={32} />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {g.vocabularies.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <TextField
                            size="small"
                            variant="standard"
                            fullWidth
                            value={v.word}
                            onChange={(e) => updateVocab(g.id, v.id, { word: e.target.value })}
                            InputProps={{ sx: { fontWeight: 600, color: '#1A73E8' } }}
                          />
                          <TextField
                            size="small"
                            variant="standard"
                            fullWidth
                            value={v.ipa}
                            onChange={(e) => updateVocab(g.id, v.id, { ipa: e.target.value })}
                            InputProps={{ sx: { fontFamily: 'monospace', fontSize: 12, color: '#7B809A' } }}
                          />
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <TextField
                            size="small"
                            variant="standard"
                            fullWidth
                            placeholder="VI"
                            value={v.meaningVi}
                            onChange={(e) => updateVocab(g.id, v.id, { meaningVi: e.target.value })}
                          />
                          <TextField
                            size="small"
                            variant="standard"
                            fullWidth
                            placeholder="JA"
                            value={v.meaningJa}
                            onChange={(e) => updateVocab(g.id, v.id, { meaningJa: e.target.value })}
                          />
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <TextField
                            size="small"
                            variant="standard"
                            fullWidth
                            value={v.note ?? ''}
                            onChange={(e) => updateVocab(g.id, v.id, { note: e.target.value })}
                          />
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>
                          <IconButton size="small" sx={{ color: '#F44336' }} onClick={() => removeVocab(g.id, v.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}

            <Box className="flex flex-wrap gap-1">
              <Button size="small" startIcon={<AddIcon />} onClick={() => addVocab(g.id)} sx={{ textTransform: 'none' }}>
                {t('custom_block.vocab_add')}
              </Button>
              <Button
                size="small"
                onClick={() => {
                  setBulkGroupId(g.id);
                  setBulkText('');
                }}
                sx={{ textTransform: 'none' }}
              >
                {t('custom_block.vocab_paste_md')}
              </Button>
            </Box>

            {bulkGroupId === g.id && (
              <Box sx={{ mt: 1, p: 1, bgcolor: '#F8F9FA', borderRadius: 1 }}>
                <Typography variant="caption" sx={{ color: '#7B809A', fontWeight: 600 }}>
                  {t('custom_block.vocab_bulk_header')}
                </Typography>
                <TextField
                  multiline
                  rows={5}
                  fullWidth
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  InputProps={{ sx: { fontFamily: 'monospace', fontSize: 12 } }}
                  sx={{ mt: 0.5, mb: 0.5, bgcolor: '#fff' }}
                />
                <Box className="flex justify-end gap-1">
                  <Button size="small" onClick={() => setBulkGroupId(null)} sx={{ textTransform: 'none' }}>
                    {t('custom_block.cancel')}
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => applyBulkImport(g.id)}
                    sx={{ textTransform: 'none' }}
                  >
                    {t('custom_block.save')}
                  </Button>
                </Box>
              </Box>
            )}
          </Card>
        ))}
      </Box>

      <Box className="flex flex-wrap gap-1" sx={{ mt: 1 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<AddIcon />}
          onClick={addGroup}
          className="border-dashed"
          sx={{ textTransform: 'none' }}
        >
          {t('custom_block.vocab_add_group')}
        </Button>
        <Button size="small" startIcon={<ContentPasteIcon />} onClick={pasteGroup} sx={{ textTransform: 'none' }}>
          {t('custom_block.vocab_paste_group')}
        </Button>
      </Box>
    </Box>
  );
}

function GrammarSection({
  block,
  onUpdate,
}: {
  block: LessonBlock;
  onUpdate: (patch: Partial<LessonBlock>) => void;
}) {
  const { t } = useTranslation();
  const grammars = block.grammars ?? [];
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const add = () => {
    const usage = window.prompt(t('custom_block.grammar_prompt_usage'));
    if (!usage) return;
    const explanationVi = window.prompt(t('custom_block.grammar_prompt_vi'), '') ?? '';
    const explanationJa = window.prompt(t('custom_block.grammar_prompt_ja'), '') ?? '';
    const example = window.prompt(t('custom_block.grammar_prompt_example'), '') ?? '';
    onUpdate({
      grammars: [...grammars, { id: uid(), usage, explanationVi, explanationJa, example }],
    });
  };
  const remove = (id: string) => onUpdate({ grammars: grammars.filter((g) => g.id !== id) });
  const upd = (id: string, patch: Partial<BlockGrammar>) =>
    onUpdate({ grammars: grammars.map((g) => (g.id === id ? { ...g, ...patch } : g)) });

  const applyBulk = () => {
    const lines = bulkText.split('\n');
    const added: BlockGrammar[] = [];
    for (const raw of lines) {
      const line = raw.trim().replace(/^\||\|$/g, '');
      if (!line) continue;
      const parts = line.split('|').map((s) => s.trim());
      if (!parts[0]) continue;
      added.push({
        id: uid(),
        usage: parts[0],
        explanationVi: parts[1] ?? '',
        explanationJa: parts[2] ?? '',
        example: parts[3] ?? '',
      });
    }
    onUpdate({ grammars: [...grammars, ...added] });
    setBulkOpen(false);
    setBulkText('');
  };

  const copyAll = async () => {
    const payload = JSON.stringify({ type: CLIPBOARD_TYPES.GRAMMAR_LIST, data: grammars });
    try {
      await navigator.clipboard.writeText(payload);
      alert(t('custom_block.copy_grammar_done'));
    } catch {
      alert(t('custom_block.copy_grammar_done'));
    }
  };

  const pasteAll = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = JSON.parse(text);
      if (parsed.type !== CLIPBOARD_TYPES.GRAMMAR_LIST) {
        alert(t('custom_block.paste_wrong_type_grammar'));
        return;
      }
      const src: BlockGrammar[] = parsed.data;
      onUpdate({ grammars: [...grammars, ...src.map((g) => ({ ...g, id: uid() }))] });
    } catch {
      alert(t('custom_block.paste_invalid'));
    }
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Divider sx={{ mb: 1 }} />
      <Box className="flex items-center justify-between" sx={{ mb: 1 }}>
        <Typography variant="caption" sx={{ color: '#7B809A', fontWeight: 600, textTransform: 'uppercase' }}>
          {t('custom_block.grammar_title')}
        </Typography>
        <IconButton size="small" title={t('custom_block.copy')} onClick={copyAll} disabled={grammars.length === 0}>
          <ContentCopyIcon fontSize="small" />
        </IconButton>
      </Box>

      <TextField
        size="small"
        fullWidth
        variant="standard"
        placeholder={t('custom_block.grammar_section_placeholder')}
        value={block.grammarTitle ?? ''}
        onChange={(e) => onUpdate({ grammarTitle: e.target.value })}
        sx={{ mb: 1 }}
      />

      {grammars.length > 0 && (
        <Box sx={{ overflowX: 'auto', mb: 1 }}>
          <Table size="small" sx={{ minWidth: 600 }}>
            <TableHead>
              <TableRow>
                <TableCell width="25%">{t('custom_block.grammar_usage')}</TableCell>
                <TableCell width="35%">{t('custom_block.grammar_explanation')}</TableCell>
                <TableCell width="33%">{t('custom_block.grammar_example')}</TableCell>
                <TableCell width={32} />
              </TableRow>
            </TableHead>
            <TableBody>
              {grammars.map((g) => (
                <TableRow key={g.id}>
                  <TableCell>
                    <TextField
                      size="small"
                      variant="standard"
                      fullWidth
                      value={g.usage}
                      onChange={(e) => upd(g.id, { usage: e.target.value })}
                      InputProps={{ sx: { fontWeight: 600, color: '#1A73E8' } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      variant="standard"
                      fullWidth
                      placeholder="VI"
                      value={g.explanationVi}
                      onChange={(e) => upd(g.id, { explanationVi: e.target.value })}
                    />
                    <TextField
                      size="small"
                      variant="standard"
                      fullWidth
                      placeholder="JA"
                      value={g.explanationJa}
                      onChange={(e) => upd(g.id, { explanationJa: e.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      variant="standard"
                      fullWidth
                      multiline
                      value={g.example}
                      onChange={(e) => upd(g.id, { example: e.target.value })}
                      InputProps={{ sx: { fontFamily: 'monospace', fontSize: 12 } }}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small" sx={{ color: '#F44336' }} onClick={() => remove(g.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      <Box className="flex flex-wrap gap-1">
        <Button size="small" startIcon={<AddIcon />} onClick={add} sx={{ textTransform: 'none' }}>
          {t('custom_block.grammar_add')}
        </Button>
        <Button
          size="small"
          onClick={() => {
            setBulkOpen(true);
            setBulkText('');
          }}
          sx={{ textTransform: 'none' }}
        >
          {t('custom_block.grammar_bulk')}
        </Button>
        <Button size="small" startIcon={<ContentPasteIcon />} onClick={pasteAll} sx={{ textTransform: 'none' }}>
          {t('custom_block.grammar_paste')}
        </Button>
      </Box>

      {bulkOpen && (
        <Box sx={{ mt: 1, p: 1, bgcolor: '#F8F9FA', borderRadius: 1 }}>
          <Typography variant="caption" sx={{ color: '#7B809A', fontWeight: 600 }}>
            {t('custom_block.grammar_bulk_header')}
          </Typography>
          <TextField
            multiline
            rows={5}
            fullWidth
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            InputProps={{ sx: { fontFamily: 'monospace', fontSize: 12 } }}
            sx={{ mt: 0.5, mb: 0.5, bgcolor: '#fff' }}
          />
          <Box className="flex justify-end gap-1">
            <Button size="small" onClick={() => setBulkOpen(false)} sx={{ textTransform: 'none' }}>
              {t('custom_block.cancel')}
            </Button>
            <Button size="small" variant="contained" onClick={applyBulk} sx={{ textTransform: 'none' }}>
              {t('custom_block.save')}
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  );
}

function QuizSection({
  block,
  onUpdate,
}: {
  block: LessonBlock;
  onUpdate: (patch: Partial<LessonBlock>) => void;
}) {
  const { t } = useTranslation();
  const quizzes = block.quizzes ?? [];

  const add = () => {
    const question = window.prompt(t('custom_block.quiz_prompt_question'));
    if (!question) return;
    const ansStr = window.prompt(t('custom_block.quiz_prompt_answers'));
    if (!ansStr) return;
    const answers = ansStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (answers.length < 2) return;
    const correctStr = window.prompt(
      t('custom_block.quiz_prompt_correct', { n: answers.length }),
      '1',
    );
    let correctIndex = parseInt(correctStr ?? '1', 10) - 1;
    if (isNaN(correctIndex) || correctIndex < 0 || correctIndex >= answers.length) correctIndex = 0;
    const item: BlockQuiz = { id: uid(), question, answers, correctIndex, explanation: '' };
    onUpdate({ quizzes: [...quizzes, item] });
  };
  const remove = (id: string) => onUpdate({ quizzes: quizzes.filter((q) => q.id !== id) });

  return (
    <Box>
      <Divider sx={{ mb: 1 }} />
      <Typography
        variant="caption"
        sx={{ color: '#7B809A', fontWeight: 600, textTransform: 'uppercase', display: 'block', mb: 1 }}
      >
        {t('custom_block.quiz_title')}
      </Typography>

      <Box className="flex flex-col gap-1" sx={{ mb: 1 }}>
        {quizzes.map((q) => (
          <Box
            key={q.id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              bgcolor: '#FFF7ED',
              border: '1px solid #FED7AA',
              borderRadius: 1,
              p: 1,
              gap: 1,
            }}
          >
            <Typography
              variant="body2"
              sx={{
                flex: 1,
                color: '#9A3412',
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {q.question}
            </Typography>
            <IconButton size="small" sx={{ color: '#F44336' }} onClick={() => remove(q.id)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
        ))}
      </Box>

      <Button
        variant="outlined"
        size="small"
        startIcon={<AddIcon />}
        onClick={add}
        className="border-dashed border-orange-300"
        sx={{ textTransform: 'none', color: '#EA580C' }}
      >
        {t('custom_block.quiz_add')}
      </Button>
    </Box>
  );
}
