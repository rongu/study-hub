'use client';
import { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Chip,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import KeyboardArrowDownIconSmall from '@mui/icons-material/KeyboardArrowDown';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import FolderIcon from '@mui/icons-material/Folder';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslation } from 'react-i18next';
import type { Lesson, LessonType } from '@/types';

export interface SessionTreeItem {
  id: number;
  courseId: number;
  title: string;
  orderIndex: number;
  videoCount: number;
  parentId?: number | null;
  children: SessionTreeItem[];
}

const TYPE_COLORS: Record<LessonType, string> = {
  video: '#1A73E8',
  text: '#4CAF50',
  quiz: '#FB8C00',
  audio: '#9C27B0',
  custom: '#7B809A',
};

interface SessionTreeNodeProps {
  node: SessionTreeItem;
  level: number;
  isFirst: boolean;
  isLast: boolean;
  lessons: Lesson[];
  loading: boolean;
  onRename: (id: number, title: string) => void | Promise<void>;
  onDelete: (id: number, title: string) => void;
  onAddChild: (parentId: number, title: string, orderIndex: number) => void | Promise<void>;
  onMove: (node: SessionTreeItem, direction: 'up' | 'down') => void;
  onEditLesson: (lesson: Lesson) => void;
  onDeleteLesson: (lesson: Lesson) => void;
}

