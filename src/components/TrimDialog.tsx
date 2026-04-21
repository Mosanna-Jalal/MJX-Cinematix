"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Slider from "@radix-ui/react-slider";
import WaveSurfer from "wavesurfer.js";
import { Pause, Play, Scissors } from "lucide-react";
import { useSkitStore } from "@/lib/store";
import { formatTime, parseTime } from "@/lib/time";
import { cn } from "@/lib/cn";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

type TrimDialogProps = {
  partId: string;
  className?: string;
};

export function TrimDialog({ partId, className }: TrimDialogProps) {
  const part = useSkitStore((s) => s.parts.find((p) => p.id === partId));
  const music = useSkitStore((s) =>
    s.musics.find((m) => m.id === (part?.musicId ?? "")),
  );
  const updatePart = useSkitStore((s) => s.updatePart);

  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [startText, setStartText] = useState("00:00.00");
  const [endText, setEndText] = useState("00:00.00");
  const [isPlaying, setIsPlaying] = useState(false);

  const waveformRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const maxDuration = music?.duration ?? 0;
  const sliderMax = maxDuration > 0 ? maxDuration : 1;

  const hasMusic = Boolean(part?.musicId && music);
  const selectedMusic = hasMusic ? music : null;
  const canPreview = hasMusic && range[1] > range[0];

  useEffect(() => {
    if (!open || !music || !waveformRef.current) return;
    const wave = WaveSurfer.create({
      container: waveformRef.current,
      url: music.url,
      waveColor: "rgba(255, 245, 225, 0.5)",
      progressColor: "#f5c518",
      cursorColor: "#ff9933",
      barWidth: 2,
      barGap: 2,
      barRadius: 3,
      height: 84,
      normalize: true,
    });
    wavesurferRef.current = wave;
    return () => {
      wave.destroy();
      wavesurferRef.current = null;
    };
  }, [open, music]);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const tick = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.currentTime >= range[1]) {
        audio.pause();
        setIsPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, range]);

  const rangeLabel = useMemo(
    () => `${formatTime(range[0])} - ${formatTime(range[1])}`,
    [range],
  );

  if (!part) return null;

  const initializeRangeFromPart = () => {
    const endFallback = music?.duration ?? part.end ?? 0;
    const nextStart = clamp(part.start ?? 0, 0, Math.max(endFallback, 0));
    const nextEnd = clamp(
      part.end && part.end > 0 ? part.end : endFallback,
      nextStart,
      Math.max(endFallback, nextStart),
    );
    setRange([nextStart, nextEnd]);
    setStartText(formatTime(nextStart));
    setEndText(formatTime(nextEnd));
  };

  const handleManualInput = (
    which: "start" | "end",
    rawValue: string,
    forceCommit = false,
  ) => {
    if (which === "start") setStartText(rawValue);
    else setEndText(rawValue);
    if (!forceCommit) return;

    const parsed = parseTime(rawValue);
    if (parsed === null) {
      setStartText(formatTime(range[0]));
      setEndText(formatTime(range[1]));
      return;
    }

    if (which === "start") {
      const nextStart = clamp(parsed, 0, range[1]);
      const nextRange: [number, number] = [nextStart, range[1]];
      setRange(nextRange);
      setStartText(formatTime(nextRange[0]));
      setEndText(formatTime(nextRange[1]));
      return;
    }

    const nextEnd = clamp(parsed, range[0], sliderMax);
    const nextRange: [number, number] = [range[0], nextEnd];
    setRange(nextRange);
    setStartText(formatTime(nextRange[0]));
    setEndText(formatTime(nextRange[1]));
  };

  const handlePreview = async () => {
    const audio = audioRef.current;
    if (!audio || !canPreview) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    audio.currentTime = range[0];
    await audio.play();
    setIsPlaying(true);
  };

  const handleSave = () => {
    updatePart(part.id, { start: range[0], end: range[1] });
    setIsPlaying(false);
    setOpen(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          initializeRangeFromPart();
        }
        if (!next) {
          audioRef.current?.pause();
          setIsPlaying(false);
        }
      }}
    >
      <Dialog.Trigger asChild>
        <button
          type="button"
          disabled={!hasMusic}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition",
            hasMusic
              ? "bg-gradient-to-b from-gold-bright to-gold text-maroon-deep hover:brightness-110"
              : "bg-cream/10 text-cream/40 cursor-not-allowed",
            className,
          )}
        >
          <Scissors size={14} />
          Trim
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[95vw] max-w-2xl max-h-[92vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-2xl card-bollywood gold-border p-4 sm:p-5 md:p-6">
          <Dialog.Title className="font-display text-xl sm:text-2xl gold-text">
            Trim Cue
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-xs sm:text-sm text-cream/70">
            Set exact start and end time for this scene&apos;s audio cue.
          </Dialog.Description>

          {hasMusic ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-gold/25 bg-black/25 p-3">
                <p className="text-sm font-medium text-cream truncate">{selectedMusic?.name}</p>
                <p className="text-xs text-gold/70 mt-1">
                  Selected Range: <span className="tabular-nums">{rangeLabel}</span>
                </p>
              </div>

              <div ref={waveformRef} className="rounded-lg bg-black/25 border border-gold/20 p-2" />

              <div className="px-1">
                <Slider.Root
                  min={0}
                  max={sliderMax}
                  step={0.05}
                  value={[range[0], range[1]]}
                  onValueChange={(val) => {
                    const next = [...val].sort((a, b) => a - b) as [number, number];
                    setRange(next);
                    setStartText(formatTime(next[0]));
                    setEndText(formatTime(next[1]));
                  }}
                  className="slider-root"
                  aria-label="Trim range"
                >
                  <Slider.Track className="slider-track">
                    <Slider.Range className="slider-range" />
                  </Slider.Track>
                  <Slider.Thumb className="slider-thumb" />
                  <Slider.Thumb className="slider-thumb" />
                </Slider.Root>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-cream/75">Start (mm:ss.cc)</span>
                  <input
                    value={startText}
                    onChange={(e) => handleManualInput("start", e.target.value, false)}
                    onBlur={(e) => handleManualInput("start", e.target.value, true)}
                    className="w-full rounded-lg bg-black/35 border border-gold/25 px-3 py-2 text-sm outline-none focus:border-gold-bright"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-cream/75">End (mm:ss.cc)</span>
                  <input
                    value={endText}
                    onChange={(e) => handleManualInput("end", e.target.value, false)}
                    onBlur={(e) => handleManualInput("end", e.target.value, true)}
                    className="w-full rounded-lg bg-black/35 border border-gold/25 px-3 py-2 text-sm outline-none focus:border-gold-bright"
                  />
                </label>
              </div>

              <audio ref={audioRef} src={selectedMusic?.url} preload="metadata" />
              <div className="flex flex-col sm:flex-row gap-2 sm:justify-between">
                <button
                  type="button"
                  onClick={handlePreview}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
                    canPreview
                      ? "bg-cream/15 border border-cream/25 hover:bg-cream/20"
                      : "bg-cream/10 text-cream/40 cursor-not-allowed",
                  )}
                  disabled={!canPreview}
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                  {isPlaying ? "Pause" : "Preview"}
                </button>
                <div className="flex gap-2 sm:justify-end">
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="flex-1 sm:flex-none rounded-full px-4 py-2 text-sm bg-black/30 border border-cream/20 hover:bg-black/45 transition"
                    >
                      Cancel
                    </button>
                  </Dialog.Close>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="flex-1 sm:flex-none rounded-full px-4 py-2 text-sm font-semibold bg-gradient-to-b from-gold-bright to-gold text-maroon-deep hover:brightness-110 transition"
                  >
                    Save Trim
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-cream/70">
              Assign music to this scene first, then trim it.
            </p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
