"use client";

import { useMemo } from "react";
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
  const svgData = useMemo(() => {
    if (!value) {
      return { ok: false as const, error: "Missing QR target URL." };
    }

    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
      const moduleCount = qr.modules.size;
      const margin = 2;
      const totalSize = moduleCount + margin * 2;
      const segments: string[] = [];

      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount; col += 1) {
          if (qr.modules.get(row, col)) {
            segments.push(`M${col + margin},${row + margin}h1v1h-1z`);
          }
        }
      }

      return {
        ok: true as const,
        viewBox: `0 0 ${totalSize} ${totalSize}`,
        pathD: segments.join(""),
      };
    } catch {
      return { ok: false as const, error: "Unable to render QR code." };
    }
  }, [value]);

  if (!svgData.ok) {
    return (
      <div
        className={cn(
          "flex aspect-square w-full items-center justify-center rounded-2xl border border-[#F0C8C1] bg-[#FDF1EE] p-4 text-center text-xs font-medium text-[#A23B2A]",
          className,
        )}
        style={{ maxWidth: size }}
      >
        {svgData.error}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex w-full items-center justify-center rounded-3xl border border-border-warm bg-white p-3.5 shadow-card sm:p-4",
        className,
      )}
      style={{ maxWidth: size + 28 }}
    >
      <svg
        viewBox={svgData.viewBox}
        role="img"
        aria-label={label}
        shapeRendering="crispEdges"
        className="block aspect-square h-auto w-full rounded-lg bg-white"
        style={{ maxWidth: size }}
      >
        <rect width="100%" height="100%" fill="#FFFFFF" />
        <path d={svgData.pathD} fill="#1B1512" />
      </svg>
    </div>
  );
}
