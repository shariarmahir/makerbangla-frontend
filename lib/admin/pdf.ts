import { site } from "@/lib/site";
import type { DashOrder, DocumentKind, DocumentPaper, Quote } from "./types";

/** Client-side PDFs for the dashboard (jsPDF loads on click). Brand colours: navy #1A49AF, yellow #FFD850. */

const latin1 = (s: string) => s.replace(/[–—]/g, "-").replace(/×/g, "x").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/·/g, "-").replace(/→/g, "->").replace(/[^\x20-\xff]/g, "");
const NAVY: [number, number, number] = [26, 73, 175];
const YELLOW: [number, number, number] = [255, 216, 80];
const INK: [number, number, number] = [14, 31, 77];
const SUBTLE: [number, number, number] = [74, 86, 121];

async function start(title: string, ref: string, date: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, M = 16;
  doc.setFillColor(...NAVY).rect(0, 0, W, 32, "F");
  doc.setFillColor(...YELLOW).rect(0, 32, W, 1.6, "F");
  doc.setFont("helvetica", "bold").setFontSize(19).setTextColor(...YELLOW).text(site.name, M, 15);
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(255, 255, 255);
  doc.text(latin1(`${site.address.street}, ${site.address.city}  |  ${site.phone}  |  ${site.email}`), M, 22);
  doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(255, 255, 255).text(title.toUpperCase(), W - M, 14, { align: "right" });
  // Number and date on their own lines so they never run into the address on the left.
  doc.setFont("helvetica", "bold").setFontSize(9.5).text(latin1(ref), W - M, 21, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(8.5).text(latin1(date), W - M, 27, { align: "right" });
  return { doc, W, M };
}

function footer(doc: import("jspdf").jsPDF, W: number) {
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...SUBTLE);
  doc.text(latin1(`${site.name} - ${site.tagline}  |  ${site.url.replace(/^https?:\/\//, "")}`), W / 2, 288, { align: "center" });
}

async function documentLogo() {
  const response = await fetch("/brand/document-logo.png");
  if (!response.ok) throw new Error("The MakerBangla logo could not be loaded.");
  return new Uint8Array(await response.arrayBuffer());
}

const names = { invoice: "Invoice", quotation: "Quotation", receipt: "Payment receipt", challan: "Delivery challan" };
const headings = { invoice: "Invoice #", quotation: "Quotation #", receipt: "Receipt #", challan: "Challan #" };
// The taka mark from the supplied receipt, for use with PDF core fonts.
const taka = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAABoAAAAyAQAAAABqzvY4AAAAgklEQVR42lWNuxHCMBBEn9YOnEEBfFQCJagUSrm+CCxTiSAjI8MBIxF4ZORkZz9v7viUEvUCRAClBPJvEDPobHXgAIKt5NWpOndUixjQjcPt8e8ouxIbpOw3R7NfYwB9m5d3hI0IsKWblyGgAV85A/UkE3GCfOqi3LNH2IC4XnAFph8ediEdm5I32QAAAABJRU5ErkJggg=="), (character) => character.charCodeAt(0));
const dateLabel = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Dhaka" });
const currency = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

type DocumentData = {
  kind: DocumentKind;
  number: string;
  date: string;
  customer: DashOrder["customer"];
  lines: { name: string; qty: number; price: number }[];
  note?: string;
  draft?: boolean;
  order?: DashOrder;
  payment?: DashOrder["payments"][number];
  paidBefore?: number;
};

export function orderDocument(order: DashOrder, kind: Exclude<DocumentKind, "quotation">, paymentIndex?: number): DocumentData | undefined {
  const number = order.id.replace(/^MB-/, "");
  const payment = paymentIndex === undefined ? undefined : order.payments[paymentIndex];
  if (kind === "receipt" && (!order.payments.length || (paymentIndex !== undefined && !payment))) return;
  const date = kind === "receipt" ? (payment ?? order.payments.at(-1))!.at
    : kind === "challan" ? order.history.find((event) => event.status === "packed" || event.status === "shipped")?.at ?? order.createdAt
    : order.createdAt;
  return {
    kind, date, order, customer: order.customer, lines: order.lines, note: order.note, payment,
    number: kind === "invoice" ? `INV-${number}` : kind === "challan" ? `DC-${number}` : `RCT-${number}${paymentIndex === undefined ? "" : `-${paymentIndex + 1}`}`,
    paidBefore: paymentIndex === undefined ? undefined : order.payments.slice(0, paymentIndex).reduce((sum, item) => sum + item.amount, 0),
  };
}

export const quoteDocument = (quote: { id: string; createdAt: string; customer: DashOrder["customer"]; lines: Quote["lines"]; note?: string; status: string }): DocumentData => ({
  kind: "quotation", number: quote.id, date: quote.createdAt, customer: quote.customer, lines: quote.lines, note: quote.note, draft: quote.status === "draft",
});

