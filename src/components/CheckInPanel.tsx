"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { checkInTicket } from "@/app/actions";
import type { CheckInResult } from "@/lib/rsvp";
import { Button, cn } from "./ui";

// BarcodeDetector is available in Chrome/Edge/Android and Safari 17+. Typed loosely
// because it isn't in TypeScript's DOM lib yet.
type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

export function CheckInPanel({ eventId }: { eventId: number }) {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastScan = useRef<string>("");

  // false during SSR, real value after hydration, without a setState-in-effect.
  const canScan = useSyncExternalStore(
    () => () => {},
    () => !!window.BarcodeDetector,
    () => false,
  );

  function submit(value: string) {
    if (!value.trim()) return;
    startTransition(async () => {
      setResult(await checkInTicket(eventId, value));
      setCode("");
    });
  }

  useEffect(() => {
    if (!scanning || !window.BarcodeDetector) return;
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    let stream: MediaStream | undefined;
    let stopped = false;

    (async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      while (!stopped) {
        const [hit] = await detector.detect(video).catch(() => []);
        if (hit && hit.rawValue !== lastScan.current) {
          lastScan.current = hit.rawValue;
          submit(hit.rawValue);
        }
        await new Promise((r) => setTimeout(r, 400));
      }
    })().catch(() => setScanning(false));

    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(code);
        }}
        className="flex gap-2"
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="GTH-XXXX-XXXX"
          aria-label="Ticket code"
          className="flex-1 rounded-xl border border-zinc-200 px-3 py-2.5 font-mono text-sm uppercase tracking-wider outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20"
        />
        <Button disabled={pending || !code.trim()}>Check in</Button>
      </form>

      {canScan && (
        <Button type="button" variant="secondary" className="w-full" onClick={() => setScanning((s) => !s)}>
          {scanning ? "Stop camera" : "Scan QR with camera"}
        </Button>
      )}
      {scanning && <video ref={videoRef} className="aspect-video w-full rounded-xl bg-black object-cover" muted playsInline />}

      {result && (
        <div
          role="status"
          className={cn(
            "rounded-xl px-4 py-3 text-sm font-medium",
            result.ok ? (result.alreadyCheckedIn ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800") : "bg-rose-50 text-rose-800",
          )}
        >
          {result.ok
            ? result.alreadyCheckedIn
              ? `${result.name} was already checked in`
              : `✓ ${result.name} checked in`
            : result.reason}
        </div>
      )}
    </div>
  );
}
