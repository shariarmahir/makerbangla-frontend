"use client";

import { useEffect, useState } from "react";
import { letterheadDocument, orderDocument, quoteDocument, renderDocument } from "@/lib/admin/pdf";
import { getOrderDocument, sendOrderDocument } from "@/lib/admin/actions/orders";
import type { DashOrder, DocumentKind, DocumentPaper, Quote } from "@/lib/admin/types";
import { Btn, input, Modal, Spinner, toast } from "./kit";

export type DocumentRequest =
  | { kind: Exclude<DocumentKind, "quotation">; order: DashOrder; payment?: number }
  | { kind: "quotation"; quote: Quote }
  | { kind: "letterhead" };

const documentNames = { invoice: "Invoice", receipt: "Payment receipt", challan: "Delivery challan", quotation: "Quotation", letterhead: "MakerBangla letterhead" };
const paperNames: Record<DocumentPaper, string> = { a4: "A4 letterhead", letter: "Letter ? original layout", thermal: "80 mm ? original receipt" };

async function loadDocument(document: DocumentRequest, paper: DocumentPaper) {
  if (document.kind === "letterhead") return letterheadDocument();
  const id = document.kind === "quotation" ? document.quote.id : document.order.id;
  const result = await getOrderDocument({ id, kind: document.kind, paper, payment: "payment" in document ? document.payment : undefined });
  if (!result.ok) throw new Error(result.error);
  if (result.data) {
    const bytes = Uint8Array.from(atob(result.data.content), (character) => character.charCodeAt(0));
    return { filename: result.data.filename, bytes: bytes.buffer, title: documentNames[document.kind] };
  }
  const data = document.kind === "quotation" ? quoteDocument(document.quote) : orderDocument(document.order, document.kind, document.payment);
  if (!data) throw new Error("There is no payment for this receipt.");
  return renderDocument(data, paper);
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Could not prepare the PDF. Please try again.";
}

function pdfUrl(bytes: ArrayBuffer) {
  return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
}

async function downloadDocument(document: DocumentRequest, paper: DocumentPaper = "a4") {
  try {
    const file = await loadDocument(document, paper);
    const url = pdfUrl(file.bytes);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = file.filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  } catch (error) {
    toast(errorMessage(error), false);
  }
}

export function OrderDocumentPreview({ document, onClose }: { document: DocumentRequest | null; onClose: () => void }) {
  return (
    <Modal open={document !== null} onOpenChange={(open) => !open && onClose()} title={document ? documentNames[document.kind] : "Document preview"} wide>
      {document && <DocumentViewer document={document} />}
    </Modal>
  );
}

function DocumentViewer({ document }: { document: DocumentRequest }) {
  const [paper, setPaper] = useState<DocumentPaper>(document.kind === "receipt" ? "thermal" : "a4");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ paper: DocumentPaper; attempt: number; url: string; filename: string } | { paper: DocumentPaper; attempt: number; error: string }>();
  const current = result?.paper === paper && result.attempt === attempt ? result : undefined;
  const file = current && "url" in current ? current : undefined;
  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    loadDocument(document, paper).then((file) => {
      if (cancelled) return;
      url = pdfUrl(file.bytes);
      setResult({ paper, attempt, url, filename: file.filename });
    }).catch((error: unknown) => {
      if (!cancelled) setResult({ paper, attempt, error: errorMessage(error) });
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [document, paper, attempt]);

  const link = "inline-flex min-h-9 items-center justify-center rounded-lg px-3 text-sm font-semibold";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {document.kind !== "letterhead" ? (
          <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            Paper format
            <select value={paper} onChange={(event) => setPaper(event.target.value as DocumentPaper)} className={input + " w-auto"}>
              {(Object.entries(paperNames) as [DocumentPaper, string][]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        ) : <span className="text-sm font-semibold text-subtle">A4 ? Print-ready PDF</span>}
        {file && (
          <div className="flex flex-wrap gap-2">
            <a className={link + " ring-1 ring-line hover:bg-soft"} href={file.url} target="_blank" rel="noopener noreferrer">Open to print</a>
            <a className={link + " bg-tile-navy text-white hover:bg-tile-midnight"} href={file.url} download={file.filename}>Download PDF</a>
          </div>
        )}
      </div>
      {file ? (
        <iframe src={file.url + "#view=FitH"} title={documentNames[document.kind] + " preview"} className="h-[min(58dvh,560px)] w-full rounded-xl border border-line bg-soft" />
      ) : current && "error" in current ? (
        <div className="space-y-3 rounded-xl border border-line p-5" role="alert">
          <p className="text-sm text-ink">{current.error}</p>
          <Btn size="sm" onClick={() => setAttempt((value) => value + 1)}>Try again</Btn>
        </div>
      ) : <div className="flex min-h-32 items-center justify-center gap-2 rounded-xl bg-soft text-sm font-semibold text-subtle" role="status"><Spinner /> Preparing preview</div>}
    </div>
  );
}

export async function emailDocument(kind: "invoice" | "quotation", id: string) {
  const result = await sendOrderDocument({ kind, id });
  if (result.ok) toast(result.data.alreadySent ? "This version was already emailed." : "Email sent with PDF attached.");
  return result;
}

const core = (o: DashOrder) => o.id.replace(/^MB-/, "");
export const invoiceNo = (o: DashOrder) => `INV-${core(o)}`;
export const receiptNo = (o: DashOrder, i: number) => `RCT-${core(o)}-${i + 1}`;
export const challanNo = (o: DashOrder) => `DC-${core(o)}`;

export const paidOf = (o: DashOrder) => o.payments.reduce((n, p) => n + p.amount, 0);
export const dueOf = (o: DashOrder) => (o.status === "cancelled" ? 0 : Math.max(0, o.total - paidOf(o)));
export const addressOf = (o: DashOrder) => [o.delivery.address, o.delivery.area, o.delivery.city].filter(Boolean).join(", ");

export type PayState = "paid" | "partial" | "unpaid" | "void";
export const payState = (o: DashOrder): PayState => (o.status === "cancelled" ? "void" : paidOf(o) >= o.total ? "paid" : paidOf(o) > 0 ? "partial" : "unpaid");

export const invoicePdf = (order: DashOrder, paper?: DocumentPaper) => downloadDocument({ kind: "invoice", order }, paper);
export const receiptPdf = (order: DashOrder, payment?: number, paper: DocumentPaper = "thermal") => downloadDocument({ kind: "receipt", order, payment }, paper);
export const challanPdf = (order: DashOrder, paper?: DocumentPaper) => downloadDocument({ kind: "challan", order }, paper);
export const quotationPdf = (quote: Quote, paper?: DocumentPaper) => downloadDocument({ kind: "quotation", quote }, paper);
