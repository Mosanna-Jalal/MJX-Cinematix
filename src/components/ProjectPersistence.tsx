"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FolderUp, Loader2, Save, Trash2 } from "lucide-react";
import { useSkitStore } from "@/lib/store";
import {
  buildExportPayload,
  buildSnapshot,
  clearTrackBlobs,
  deleteTrackBlob,
  getTrackBlob,
  listTrackBlobIds,
  loadSnapshot,
  parseImportPayload,
  putTrackBlob,
  saveSnapshot,
} from "@/lib/projectPersistence";

function formatClock() {
  return new Date().toLocaleTimeString();
}

export function ProjectPersistence() {
  const musics = useSkitStore((s) => s.musics);
  const parts = useSkitStore((s) => s.parts);
  const hydrateProject = useSkitStore((s) => s.hydrateProject);
  const clearProject = useSkitStore((s) => s.clearProject);

  const [busy, setBusy] = useState<null | "export" | "import" | "load" | "clear">(null);
  const [status, setStatus] = useState("Autosave enabled.");
  const initialized = useRef(false);
  const knownBlobSource = useRef(new Map<string, string>());
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      setBusy("load");
      try {
        const snapshot = loadSnapshot();
        if (!snapshot) {
          initialized.current = true;
          setStatus("Ready. No previous project found.");
          return;
        }

        const restoredMusics: typeof musics = [];
        for (const track of snapshot.musics) {
          const blob = await getTrackBlob(track.id);
          if (!blob) continue;
          const url = URL.createObjectURL(blob);
          restoredMusics.push({
            id: track.id,
            name: track.name,
            duration: track.duration,
            url,
          });
          knownBlobSource.current.set(track.id, url);
        }

        const validIds = new Set(restoredMusics.map((track) => track.id));
        const restoredParts = snapshot.parts.map((part) =>
          part.musicId && !validIds.has(part.musicId)
            ? { ...part, musicId: null, start: 0, end: 0 }
            : part,
        );

        if (!cancelled) {
          hydrateProject({ musics: restoredMusics, parts: restoredParts });
          initialized.current = true;
          setStatus(`Restored last project at ${formatClock()}.`);
        }
      } catch (error) {
        if (!cancelled) {
          setStatus(
            `Restore failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          );
          initialized.current = true;
        }
      } finally {
        if (!cancelled) setBusy(null);
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
  }, [hydrateProject]);

  useEffect(() => {
    if (!initialized.current) return;
    saveSnapshot(buildSnapshot(musics, parts));
    setStatus(`Autosaved at ${formatClock()}.`);
  }, [musics, parts]);

  useEffect(() => {
    if (!initialized.current) return;
    let cancelled = false;

    const syncBlobs = async () => {
      try {
        const existingIds = new Set(await listTrackBlobIds());
        const currentIds = new Set(musics.map((music) => music.id));

        for (const existingId of existingIds) {
          if (!currentIds.has(existingId)) {
            await deleteTrackBlob(existingId);
            knownBlobSource.current.delete(existingId);
          }
        }

        for (const music of musics) {
          if (knownBlobSource.current.get(music.id) === music.url) continue;
          const blob = await fetch(music.url).then((response) => response.blob());
          await putTrackBlob(music.id, blob);
          knownBlobSource.current.set(music.id, music.url);
        }
      } catch (error) {
        if (!cancelled) {
          setStatus(
            `Autosave warning: ${error instanceof Error ? error.message : "Blob sync failed"}`,
          );
        }
      }
    };

    void syncBlobs();
    return () => {
      cancelled = true;
    };
  }, [musics]);

  const handleExport = async () => {
    setBusy("export");
    try {
      const payload = await buildExportPayload(musics, parts);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `skit-project-${new Date().toISOString().replaceAll(":", "-")}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setStatus(`Project exported at ${formatClock()}.`);
    } catch (error) {
      setStatus(`Export failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setBusy(null);
    }
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    setBusy("import");
    try {
      const payload = await parseImportPayload(await file.text());
      await clearTrackBlobs();
      for (const record of payload.trackRecords) {
        await putTrackBlob(record.id, record.blob);
      }

      knownBlobSource.current.clear();
      payload.musics.forEach((music) => knownBlobSource.current.set(music.id, music.url));

      hydrateProject({ musics: payload.musics, parts: payload.parts });
      saveSnapshot(payload.snapshot);
      setStatus(`Imported project at ${formatClock()}.`);
    } catch (error) {
      setStatus(`Import failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setBusy(null);
    }
  };

  const handleClear = async () => {
    setBusy("clear");
    try {
      await clearTrackBlobs();
      clearProject();
      saveSnapshot(buildSnapshot([], []));
      knownBlobSource.current.clear();
      setStatus(`Cleared all project data at ${formatClock()}.`);
    } catch (error) {
      setStatus(`Clear failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="card-bollywood gold-border rounded-2xl p-3 sm:p-4 md:p-5">
      <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={handleExport}
          disabled={busy !== null}
          className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold bg-gradient-to-b from-gold-bright to-gold text-maroon-deep disabled:opacity-55"
        >
          {busy === "export" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          Export JSON
        </button>

        <button
          type="button"
          onClick={() => importRef.current?.click()}
          disabled={busy !== null}
          className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold bg-cream/12 border border-cream/30 hover:bg-cream/18 transition disabled:opacity-55"
        >
          {busy === "import" ? <Loader2 size={15} className="animate-spin" /> : <FolderUp size={15} />}
          Import JSON
        </button>
        <input
          ref={importRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            void handleImportFile(file);
            event.currentTarget.value = "";
          }}
        />

        <button
          type="button"
          onClick={handleClear}
          disabled={busy !== null}
          className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold bg-black/30 border border-saffron/50 text-saffron hover:bg-black/45 transition disabled:opacity-55"
        >
          {busy === "clear" ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
          Clear
        </button>
      </div>

      <p className="mt-3 text-xs text-cream/75 flex items-center gap-2">
        <Save size={14} className="text-gold-bright" />
        {status}
      </p>
    </section>
  );
}
