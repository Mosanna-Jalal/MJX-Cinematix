"use client";

import { motion } from "framer-motion";
import { Clapperboard, Music2 } from "lucide-react";
import { BollywoodBackdrop } from "@/components/BollywoodBackdrop";
import { MusicLibrary } from "@/components/MusicLibrary";
import { PartsSequence } from "@/components/PartsSequence";
import { ProjectPersistence } from "@/components/ProjectPersistence";
import { VideoToAudio } from "@/components/VideoToAudio";
import { useSkitStore } from "@/lib/store";

export default function Home() {
  const musicCount = useSkitStore((s) => s.musics.length);
  const sceneCount = useSkitStore((s) => s.parts.length);

  return (
    <main className="relative flex-1 overflow-hidden">
      <BollywoodBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-4 md:px-8 md:py-6">
        <motion.header
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="sticky top-2 z-30 mb-4"
        >
          <div className="rounded-full border border-gold/35 bg-black/40 backdrop-blur-md px-3 py-2 md:px-4 md:py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold/70">Studio Console</p>
              <h1 className="font-display text-lg md:text-xl gold-text leading-none mt-0.5 truncate">
                MJX Cinematix Studio
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-black/35 px-2.5 py-1 text-[11px] text-cream/90">
                <Music2 size={12} className="text-gold-bright" />
                {musicCount}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-black/35 px-2.5 py-1 text-[11px] text-cream/90">
                <Clapperboard size={12} className="text-saffron" />
                {sceneCount}
              </span>
            </div>
          </div>
        </motion.header>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="mb-6"
        >
          <ProjectPersistence />
        </motion.div>

        <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="space-y-6"
          >
            <MusicLibrary />
            <VideoToAudio />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.15 }}
          >
            <PartsSequence />
          </motion.div>
        </div>

        <footer className="mt-10 rounded-xl border border-gold/25 bg-black/25 px-4 py-3 text-sm text-cream/85">
          <p className="text-center">Designed and developed by Mosanna Jalal</p>
          <div className="mt-1 flex items-center justify-between gap-3 text-xs text-gold/90">
            <span>MJX Web Studio</span>
            <span>MJX Cinematix Studio</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