const clean = (value: string) => value.replace(/[\x00-\x1f\x7f]/g, " ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-");

/** A4 uses the branded letterhead. Letter and thermal retain the uploaded receipt layout. */
export async function renderDocument(d: DocumentData, paper: DocumentPaper = "a4") {
  const { jsPDF } = await import("jspdf");
  const logo = await documentLogo();
  const draw = (height?: number) => {
    const doc = new jsPDF({ unit: "pt", format: height ? [227, height] : paper === "a4" ? "a4" : "letter", compress: true });
    doc.setCreationDate(new Date(d.date));
    const wide = paper === "a4";
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const left = wide ? 44 : 3, right = wide ? pageWidth - 44 : 224, middle = (left + right) / 2;
    const maxY = height ? Infinity : pageHeight - (wide ? 70 : 24);
    const lineHeight = wide ? 14 : 10.5;
    const quantityX = wide ? right - 209 : 135;
    const priceX = wide ? right - 101 : 174;
    const totalX = right - (wide ? 14 : 3);
    const ink = "#182b47", navy = "#163766", muted = "#52617a", gold = "#e8ad26";
    let y = 0;
    const font = (bold = false, size = wide ? 10 : 9) => doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).setTextColor(wide ? ink : "#141414");
    const write = (value: string, x = left, align: "left" | "center" | "right" = "left") => doc.text(clean(value), x, y, { align });
    const wrap = (value: string, width: number) => doc.splitTextToSize(clean(value), width) as string[];
    const rule = (style: "dashed" | "dotted" | "solid" = "dashed") => {
      doc.setDrawColor(wide ? "#cbd6e2" : "#202020").setLineWidth(0.45).setLineDashPattern(wide || style === "solid" ? [] : style === "dashed" ? [1.8, 1.2] : [0.55, 1.05], 0);
      doc.line(left, y, right, y).setLineDashPattern([], 0);
    };
    const paragraph = (value: string, x = left, width = right - left, align: "left" | "center" = "left") => {
      for (const line of wrap(value, width)) { write(line, x, align); y += lineHeight; }
    };
    const row = (label: string, value: string, size = wide ? 10 : 9, bold = false) => {
      font(true, size); write(label);
      font(bold, size);
      for (const line of wrap(value, right - left - 103)) { write(line, right, "right"); y += lineHeight; }
      y += 2;
    };
    const addressRow = (label: string, value?: string) => {
      if (!value) return;
      font(true); write(label);
      const addressX = left + (wide ? 90 : 62);
      font(); paragraph(value, addressX, right - addressX);
    };
    const price = (value: number, x: number, availableWidth = 86) => {
      const number = currency.format(value);
      const originalSize = doc.getFontSize();
      const size = Math.min(originalSize, originalSize * availableWidth / (doc.getTextWidth(number) + originalSize * 0.42));
      const width = size * 0.33, height = width * 50 / 26;
      doc.setFontSize(size);
      write(number, x - width - 1, "right");
      doc.addImage(taka, "PNG", x - width, y - height + size * 0.02, width, height);
      doc.setFontSize(originalSize);
    };
    const amountRow = (label: string, value: number, size = wide ? 10 : 9, bold = false) => {
      const x = wide ? right - 210 : left;
      if (wide && label === "Total:") doc.setFillColor("#f3f6fa").roundedRect(x - 12, y - 12, 222, 21, 3, 3, "F");
      font(bold, size); write(label, x); price(value, totalX); y += wide ? 18 : 12;
    };
    const tableHead = () => {
      if (wide) doc.setFillColor(navy).rect(left, y - 12, right - left, 23, "F");
      font(true);
      if (wide) doc.setTextColor("#ffffff");
      write("Product", left + (wide ? 11 : 1.5));
      write("Qty", quantityX, "center");
      if (d.kind !== "challan") { write(wide ? "Unit price" : "Price", wide ? priceX : 157, wide ? "right" : "center"); write("Subtotal", wide ? totalX : right - 7, "right"); }
      if (wide) y += 27;
      else { y += 4.5; rule("solid"); y += 10; }
    };
    const nextPage = () => {
      doc.addPage();
      y = wide ? 53 : 27;
      font(true); write(`${names[d.kind]} ${d.number} (continued)`);
      y += wide ? 30 : 21;
    };

    if (wide) {
      doc.setFillColor(navy).rect(0, 0, pageWidth, 9, "F");
      doc.setFillColor(gold).rect(0, 9, 86, 3, "F");
      doc.addImage(logo, "PNG", left - 13, 22, 148, 83);
      y = 56;
      font(true, 27); doc.setTextColor(navy); write(names[d.kind], right, "right");
      y = 77;
      font(true, 11); doc.setTextColor(muted); write(d.number, right, "right");
      y = 113;
      font(false, 9); doc.setTextColor(muted); write("makerbangla.com  |  info.makerbangla@gmail.com  |  01711-991079");
      y = 126; rule("solid"); y += 23;
    } else {
      doc.addImage(logo, "PNG", 42.75, 3, 141, 79.5);
      y = 97;
      font(true, 12); write("MakerBangla", middle, "center"); y += 12;
      font(); paragraph("https://makerbangla.com/, info.makerbangla@gmail.com, BD-13, BD", middle, right - left, "center");
      y -= 2; rule(); y += 13;
    }
    row(`${headings[d.kind]}:`, d.number);
    row("Date:", dateLabel.format(new Date(d.date)));
    if (d.order && d.kind !== "challan") row("Payment:", d.payment?.method ?? d.order.payment);
    if (d.order && d.kind === "receipt") row("Order #:", d.order.id);
    if (d.order?.status === "cancelled") row("Status:", "Cancelled");
    if (d.draft || d.order?.status === "pending") row("Status:", "Draft / awaiting approval");
    y -= 5; rule("dotted"); y += wide ? 22 : 11;
    if (wide) {
      font(true, 9); doc.setTextColor(muted);
      write(d.kind === "quotation" ? "PREPARED FOR" : d.kind === "challan" ? "DELIVER TO" : "CUSTOMER");
      y += 16;
    }
    font(true); paragraph(d.customer.name);
    font();
    if (d.customer.phone) paragraph(d.customer.phone);
    if (d.customer.email) paragraph(d.customer.email);
    const delivery = d.order?.delivery;
    if (delivery) {
      y += 6;
      font(true); write(delivery.id === "pickup" ? "PICKUP" : "DELIVERY ADDRESS"); y += 11;
      if (delivery.id === "pickup") { font(); paragraph(delivery.label); }
      else {
        addressRow("Area:", delivery.area ?? delivery.city);
        addressRow("Street:", delivery.address);
        if (delivery.area && delivery.city && delivery.area !== delivery.city) addressRow("City:", delivery.city);
        addressRow("Country:", "Bangladesh");
      }
    }
    y -= 3; rule(); y += wide ? 21 : 10;
    if (d.note) { font(); paragraph(d.note); y += 2; rule(); y += wide ? 23 : 13; }
    else y += wide ? 7 : 3;
    tableHead();
    for (const line of d.lines) {
      font();
      const label = wide && "sku" in line && typeof line.sku === "string" && line.sku ? `${line.name}  (${line.sku})` : line.name;
      const columns = wrap(label, wide ? quantityX - left - 37 : 122);
      if (y + columns.length * lineHeight > maxY) { nextPage(); tableHead(); font(); }
      write(String(line.qty), quantityX, "center");
      if (d.kind !== "challan") { price(line.price, priceX, wide ? 75 : 32); price(line.qty * line.price, totalX, wide ? 78 : 44); }
      for (const name of columns) { write(name, left + (wide ? 11 : 1.5)); y += lineHeight; }
      y -= 4; rule("dotted"); y += 12;
    }
    if (y + (wide ? 197 : 142) > maxY) nextPage();
    else { y -= 5; rule(); y += 11; }
    if (d.kind === "challan") {
      row("Total items:", String(d.lines.reduce((sum, item) => sum + item.qty, 0)));
      y += 24; rule("solid"); y += 12; font(); write("Received by (signature and date)");
    } else {
      const subtotal = d.order?.subtotal ?? d.lines.reduce((sum, line) => sum + line.qty * line.price, 0);
      const total = d.order?.total ?? subtotal;
      const paid = d.order?.payments.reduce((sum, item) => sum + item.amount, 0) ?? 0;
      amountRow("Subtotal:", subtotal, 10, true);
      if (d.order?.discount) amountRow("Discount:", -d.order.discount);
      if (delivery?.fee) amountRow("Delivery:", delivery.fee);
      if (d.order) {
        const methods = [...new Set(d.order.payments.map((item) => item.method))];
        const method = d.payment?.method ?? (methods.length > 1 ? "Multiple methods" : methods[0]) ?? d.order.payment;
        font(false, 8); write(paid > 0 ? "Paid with" : "Payment method", wide ? right - 210 : left);
        const rows = wrap(method, wide ? 115 : 112);
        for (const line of rows) { write(line, totalX, "right"); y += lineHeight; }
        if (wide) y += 7;
        else { y -= 5; rule("solid"); y += 13; }
      }
      amountRow("Total:", total, 11, true);
      if (d.kind === "receipt") {
        const amount = d.payment?.amount ?? paid;
        if (d.payment && d.paidBefore) amountRow("Paid before:", d.paidBefore);
        amountRow(d.payment ? "This payment:" : "Amount received:", amount, 10, true);
        amountRow("Balance due:", Math.max(0, total - (d.paidBefore ?? 0) - amount));
      } else if (d.order && d.order.status !== "cancelled" && (wide || paid > 0)) {
        amountRow("Amount paid:", paid);
        amountRow("Balance due:", Math.max(0, total - paid));
      }
      y += 1; rule(); y += 13;
      font();
      paragraph(d.kind === "quotation"
        ? "Prices valid for 15 days from the date above."
        : "No Warranty or Guarantee | 7-Day Return Policy (Only for Unopened Products).", middle, right - left - 11, "center");
    }
    if (wide) {
      const totalPages = doc.getNumberOfPages();
      for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page);
        y = pageHeight - 47; rule("solid"); y += 16;
        font(false, 8); doc.setTextColor(muted);
        write("MakerBangla  |  Adabor 10, Mohammadpur, Dhaka, Bangladesh");
        write(`${page} / ${totalPages}`, right, "right");
      }
    }
    return { doc, height: y + 8 };
  };
  const layout = paper === "thermal" ? draw(200) : undefined;
  const { doc } = draw(layout?.height);
  return { filename: `${d.number}.pdf`, bytes: doc.output("arraybuffer"), title: names[d.kind] };
}

