"use client";

import { create } from "zustand";

export type Music = {
  id: string;
  name: string;
  url: string; // object URL
  duration: number; // seconds (0 until loaded)
};

export type Part = {
  id: string;
  title: string;
  notes: string;
  musicId: string | null;
  start: number; // seconds
  end: number; // seconds
};

type State = {
  musics: Music[];
  parts: Part[];
  addMusic: (m: Omit<Music, "id">) => string;
  setMusicDuration: (id: string, duration: number) => void;
  renameMusic: (id: string, name: string) => void;
  removeMusic: (id: string) => void;

  addPart: (title?: string) => string;
  updatePart: (id: string, patch: Partial<Part>) => void;
  removePart: (id: string) => void;
  reorderParts: (fromIndex: number, toIndex: number) => void;
  assignMusic: (partId: string, musicId: string | null) => void;
  hydrateProject: (payload: { musics: Music[]; parts: Part[] }) => void;
  clearProject: () => void;
};

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const useSkitStore = create<State>((set) => ({
  musics: [],
  parts: [],

  addMusic: (m) => {
    const id = uid();
    set((s) => ({ musics: [...s.musics, { id, ...m }] }));
    return id;
  },
  setMusicDuration: (id, duration) =>
    set((s) => ({
      musics: s.musics.map((x) => (x.id === id ? { ...x, duration } : x)),
      parts: s.parts.map((p) =>
        p.musicId === id && p.end === 0 ? { ...p, end: duration } : p,
      ),
    })),
  renameMusic: (id, name) =>
    set((s) => ({
      musics: s.musics.map((x) => (x.id === id ? { ...x, name } : x)),
    })),
  removeMusic: (id) =>
    set((s) => {
      const m = s.musics.find((x) => x.id === id);
      if (m) URL.revokeObjectURL(m.url);
      return {
        musics: s.musics.filter((x) => x.id !== id),
        parts: s.parts.map((p) =>
          p.musicId === id ? { ...p, musicId: null, start: 0, end: 0 } : p,
        ),
      };
    }),

  addPart: (title) => {
    const id = uid();
    set((s) => ({
      parts: [
        ...s.parts,
        {
          id,
          title: title ?? `Scene ${s.parts.length + 1}`,
          notes: "",
          musicId: null,
          start: 0,
          end: 0,
        },
      ],
    }));
    return id;
  },
  updatePart: (id, patch) =>
    set((s) => ({
      parts: s.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })),
  removePart: (id) =>
    set((s) => ({ parts: s.parts.filter((p) => p.id !== id) })),
  reorderParts: (fromIndex, toIndex) =>
    set((s) => {
      const next = [...s.parts];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { parts: next };
    }),
  assignMusic: (partId, musicId) =>
    set((s) => {
      const music = musicId ? s.musics.find((m) => m.id === musicId) : null;
      return {
        parts: s.parts.map((p) =>
          p.id === partId
            ? {
                ...p,
                musicId,
                start: 0,
                end: music ? music.duration : 0,
              }
            : p,
        ),
      };
    }),
  hydrateProject: ({ musics, parts }) =>
    set((s) => {
      s.musics.forEach((music) => URL.revokeObjectURL(music.url));
      return { musics, parts };
    }),
  clearProject: () =>
    set((s) => {
      s.musics.forEach((music) => URL.revokeObjectURL(music.url));
      return { musics: [], parts: [] };
    }),
}));
