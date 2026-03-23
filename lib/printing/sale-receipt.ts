"use client";

import { jsPDF } from "jspdf";

import type { SaleDetail, SaleSummary } from "@/lib/api";
import { buildArcaQrDataUrl } from "@/lib/printing/arca-qr";

const PAYMENT_LABELS = {
  cash: "EFECTIVO",
  transfer: "TRANSFERENCIA",
  credit_card: "TARJETA DE CREDITO",
  debit_card: "TARJETA DE DEBITO",
  mixed: "PAGO MIXTO",
} as const;

type AnySale = SaleSummary | SaleDetail;

type TicketItem = {
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  barcode?: string | null;
};

type TicketPayload = {
  saleId: string;
  businessName: string;
  businessAddress: string;
  businessCuil: string | null;
  taxRate: number;
  ticketNumber: number | null;
  createdAt: string;
  invoiceType: "consumer_final" | "fiscal_ticket";
  paymentMethod: AnySale["paymentMethod"];
  paymentBreakdown: AnySale["paymentBreakdown"];
  total: number;
  billingStatus: AnySale["billingStatus"];
  billingError: string | null;
  fiscalInvoice: AnySale["fiscalInvoice"];
  items: TicketItem[];
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function roundAmount(value: number, decimals = 2) {
  return Number(value.toFixed(decimals));
}

function formatTicketAmount(value: number) {
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundAmount(value));
}

function formatTicketDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function formatTicketTime(value: string) {
  return new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

function formatTicketNumber(value: number | null) {
  if (!value || !Number.isFinite(value)) {
    return "S/N";
  }

  return String(Math.trunc(value)).padStart(8, "0");
}

function formatPointOfSale(payload: TicketPayload) {
  const pointOfSale = payload.fiscalInvoice?.pointOfSale ?? 1;
  return String(pointOfSale).padStart(5, "0");
}

function formatTicketCode(payload: TicketPayload) {
  const code = payload.fiscalInvoice?.voucherType ?? (payload.invoiceType === "fiscal_ticket" ? 11 : 0);
  return String(code).padStart(3, "0");
}

function formatTaxRateLabel(taxRate: number) {
  const normalized = roundAmount(taxRate, 2);
  return Number.isInteger(normalized) ? String(normalized) : String(normalized).replace(/\.?0+$/, "");
}

function calculateVatAmount(total: number, taxRate: number) {
  if (!Number.isFinite(taxRate) || taxRate <= 0) {
    return 0;
  }

  const netAmount = total / (1 + taxRate / 100);
  return roundAmount(total - netAmount);
}

function invoiceLabel(invoiceType: TicketPayload["invoiceType"]) {
  return invoiceType === "fiscal_ticket" ? "TICKET FISCAL" : "CONSUMIDOR FINAL";
}

function extractTicketPayload(sale: AnySale): TicketPayload {
  const payload = (sale.ticketPayload ?? {}) as Partial<TicketPayload>;
  const detailItems = "items" in sale ? sale.items : [];
  const itemsFromPayload = Array.isArray(payload.items) ? payload.items : [];

  return {
    saleId: payload.saleId ?? sale.id,
    businessName: payload.businessName ?? "AMOTHI",
    businessAddress: payload.businessAddress ?? "",
    businessCuil: payload.businessCuil ?? null,
    taxRate: typeof payload.taxRate === "number" ? payload.taxRate : 21,
    ticketNumber:
      typeof payload.ticketNumber === "number"
        ? payload.ticketNumber
        : sale.ticketNumber ??
          (payload.fiscalInvoice?.voucherNumber ?? sale.fiscalInvoice?.voucherNumber ?? null),
    createdAt: payload.createdAt ?? sale.createdAt,
    invoiceType: payload.invoiceType ?? sale.invoiceType,
    paymentMethod: payload.paymentMethod ?? sale.paymentMethod,
    paymentBreakdown: payload.paymentBreakdown ?? sale.paymentBreakdown,
    total: payload.total ?? sale.total,
    billingStatus: payload.billingStatus ?? sale.billingStatus,
    billingError: payload.billingError ?? sale.billingError,
    fiscalInvoice: payload.fiscalInvoice ?? sale.fiscalInvoice,
    items:
      itemsFromPayload.length > 0
        ? itemsFromPayload
        : detailItems.map((item) => ({
            description: item.name,
            quantity: item.quantity,
            unitPrice: item.price,
            lineTotal: item.total,
            barcode: item.barcode ?? null,
          })),
  };
}

export async function buildSaleReceiptHtml(sale: AnySale) {
  const payload = extractTicketPayload(sale);
  const qrDataUrl = await buildArcaQrDataUrl({
    businessCuil: payload.businessCuil,
    createdAt: payload.createdAt,
    fiscalInvoice: payload.fiscalInvoice,
  });
  const vatAmount = calculateVatAmount(payload.total, payload.taxRate);
  const showConsumerLabel =
    payload.invoiceType === "consumer_final" ||
    payload.fiscalInvoice?.documentType === 99 ||
    payload.fiscalInvoice?.documentNumber === 0;

  const paymentRows = payload.paymentBreakdown
    .map(
      (entry) => `
        <div class="row">
          <span class="label">${escapeHtml(PAYMENT_LABELS[entry.method])}</span>
          <span class="value">${escapeHtml(formatTicketAmount(entry.amount))}</span>
        </div>`,
    )
    .join("");

  const itemRows = payload.items
    .map(
      (item) => `
        <div class="item">
          <div class="row">
            <span class="label strong">${escapeHtml(item.description.toUpperCase())}</span>
            <span class="value strong">${escapeHtml(formatTicketAmount(item.lineTotal))}</span>
          </div>
          <div class="subline">${escapeHtml(`${item.quantity} X ${formatTicketAmount(item.unitPrice)}`)}</div>
          ${item.barcode ? `<div class="subline">COD: ${escapeHtml(item.barcode)}</div>` : ""}
        </div>`,
    )
    .join("");

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Ticket ${escapeHtml(formatTicketNumber(payload.ticketNumber))}</title>
    <style>
      :root { color-scheme: light; }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: #fff;
        color: #111;
        font-family: "Courier New", Courier, monospace;
      }
      body { text-transform: uppercase; }
      .ticket {
        width: 80mm;
        margin: 0 auto;
        padding: 5mm 4mm 6mm;
        font-size: 11px;
        line-height: 1.2;
      }
      .store-name {
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 0.04em;
      }
      .line, .subline {
        margin: 1px 0;
      }
      .separator {
        border-top: 1px dashed #111;
        margin: 6px 0;
      }
      .row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
        margin: 1px 0;
      }
      .label {
        flex: 1 1 auto;
        min-width: 0;
        white-space: pre-wrap;
      }
      .value {
        flex: 0 0 auto;
        text-align: right;
        white-space: nowrap;
      }
      .strong {
        font-weight: 700;
      }
      .item {
        margin-bottom: 5px;
      }
      .section-title {
        margin: 0 0 4px;
        font-weight: 700;
      }
      .total-row {
        font-size: 18px;
        font-weight: 700;
        margin-top: 3px;
      }
      .center {
        text-align: center;
      }
      .footer-legend {
        margin-top: 6px;
        font-weight: 700;
      }
      .qr-block {
        margin-top: 6px;
        text-align: center;
      }
      .qr-block img {
        width: 126px;
        height: 126px;
        display: block;
        margin: 0 auto 6px;
      }
      .warning {
        font-weight: 700;
      }
      @page {
        size: 80mm auto;
        margin: 0;
      }
      @media print {
        html, body {
          width: 80mm;
        }
        .ticket {
          width: 80mm;
        }
      }
    </style>
  </head>
  <body>
    <main class="ticket">
      <div class="store-name">${escapeHtml(payload.businessName.toUpperCase())}</div>
      ${payload.businessAddress ? `<div class="line">${escapeHtml(payload.businessAddress.toUpperCase())}</div>` : ""}
      ${payload.businessCuil ? `<div class="line">CUIT NRO.: ${escapeHtml(payload.businessCuil)}</div>` : ""}
      ${showConsumerLabel ? '<div class="line">A CONSUMIDOR FINAL</div>' : ""}

      <div class="separator"></div>

      <div class="line">COD. ${escapeHtml(formatTicketCode(payload))} - ${escapeHtml(invoiceLabel(payload.invoiceType))}</div>
      <div class="line">P.V. NRO. ${escapeHtml(formatPointOfSale(payload))} - NRO. T. ${escapeHtml(formatTicketNumber(payload.ticketNumber))}</div>
      <div class="line">FECHA ${escapeHtml(formatTicketDate(payload.createdAt))}    HORA ${escapeHtml(formatTicketTime(payload.createdAt))}</div>

      <div class="separator"></div>

      ${itemRows}

      <div class="separator"></div>

      <div class="row">
        <span class="label strong">SUBTOTAL</span>
        <span class="value strong">${escapeHtml(formatTicketAmount(payload.total))}</span>
      </div>

      <div class="separator"></div>

      <div class="section-title">RECIBIMOS</div>
      ${paymentRows}

      <div class="separator"></div>

      <div class="row total-row">
        <span class="label">TOTAL</span>
        <span class="value">${escapeHtml(formatTicketAmount(payload.total))}</span>
      </div>

      <div class="separator"></div>

      ${
        payload.billingStatus === "pending"
          ? `
            <div class="warning">PENDIENTE DE FACTURACION</div>
            <div class="subline">${escapeHtml((payload.billingError ?? "FALLO LA CONEXION CON ARCA").toUpperCase())}</div>
            <div class="separator"></div>
          `
          : ""
      }

      <div class="center footer-legend">REGIMEN DE TRANSPARENCIA FISCAL AL</div>
      <div class="center footer-legend">CONSUMIDOR (LEY 27.743)</div>
      <div class="center">IVA ${escapeHtml(formatTaxRateLabel(payload.taxRate))}%: ${escapeHtml(formatTicketAmount(vatAmount))}</div>

      ${
        qrDataUrl
          ? `
            <div class="qr-block">
              <img src="${qrDataUrl}" alt="QR ARCA" />
            </div>
          `
          : ""
      }

      ${
        payload.fiscalInvoice
          ? `
            <div class="center strong">CAE ${escapeHtml(payload.fiscalInvoice.cae)}</div>
            <div class="center">VTO. CAE ${escapeHtml(payload.fiscalInvoice.caeDueDate)}</div>
          `
          : ""
      }
    </main>
  </body>
