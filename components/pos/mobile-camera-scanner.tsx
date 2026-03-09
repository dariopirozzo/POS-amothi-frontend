"use client";

import {
  Camera,
  Cpu,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  Square,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { NotFoundException } from "@zxing/library";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { extractBarcodeCandidates } from "@/lib/vision/barcode-ai";

type MobileCameraScannerProps = {
  onDetected: (barcode: string) => void;
  forceStopSignal?: number;
};

type TesseractWorker = {
  recognize: (image: HTMLCanvasElement) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
};

type BarcodeDetectorCtor = new (options?: {
  formats?: string[];
}) => {
  detect: (source: HTMLCanvasElement) => Promise<Array<{ rawValue?: string }>>;
};

function getDefaultCameraId(devices: MediaDeviceInfo[]) {
  if (!devices.length) {
    return "";
  }

  const rearCamera = devices.find((device) =>
    /back|rear|environment/i.test(device.label),
  );

  return (rearCamera ?? devices[0]).deviceId;
}

function drawFrameToCanvas(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  if (!video.videoWidth || !video.videoHeight) {
    return false;
  }

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    return false;
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  return true;
}

export function MobileCameraScanner({
  onDetected,
  forceStopSignal = 0,
}: MobileCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const scannerRef = useRef<BrowserMultiFormatReader | null>(null);
  const barcodeDetectorRef = useRef<InstanceType<BarcodeDetectorCtor> | null>(null);
  const ocrWorkerRef = useRef<TesseractWorker | null>(null);
  const ocrBusyRef = useRef(false);
  const nativeDetectorBusyRef = useRef(false);
  const lastReadRef = useRef<{ code: string; at: number } | null>(null);

  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");

  const [isStarting, setIsStarting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isAiAssistEnabled, setIsAiAssistEnabled] = useState(true);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const registerDetection = useCallback(
    (rawValue: string) => {
      const value = rawValue.trim();

      if (!value) {
        return;
      }

      const now = Date.now();
      const lastRead = lastReadRef.current;

      if (lastRead && lastRead.code === value && now - lastRead.at < 1600) {
        return;
      }

      lastReadRef.current = { code: value, at: now };
      setCameraError(null);
      onDetected(value);
    },
    [onDetected],
  );

  const refreshCameras = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return;
    }

    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((device) => device.kind === "videoinput");

    setVideoDevices(videoInputs);
    setSelectedDeviceId((current) => current || getDefaultCameraId(videoInputs));
  }, []);

  const stopScan = useCallback(() => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    scannerRef.current = null;
    setIsScanning(false);
    setTorchOn(false);
    setIsAiProcessing(false);
  }, []);

  const getOcrWorker = useCallback(async () => {
    if (ocrWorkerRef.current) {
      return ocrWorkerRef.current;
    }

    const { createWorker } = await import("tesseract.js");
    ocrWorkerRef.current = (await createWorker("eng")) as TesseractWorker;

    return ocrWorkerRef.current;
  }, []);

  const runNativeBarcodeDetector = useCallback(async () => {
    if (!isScanning || nativeDetectorBusyRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = frameCanvasRef.current;

    if (!video || !canvas) {
      return;
    }

    const BarcodeDetectorApi = (
      globalThis as typeof globalThis & { BarcodeDetector?: BarcodeDetectorCtor }
    ).BarcodeDetector;

    if (!BarcodeDetectorApi) {
      return;
    }

    if (!drawFrameToCanvas(video, canvas)) {
      return;
    }

    nativeDetectorBusyRef.current = true;

    try {
      if (!barcodeDetectorRef.current) {
        barcodeDetectorRef.current = new BarcodeDetectorApi({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"],
        });
      }

      const results = await barcodeDetectorRef.current.detect(canvas);
      const rawValue = results[0]?.rawValue?.trim();

      if (rawValue) {
        registerDetection(rawValue);
      }
    } catch {
      // Native detector not available/reliable in all browsers.
    } finally {
      nativeDetectorBusyRef.current = false;
    }
  }, [isScanning, registerDetection]);

  const runAiOcrAssist = useCallback(async () => {
    if (!isScanning || !isAiAssistEnabled || ocrBusyRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = frameCanvasRef.current;

    if (!video || !canvas) {
      return;
    }

    if (!drawFrameToCanvas(video, canvas)) {
      return;
    }

    ocrBusyRef.current = true;
    setIsAiProcessing(true);

    try {
      const worker = await getOcrWorker();
      const {
        data: { text },
      } = await worker.recognize(canvas);

      const candidates = extractBarcodeCandidates(text);

      if (candidates[0]) {
        registerDetection(candidates[0]);
      }
    } catch {
      setCameraError("AI OCR assist failed in this frame. Keep barcode centered and retry.");
    } finally {
      ocrBusyRef.current = false;
      setIsAiProcessing(false);
    }
  }, [getOcrWorker, isAiAssistEnabled, isScanning, registerDetection]);

  const startScan = useCallback(async () => {
    if (!videoRef.current) {
      return;
    }

    setIsStarting(true);
    setCameraError(null);

    try {
      scannerRef.current = new BrowserMultiFormatReader(undefined, {
        delayBetweenScanAttempts: 60,
        delayBetweenScanSuccess: 500,
      });

      const constraints: MediaStreamConstraints = {
        audio: false,
        video: selectedDeviceId
          ? {
              deviceId: { exact: selectedDeviceId },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            }
          : {
              facingMode: { ideal: "environment" },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
      };

      const controls = await scannerRef.current.decodeFromConstraints(
        constraints,
        videoRef.current,
        (result, error) => {
          if (result) {
            registerDetection(result.getText());
            return;
          }

          if (error && !(error instanceof NotFoundException)) {
            setCameraError("Camera active. Try moving barcode closer or switch camera.");
          }
        },
      );

      controlsRef.current = controls;
      setIsScanning(true);
      await refreshCameras();
    } catch {
      setCameraError("Unable to access camera. Check browser permissions.");
    } finally {
      setIsStarting(false);
    }
  }, [refreshCameras, registerDetection, selectedDeviceId]);

  const restartScan = async () => {
    if (!isScanning) {
      return;
    }

    stopScan();
    await new Promise((resolve) => setTimeout(resolve, 120));
    await startScan();
  };

  const toggleTorch = async () => {
    const switchTorch = controlsRef.current?.switchTorch;

    if (!switchTorch) {
      return;
    }

    const next = !torchOn;
    await switchTorch(next);
    setTorchOn(next);
  };

  useEffect(() => {
    void refreshCameras();
  }, [refreshCameras]);

  useEffect(() => {
    if (!isScanning) {
      return;
    }

    const nativeInterval = window.setInterval(() => {
      void runNativeBarcodeDetector();
    }, 450);

    const ocrInterval = window.setInterval(() => {
      void runAiOcrAssist();
    }, 2200);

    return () => {
      window.clearInterval(nativeInterval);
      window.clearInterval(ocrInterval);
    };
  }, [isScanning, runAiOcrAssist, runNativeBarcodeDetector]);

  useEffect(() => {
    if (!forceStopSignal) {
      return;
    }

    stopScan();
  }, [forceStopSignal, stopScan]);

  useEffect(() => {
    return () => {
      stopScan();

      if (ocrWorkerRef.current) {
        void ocrWorkerRef.current.terminate();
        ocrWorkerRef.current = null;
      }
    };
  }, [stopScan]);

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        {!isScanning ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isStarting}
            onClick={startScan}
          >
            <Camera className="mr-2 h-4 w-4" />
            {isStarting ? "Starting camera..." : "Scan with camera"}
          </Button>
        ) : (
          <>
            <Button type="button" variant="destructive" size="sm" onClick={stopScan}>
              <Square className="mr-2 h-4 w-4" />
              Stop camera
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={restartScan}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Restart
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={toggleTorch}
              disabled={!controlsRef.current?.switchTorch}
            >
              {torchOn ? (
                <FlashlightOff className="mr-2 h-4 w-4" />
              ) : (
                <Flashlight className="mr-2 h-4 w-4" />
              )}
              Torch
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void runAiOcrAssist()}
              disabled={isAiProcessing}
            >
              <Cpu className="mr-2 h-4 w-4" />
              {isAiProcessing ? "AI reading..." : "AI OCR snapshot"}
            </Button>
          </>
        )}
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-600">Camera device</p>
          <Select
            value={selectedDeviceId}
            onChange={(event) => setSelectedDeviceId(event.target.value)}
          >
            {videoDevices.length === 0 ? (
              <option value="">Default camera</option>
            ) : (
              videoDevices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${device.deviceId.slice(0, 6)}`}
                </option>
              ))
            )}
          </Select>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-600">Recognition mode</p>
          <Button
            type="button"
            variant={isAiAssistEnabled ? "success" : "outline"}
            size="sm"
            className="w-full justify-start"
            onClick={() => setIsAiAssistEnabled((current) => !current)}
          >
            <Cpu className="mr-2 h-4 w-4" />
            {isAiAssistEnabled ? "AI assist ON (OCR + correction)" : "AI assist OFF"}
          </Button>
        </div>
      </div>

      <div className="relative">
        <video
          ref={videoRef}
          className="h-44 w-full rounded-lg bg-black object-cover sm:h-52"
          muted
          playsInline
        />
        {!isScanning ? (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
            Camera scanner ready (supports webcam + AI OCR assist)
          </div>
        ) : null}
      </div>

      <canvas ref={frameCanvasRef} className="hidden" />

      <p className="text-xs text-slate-500">
        Tip: fill the frame with the barcode and keep camera steady for 1-2 seconds.
      </p>

      {cameraError ? <p className="text-xs text-slate-500">{cameraError}</p> : null}
    </div>
  );
}
