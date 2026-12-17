import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, RefreshCw, Trash2, X } from 'lucide-react';

const MAX_CAPTURE_WIDTH = 1280;
const JPEG_QUALITY = 0.82;

function getCameraErrorMessage(error) {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'Kamera hanya dapat diakses melalui koneksi HTTPS atau localhost.';
  }
  const name = error?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Izin akses kamera ditolak. Aktifkan izin kamera pada pengaturan browser lalu coba lagi.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Kamera tidak ditemukan pada perangkat ini.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
  }
  return 'Gagal membuka kamera perangkat. Pastikan browser mengizinkan akses kamera.';
}

export function LiveCameraCapture({
  photoUrl,
  photoName,
  onCapture,
  onClear,
  hasError = false,
  compact = false,
}) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => () => stopStream(), [stopStream]);

  const startCamera = useCallback(
    async (requestedFacing = facingMode) => {
      setCameraError('');
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser atau perangkat Anda tidak mendukung akses kamera langsung.');
        return;
      }

      stopStream();
      setStarting(true);
      setCameraOpen(true);

      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: requestedFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (err) {
          if (err?.name === 'OverconstrainedError') {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          } else {
            throw err;
          }
        }

        streamRef.current = stream;
        setFacingMode(requestedFacing);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        stopStream();
        setCameraOpen(false);
        setCameraError(getCameraErrorMessage(err));
      } finally {
        setStarting(false);
      }
    },
    [facingMode, stopStream],
  );

  // Attach stream once the <video> element mounts.
  useEffect(() => {
    if (cameraOpen && streamRef.current && videoRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  const handleCloseCamera = () => {
    stopStream();
    setCameraOpen(false);
    setCameraError('');
  };

  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    startCamera(nextFacing);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Kamera belum siap. Tunggu sebentar lalu coba ambil foto lagi.');
      return;
    }

    const scale = Math.min(1, MAX_CAPTURE_WIDTH / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Gagal memproses hasil tangkapan kamera.');
      return;
    }

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    stopStream();
    setCameraOpen(false);
    setCameraError('');
    onCapture(dataUrl, `Foto kamera · ${timeLabel}`);
  };

  if (cameraOpen) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#0B1B31]">
        <div className="relative aspect-[16/10] max-h-[320px] w-full bg-[#06101F]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
          />
          {starting && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#06101F]/70 text-xs font-medium text-white">
              Menyiapkan kamera...
            </div>
          )}
          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-[#0B1B31]/80 px-2.5 py-1 text-[11px] font-medium text-white">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Kamera aktif</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0D213A] px-3.5 py-2.5">
          <button
            type="button"
            onClick={handleSwitchCamera}
            disabled={starting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/15 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Ganti kamera</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCloseCamera}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
              <span>Batal</span>
            </button>
            <button
              type="button"
              onClick={handleCapturePhoto}
              disabled={starting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-1.5 text-xs font-semibold text-[#0B1B31] transition-colors hover:bg-slate-100 disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Ambil foto</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {photoUrl ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC]">
          <img
            src={photoUrl}
            alt="Pratinjau foto bukti lapangan"
            className={`w-full object-cover ${compact ? 'aspect-[16/9] max-h-[180px]' : 'aspect-[16/9] max-h-[240px]'}`}
          />
          <div className="flex items-center justify-between gap-3 border-t border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-slate-600">
              <Camera className="h-3.5 w-3.5 shrink-0 text-[#0E2F5A]" />
              <span className="truncate">{photoName || 'Foto bukti kamera'}</span>
            </span>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => startCamera('environment')}
                className="font-semibold text-[#0E2F5A] hover:underline"
              >
                Foto ulang
              </button>
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  className="inline-flex items-center gap-1 font-medium text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => startCamera('environment')}
          className={`flex w-full items-center justify-between gap-4 rounded-lg border border-dashed px-4 py-4 text-left transition-colors ${
            hasError
              ? 'border-red-400 bg-red-50/40 hover:border-red-500'
              : 'border-slate-300 bg-[#F8FAFC] hover:border-[#0E2F5A]/50 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0E2F5A]">
              <Camera className="h-4 w-4" />
            </span>
            <div>
              <span className="block text-[13px] font-semibold text-[#0B1B31]">
                Ambil foto langsung dengan kamera
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                Foto bukti wajib diambil langsung dari kamera perangkat (tidak menerima unggah galeri)
              </span>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-md bg-[#0E2F5A] px-3 py-1.5 text-xs font-medium text-white sm:inline-block">
            Buka kamera
          </span>
        </button>
      )}

      {cameraError && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{cameraError}</span>
        </p>
      )}
    </div>
  );
}

export default LiveCameraCapture;
