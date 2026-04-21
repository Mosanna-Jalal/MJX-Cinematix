"use client";

import { useRef, useState } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import { Clapperboard, Loader2, Sparkles } from "lucide-react";
import { useSkitStore } from "@/lib/store";

type OutputFormat = "mp3" | "wav";

export function VideoToAudio() {
  const addMusic = useSkitStore((s) => s.addMusic);
  const setMusicDuration = useSkitStore((s) => s.setMusicDuration);

  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [format, setFormat] = useState<OutputFormat>("mp3");
  const [isBusy, setIsBusy] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("Upload a video and convert it into scene music.");

  const loadFFmpeg = async () => {
    if (ffmpegRef.current) return ffmpegRef.current;

    const ffmpeg = new FFmpeg();
    ffmpeg.on("progress", ({ progress: p }) => {
      setProgress(Math.max(0, Math.min(100, Math.round(p * 100))));
    });

    const baseURL = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd";
    setMessage("Loading FFmpeg engine...");
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
      workerURL: await toBlobURL(
        `${baseURL}/ffmpeg-core.worker.js`,
        "text/javascript",
      ),
    });

    ffmpegRef.current = ffmpeg;
    setIsReady(true);
    return ffmpeg;
  };

  const convert = async () => {
    if (!selectedFile || isBusy) return;

    setIsBusy(true);
    setProgress(0);

    try {
      const ffmpeg = await loadFFmpeg();
      const ext = selectedFile.name.split(".").pop()?.toLowerCase() || "mp4";
      const baseName = selectedFile.name.replace(/\.[^/.]+$/, "") || "converted";
      const inputName = `input-${Date.now()}.${ext}`;
      const outputName = `output-${Date.now()}.${format}`;

      setMessage("Converting video to audio...");
      await ffmpeg.writeFile(inputName, await fetchFile(selectedFile));
      const command =
        format === "mp3"
          ? ["-i", inputName, "-vn", "-q:a", "2", outputName]
          : ["-i", inputName, "-vn", "-acodec", "pcm_s16le", outputName];
      await ffmpeg.exec(command);

      const out = await ffmpeg.readFile(outputName);
      if (typeof out === "string") {
        throw new Error("Unexpected string output from converter.");
      }
      const bytes = new Uint8Array(out.length);
      bytes.set(out);
      const blob = new Blob([bytes], {
        type: format === "mp3" ? "audio/mpeg" : "audio/wav",
      });
      const url = URL.createObjectURL(blob);

      const id = addMusic({
        name: `${baseName}.${format}`,
        url,
        duration: 0,
      });

      const audio = new Audio();
      audio.preload = "metadata";
      audio.src = url;
      audio.addEventListener(
        "loadedmetadata",
        () => setMusicDuration(id, audio.duration || 0),
        { once: true },
      );

      await ffmpeg.deleteFile(inputName).catch(() => {});
      await ffmpeg.deleteFile(outputName).catch(() => {});

      setSelectedFile(null);
      setMessage("Converted and added to music library.");
      setProgress(100);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Conversion failed";
      setMessage(`Conversion failed: ${msg}`);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section className="card-bollywood gold-border rounded-2xl p-3 sm:p-5">
      <header className="flex items-center gap-2 mb-2 sm:mb-3">
        <Clapperboard size={20} className="text-gold-bright" />
        <h2 className="font-display text-xl sm:text-2xl gold-text">Video to Audio</h2>
      </header>

      <p className="text-xs sm:text-sm text-cream/70 mb-3 sm:mb-4">
        Convert video dialogue or background clips into reusable track files.
      </p>

      <div className="space-y-3">
        <label className="block">
          <span className="text-xs text-cream/75">Video File</span>
          <input
            type="file"
            accept="video/*"
            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full rounded-lg bg-black/30 border border-gold/25 px-3 py-2 text-xs sm:text-sm outline-none file:mr-2 sm:file:mr-3 file:rounded-md file:border-0 file:bg-gold file:px-2.5 sm:file:px-3 file:py-1 file:text-maroon-deep file:font-semibold"
          />
        </label>

        <label className="block">
          <span className="text-xs text-cream/75">Output Format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as OutputFormat)}
            className="mt-1 w-full rounded-lg bg-black/30 border border-gold/25 px-3 py-2 text-xs sm:text-sm outline-none focus:border-gold-bright"
          >
            <option value="mp3" className="bg-maroon-deep">
              MP3 (small size)
            </option>
            <option value="wav" className="bg-maroon-deep">
              WAV (higher quality)
            </option>
          </select>
        </label>

        <button
          type="button"
          disabled={!selectedFile || isBusy}
          onClick={convert}
          className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold bg-gradient-to-b from-gold-bright to-gold text-maroon-deep disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110 transition"
        >
          {isBusy ? <Loader2 className="animate-spin" size={15} /> : <Sparkles size={15} />}
          {isBusy ? "Converting..." : isReady ? "Convert Now" : "Load & Convert"}
        </button>

        <div className="rounded-lg border border-gold/20 bg-black/25 px-3 py-2">
          <p className="text-xs text-cream/80">{message}</p>
          <div className="mt-2 h-2 rounded-full bg-cream/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-saffron to-gold-bright transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
