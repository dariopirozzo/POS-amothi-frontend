import {
  ApiError,
  getApiBaseUrl,
} from "@/lib/api/client";
import {
  type BarcodeDetectionResponse,
  type InvoiceOcrResponse,
} from "@/lib/api/types";

async function uploadImage<T>(path: string, file: File): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });

  if (!response.ok) {
    let errorBody: unknown;

    try {
      errorBody = await response.json();
    } catch {
      errorBody = await response.text();
    }

    throw new ApiError(
      `Vision API request failed (${response.status}) for ${path}`,
      response.status,
      errorBody,
    );
  }

  return response.json() as Promise<T>;
}

export function detectBarcodeWithVision(file: File) {
  return uploadImage<BarcodeDetectionResponse>("/integrations/vision/barcode", file);
}

export function extractInvoiceWithVision(file: File) {
  return uploadImage<InvoiceOcrResponse>("/integrations/vision/invoice", file);
}
