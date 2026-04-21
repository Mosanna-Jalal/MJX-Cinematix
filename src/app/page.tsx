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

      <div className="relative z-10 mx-auto w-full max-w-7xl px-3 py-3 sm:px-4 sm:py-4 md:px-8 md:py-6">
        <motion.header
          initial={{ opacity: 0, y: -18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="sticky top-1 z-30 mb-3 sm:top-2 sm:mb-4"
        >
          <div className="rounded-2xl sm:rounded-full border border-gold/35 bg-black/40 backdrop-blur-md px-2.5 py-2 sm:px-3 md:px-4 md:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold/70">Studio Console</p>
              <h1 className="font-display text-base sm:text-lg md:text-xl gold-text leading-none mt-0.5 truncate">
                MJX Cinematix Studio
              </h1>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-black/35 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] text-cream/90">
                <Music2 size={12} className="text-gold-bright" />
                {musicCount}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-black/35 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] text-cream/90">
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
          className="mb-4 sm:mb-6"
        >
          <ProjectPersistence />
        </motion.div>

        <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-4 sm:gap-6">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="space-y-4 sm:space-y-6"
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

        <footer className="mt-6 sm:mt-10 rounded-xl border border-gold/25 bg-black/25 px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-cream/85">
          <p className="text-center">
            <a
              href="https://me-mj.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-gold-bright transition"
            >
              Designed and developed by Mosanna Jalal
            </a>
          </p>
          <div className="mt-1 flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-3 text-[11px] sm:text-xs text-gold/90">
            <a
              href="https://me-mj.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-gold-bright transition"
            >
              MJX Web Studio
            </a>
            <a
              href="https://me-mj.vercel.app/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-gold-bright transition"
            >
              MJX Cinematix Studio
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
