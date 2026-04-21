"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Music as MusicIcon, Pause, Play, RotateCcw, Trash2, Upload } from "lucide-react";
import { useSkitStore } from "@/lib/store";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/cn";

export function MusicLibrary() {
  const musics = useSkitStore((s) => s.musics);
  const addMusic = useSkitStore((s) => s.addMusic);
  const setMusicDuration = useSkitStore((s) => s.setMusicDuration);
  const removeMusic = useSkitStore((s) => s.removeMusic);
  const renameMusic = useSkitStore((s) => s.renameMusic);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [activeMusicId, setActiveMusicId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [savedPositions, setSavedPositions] = useState<Record<string, number>>({});

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startLoop = useCallback(() => {
    stopLoop();
    const tick = () => {
      const audio = audioRef.current;
      if (!audio) return;
      setCurrentTime(audio.currentTime || 0);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopLoop]);

  const saveCurrentPosition = useCallback((musicId: string | null) => {
    if (!musicId || !audioRef.current) return;
    const time = audioRef.current.currentTime || 0;
    setSavedPositions((prev) => ({ ...prev, [musicId]: time }));
  }, []);

  const stopPlayer = useCallback(
    (clearActive = false) => {
      stopLoop();
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      if (clearActive) {
        setActiveMusicId(null);
        setCurrentTime(0);
      }
    },
    [stopLoop],
  );

  useEffect(
    () => () => {
      stopPlayer(true);
      audioRef.current = null;
    },
    [stopPlayer],
  );

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      const id = addMusic({ name: file.name, url, duration: 0 });
      const audio = new Audio();
      audio.preload = "metadata";
      audio.src = url;
      audio.addEventListener("loadedmetadata", () => {
        setMusicDuration(id, audio.duration || 0);
      });
    });
  };

  const handlePlayPause = async (musicId: string, url: string, duration: number) => {
    const sameAsActive = activeMusicId === musicId;

    if (sameAsActive && audioRef.current) {
      if (isPlaying) {
        saveCurrentPosition(musicId);
        stopPlayer(false);
        return;
      }
      try {
        await audioRef.current.play();
        setIsPlaying(true);
        startLoop();
      } catch {
        setIsPlaying(false);
      }
      return;
    }

    if (activeMusicId) {
      saveCurrentPosition(activeMusicId);
    }
    stopPlayer(false);

    const nextAudio = new Audio(url);
    nextAudio.preload = "metadata";
    const resumeAt = Math.min(savedPositions[musicId] ?? 0, duration || Number.MAX_SAFE_INTEGER);
    nextAudio.currentTime = resumeAt;
    nextAudio.onended = () => {
      stopLoop();
      setIsPlaying(false);
      setCurrentTime(0);
      setSavedPositions((prev) => ({ ...prev, [musicId]: 0 }));
    };

    audioRef.current = nextAudio;
    setActiveMusicId(musicId);
    setCurrentTime(resumeAt);

    try {
      await nextAudio.play();
      setIsPlaying(true);
      startLoop();
    } catch {
      setIsPlaying(false);
    }
  };

  const handlePlayFromStart = async (musicId: string, url: string) => {
    setSavedPositions((prev) => ({ ...prev, [musicId]: 0 }));
    if (activeMusicId === musicId && audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      if (!isPlaying) {
        try {
          await audioRef.current.play();
          setIsPlaying(true);
          startLoop();
        } catch {
          setIsPlaying(false);
        }
      }
      return;
    }

    await handlePlayPause(musicId, url, Number.MAX_SAFE_INTEGER);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
    }
  };

  const handleSeek = (musicId: string, value: number) => {
    if (activeMusicId === musicId && audioRef.current) {
      audioRef.current.currentTime = value;
      setCurrentTime(value);
    }
    setSavedPositions((prev) => ({ ...prev, [musicId]: value }));
  };

  const getTrackPosition = (musicId: string) => {
    if (activeMusicId === musicId) return currentTime;
    return savedPositions[musicId] ?? 0;
  };

  const handleRemove = (musicId: string) => {
    if (activeMusicId === musicId) {
      stopPlayer(true);
    }
    setSavedPositions((prev) => {
      const next = { ...prev };
      delete next[musicId];
      return next;
    });
    removeMusic(musicId);
  };

  return (
    <section className="card-bollywood gold-border rounded-2xl p-3 sm:p-5">
      <header className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <MusicIcon className="text-gold-bright" size={20} />
          <h2 className="font-display text-xl sm:text-2xl gold-text">Music Library</h2>
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm",
            "bg-gradient-to-b from-gold-bright to-gold text-maroon-deep font-semibold whitespace-nowrap",
            "shadow-md hover:brightness-110 transition",
          )}
        >
          <Upload size={16} />
          Upload
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </header>

      {musics.length === 0 ? (
        <p className="text-cream/60 text-sm py-6 text-center">
          No tracks yet. Upload an audio file — or convert a video in the panel below.
        </p>
      ) : (
        <ul className="space-y-2 max-h-72 sm:max-h-80 overflow-y-auto pr-1">
          {musics.map((m) => (
            <li
              key={m.id}
              className="bg-black/30 rounded-lg px-3 py-2 border border-gold/20 space-y-2"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <MusicIcon size={16} className="text-saffron shrink-0" />
                <input
                  value={m.name}
                  onChange={(e) => renameMusic(m.id, e.target.value)}
                  className="flex-1 bg-transparent outline-none text-cream text-xs sm:text-sm min-w-0"
                />
                <span className="text-xs text-gold/70 tabular-nums">
                  {formatTime(m.duration)}
                </span>
                <button
                  onClick={() => handleRemove(m.id)}
                  className="text-cream/40 hover:text-saffron transition"
                  aria-label="Remove"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlayPause(m.id, m.url, m.duration)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] sm:text-[11px] font-semibold bg-gradient-to-b from-gold-bright to-gold text-maroon-deep"
                >
                  {activeMusicId === m.id && isPlaying ? <Pause size={13} /> : <Play size={13} />}
                  {activeMusicId === m.id && isPlaying
                    ? "Pause"
                    : (savedPositions[m.id] ?? 0) > 0
                      ? "Resume"
                      : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayFromStart(m.id, m.url)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] sm:text-[11px] font-semibold bg-cream/12 border border-cream/30 hover:bg-cream/18 transition"
                >
                  <RotateCcw size={12} />
                  Start
                </button>
                <span className="ml-auto text-[10px] sm:text-[11px] tabular-nums text-cream/75">
                  {formatTime(getTrackPosition(m.id))}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(m.duration, 0.01)}
                step={0.01}
                value={Math.min(getTrackPosition(m.id), Math.max(m.duration, 0.01))}
                onChange={(e) => handleSeek(m.id, Number(e.target.value))}
                className="w-full h-1.5 accent-yellow-400"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
