"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CSS } from "@dnd-kit/utilities";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { GripVertical, Pause, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useSkitStore, type Music, type Part } from "@/lib/store";
import { formatTime } from "@/lib/time";
import { TrimDialog } from "@/components/TrimDialog";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getCueRange(part: Part, music: Music) {
  const duration = Math.max(0, music.duration || 0);
  const start = clamp(part.start || 0, 0, duration);
  const rawEnd = part.end && part.end > 0 ? part.end : duration;
  const end = clamp(rawEnd, start, duration);
  return { start, end, duration };
}

type PartCardProps = {
  part: Part;
  musics: Music[];
  isActive: boolean;
  isPlaying: boolean;
  playbackTime: number;
  pausedTime: number;
  onPlayPause: (part: Part, music: Music) => void;
  onPlayFromStart: (part: Part, music: Music) => void;
  onInsertBelow: (partId: string) => void;
};

function PartCard({
  part,
  musics,
  isActive,
  isPlaying,
  playbackTime,
  pausedTime,
  onPlayPause,
  onPlayFromStart,
  onInsertBelow,
}: PartCardProps) {
  const updatePart = useSkitStore((s) => s.updatePart);
  const removePart = useSkitStore((s) => s.removePart);
  const assignMusic = useSkitStore((s) => s.assignMusic);
  const currentMusic = musics.find((m) => m.id === part.musicId) ?? null;
  const cue = currentMusic ? getCueRange(part, currentMusic) : null;
  const currentPosition = cue
    ? isActive
      ? isPlaying
        ? clamp(playbackTime, cue.start, cue.end)
        : clamp(pausedTime, cue.start, cue.end)
      : cue.start
    : 0;
  const hasResumePoint = cue
    ? pausedTime > cue.start + 0.05 && pausedTime < cue.end
    : false;
  const cueProgress =
    cue && cue.end > cue.start
      ? ((currentPosition - cue.start) / (cue.end - cue.start)) * 100
      : 0;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: part.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  };

  return (
    <motion.article
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl card-bollywood gold-border p-2.5 sm:p-3"
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label="Drag to reorder scene"
          className="mt-1 text-cream/45 hover:text-gold-bright cursor-grab"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="grid grid-cols-[1fr_auto] items-center gap-2">
            <input
              value={part.title}
              onChange={(e) => updatePart(part.id, { title: e.target.value })}
              placeholder="Scene title"
              className="w-full rounded-md border border-transparent bg-black/20 px-2 py-0.5 font-display text-base sm:text-lg text-gold-bright outline-none transition focus:border-gold/60 focus:bg-black/30"
            />
            <button
              type="button"
              onClick={() => removePart(part.id)}
              className="text-cream/45 hover:text-saffron transition"
              aria-label="Delete scene"
            >
              <Trash2 size={16} />
            </button>
          </div>

          <textarea
            value={part.notes}
            onChange={(e) => updatePart(part.id, { notes: e.target.value })}
            placeholder="Director notes, dialogues, action cues..."
            rows={1}
            className="w-full rounded-lg bg-black/30 border border-gold/20 px-2.5 py-1.5 text-[11px] sm:text-xs text-cream/90 outline-none focus:border-gold-bright resize-y"
          />

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-start sm:items-center">
            <label className="space-y-1">
              <span className="text-[11px] sm:text-xs text-cream/70">Music</span>
              <select
                value={part.musicId ?? ""}
                onChange={(e) => assignMusic(part.id, e.target.value || null)}
                className="w-full rounded-lg bg-black/30 border border-gold/25 px-2.5 py-1.5 text-[11px] sm:text-xs outline-none focus:border-gold-bright"
              >
                <option value="">No music assigned</option>
                {musics.map((music) => (
                  <option key={music.id} value={music.id} className="bg-maroon-deep">
                    {music.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1">
              <span className="block text-[11px] sm:text-xs text-cream/70">Trim</span>
              <div className="flex items-center gap-2">
                <TrimDialog partId={part.id} />
                <span className="text-[11px] sm:text-xs tabular-nums text-gold/80 whitespace-nowrap">
                  {cue ? `${formatTime(cue.start)} - ${formatTime(cue.end)}` : "--:--.--"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => currentMusic && onPlayPause(part, currentMusic)}
                disabled={!currentMusic}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] sm:text-[11px] font-semibold bg-gradient-to-b from-gold-bright to-gold text-maroon-deep disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                {isPlaying ? "Pause Scene" : hasResumePoint ? "Resume Scene" : "Play Scene"}
              </button>
              <button
                type="button"
                onClick={() => currentMusic && onPlayFromStart(part, currentMusic)}
                disabled={!currentMusic}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] sm:text-[11px] font-semibold bg-cream/12 border border-cream/30 hover:bg-cream/18 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RotateCcw size={13} />
                Play From Start
              </button>
              <span className="text-[10px] sm:text-[11px] tabular-nums text-cream/75 ml-auto">
                {cue ? formatTime(currentPosition) : "--:--.--"}
              </span>
            </div>
            <div className="h-1 rounded-full bg-black/35 border border-gold/20 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-saffron to-gold-bright transition-[width] duration-100"
                style={{ width: `${cue ? cueProgress : 0}%` }}
              />
            </div>
          </div>

          {currentMusic ? (
            <p className="text-[10px] sm:text-[11px] text-cream/65 truncate">
              Track: <span className="text-gold/90">{currentMusic.name}</span>
            </p>
          ) : null}

          <div className="flex justify-end sm:justify-end">
            <button
              type="button"
              onClick={() => onInsertBelow(part.id)}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] sm:text-[11px] font-semibold bg-cream/12 border border-cream/30 hover:bg-cream/18 transition"
            >
              <Plus size={12} />
              Add Below
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function PartsSequence() {
  const parts = useSkitStore((s) => s.parts);
  const musics = useSkitStore((s) => s.musics);
  const addPart = useSkitStore((s) => s.addPart);
  const reorderParts = useSkitStore((s) => s.reorderParts);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [activePartId, setActivePartId] = useState<string | null>(null);
  const [activeMusicId, setActiveMusicId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [pausedPositions, setPausedPositions] = useState<Record<string, number>>({});

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const getCueKey = useCallback((partId: string, musicId: string) => `${partId}:${musicId}`, []);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setActivePartId(null);
    setActiveMusicId(null);
  }, []);

  useEffect(
    () => () => {
      stopPlayback();
    },
    [stopPlayback],
  );

  const handleTogglePreview = useCallback(
    async (part: Part, music: Music, startAt: number) => {
      const cue = getCueRange(part, music);
      if (cue.end <= cue.start) return;
      const startTime = clamp(startAt, cue.start, cue.end);

      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(music.url);
      audio.currentTime = startTime;
      audioRef.current = audio;
      setPlaybackTime(startTime);
      setActivePartId(part.id);
      setActiveMusicId(music.id);
      setIsPlaying(true);

      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
        setActivePartId(null);
        setActiveMusicId(null);
        return;
      }

      const loop = () => {
        setPlaybackTime(audio.currentTime);
        if (audio.currentTime >= cue.end) {
          audio.pause();
          setIsPlaying(false);
          setPlaybackTime(cue.start);
          setPausedPositions((prev) => ({
            ...prev,
            [getCueKey(part.id, music.id)]: cue.start,
          }));
          rafRef.current = null;
          return;
        }
        if (audio.paused) {
          setIsPlaying(false);
          rafRef.current = null;
          return;
        }
        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    },
    [getCueKey],
  );

  const pauseCurrentPreview = useCallback(() => {
    if (!audioRef.current || !activePartId || !activeMusicId) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const pausedAt = audioRef.current.currentTime;
    audioRef.current.pause();
    setPlaybackTime(pausedAt);
    setPausedPositions((prev) => ({
      ...prev,
      [getCueKey(activePartId, activeMusicId)]: pausedAt,
    }));
    setIsPlaying(false);
  }, [activeMusicId, activePartId, getCueKey]);

  const onPlayPause = useCallback(
    async (part: Part, music: Music) => {
      const cue = getCueRange(part, music);
      if (cue.end <= cue.start) return;

      const isSameActive = activePartId === part.id && activeMusicId === music.id;
      if (isSameActive && isPlaying) {
        pauseCurrentPreview();
        return;
      }

      if (isPlaying && activePartId && activeMusicId && audioRef.current) {
        const pausedAt = audioRef.current.currentTime;
        setPausedPositions((prev) => ({
          ...prev,
          [getCueKey(activePartId, activeMusicId)]: pausedAt,
        }));
      }

      const key = getCueKey(part.id, music.id);
      const savedPoint = pausedPositions[key] ?? cue.start;
      const resumeAt = savedPoint >= cue.end ? cue.start : savedPoint;
      await handleTogglePreview(part, music, resumeAt);
    },
    [
      activeMusicId,
      activePartId,
      getCueKey,
      handleTogglePreview,
      isPlaying,
      pauseCurrentPreview,
      pausedPositions,
    ],
  );

  const onPlayFromStart = useCallback(
    async (part: Part, music: Music) => {
      const cue = getCueRange(part, music);
      setPausedPositions((prev) => ({
        ...prev,
        [getCueKey(part.id, music.id)]: cue.start,
      }));
      await handleTogglePreview(part, music, cue.start);
    },
    [getCueKey, handleTogglePreview],
  );

  const handleInsertBelow = useCallback(
    (partId: string) => {
      const insertAfterIndex = parts.findIndex((part) => part.id === partId);
      if (insertAfterIndex === -1) return;

      const newId = addPart();
      const latestParts = useSkitStore.getState().parts;
      const fromIndex = latestParts.findIndex((part) => part.id === newId);
      if (fromIndex === -1) return;

      reorderParts(fromIndex, insertAfterIndex + 1);
    },
    [addPart, parts, reorderParts],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const from = parts.findIndex((part) => part.id === active.id);
    const to = parts.findIndex((part) => part.id === over.id);
    if (from === -1 || to === -1) return;
    reorderParts(from, to);
  };

  return (
    <section className="rounded-2xl card-bollywood gold-border p-3 sm:p-4">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 sm:mb-4">
        <div className="min-w-0">
          <h2 className="font-display text-xl sm:text-2xl gold-text">Scenes Timeline</h2>
          <p className="text-xs sm:text-sm text-cream/65">Drag cards to reorder skit flow</p>
        </div>
        <button
          type="button"
          onClick={() => addPart()}
          className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-full px-4 py-1.5 sm:py-2 font-semibold text-xs sm:text-sm bg-gradient-to-b from-gold-bright to-gold text-maroon-deep hover:brightness-110 transition"
        >
          <Plus size={15} />
          Add Scene
        </button>
      </header>

      {parts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gold/35 bg-black/20 p-8 text-center">
          <p className="text-cream/70 text-sm">No scenes added yet.</p>
          <button
            type="button"
            onClick={() => addPart("Opening Scene")}
            className="mt-3 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold bg-cream/10 border border-cream/30 hover:bg-cream/15 transition"
          >
            Create First Scene
          </button>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={parts.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {parts.map((part) => (
                <PartCard
                  key={part.id}
                  part={part}
                  musics={musics}
                  isActive={activePartId === part.id && activeMusicId === part.musicId}
                  isPlaying={activePartId === part.id && activeMusicId === part.musicId && isPlaying}
                  playbackTime={playbackTime}
                  pausedTime={
                    part.musicId ? (pausedPositions[getCueKey(part.id, part.musicId)] ?? 0) : 0
                  }
                  onPlayPause={onPlayPause}
                  onPlayFromStart={onPlayFromStart}
                  onInsertBelow={handleInsertBelow}
                />
              ))}
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => addPart()}
                  className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold bg-gradient-to-b from-gold-bright to-gold text-maroon-deep hover:brightness-110 transition"
                >
                  <Plus size={14} />
                  Add Scene
                </button>
              </div>
            </div>
          </SortableContext>
        </DndContext>
      )}
    </section>
  );
}
