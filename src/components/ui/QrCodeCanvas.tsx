"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

export function QrCodeCanvas({
  value,
  size = 240,
  label = "Order tracking QR code",
  className,
}: QrCodeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) {
      return;
    }

    let cancelled = false;

    QRCode.toCanvas(
      canvas,
      value,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: "M",
        color: {
          dark: "#1B1613",
          light: "#FFFFFF",
        },
      },
      (err) => {
        if (cancelled) return;
        if (err) {
          setRenderError("Unable to render QR code.");
        } else {
          setRenderError(null);
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (renderError) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl border border-[#F0C8C1] bg-[#FDF1EE] p-4 text-center text-xs font-medium text-[#A23B2A]",
          className,
        )}
        style={{ width: size, height: size }}
      >
        {renderError}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-3xl border border-border-warm bg-white p-4 shadow-card",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        aria-label={label}
        role="img"
        className="block rounded-lg"
        style={{ width: size, height: size }}
      />
    </div>
  );
}
