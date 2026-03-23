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
          borderRadius: "20px",
          border: "1px solid #c6d7ce",
          background: "rgba(255,255,255,0.92)",
          color: "#1c2727",
          boxShadow: "0 18px 40px -28px rgba(28,39,39,0.42)",
          backdropFilter: "blur(14px)",
        },
      }}
    />
  );
}