export default function SessionTreeNode({
  node,
  level,
  isFirst,
  isLast,
  lessons,
  loading,
  onRename,
  onDelete,
  onAddChild,
  onMove,
  onEditLesson,
  onDeleteLesson,
}: SessionTreeNodeProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(node.title);
  const [isAddingChild, setIsAddingChild] = useState(false);
  const [newChildTitle, setNewChildTitle] = useState('');

  const sessionLessons = lessons
    .filter((l) => l.sessionId === node.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  // BR-S01: canAddChild = no lessons in this session (any depth allowed, N levels)
  const canAddChild = sessionLessons.length === 0;
  const hasChildren = node.children.length > 0;
  const Icon = level === 0 ? MenuBookIcon : FolderIcon;
  const iconColor = level === 0 ? '#1A73E8' : '#FB8C00';
  const indentPx = level * 24;

  const submitRename = () => {
    const v = editTitle.trim();
    if (!v || v === node.title) {
      setIsEditing(false);
      setEditTitle(node.title);
      return;
    }
    onRename(node.id, v);
    setIsEditing(false);
  };

  const submitAddChild = (e: React.FormEvent) => {
    e.preventDefault();
    const v = newChildTitle.trim();
    if (!v) return;
    onAddChild(node.id, v, node.children.length);
    setNewChildTitle('');
    setIsAddingChild(false);
    setExpanded(true);
  };

  return (
    <Box>
      <Box
        sx={{
          pl: `${indentPx}px`,
          pr: 2,
          py: 1.25,
          borderBottom: '1px solid #E9ECEF',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: level === 0 ? '#fff' : '#F8F9FA',
        }}
      >
        {/* Expand toggle (only when has children) */}
        <IconButton
          size="small"
          onClick={() => setExpanded((v) => !v)}
          sx={{ visibility: hasChildren ? 'visible' : 'hidden', color: '#7B809A' }}
        >
          {expanded ? (
            <KeyboardArrowDownIconSmall fontSize="small" />
          ) : (
            <KeyboardArrowRightIcon fontSize="small" />
          )}
        </IconButton>

        <Icon sx={{ color: iconColor, fontSize: 20 }} />

        <Box sx={{ flex: 1, minWidth: 0 }}>
          {isEditing ? (
            <TextField
              size="small"
              variant="standard"
              autoFocus
              fullWidth
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={submitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitRename();
                } else if (e.key === 'Escape') {
                  setIsEditing(false);
                  setEditTitle(node.title);
                }
              }}
              InputProps={{ sx: { fontWeight: 600, color: '#344767' } }}
            />
          ) : (
            <Typography
              sx={{ color: '#344767', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {level === 0 && (
                <Box component="span" sx={{ color: '#1A73E8', mr: 1 }}>
                  {t('admin_videos.session_prefix', { n: node.orderIndex + 1 })}:
                </Box>
              )}
              {node.title}
            </Typography>
          )}
          {sessionLessons.length > 0 && (
            <Typography variant="caption" sx={{ color: '#7B809A' }}>
              {t('admin_videos.session_lessons', { count: sessionLessons.length })}
            </Typography>
          )}
        </Box>

        {/* Action buttons */}
        <Box className="flex items-center" sx={{ flexShrink: 0 }}>
          <IconButton
            size="small"
            disabled={isFirst || loading}
            onClick={() => onMove(node, 'up')}
            title={t('admin_videos.move_up')}
            sx={{ color: '#7B809A' }}
          >
            <KeyboardArrowUpIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            disabled={isLast || loading}
            onClick={() => onMove(node, 'down')}
            title={t('admin_videos.move_down')}
            sx={{ color: '#7B809A' }}
          >
            <KeyboardArrowDownIcon fontSize="small" />
          </IconButton>

          {canAddChild && (
            <IconButton
              size="small"
              disabled={loading}
              onClick={() => setIsAddingChild((v) => !v)}
              title={t('admin_videos.add_child_session')}
              sx={{ color: '#1A73E8' }}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          )}

          {!isEditing && (
            <IconButton
              size="small"
              disabled={loading}
              onClick={() => {
                setEditTitle(node.title);
                setIsEditing(true);
              }}
              title={t('admin_videos.edit_session')}
              sx={{ color: '#1A73E8' }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          )}

          <IconButton
            size="small"
            disabled={loading}
            onClick={() => onDelete(node.id, node.title)}
            sx={{ color: '#F44336' }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Inline add-child form */}
      {isAddingChild && (
        <Box
          component="form"
          onSubmit={submitAddChild}
          sx={{
            pl: `${indentPx + 48}px`,
            pr: 2,
            py: 1.5,
            bgcolor: '#EFF6FF',
            borderBottom: '1px solid #E9ECEF',
            display: 'flex',
            gap: 1,
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            autoFocus
            fullWidth
            placeholder={t('admin_videos.child_title_placeholder')}
            value={newChildTitle}
            onChange={(e) => setNewChildTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsAddingChild(false);
                setNewChildTitle('');
              }
            }}
          />
          <IconButton type="submit" size="small" disabled={!newChildTitle.trim() || loading} sx={{ color: '#1A73E8' }}>
            <CheckIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => {
              setIsAddingChild(false);
              setNewChildTitle('');
            }}
            sx={{ color: '#7B809A' }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      )}

      {/* Lessons inside this session (only when no children) */}
      {expanded && !hasChildren && sessionLessons.length > 0 && (
        <List disablePadding sx={{ bgcolor: '#fff' }}>
          {sessionLessons.map((lesson) => (
            <ListItem
              key={lesson.id}
              sx={{ borderBottom: '1px solid #F1F5F9', pl: `${indentPx + 56}px` }}
              secondaryAction={
                <Box>
                  <IconButton size="small" onClick={() => onEditLesson(lesson)} sx={{ color: '#1A73E8' }}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => onDeleteLesson(lesson)} sx={{ color: '#F44336' }}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              }
            >
              <Chip
                label={lesson.type}
                size="small"
                sx={{
                  mr: 2,
                  bgcolor: TYPE_COLORS[lesson.type],
                  color: '#fff',
                  textTransform: 'uppercase',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
              <ListItemText primary={lesson.title} primaryTypographyProps={{ color: '#344767' }} />
            </ListItem>
          ))}
        </List>
      )}

      {expanded && !hasChildren && sessionLessons.length === 0 && !isAddingChild && (
        <Box sx={{ pl: `${indentPx + 56}px`, py: 1.5, color: '#7B809A', fontSize: 13 }}>
          {t('admin_videos.no_lessons')}
        </Box>
      )}

      {/* Recursive children */}
      {expanded && hasChildren && (
        <Box>
          {node.children.map((child, idx) => (
            <SessionTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              isFirst={idx === 0}
              isLast={idx === node.children.length - 1}
              lessons={lessons}
              loading={loading}
              onRename={onRename}
              onDelete={onDelete}
              onAddChild={onAddChild}
              onMove={onMove}
              onEditLesson={onEditLesson}
              onDeleteLesson={onDeleteLesson}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}

export function buildSessionTree<
  T extends { id: number; parentId?: number | null; orderIndex: number },
>(sessions: T[]): (T & { children: any[] })[] {
  const map = new Map<number, T & { children: any[] }>();
  sessions.forEach((s) => map.set(s.id, { ...s, children: [] }));
  const roots: (T & { children: any[] })[] = [];
  map.forEach((node) => {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortRec = (arr: { children: any[]; orderIndex: number }[]) => {
    arr.sort((a, b) => a.orderIndex - b.orderIndex);
    arr.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
}
