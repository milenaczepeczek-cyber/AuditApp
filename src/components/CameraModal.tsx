import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompression';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureDataUrl: (dataUrl: string) => void;
}

export const CameraModal: React.FC<CameraModalProps> = ({
  isOpen,
  onClose,
  onCaptureDataUrl,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isReady, setIsReady] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setCameraError('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Podgląd kamery na żywo wymaga połączenia HTTPS lub localhost. Użyj przycisku poniżej, aby otworzyć natywny aparat lub wybrać zdjęcie.'
        );
        return;
      }

      try {
        let mediaStream: MediaStream;
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            },
            audio: false,
          });
        } catch {
          // Fallback dla laptopów z jedną kamerką USB
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play();
          setIsReady(true);
        }
      } catch (err) {
        console.error('Błąd uruchomienia kamery:', err);
        setCameraError(
          'Brak dostępu do kamery (odmowa uprawnień lub brak kamery). Zezwól przeglądarce na dostęp do aparatu lub wybierz plik poniżej.'
        );
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (isOpen) {
      startCamera(facingMode);
    } else {
      stopStream();
    }
    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, startCamera, stopStream]);

  if (!isOpen) return null;

  const handleTakeSnapshot = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const maxWidth = 800;
    let targetW = video.videoWidth;
    let targetH = video.videoHeight;
    if (targetW > maxWidth) {
      const ratio = maxWidth / targetW;
      targetW = maxWidth;
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(video, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
    stopStream();
    onCaptureDataUrl(dataUrl);
    onClose();
  };

  const handleNativeFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 800, 0.75);
      stopStream();
      onCaptureDataUrl(compressed);
      onClose();
    } catch {
      setCameraError('Nie udało się przetworzyć wybranego zdjęcia.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Aparat fotograficzny Kaizen.io"
    >
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        {/* Nagłówek kamery */}
        <div className="px-5 py-4 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white tracking-wide">
                Aparat Audytowy Kaizen<span className="text-amber-400">.io</span>
              </h3>
              <p className="text-[11px] text-zinc-400">
                Automatyczna kompresja JPEG 800px do raportu PDF
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center transition"
            aria-label="Zamknij aparat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizjer wideo */}
        <div className="relative bg-black aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
          {!cameraError ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover"
              />
              {!isReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/80 text-zinc-300 text-xs font-bold gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
                  <span>Uruchamianie obiektywu kamery...</span>
                </div>
              )}
              {/* Ramka celownika */}
              <div className="pointer-events-none absolute inset-5 border border-white/20 rounded-2xl" />
            </>
          ) : (
            <div className="p-6 text-center space-y-3 max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-zinc-200 leading-relaxed">
                {cameraError}
              </p>
            </div>
          )}
        </div>

        {/* Przyciski wyzwalacza i przełączania */}
        <div className="p-5 bg-zinc-950 border-t border-zinc-800 space-y-3">
          {!cameraError && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                }
                className="h-13 py-3.5 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs flex items-center justify-center gap-2 border border-zinc-700 transition"
                title="Przełącz kamerę przód / tył"
              >
                <RefreshCw className="w-4 h-4 text-amber-400" />
                <span>Obróć</span>
              </button>

              <button
                type="button"
                disabled={!isReady}
                onClick={handleTakeSnapshot}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 disabled:opacity-40 text-zinc-950 font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition active:scale-[0.98]"
              >
                <Camera className="w-5 h-5 stroke-[2.5]" />
                <span>ZRÓB ZDJĘCIE TERAZ</span>
              </button>
            </div>
          )}

          {/* Zawsze dostępny natywny aparat telefonu / wybór pliku */}
          <label className="w-full py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition">
            <ImagePlus className="w-4 h-4 text-emerald-400" />
            <span>Otwórz natywny aparat telefonu / wybierz plik</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleNativeFallbackFile}
              className="sr-only"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
