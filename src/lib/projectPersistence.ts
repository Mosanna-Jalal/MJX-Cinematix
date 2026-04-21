"use client";

import type { Music, Part } from "@/lib/store";

const DB_NAME = "skit-director-db";
const DB_VERSION = 1;
const STORE_NAME = "track-blobs";
export const SNAPSHOT_KEY = "skit-director-snapshot-v1";

type TrackMeta = {
  id: string;
  name: string;
  duration: number;
};

export type ProjectSnapshot = {
  version: 1;
  savedAt: string;
  musics: TrackMeta[];
  parts: Part[];
};

export type ExportedProject = {
  version: 1;
  savedAt: string;
  musics: Array<TrackMeta & { audioDataUrl: string }>;
  parts: Part[];
};

type TrackRecord = {
  id: string;
  blob: Blob;
};

function ensureBrowser() {
  if (typeof window === "undefined") {
    throw new Error("Persistence is available only in the browser.");
  }
}

function requestToPromise<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

async function openDatabase() {
  ensureBrowser();
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function putTrackBlob(id: string, blob: Blob) {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  await requestToPromise(store.put({ id, blob } as TrackRecord));
  db.close();
}

export async function getTrackBlob(id: string) {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);
  const record = (await requestToPromise(store.get(id))) as TrackRecord | undefined;
  db.close();
  return record?.blob ?? null;
}

export async function deleteTrackBlob(id: string) {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  await requestToPromise(store.delete(id));
  db.close();
}

export async function listTrackBlobIds() {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);
  const keys = (await requestToPromise(store.getAllKeys())) as IDBValidKey[];
  db.close();
  return keys.map(String);
}

export async function clearTrackBlobs() {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  await requestToPromise(store.clear());
  db.close();
}

function sanitizePart(input: Part): Part {
  return {
    id: input.id,
    title: input.title,
    notes: input.notes,
    musicId: input.musicId,
    start: Number.isFinite(input.start) ? Math.max(0, input.start) : 0,
    end: Number.isFinite(input.end) ? Math.max(0, input.end) : 0,
  };
}

export function buildSnapshot(musics: Music[], parts: Part[]): ProjectSnapshot {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    musics: musics.map((music) => ({
      id: music.id,
      name: music.name,
      duration: Number.isFinite(music.duration) ? Math.max(0, music.duration) : 0,
    })),
    parts: parts.map(sanitizePart),
  };
}

export function saveSnapshot(snapshot: ProjectSnapshot) {
  ensureBrowser();
  localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
}

export function loadSnapshot() {
  ensureBrowser();
  const raw = localStorage.getItem(SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ProjectSnapshot;
    if (parsed.version !== 1 || !Array.isArray(parsed.musics) || !Array.isArray(parsed.parts)) {
      return null;
    }
    return {
      ...parsed,
      parts: parsed.parts.map(sanitizePart),
    } as ProjectSnapshot;
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read blob."));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string) {
  const response = await fetch(dataUrl);
  return response.blob();
}

export async function buildExportPayload(musics: Music[], parts: Part[]) {
  const snapshot = buildSnapshot(musics, parts);
  const exportedMusics: ExportedProject["musics"] = [];

  for (const music of musics) {
    let blob = await getTrackBlob(music.id);
    if (!blob) {
      blob = await fetch(music.url).then((response) => response.blob());
    }
    if (!blob) continue;
    const safeBlob: Blob = blob;
    exportedMusics.push({
      id: music.id,
      name: music.name,
      duration: music.duration,
      audioDataUrl: await blobToDataUrl(safeBlob),
    });
  }

  return {
    version: 1 as const,
    savedAt: snapshot.savedAt,
    musics: exportedMusics,
    parts: snapshot.parts,
  };
}

export async function parseImportPayload(raw: string) {
  let parsed: ExportedProject;
  try {
    parsed = JSON.parse(raw) as ExportedProject;
  } catch {
    throw new Error("Invalid JSON file.");
  }

  if (
    parsed.version !== 1 ||
    !Array.isArray(parsed.parts) ||
    !Array.isArray(parsed.musics)
  ) {
    throw new Error("Unsupported or corrupt project file.");
  }

  const trackRecords: TrackRecord[] = [];
  const musics: Music[] = [];

  for (const track of parsed.musics) {
    if (
      typeof track.id !== "string" ||
      typeof track.name !== "string" ||
      typeof track.audioDataUrl !== "string"
    ) {
      continue;
    }
    const blob = await dataUrlToBlob(track.audioDataUrl);
    trackRecords.push({ id: track.id, blob });
    musics.push({
      id: track.id,
      name: track.name,
      duration: Number.isFinite(track.duration) ? Math.max(0, track.duration) : 0,
      url: URL.createObjectURL(blob),
    });
  }

  const validMusicIds = new Set(musics.map((music) => music.id));
  const parts = parsed.parts
    .filter((part) => part && typeof part.id === "string" && typeof part.title === "string")
    .map(sanitizePart)
    .map((part) =>
      part.musicId && !validMusicIds.has(part.musicId)
        ? { ...part, musicId: null, start: 0, end: 0 }
        : part,
    );

  const snapshot: ProjectSnapshot = {
    version: 1,
    savedAt: new Date().toISOString(),
    musics: musics.map((music) => ({
      id: music.id,
      name: music.name,
      duration: music.duration,
    })),
    parts,
  };

  return { musics, parts, trackRecords, snapshot };
}
