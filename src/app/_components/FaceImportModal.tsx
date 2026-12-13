"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ArcaneSendButton from "@/components/ArcaneSendButton";

type FaceImportModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectFile: (file: File) => void;
};

export default function FaceImportModal({
  open,
  onOpenChange,
  onSelectFile,
}: FaceImportModalProps) {
  const [mode, setMode] = useState<"camera">("camera");
  const [error, setError] = useState<string>("");
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [isShining, setIsShining] = useState(false);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(
    null,
  );
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open) {
      cleanupStream();
      setMode("camera");
      setIsCountingDown(false);
      setCountdown(3);
      setError("");
      setVideoReady(false);
      setCameraDevices([]);
      setSelectedDeviceId(null);
      setIsShining(false);
      setCapturedFile(null);
      if (capturedPreviewUrl) {
        URL.revokeObjectURL(capturedPreviewUrl);
        setCapturedPreviewUrl(null);
      }
    } else {
      setMode("camera");
      startCamera();
    }
  }, [open]);

  useEffect(() => {
    return () => cleanupStream();
  }, []);

  const cleanupStream = () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    } catch {}
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const fetchCameraDevices = async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === "videoinput");
      setCameraDevices(cams);
      if (!selectedDeviceId && cams.length > 0) {
        setSelectedDeviceId(cams[0].deviceId);
      }
    } catch {}
  };

  const startCamera = async (deviceId?: string) => {
    setError("");
    setVideoReady(false);
    setIsStartingCamera(true);
    try {
      cleanupStream();
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? {
              deviceId: { exact: deviceId },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            }
          : {
              facingMode: { ideal: "user" },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
        audio: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.setAttribute("muted", "");
        videoRef.current.playsInline = true;
        const onReady = () => setVideoReady(true);
        videoRef.current.onloadedmetadata = onReady;
        try {
          await videoRef.current.play();
          setTimeout(() => {
            if (
              videoRef.current &&
              (videoRef.current.videoWidth > 0 ||
                videoRef.current.readyState >= 2)
            ) {
              setVideoReady(true);
            }
          }, 300);
        } catch {}
      }
      setMode("camera");
      fetchCameraDevices();
    } catch (e: any) {
      if (e?.name === "NotAllowedError") {
        setError(
          "Camera permission denied. Please allow access and try again.",
        );
      } else if (e?.name === "NotFoundError") {
        setError("No camera found. Connect a camera or use file upload.");
      } else if (
        location.protocol !== "https:" &&
        location.hostname !== "localhost"
      ) {
        setError(
          "Camera requires HTTPS or localhost. Switch to a secure origin.",
        );
      } else {
        setError(
          "Camera access failed. Please try another camera or use file upload.",
        );
      }
    } finally {
      setIsStartingCamera(false);
    }
  };

  const startCountdown = () => {
    if (isCountingDown || !videoReady) return;
    setIsCountingDown(true);
    setCapturedFile(null);
    setCountdown(3);
    let current = 3;
    const interval = setInterval(() => {
      current -= 1;
      if (current <= 0) {
        clearInterval(interval);
        capturePhoto();
      }
      setCountdown(current);
    }, 1000);
  };

  const capturePhoto = async () => {
    setIsShining(true);
    try {
      const video = videoRef.current;
      if (!video) return;
      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;
      // Capture at full resolution (no downscaling)
      const maxSide = 2048; // Increased from 512 to 2048 for much better quality
      const scale = Math.min(1, maxSide / Math.max(vw, vh));
      const cw = Math.round(vw * scale);
      const ch = Math.round(vh * scale);
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(video, 0, 0, cw, ch);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const file = new File([blob], "face.png", { type: "image/png" });
          setCapturedFile(file);
          const url = URL.createObjectURL(file);
          setCapturedPreviewUrl(url);
        },
        "image/png",
        1.0,
      );
    } finally {
      setIsCountingDown(false);
      setCountdown(3);
      setTimeout(() => setIsShining(false), 1200);
    }
  };

  function handleValidate() {
    if (!capturedFile) return;
    onSelectFile(capturedFile);
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
      setCapturedPreviewUrl(null);
    }
    onOpenChange(false);
    cleanupStream();
    setCapturedFile(null);
  }

  function handleRetry() {
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
      setCapturedPreviewUrl(null);
    }
    setCapturedFile(null);
    setIsShining(false);
    startCountdown();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-slate-700/60 rounded-xl max-w-lg w-full overflow-hidden">
        <div className="p-4 border-b border-slate-700/60 flex items-center justify-between">
          <h2 className="text-lg font-title text-slate-200">Take selfie</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="text-slate-400 hover:text-slate-200 transition-colors p-2 cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <div className="p-4">
          {mode === "camera" && (
            <div className="grid">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <select
                    className="px-2 py-1 rounded bg-slate-800 text-slate-100 border border-slate-700/60"
                    value={selectedDeviceId ?? ""}
                    onChange={(e) =>
                      setSelectedDeviceId(e.target.value || null)
                    }
                  >
                    {cameraDevices.length === 0 && (
                      <option value="">Default camera</option>
                    )}
                    {cameraDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Camera ${d.deviceId.slice(0, 4)}…`}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => startCamera(selectedDeviceId || undefined)}
                    disabled={isStartingCamera}
                    className="px-3 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 font-body text-sm cursor-pointer"
                  >
                    {isStartingCamera ? "Refreshing…" : "Refresh camera"}
                  </button>
                </div>
              </div>
              <div className="relative w-full" style={{ paddingTop: "80%" }}>
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-4/5 aspect-[16/9] rounded-lg overflow-hidden bg-black z-0">
                  <video
                    ref={videoRef}
                    className={`w-full h-full object-cover ${capturedFile ? "hidden" : ""}`}
                    playsInline
                    muted
                    autoPlay
                  />
                  {capturedPreviewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={capturedPreviewUrl}
                      alt="captured preview"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                  {isCountingDown && (
                    <div className="absolute inset-0 grid place-items-center z-20">
                      <div className="relative flex items-center justify-center w-40 h-40">
                        <div className="absolute inset-0 rounded-full border-2 border-emerald-300/40 animate-pulse shadow-[0_0_30px_rgba(16,185,129,0.5)]" />
                        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-300 animate-spin" />
                        <span className="text-6xl font-bold text-emerald-200 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]">
                          {countdown}
                        </span>
                        <span className="absolute -top-2 left-6 w-2 h-2 bg-emerald-300 rounded-full animate-ping" />
                        <span className="absolute top-10 -left-1 w-1.5 h-1.5 bg-teal-200 rounded-full animate-ping" />
                        <span className="absolute bottom-3 right-8 w-1.5 h-1.5 bg-emerald-200 rounded-full animate-ping" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Mirror frame: centered, intentionally allowed to overflow its container */}
                <Image
                  src="/assets/mirroir.png"
                  alt="mirror frame"
                  width={500}
                  height={700}
                  className="absolute left-0 right-0 object-contain pointer-events-none select-none z-10"
                  style={{
                    top: "-3%",
                    bottom: "-3%",
                    margin: "0 auto",
                    width: "100%",
                    height: "106%",
                  }}
                  draggable={false}
                />

                {isShining && (
                  <div
                    className="absolute z-20 left-1/2 -translate-x-1/2"
                    style={{ top: "16%" }}
                  >
                    <div className="relative w-16 h-16">
                      <div className="absolute inset-0 rounded-full bg-emerald-300/30 blur-xl animate-ping" />
                      <div className="absolute inset-0 rounded-full bg-emerald-200/40 blur-md animate-pulse" />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="text-sm text-red-400 font-body">{error}</div>
              )}
              <div className="flex items-center justify-between">
                <button
                  onClick={() => {
                    cleanupStream();
                    onOpenChange(false);
                  }}
                  className="px-4 py-2 text-slate-300 hover:text-slate-100 font-body cursor-pointer"
                >
                  Back
                </button>
                <div className="flex items-center gap-2">
                  {capturedFile && (
                    <ArcaneSendButton
                      onClick={handleRetry}
                      variant="sapphire"
                      size="md"
                    >
                      Retry
                    </ArcaneSendButton>
                  )}
                  <div className="relative w-16 h-16">
                    <div className="avatar-ring avatar-ring-gold animate-halo" />
                    <Image
                      src="/assets/assistant_photo.png"
                      alt="assistant"
                      width={64}
                      height={64}
                      className="rounded-full relative z-10 w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          "/assets/assistant.png";
                      }}
                    />
                  </div>
                  {capturedFile ? (
                    <ArcaneSendButton
                      onClick={handleValidate}
                      variant="emerald"
                      size="md"
                    >
                      Validate
                    </ArcaneSendButton>
                  ) : (
                    <ArcaneSendButton
                      onClick={startCountdown}
                      variant="emerald"
                      size="md"
                      className={
                        videoReady ? "" : "opacity-50 cursor-not-allowed"
                      }
                    >
                      Start
                    </ArcaneSendButton>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
