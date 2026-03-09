"use client";

import { useMutation } from "@tanstack/react-query";

import {
  detectBarcodeWithVision,
  extractInvoiceWithVision,
} from "@/lib/api";
import { detectBarcodeOnDevice, extractInvoiceOnDevice } from "@/lib/vision/client-vision";

export function useDetectBarcodeWithVision() {
  return useMutation({
    mutationFn: async (file: File) => {
      try {
        const response = await detectBarcodeWithVision(file);

        if (response.barcode || response.barcodes?.length) {
          return response;
        }
      } catch {
        // Fallback to on-device detection.
      }

      return detectBarcodeOnDevice(file);
    },
  });
}

export function useExtractInvoiceWithVision() {
  return useMutation({
    mutationFn: async (file: File) => {
      try {
        const response = await extractInvoiceWithVision(file);

        if (response.rawText || response.items?.length || response.total) {
          return response;
        }
      } catch {
        // Fallback to on-device OCR.
      }

      return extractInvoiceOnDevice(file);
    },
  });
}
