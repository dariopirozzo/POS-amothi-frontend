"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      richColors
      closeButton
      position="top-right"
      toastOptions={{
        style: {
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          background: "#ffffff",
          color: "#0f172a",
        },
      }}
    />
  );
}