</html>`;
}

async function downloadExistingFiscalPdf(payload: TicketPayload) {
  const pdfUrl = payload.fiscalInvoice?.pdfUrl;

  if (!pdfUrl) {
    return false;
  }

  try {
    const response = await fetch(pdfUrl);

    if (!response.ok) {
      throw new Error("No se pudo descargar el PDF fiscal.");
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `ticket-${formatTicketNumber(payload.ticketNumber)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);

    return true;
  } catch {
    window.open(pdfUrl, "_blank", "noopener,noreferrer");
    return true;
  }
}

export async function downloadSaleReceiptPdf(sale: AnySale) {
  const payload = extractTicketPayload(sale);

  if (await downloadExistingFiscalPdf(payload)) {
    return;
  }

  const qrDataUrl = await buildArcaQrDataUrl({
    businessCuil: payload.businessCuil,
    createdAt: payload.createdAt,
    fiscalInvoice: payload.fiscalInvoice,
  });

  const estimatedHeight = Math.max(
    180,
    110 +
      payload.items.length * 11 +
      payload.paymentBreakdown.length * 7 +
      (payload.billingStatus === "pending" ? 18 : 0) +
      (qrDataUrl ? 45 : 0) +
      (payload.fiscalInvoice ? 16 : 0),
  );

  const doc = new jsPDF({ unit: "mm", format: [80, estimatedHeight] });
  let y = 7;

  const leftLine = (text: string, size = 9, bold = false) => {
    doc.setFont("courier", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text, 70);
    doc.text(lines, 5, y);
    y += lines.length * (size >= 11 ? 5 : 4.2);
  };

  const centerLine = (text: string, size = 9, bold = false) => {
    doc.setFont("courier", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text, 66);
    lines.forEach((line: string) => {
      doc.text(line, 40, y, { align: "center" });
      y += size >= 11 ? 5 : 4.2;
    });
  };

  const twoCol = (left: string, right: string, size = 9, bold = false) => {
    doc.setFont("courier", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const leftLines = doc.splitTextToSize(left, 50);
    leftLines.forEach((line: string, index: number) => {
      doc.text(line, 5, y);
      if (index === 0) {
        doc.text(right, 75, y, { align: "right" });
      }
      y += size >= 11 ? 5 : 4.2;
    });
  };

  const separator = () => {
    doc.line(5, y, 75, y);
    y += 4;
  };

  const vatAmount = calculateVatAmount(payload.total, payload.taxRate);
  const showConsumerLabel =
    payload.invoiceType === "consumer_final" ||
    payload.fiscalInvoice?.documentType === 99 ||
    payload.fiscalInvoice?.documentNumber === 0;

  leftLine(payload.businessName.toUpperCase(), 14, true);
  if (payload.businessAddress) {
    leftLine(payload.businessAddress.toUpperCase(), 9);
  }
  if (payload.businessCuil) {
    leftLine(`CUIT NRO.: ${payload.businessCuil}`, 9);
  }
  if (showConsumerLabel) {
    leftLine("A CONSUMIDOR FINAL", 9);
  }

  separator();

  leftLine(`COD. ${formatTicketCode(payload)} - ${invoiceLabel(payload.invoiceType)}`, 9);
  leftLine(`P.V. NRO. ${formatPointOfSale(payload)} - NRO. T. ${formatTicketNumber(payload.ticketNumber)}`, 9);
  leftLine(`FECHA ${formatTicketDate(payload.createdAt)}    HORA ${formatTicketTime(payload.createdAt)}`, 9);

  separator();

  payload.items.forEach((item) => {
    twoCol(item.description.toUpperCase(), formatTicketAmount(item.lineTotal), 9, true);
    leftLine(`${item.quantity} X ${formatTicketAmount(item.unitPrice)}`, 8);
    if (item.barcode) {
      leftLine(`COD: ${item.barcode}`, 8);
    }
    y += 1;
  });

  separator();
  twoCol("SUBTOTAL", formatTicketAmount(payload.total), 9, true);

  separator();
  leftLine("RECIBIMOS", 9, true);
  payload.paymentBreakdown.forEach((entry) => {
    twoCol(PAYMENT_LABELS[entry.method], formatTicketAmount(entry.amount), 9);
  });

  separator();
  twoCol("TOTAL", formatTicketAmount(payload.total), 14, true);

  separator();

  if (payload.billingStatus === "pending") {
    leftLine("PENDIENTE DE FACTURACION", 9, true);
    leftLine((payload.billingError ?? "FALLO LA CONEXION CON ARCA").toUpperCase(), 8);
    separator();
  }

  centerLine("REGIMEN DE TRANSPARENCIA FISCAL AL", 9, true);
  centerLine("CONSUMIDOR (LEY 27.743)", 9, true);
  centerLine(`IVA ${formatTaxRateLabel(payload.taxRate)}%: ${formatTicketAmount(vatAmount)}`, 9);

  if (qrDataUrl) {
    y += 2;
    doc.addImage(qrDataUrl, "PNG", 25, y, 30, 30);
    y += 34;
  }

  if (payload.fiscalInvoice) {
    centerLine(`CAE ${payload.fiscalInvoice.cae}`, 8, true);
    centerLine(`VTO. CAE ${payload.fiscalInvoice.caeDueDate}`, 8);
  }

  doc.save(`ticket-${formatTicketNumber(payload.ticketNumber)}.pdf`);
}

export async function tryPrintSaleReceipt(sale: AnySale) {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=420,height=720");

  if (!popup) {
    return false;
  }

  const html = await buildSaleReceiptHtml(sale);

  popup.document.open();
  popup.document.write(html);
  popup.document.close();

  window.setTimeout(() => {
    popup.focus();
    popup.print();
  }, 250);

  return true;
}

export async function deliverSaleReceipt(sale: AnySale) {
  const printed = await tryPrintSaleReceipt(sale);

  if (!printed) {
    await downloadSaleReceiptPdf(sale);
    return { mode: "pdf" as const };
  }

  return { mode: "print" as const };
}
