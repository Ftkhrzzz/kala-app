"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { X, Image as ImageIcon, Video, Send, Loader2, Scissors, Play, Pause, Film } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createStory } from "@/services/feed";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";

interface CreateStoryModalProps {
  onClose: () => void;
  onCreated?: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function CreateStoryModal({ onClose, onCreated }: CreateStoryModalProps) {
  const { couple } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);

  // Video trimming state (Maksimal 30 detik ala WhatsApp & Instagram)
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [currentPlayTime, setCurrentPlayTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [thumbnails, setThumbnails] = useState<string[]>([]);

  // Dragging refs for high-performance scrub
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartTimeRef = useRef<number>(0);
  const trackWidthRef = useRef<number>(1);

  const isTrimmed = videoDuration > 30;
  const maxClipDuration = Math.min(30, videoDuration > 0 ? videoDuration : 30);
  const endTime = Math.min(videoDuration || 30, startTime + maxClipDuration);

  // Generate frame snapshots for the filmstrip
  const generateThumbnails = useCallback(async (videoUrl: string, count = 8) => {
    try {
      const video = document.createElement("video");
      video.src = videoUrl;
      video.muted = true;
      video.playsInline = true;

      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject();
      });

      const dur = video.duration;
      if (!dur || isNaN(dur)) return;

      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 80;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const thumbs: string[] = [];
      const step = dur / count;

      for (let i = 0; i < count; i++) {
        const targetTime = Math.min(dur - 0.1, i * step + 0.05);
        await new Promise<void>((res) => {
          const onSeeked = () => {
            video.removeEventListener("seeked", onSeeked);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumbs.push(canvas.toDataURL("image/jpeg", 0.5));
            res();
          };
          video.addEventListener("seeked", onSeeked);
          video.currentTime = targetTime;
        });
      }

      setThumbnails(thumbs);
    } catch {
      // Fallback: stylized placeholders
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) {
      toast.error("Hanya foto atau video yang diperbolehkan.");
      return;
    }

    const isVid = f.type.startsWith("video/");
    setFile(f);
    setMediaType(isVid ? "video" : "image");
    const url = URL.createObjectURL(f);
    setPreview(url);
    setStartTime(0);
    setCurrentPlayTime(0);
    setIsPlaying(true);
    setThumbnails([]);

    if (isVid) {
      const tempVideo = document.createElement("video");
      tempVideo.src = url;
      tempVideo.onloadedmetadata = () => {
        const dur = tempVideo.duration;
        setVideoDuration(dur);
        if (dur > 30) {
          toast.info("Geser kotak pemotong untuk memilih bagian 30 detik yang ingin dibagikan.");
        }
      };
      generateThumbnails(url);
    } else {
      setVideoDuration(0);
    }
  }, [toast, generateThumbnails]);

  // Loop preview inside [startTime, endTime]
  const handleTimeUpdate = useCallback(() => {
    const video = videoPreviewRef.current;
    if (!video) return;

    setCurrentPlayTime(video.currentTime);
    if (video.currentTime >= endTime || video.currentTime < startTime) {
      video.currentTime = startTime;
    }
  }, [endTime, startTime]);

  useEffect(() => {
    const video = videoPreviewRef.current;
    if (video && mediaType === "video") {
      video.currentTime = startTime;
    }
  }, [startTime, mediaType]);

  const togglePlay = () => {
    const video = videoPreviewRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  // Filmstrip Drag & Scrub handler (WA & IG style)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const track = trackRef.current;
    if (!track || !isTrimmed) return;

    const rect = track.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickRatio = Math.max(0, Math.min(1, clickX / rect.width));
    const clickTime = clickRatio * videoDuration;

    const currentWindowStartRatio = startTime / videoDuration;
    const windowRatio = maxClipDuration / videoDuration;
    const currentWindowEndRatio = currentWindowStartRatio + windowRatio;

    let newStart = startTime;
    // If clicked outside current selection, center the window on click
    if (clickRatio < currentWindowStartRatio || clickRatio > currentWindowEndRatio) {
      newStart = Math.max(0, Math.min(videoDuration - maxClipDuration, clickTime - (maxClipDuration / 2)));
      setStartTime(newStart);
      if (videoPreviewRef.current) {
        videoPreviewRef.current.currentTime = newStart;
      }
    }

    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartTimeRef.current = newStart;
    trackWidthRef.current = rect.width;

    const onPointerMove = (moveEv: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = moveEv.clientX - dragStartXRef.current;
      const deltaTime = (deltaX / trackWidthRef.current) * videoDuration;
      const nextStart = Math.max(0, Math.min(videoDuration - maxClipDuration, dragStartTimeRef.current + deltaTime));
      setStartTime(nextStart);
      if (videoPreviewRef.current) {
        videoPreviewRef.current.currentTime = nextStart;
      }
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      if (videoPreviewRef.current) {
        videoPreviewRef.current.play().catch(() => {});
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const handleSubmit = async () => {
    if (!file || !couple?.id) return;

    setLoading(true);
    try {
      await createStory(
        couple.id,
        file,
        caption.trim() || undefined,
        mediaType === "video" ? maxClipDuration : undefined,
        mediaType === "video" ? startTime : undefined
      );
      toast.success("Cerita berhasil dibagikan! 🎉");
      onCreated?.();
      onClose();
    } catch {
      toast.error("Gagal membuat cerita. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // Filmstrip proportions
  const windowWidthPercent = videoDuration > 0
    ? Math.min(100, (maxClipDuration / videoDuration) * 100)
    : 100;
  const leftPercent = videoDuration > 0
    ? Math.max(0, Math.min(100 - windowWidthPercent, (startTime / videoDuration) * 100))
    : 0;
  const playheadPercent = maxClipDuration > 0
    ? Math.max(0, Math.min(100, ((currentPlayTime - startTime) / maxClipDuration) * 100))
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-black/60 backdrop-blur-sm">
      <div className="w-full sm:w-[420px] max-h-[92dvh] bg-surface rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom-4 duration-300 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/40 shrink-0">
          <div>
            <h2 className="font-bold text-base text-appText">Buat Cerita</h2>
            <p className="text-[10px] text-appText-light">Hilang otomatis dalam 24 jam</p>
          </div>
          <button
            onClick={onClose}
            className="h-7 w-7 rounded-full bg-surface-muted flex items-center justify-center text-appText-light hover:text-appText transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          {/* Media Preview Area */}
          {preview ? (
            <div className="space-y-3">
              <div className="relative w-full aspect-[9/16] max-h-64 sm:max-h-72 bg-black rounded-xl overflow-hidden group">
                {mediaType === "video" ? (
                  <>
                    <video
                      ref={videoPreviewRef}
                      src={preview}
                      className="w-full h-full object-contain cursor-pointer"
                      autoPlay
                      playsInline
                      muted
                      onTimeUpdate={handleTimeUpdate}
                      onClick={togglePlay}
                    />
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="absolute inset-0 m-auto h-11 w-11 rounded-full bg-black/40 backdrop-blur-xs flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                    >
                      {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                    </button>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview}
                    alt="Preview cerita"
                    className="w-full h-full object-contain"
                  />
                )}

                <button
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                    setVideoDuration(0);
                    setThumbnails([]);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/50 backdrop-blur-xs flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* WhatsApp & Instagram Filmstrip Trimmer */}
              {mediaType === "video" && (
                <div className="p-3 rounded-2xl bg-surface-muted border border-border/80 space-y-2.5">
                  {/* Trimmer Info Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-appText">
                      <Scissors className="h-3.5 w-3.5 text-primary" />
                      <span>{isTrimmed ? "Pilih Bagian 30 Detik" : "Durasi Video"}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-primary font-mono">
                        {formatDuration(startTime)} - {formatDuration(endTime)}
                      </span>
                      <span className="text-[10px] text-appText-light ml-1">
                        / {formatDuration(videoDuration)}
                      </span>
                    </div>
                  </div>

                  {/* The Filmstrip Track */}
                  <div
                    ref={trackRef}
                    onPointerDown={handlePointerDown}
                    className="relative h-14 w-full rounded-xl overflow-hidden bg-neutral-900 border border-border select-none touch-none cursor-pointer"
                  >
                    {/* Background Thumbnails / Filmstrip strip */}
                    <div className="absolute inset-0 flex">
                      {thumbnails.length > 0 ? (
                        thumbnails.map((thumb, idx) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={idx}
                            src={thumb}
                            alt=""
                            className="h-full flex-1 object-cover opacity-80 pointer-events-none"
                          />
                        ))
                      ) : (
                        <div className="h-full w-full flex items-center justify-around px-2 text-white/20">
                          {Array.from({ length: 8 }).map((_, i) => (
                            <Film key={i} className="h-4 w-4" />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Dim Overlay Left (area before selected window) */}
                    {isTrimmed && leftPercent > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 bg-black/65 backdrop-blur-[1px] pointer-events-none z-10"
                        style={{ width: `${leftPercent}%` }}
                      />
                    )}

                    {/* Dim Overlay Right (area after selected window) */}
                    {isTrimmed && leftPercent + windowWidthPercent < 100 && (
                      <div
                        className="absolute inset-y-0 right-0 bg-black/65 backdrop-blur-[1px] pointer-events-none z-10"
                        style={{ width: `${100 - (leftPercent + windowWidthPercent)}%` }}
                      />
                    )}

                    {/* The Active Draggable 30-Second Window */}
                    <div
                      className={`absolute inset-y-0 z-20 border-[2.5px] border-primary rounded-lg transition-shadow ${
                        isTrimmed ? "shadow-lg cursor-grab active:cursor-grabbing hover:border-primary-hover" : ""
                      }`}
                      style={{
                        left: `${leftPercent}%`,
                        width: `${windowWidthPercent}%`,
                      }}
                    >
                      {/* Left Handle Bar (WA/IG style) */}
                      {isTrimmed && (
                        <div className="absolute -left-1.5 inset-y-0 w-3 rounded-l-md bg-primary flex items-center justify-center shadow-sm">
                          <div className="w-0.5 h-4 bg-white/90 rounded-full" />
                        </div>
                      )}

                      {/* Right Handle Bar (WA/IG style) */}
                      {isTrimmed && (
                        <div className="absolute -right-1.5 inset-y-0 w-3 rounded-r-md bg-primary flex items-center justify-center shadow-sm">
                          <div className="w-0.5 h-4 bg-white/90 rounded-full" />
                        </div>
                      )}

                      {/* White needle playhead scrubbing inside the window */}
                      <div
                        className="absolute inset-y-0 w-[2px] bg-white shadow-xs pointer-events-none transition-all duration-75"
                        style={{ left: `${playheadPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Helpful hint below filmstrip */}
                  <p className="text-[10px] text-appText-light text-center">
                    {isTrimmed
                      ? "Geser kotak kuning/hijau di atas untuk memilih momen 30 detik yang ingin kamu tampilkan"
                      : "Video ini berdurasi di bawah 30 detik dan akan ditayangkan penuh"}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-square max-h-56 rounded-xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-3 bg-surface-muted hover:bg-secondary/20 transition-colors text-appText-light"
            >
              <div className="flex gap-3">
                <ImageIcon className="h-7 w-7 text-primary/70" />
                <Video className="h-7 w-7 text-accent/70" />
              </div>
              <div className="text-center px-4">
                <p className="text-sm font-medium text-appText">Pilih foto atau video</p>
                <p className="text-xs text-appText-light mt-1">
                  Ukuran bebas! Video panjang bisa digeser untuk memilih 30 detik seperti WhatsApp &amp; Instagram.
                </p>
              </div>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFileSelect}
          />

          {/* Caption Input */}
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Tambah cerita... (opsional)"
            maxLength={200}
            rows={2}
            className="w-full px-3 py-2.5 text-sm bg-surface-muted border border-border/50 rounded-xl resize-none text-appText placeholder:text-appText-light/60 focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border/40 flex gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="flex-1"
            disabled={loading}
          >
            Batal
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            className="flex-1 gap-1.5"
            disabled={!file || loading}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Bagikan
          </Button>
        </div>
      </div>
    </div>
  );
}