/** A blank A4 MakerBangla sheet for official letters. */
export async function letterheadDocument() {
  const { jsPDF } = await import("jspdf");
  const logo = await documentLogo();
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const width = doc.internal.pageSize.getWidth(), height = doc.internal.pageSize.getHeight();
  const left = 44, right = width - left;
  doc.setFillColor("#163766").rect(0, 0, width, 9, "F");
  doc.setFillColor("#e8ad26").rect(0, 9, 86, 3, "F");
  doc.addImage(logo, "PNG", left - 13, 22, 148, 83);
  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor("#163766").text("MakerBangla", right, 47, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor("#52617a");
  doc.text(["makerbangla.com", site.email, site.phone], right, 65, { align: "right", lineHeightFactor: 1.45 });
  doc.setDrawColor("#cbd6e2").setLineWidth(0.6).line(left, 113, right, 113);
  doc.line(left, height - 49, right, height - 49);
  doc.text(`${site.address.street}, ${site.address.city}, Bangladesh`, left, height - 31);
  return { filename: "makerbangla-letterhead.pdf", bytes: doc.output("arraybuffer"), title: "MakerBangla letterhead" };
}

export type ReportInput = {
  title: string;
  period: string;
  kpis: [string, string][];
  tables: { title: string; head: string[]; rows: (string | number)[][] }[];
};

/** Business summary report (weekly / monthly / yearly). */
export async function reportPdf(r: ReportInput) {
  const { doc, W, M } = await start("Business report", r.title, r.period);
  let y = 44;
  const colW = (W - 2 * M - 9) / 4;
  r.kpis.forEach(([k, v], i) => {
    const x = M + (i % 4) * (colW + 3), yy = y + Math.floor(i / 4) * 22;
    doc.setFillColor(...(i % 2 ? YELLOW : NAVY)).roundedRect(x, yy, colW, 18, 2.5, 2.5, "F");
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...(i % 2 ? INK : ([255, 255, 255] as [number, number, number]))).text(latin1(k), x + 3.5, yy + 6);
    doc.setFont("helvetica", "bold").setFontSize(11.5).text(latin1(v), x + 3.5, yy + 13.5);
  });
  y += Math.ceil(r.kpis.length / 4) * 22 + 8;
  for (const t of r.tables) {
    if (y > 240) {
      doc.addPage();
      y = 24;
    }
    doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...INK).text(latin1(t.title), M, y);
    y += 6;
    const cw = (W - 2 * M) / t.head.length;
    doc.setFillColor(242, 246, 252).rect(M, y - 4.5, W - 2 * M, 7, "F");
    doc.setFontSize(8).setTextColor(...SUBTLE);
    t.head.forEach((h, i) => doc.text(latin1(h.toUpperCase()), i ? M + cw * (i + 1) - 2 : M + 2, y, { align: i ? "right" : "left" }));
    y += 6;
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...INK);
    for (const row of t.rows) {
      row.forEach((c, i) => doc.text(latin1(String(c)).slice(0, 48), i ? M + cw * (i + 1) - 2 : M + 2, y, { align: i ? "right" : "left" }));
      y += 5.5;
      if (y > 275) {
        doc.addPage();
        y = 24;
      }
    }
    y += 6;
  }
  footer(doc, W);
  doc.save(`makerbangla-report-${r.title.toLowerCase().replace(/\s+/g, "-")}.pdf`);
}

/** Opens the user's email app with a pre-filled message (sending from the server needs the backend). */
export function mailto(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
