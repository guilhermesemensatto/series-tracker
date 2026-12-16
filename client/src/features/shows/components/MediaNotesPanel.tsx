import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  IconButton,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AlertTriangle,
  Eye,
  Globe,
  Heart,
  Lock,
  MessageSquareText,
  Pencil,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Notes } from '../../../lib/api/agent';
import type { MediaNote, NoteScope } from '../../../lib/types/shows';
import { useI18n } from '../../../app/i18n/i18nContext';

interface MediaNotesPanelProps {
  showId: number;
  scope: NoteScope;
  seasonNumber?: number;
  episodeId?: number;
  title?: string;
  compact?: boolean;
  onNotesCountChange?: (count: number) => void;
}

export default function MediaNotesPanel({
  showId,
  scope,
  seasonNumber,
  episodeId,
  title,
  compact = false,
  onNotesCountChange,
}: MediaNotesPanelProps) {
  const { t, formatDateTime } = useI18n();

  const [notes, setNotes] = useState<MediaNote[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'mine' | 'community'>('all');

  const [content, setContent] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [containsSpoilers, setContainsSpoilers] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(new Set());
  const onNotesCountChangeRef = useRef(onNotesCountChange);
  useEffect(() => {
    onNotesCountChangeRef.current = onNotesCountChange;
  }, [onNotesCountChange]);

  const queryKey = `${showId}:${scope}:${seasonNumber ?? ''}:${episodeId ?? ''}:${filter}`;
  const loading = reloading || loadedKey !== queryKey;

  const loadNotes = useCallback(
    (notifyParent = false) => {
      setReloading(true);
      Notes.list(showId, scope, { seasonNumber, episodeId, filter })
        .then((res) => {
          const list = res || [];
          setNotes(list);
          setLoadedKey(queryKey);
          if (notifyParent && onNotesCountChangeRef.current) {
            onNotesCountChangeRef.current(list.length);
          }
        })
        .catch(() => {
          setNotes([]);
          setLoadedKey(queryKey);
        })
        .finally(() => setReloading(false));
    },
    [showId, scope, seasonNumber, episodeId, filter, queryKey],
  );

  useEffect(() => {
    let active = true;
    Notes.list(showId, scope, { seasonNumber, episodeId, filter })
      .then((res) => {
        if (!active) return;
        setNotes(res || []);
        setLoadedKey(queryKey);
      })
      .catch(() => {
        if (!active) return;
        setNotes([]);
        setLoadedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [showId, scope, seasonNumber, episodeId, filter, queryKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      const payload = {
        showId,
        seasonNumber: scope === 'show' ? null : (seasonNumber ?? null),
        episodeId: scope === 'episode' ? (episodeId ?? null) : null,
        content: trimmed,
        isPublic,
        containsSpoilers,
      };

      if (editingNoteId) {
        await Notes.update(editingNoteId, payload);
      } else {
        await Notes.create(payload);
      }

      toast.success(t('toastNoteSaved'));
      setContent('');
      setContainsSpoilers(false);
      setEditingNoteId(null);
      loadNotes(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (note: MediaNote) => {
    setEditingNoteId(note.id);
    setContent(note.content);
    setIsPublic(note.isPublic);
    setContainsSpoilers(note.containsSpoilers);
  };

  const handleDelete = async (noteId: string) => {
    await Notes.remove(noteId);
    toast.success(t('toastNoteDeleted'));
    if (editingNoteId === noteId) {
      setEditingNoteId(null);
      setContent('');
    }
    loadNotes(true);
  };

  const handleToggleLike = async (note: MediaNote) => {
    // Optimistic toggle
    setNotes((prev) =>
      prev.map((n) =>
        n.id === note.id
          ? {
              ...n,
              likedByMe: !n.likedByMe,
              likeCount: n.likeCount + (n.likedByMe ? -1 : 1),
            }
          : n,
      ),
    );
    try {
      const res = await Notes.toggleLike(note.id);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === note.id ? { ...n, likedByMe: res.likedByMe, likeCount: res.likeCount } : n,
        ),
      );
    } catch {
      loadNotes();
    }
  };

  const defaultTitle =
    scope === 'episode'
      ? t('notesEpisodeTitle')
      : scope === 'season'
        ? `${t('notesSeasonTitle')} ${seasonNumber ?? ''}`
        : t('notesShowTitle');

  const placeholder =
    scope === 'episode'
      ? t('notesPlaceholderEpisode')
      : scope === 'season'
        ? t('notesPlaceholderSeason')
        : t('notesPlaceholderShow');

  return (
    <Box
      className={compact ? undefined : 'dual-cue-card'}
      sx={{ p: compact ? 0 : { xs: 2, sm: 2.5 } }}
    >
      {/* Header + Filter Pills */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.25}
        sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: "space-between", mb: 2 }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 30,
              height: 30,
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--brand-secondary-soft)',
              color: 'var(--brand-secondary)',
              border: '1px solid var(--brand-secondary-border)',
            }}
          >
            <MessageSquareText size={15} />
          </Box>
          <Typography
            variant="subtitle1"
            sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}
          >
            {title || defaultTitle}
          </Typography>
          <Box
            className="tabular-nums"
            sx={{
              px: 0.9,
              py: 0.2,
              borderRadius: 'var(--radius-pill)',
              fontSize: '0.72rem',
              fontWeight: 700,
              backgroundColor: 'var(--surface-subblock)',
              border: '1px solid var(--border-structural)',
              color: 'var(--text-secondary)',
            }}
          >
            {notes.length}
          </Box>
        </Stack>

        <Stack direction="row" spacing={0.65}>
          {(
            [
              { id: 'all', label: t('notesFilterAll') },
              { id: 'mine', label: t('notesFilterMine') },
              { id: 'community', label: t('notesFilterCommunity') },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <Box
                key={tab.id}
                component="button"
                type="button"
                onClick={() => setFilter(tab.id)}
                sx={{
                  px: 1.25,
                  py: 0.45,
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  '&:hover': { borderColor: 'var(--border-strong)', color: active ? 'var(--brand-secondary)' : 'var(--text-primary)' },
                }}
              >
                {tab.label}
              </Box>
            );
          })}
        </Stack>
      </Stack>

      {/* Composer */}
      <Box
        component="form"
        onSubmit={handleSubmit}
        className="dual-cue-subblock"
        sx={{ p: 1.75, mb: 2.25 }}
      >
        <TextField
          multiline
          minRows={2}
          maxRows={5}
          fullWidth
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholder}
          slotProps={{
            htmlInput: { maxLength: 2000 },
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: 'var(--surface-card)',
            },
          }}
        />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.25}
          sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: "space-between", mt: 1.25 }}
        >
          <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: "wrap" }}>
            {/* Public vs Private toggle */}
            <Box
              component="button"
              type="button"
              onClick={() => setIsPublic((prev) => !prev)}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.6,
                px: 1.2,
                py: 0.5,
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${isPublic ? 'var(--status-completed-border)' : 'var(--border-structural)'}`,
                backgroundColor: isPublic ? 'var(--status-completed-bg)' : 'var(--surface-card)',
                color: isPublic ? 'var(--status-completed-fg)' : 'var(--text-secondary)',
              }}
            >
              {isPublic ? <Globe size={13} /> : <Lock size={13} />}
              {isPublic ? t('notesVisibilityPublic') : t('notesVisibilityPrivate')}
            </Box>

            {/* Spoiler Toggle */}
            <Box
              component="button"
              type="button"
              onClick={() => setContainsSpoilers((prev) => !prev)}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.6,
                px: 1.2,
                py: 0.5,
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: `1px solid ${containsSpoilers ? 'var(--status-paused-border)' : 'var(--border-structural)'}`,
                backgroundColor: containsSpoilers ? 'var(--status-paused-bg)' : 'var(--surface-card)',
                color: containsSpoilers ? 'var(--status-paused-fg)' : 'var(--text-secondary)',
              }}
            >
              <AlertTriangle size={13} />
              {t('notesContainsSpoilers')}
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "flex-end" }}>
            <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)' }}>
              {content.length}/2000
            </Typography>

            {editingNoteId && (
              <IconButton
                size="small"
                onClick={() => {
                  setEditingNoteId(null);
                  setContent('');
                  setContainsSpoilers(false);
                }}
                sx={{ color: 'var(--text-secondary)' }}
              >
                <X size={15} />
              </IconButton>
            )}

            <Button
              type="submit"
              size="small"
              variant="contained"
              disabled={!content.trim() || submitting}
              startIcon={<Send size={14} />}
              sx={{
                px: 1.85,
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
              }}
            >
              {editingNoteId ? t('notesUpdate') : t('notesSubmit')}
            </Button>
          </Stack>
        </Stack>
      </Box>

      {/* Notes Feed */}
      {loading ? (
        <Stack spacing={1.25}>
          {[1, 2].map((n) => (
            <Skeleton key={n} variant="rounded" height={86} />
          ))}
        </Stack>
      ) : notes.length === 0 ? (
        <Box
          sx={{
            p: 3,
            textAlign: 'center',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface-subblock)',
            border: '1px dashed var(--border-structural)',
          }}
        >
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
            {filter === 'mine'
              ? t('notesEmptyMine')
              : filter === 'community'
                ? t('notesEmptyCommunity')
                : t('notesEmptyAll')}
          </Typography>
        </Box>
      ) : (
        <Stack spacing={1.25}>
          {notes.map((note) => {
            const hideForSpoiler =
              note.containsSpoilers && !note.isOwner && !revealedSpoilers.has(note.id);

            return (
              <Box
                key={note.id}
                className="dual-cue-subblock"
                sx={{
                  p: 1.75,
                  borderColor: note.isOwner ? 'var(--brand-secondary-border)' : 'var(--border-subtle)',
                }}
              >
                {/* Author Row (Anonymous @handle only!) */}
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                    <Avatar
                      src={note.authorAvatar || undefined}
                      sx={{
                        width: 26,
                        height: 26,
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        backgroundColor: note.isOwner ? 'var(--brand-primary)' : 'var(--surface-card)',
                        color: note.isOwner ? 'var(--brand-primary-fg)' : 'var(--brand-secondary)',
                        border: '1px solid var(--border-structural)',
                      }}
                    >
                      {note.authorHandle.charAt(0).toUpperCase()}
                    </Avatar>

                    <Typography
                      variant="caption"
                      noWrap
                      sx={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.8rem' }}
                    >
                      @{note.authorHandle}
                    </Typography>

                    {note.isOwner && (
                      <Box
                        sx={{
                          px: 0.75,
                          py: 0.12,
                          borderRadius: 'var(--radius-xs)',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--brand-secondary-soft)',
                          color: 'var(--brand-secondary)',
                        }}
                      >
                        {t('notesYouBadge')}
                      </Box>
                    )}

                    {!note.isPublic && (
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.35,
                          px: 0.75,
                          py: 0.12,
                          borderRadius: 'var(--radius-xs)',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--surface-card)',
                          border: '1px solid var(--border-structural)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Lock size={10} />
                        {t('notesVisibilityPrivate')}
                      </Box>
                    )}

                    {note.containsSpoilers && (
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.35,
                          px: 0.75,
                          py: 0.12,
                          borderRadius: 'var(--radius-xs)',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--status-paused-bg)',
                          color: 'var(--status-paused-fg)',
                        }}
                      >
                        <AlertTriangle size={10} />
                        {t('notesSpoilerBadge')}
                      </Box>
                    )}
                  </Stack>

                  <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                    {formatDateTime(note.createdAt)}
                  </Typography>
                </Stack>

                {/* Note Body (with Anti-Spoiler Shield for other users' spoiler notes) */}
                {hideForSpoiler ? (
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--surface-card)',
                      border: '1px dashed var(--status-paused-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      flexWrap: 'wrap',
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {t('notesSpoilerHidden')}
                    </Typography>
                    <Button
                      type="button"
                      size="small"
                      variant="outlined"
                      startIcon={<Eye size={14} />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRevealedSpoilers((prev) => {
                          const next = new Set(prev);
                          next.add(note.id);
                          return next;
                        });
                      }}
                      sx={{
                        borderColor: 'var(--status-paused-border)',
                        color: 'var(--status-paused-fg)',
                      }}
                    >
                      {t('notesSpoilerReveal')}
                    </Button>
                  </Box>
                ) : (
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'var(--text-primary)',
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.6,
                    }}
                  >
                    {note.content}
                  </Typography>
                )}

                {/* Actions Row: Like + Owner Edit/Delete */}
                <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mt: 1.25 }}>
                  {note.isPublic ? (
                    <Box
                      component="button"
                      type="button"
                      onClick={() => handleToggleLike(note)}
                      className="tabular-nums"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.55,
                        px: 1.05,
                        py: 0.35,
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: `1px solid ${note.likedByMe ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                        backgroundColor: note.likedByMe ? 'var(--brand-primary-soft)' : 'var(--surface-card)',
                        color: note.likedByMe ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                        '&:hover': { borderColor: 'var(--brand-primary-border)', color: 'var(--brand-primary-text)' },
                      }}
                    >
                      <Heart size={13} fill={note.likedByMe ? 'currentColor' : 'none'} />
                      {note.likeCount}
                    </Box>
                  ) : (
                    <span />
                  )}

                  {note.isOwner && (
                    <Stack direction="row" spacing={0.5}>
                      <Tooltip title="Edit" arrow>
                        <IconButton size="small" onClick={() => handleEdit(note)} sx={{ color: 'var(--text-secondary)' }}>
                          <Pencil size={14} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete" arrow>
                        <IconButton size="small" onClick={() => handleDelete(note.id)} sx={{ color: 'var(--status-dropped-fg)' }}>
                          <Trash2 size={14} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  )}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
