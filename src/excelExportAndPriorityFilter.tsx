import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SortDirection, SortState } from "./tableSort";

export type PriorityLevel = "high" | "medium" | "low";
export type PriorityFilterValue = "all" | PriorityLevel;

export interface PriorityInfo {
  level: PriorityLevel;
  label: string;
  probability?: number;
  reason?: string;
}

export function getPriorityLabel(level: PriorityLevel): string {
  if (level === "high") return "اولویت بالا";
  if (level === "medium") return "اولویت متوسط";
  return "اولویت پایین";
}

export function getPriorityRank(level: PriorityLevel): number {
  if (level === "high") return 3;
  if (level === "medium") return 2;
  return 1;
}

// ============================================================================
// 1. Pure-TypeScript OpenXML (.xlsx) Styled Spreadsheet Generator (Vazirmatn)
// ============================================================================

export type ExcelCellValue = string | number | boolean | null | undefined;

export interface StyledExcelExportOptions {
  /** Output file name (will automatically ensure .xlsx / .pdf extension) */
  filename: string;
  /** Sheet tab title in Excel */
  sheetName: string;
  /** Main banner title in Row 1 */
  title: string;
  /** Subtitle / metadata in Row 2 (e.g. date range, record count) */
  subtitle?: string;
  /** Column headers in Row 3 */
  headers: string[];
  /** 2D array of row values corresponding to headers */
  rows: ExcelCellValue[][];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toPersianDigitsLocal(value: string | number): string {
  return String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] || d);
}

export function getStoredBrandingForExports(): { name: string; subtitle: string; logo: string } {
  try {
    const raw =
      window.localStorage.getItem("omide_company_branding") ||
      window.localStorage.getItem("omid_company_branding_v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: String(parsed?.name || "سامانه هوشمند کارشناس رسمی روابط کار و کارگری دادگستری"),
        subtitle: String(
          parsed?.subtitle || "کارشناسی رسمی روابط کار، تأمین اجتماعی، حق اشعه و حوادث ناشی از کار"
        ),
        logo: String(parsed?.logo || ""),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    name: "سامانه هوشمند کارشناس رسمی روابط کار و کارگری دادگستری",
    subtitle: "کارشناسی رسمی روابط کار، تأمین اجتماعی، حق اشعه و حوادث ناشی از کار",
    logo: "",
  };
}

/** Convert 0-based column index to Excel column letter (0 -> A, 25 -> Z, 26 -> AA). */
function toExcelColName(colIdx: number): string {
  let n = colIdx + 1;
  let name = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

/** Compute CRC-32 for standard ZIP archive entries. */
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Build a standard uncompressed (STORE) ZIP archive Uint8Array from file path -> UTF-8 content entries. */
function buildZipArchive(files: Array<{ path: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const entries = files.map((f) => {
    const pathBytes = encoder.encode(f.path);
    const dataBytes = encoder.encode(f.content);
    const crc = crc32(dataBytes);
    return { pathBytes, dataBytes, crc };
  });

  let localTotalSize = 0;
  let centralTotalSize = 0;
  for (const e of entries) {
    localTotalSize += 30 + e.pathBytes.length + e.dataBytes.length;
    centralTotalSize += 46 + e.pathBytes.length;
  }
  const totalSize = localTotalSize + centralTotalSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  let localOffset = 0;
  const offsets: number[] = [];

  for (const e of entries) {
    offsets.push(localOffset);
    view.setUint32(localOffset, 0x04034b50, true);
    view.setUint16(localOffset + 4, 20, true);
    view.setUint16(localOffset + 6, 0x0800, true);
    view.setUint16(localOffset + 8, 0, true);
    view.setUint16(localOffset + 10, 0, true);
    view.setUint16(localOffset + 12, 0x21, true);
    view.setUint32(localOffset + 14, e.crc, true);
    view.setUint32(localOffset + 18, e.dataBytes.length, true);
    view.setUint32(localOffset + 22, e.dataBytes.length, true);
    view.setUint16(localOffset + 26, e.pathBytes.length, true);
    view.setUint16(localOffset + 28, 0, true);
    out.set(e.pathBytes, localOffset + 30);
    out.set(e.dataBytes, localOffset + 30 + e.pathBytes.length);
    localOffset += 30 + e.pathBytes.length + e.dataBytes.length;
  }

  const centralStart = localOffset;
  let centralOffset = centralStart;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    view.setUint32(centralOffset, 0x02014b50, true);
    view.setUint16(centralOffset + 4, 20, true);
    view.setUint16(centralOffset + 6, 20, true);
    view.setUint16(centralOffset + 8, 0x0800, true);
    view.setUint16(centralOffset + 10, 0, true);
    view.setUint16(centralOffset + 12, 0, true);
    view.setUint16(centralOffset + 14, 0x21, true);
    view.setUint32(centralOffset + 16, e.crc, true);
    view.setUint32(centralOffset + 20, e.dataBytes.length, true);
    view.setUint32(centralOffset + 24, e.dataBytes.length, true);
    view.setUint16(centralOffset + 28, e.pathBytes.length, true);
    view.setUint16(centralOffset + 30, 0, true);
    view.setUint16(centralOffset + 32, 0, true);
    view.setUint16(centralOffset + 34, 0, true);
    view.setUint16(centralOffset + 36, 0, true);
    view.setUint32(centralOffset + 38, 0, true);
    view.setUint32(centralOffset + 42, offsets[i], true);
    out.set(e.pathBytes, centralOffset + 46);
    centralOffset += 46 + e.pathBytes.length;
  }

  view.setUint32(centralOffset, 0x06054b50, true);
  view.setUint16(centralOffset + 4, 0, true);
  view.setUint16(centralOffset + 6, 0, true);
  view.setUint16(centralOffset + 8, entries.length, true);
  view.setUint16(centralOffset + 10, entries.length, true);
  view.setUint32(centralOffset + 12, centralOffset - centralStart, true);
  view.setUint32(centralOffset + 16, centralStart, true);
  view.setUint16(centralOffset + 20, 0, true);

  return out;
}

/** Generate and download a richly styled, right-to-left OpenXML (.xlsx) Excel file with Vazirmatn font and company header. */
export function exportStyledExcelXlsx(options: StyledExcelExportOptions): void {
  const { filename, sheetName, title, subtitle, headers, rows } = options;
  const branding = getStoredBrandingForExports();
  const colCount = Math.max(1, headers.length);
  const lastColLetter = toExcelColName(colCount - 1);
  const totalSheetRows = rows.length + 3; // Row 1: Company + Title, Row 2: Subtitle, Row 3: Headers, Row 4+: Data

  const nowStr = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const fullBannerTitle = toPersianDigitsLocal(`${branding.name}  —  ${title}`);
  const effectiveSubtitle = toPersianDigitsLocal(
    (subtitle ? `${subtitle}  |  ` : "") +
      `تعداد رکورد: ${rows.length.toLocaleString("fa-IR")}  |  زمان استخراج: ${nowStr}`
  );

  // Calculate optimal column widths based on header & cell content lengths
  const colWidths = headers.map((h, cIdx) => {
    let maxLen = String(h || "").length + 4;
    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const val = rows[rIdx]?.[cIdx];
      const str = val === null || val === undefined ? "" : String(val);
      if (str.length > maxLen) maxLen = str.length;
    }
    return Math.min(48, Math.max(15, Math.ceil(maxLen * 1.25) + 4));
  });

  const colsXml =
    "<cols>" +
    colWidths
      .map(
        (w, idx) =>
          `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`
      )
      .join("") +
    "</cols>";

  const xmlRows: string[] = [];

  // Row 1: Merged Company & Title Banner (Style 1)
  const row1Cells = headers
    .map((_, cIdx) => {
      const ref = `${toExcelColName(cIdx)}1`;
      if (cIdx === 0) {
        return `<c r="${ref}" t="inlineStr" s="1"><is><t>${escapeXml(fullBannerTitle)}</t></is></c>`;
      }
      return `<c r="${ref}" s="1"/>`;
    })
    .join("");
  xmlRows.push(`<row r="1" ht="34" customHeight="1">${row1Cells}</row>`);

  // Row 2: Merged Subtitle & Metadata Bar (Style 2)
  const row2Cells = headers
    .map((_, cIdx) => {
      const ref = `${toExcelColName(cIdx)}2`;
      if (cIdx === 0) {
        return `<c r="${ref}" t="inlineStr" s="2"><is><t>${escapeXml(effectiveSubtitle)}</t></is></c>`;
      }
      return `<c r="${ref}" s="2"/>`;
    })
    .join("");
  xmlRows.push(`<row r="2" ht="25" customHeight="1">${row2Cells}</row>`);

  // Row 3: Table Headers (Style 3)
  const row3Cells = headers
    .map((h, cIdx) => {
      const ref = `${toExcelColName(cIdx)}3`;
      return `<c r="${ref}" t="inlineStr" s="3"><is><t>${escapeXml(toPersianDigitsLocal(String(h || "")))}</t></is></c>`;
    })
    .join("");
  xmlRows.push(`<row r="3" ht="29" customHeight="1">${row3Cells}</row>`);

  // Rows 4+: Data Rows with Zebra Striping, Borders, Numeric Formatting & Semantic Priority Coloring
  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const excelRowNum = rIdx + 4;
    const isOdd = rIdx % 2 === 1;
    const rowData = rows[rIdx] || [];
    const cellsXml: string[] = [];

    for (let cIdx = 0; cIdx < colCount; cIdx++) {
      const ref = `${toExcelColName(cIdx)}${excelRowNum}`;
      const rawVal = rowData[cIdx];

      if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
        const numStyle = isOdd ? 7 : 6;
        const faFormatted = rawVal >= 1000 && rawVal <= 1500
          ? toPersianDigitsLocal(String(rawVal))
          : toPersianDigitsLocal(rawVal.toLocaleString("fa-IR"));
        cellsXml.push(`<c r="${ref}" t="inlineStr" s="${numStyle}"><is><t>${escapeXml(faFormatted)}</t></is></c>`);
        continue;
      }

      const strVal =
        rawVal === null || rawVal === undefined || rawVal === ""
          ? "—"
          : toPersianDigitsLocal(String(rawVal));

      // Detect semantic priority cells for color-coded formatting
      let cellStyle = isOdd ? 5 : 4;
      if (strVal.includes("اولویت بالا")) {
        cellStyle = 8;
      } else if (strVal.includes("اولویت متوسط")) {
        cellStyle = 9;
      } else if (strVal.includes("اولویت پایین")) {
        cellStyle = 10;
      }

      cellsXml.push(
        `<c r="${ref}" t="inlineStr" s="${cellStyle}"><is><t>${escapeXml(strVal)}</t></is></c>`
      );
    }

    xmlRows.push(
      `<row r="${excelRowNum}" ht="24" customHeight="1">${cellsXml.join("")}</row>`
    );
  }

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews>
    <sheetView rightToLeft="1" tabSelected="1" workbookViewId="0">
      <pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="23"/>
  ${colsXml}
  <sheetData>
    ${xmlRows.join("\n    ")}
  </sheetData>
  <autoFilter ref="A3:${lastColLetter}${Math.max(3, totalSheetRows)}"/>
  <mergeCells count="2">
    <mergeCell ref="A1:${lastColLetter}1"/>
    <mergeCell ref="A2:${lastColLetter}2"/>
  </mergeCells>
  <pageSetup orientation="landscape" paperSize="9"/>
</worksheet>`;

  // Use Vazirmatn font (with Arabic/Persian charset=178) across all Excel cell styles
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="7">
    <font><sz val="10.5"/><color rgb="FF0F172A"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
    <font><b/><sz val="13.5"/><color rgb="FFFFFFFF"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
    <font><b/><sz val="10"/><color rgb="FF334155"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
    <font><b/><sz val="10.5"/><color rgb="FFB91C1C"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
    <font><b/><sz val="10.5"/><color rgb="FFB45309"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
    <font><b/><sz val="10.5"/><color rgb="FF15803D"/><name val="Vazirmatn"/><family val="2"/><charset val="178"/></font>
  </fonts>
  <fills count="10">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E293B"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FF3B82F6"/></left>
      <right style="thin"><color rgb="FF3B82F6"/></right>
      <top style="thin"><color rgb="FF1E3A8A"/></top>
      <bottom style="medium"><color rgb="FF1E3A8A"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="11">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" readingOrder="2"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" readingOrder="2"/>
    </xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1" readingOrder="2"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="center" wrapText="1" readingOrder="2"/>
    </xf>
    <xf numFmtId="3" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="3" fontId="0" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="4" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" readingOrder="2"/>
    </xf>
    <xf numFmtId="0" fontId="5" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" readingOrder="2"/>
    </xf>
    <xf numFmtId="0" fontId="6" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" readingOrder="2"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

  const safeSheetName = escapeXml(
    (sheetName || "گزارش سامانه امید").replace(/[\\/?*[\]:]/g, " ").slice(0, 31)
  );

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${safeSheetName}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const zipBytes = buildZipArchive([
    { path: "[Content_Types].xml", content: contentTypesXml },
    { path: "_rels/.rels", content: rootRelsXml },
    { path: "xl/workbook.xml", content: workbookXml },
    { path: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
    { path: "xl/styles.xml", content: stylesXml },
    { path: "xl/worksheets/sheet1.xml", content: sheetXml },
  ]);

  const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const cleanName = filename.replace(/\.(csv|xlsx|pdf)$/i, "") + ".xlsx";
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = cleanName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ============================================================================
// 1B. Styled PDF Export & Official Direct Print (Vazirmatn Font + Company Logo)
// ============================================================================

const PDF_PREVIEW_EVENT = "omid-open-styled-pdf-preview";

function formatPdfCellText(val: ExcelCellValue): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "number" && Number.isFinite(val)) {
    return val.toLocaleString("fa-IR");
  }
  return toPersianDigitsLocal(String(val));
}

function getPdfCellPriorityClass(strVal: string): "high" | "medium" | "low" | null {
  if (strVal.includes("اولویت بالا")) return "high";
  if (strVal.includes("اولویت متوسط")) return "medium";
  if (strVal.includes("اولویت پایین")) return "low";
  return null;
}

/** Default official company SVG emblem when custom logo image is not uploaded in settings */
const DEFAULT_COMPANY_EMBLEM_SVG = `<svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" rx="9" fill="#FFFFFF"/><path d="M20 7L31 13.2V26.8L20 33L9 26.8V13.2L20 7Z" stroke="#1E3A8A" stroke-width="2.4" fill="#EFF6FF"/><path d="M15 20.5L18.5 24L25.5 16.5" stroke="#1D4ED8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Build a standalone printable HTML document with embedded Vazirmatn font + Company Header/Logo and trigger direct Save-as-PDF / Print via iframe. */
export function triggerDirectPdfPrintIframe(
  options: StyledExcelExportOptions,
  orientation: "landscape" | "portrait" = "landscape"
): void {
  const { filename, title, subtitle, headers, rows } = options;
  const branding = getStoredBrandingForExports();
  const nowStr = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const cleanDocTitle = filename.replace(/\.(csv|xlsx|pdf)$/i, "");
  const fontUrl = `${window.location.origin}/fonts/Vazirmatn-Variable.woff2`;

  const thHtml = headers
    .map((h) => `<th>${escapeXml(toPersianDigitsLocal(String(h || "")))}</th>`)
    .join("");

  const rowsHtml = rows
    .map((row, rIdx) => {
      const cells = headers
        .map((_, cIdx) => {
          const rawVal = row?.[cIdx];
          const text = formatPdfCellText(rawVal);
          const prio = getPdfCellPriorityClass(text);
          const isNumeric = typeof rawVal === "number" && Number.isFinite(rawVal);
          if (prio) {
            return `<td class="prio-cell ${prio}"><span class="prio-pill ${prio}">${escapeXml(text)}</span></td>`;
          }
          return `<td class="${isNumeric ? "num-cell" : ""}">${escapeXml(text)}</td>`;
        })
        .join("");
      return `<tr class="${rIdx % 2 === 1 ? "odd" : "even"}"><td class="row-idx">${(rIdx + 1).toLocaleString("fa-IR")}</td>${cells}</tr>`;
    })
    .join("");

  const logoHtml = branding.logo
    ? `<img class="pdf-logo" src="${branding.logo}" alt="لوگوی شرکت" />`
    : `<div class="pdf-logo-svg">${DEFAULT_COMPANY_EMBLEM_SVG}</div>`;

  const htmlContent = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(cleanDocTitle)}</title>
  <style>
    @font-face {
      font-family: "Vazirmatn";
      src: url("${fontUrl}") format("woff2");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    @page {
      size: A4 ${orientation};
      margin: 10mm 10mm 12mm 10mm;
    }
    * {
      box-sizing: border-box;
      font-family: "Vazirmatn", "Vazir", Tahoma, sans-serif !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      direction: rtl;
      background: #ffffff;
      color: #0f172a;
      font-size: 11px;
      line-height: 1.55;
    }
    .pdf-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 16px;
      background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
      color: #ffffff;
      border-radius: 10px 10px 0 0;
      border: 1px solid #1e3a8a;
    }
    .pdf-brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .pdf-logo {
      width: 42px;
      height: 42px;
      border-radius: 9px;
      object-fit: contain;
      background: #ffffff;
      padding: 3px;
    }
    .pdf-logo-svg {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .pdf-brand-text h1 {
      margin: 0;
      font-size: 14.5px;
      font-weight: 800;
      color: #ffffff;
    }
    .pdf-brand-text p {
      margin: 2px 0 0;
      font-size: 10.5px;
      color: #cbd5e1;
    }
    .pdf-title-box {
      text-align: center;
      flex: 1;
    }
    .pdf-title-box h2 {
      margin: 0;
      font-size: 15.5px;
      font-weight: 800;
      color: #ffffff;
    }
    .pdf-meta-box {
      text-align: left;
      font-size: 10.5px;
      color: #e2e8f0;
      line-height: 1.7;
    }
    .pdf-subtitle-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 16px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-top: none;
      color: #334155;
      font-size: 11px;
      font-weight: 600;
      margin-bottom: 10px;
      border-radius: 0 0 8px 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
      font-size: 10.5px;
    }
    thead {
      display: table-header-group;
    }
    tr {
      page-break-inside: avoid;
    }
    th {
      background: #1e3a8a !important;
      color: #ffffff !important;
      font-weight: 800;
      padding: 8px 7px;
      border: 1px solid #1e40af;
      text-align: center;
      white-space: nowrap;
    }
    td {
      padding: 6.5px 7px;
      border: 1px solid #cbd5e1;
      color: #0f172a;
      vertical-align: middle;
      text-align: right;
    }
    td.row-idx, td.num-cell, td.prio-cell {
      text-align: center;
      font-weight: 600;
    }
    tr.even td {
      background: #ffffff;
    }
    tr.odd td {
      background: #f8fafc;
    }
    .prio-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 10px;
      white-space: nowrap;
    }
    .prio-pill.high {
      background: #fee2e2 !important;
      color: #b91c1c !important;
      border: 1px solid #fca5a5;
    }
    .prio-pill.medium {
      background: #fef3c7 !important;
      color: #b45309 !important;
      border: 1px solid #fcd34d;
    }
    .prio-pill.low {
      background: #dcfce7 !important;
      color: #15803d !important;
      border: 1px solid #86efac;
    }
    .pdf-footer {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="pdf-header">
    <div class="pdf-brand">
      ${logoHtml}
      <div class="pdf-brand-text">
        <h1>${escapeXml(branding.name)}</h1>
        <p>${escapeXml(branding.subtitle)}</p>
      </div>
    </div>
    <div class="pdf-title-box">
      <h2>${escapeXml(toPersianDigitsLocal(title))}</h2>
    </div>
    <div class="pdf-meta-box">
      <div>تاریخ استخراج: <b>${escapeXml(nowStr)}</b></div>
      <div>تعداد رکورد: <b>${rows.length.toLocaleString("fa-IR")}</b></div>
    </div>
  </div>
  <div class="pdf-subtitle-bar">
    <span>${escapeXml(toPersianDigitsLocal(subtitle || "گزارش رسمی جدول‌بندی‌شده سامانه"))}</span>
    <span>فونت رسمی: وزیرمتن (Vazirmatn)</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:38px">ردیف</th>
        ${thHtml}
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || `<tr><td colspan="${headers.length + 1}" style="text-align:center;padding:18px;">داده‌ای برای نمایش وجود ندارد.</td></tr>`}
    </tbody>
  </table>
  <div class="pdf-footer">
    <span>استخراج‌شده از ${escapeXml(branding.name)} — گزارش رسمی دارای سربرگ شرکت</span>
    <span>زمان چاپ: ${escapeXml(nowStr)}</span>
  </div>
</body>
</html>`;

  const existingFrame = document.getElementById("omid-pdf-print-iframe");
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "omid-pdf-print-iframe";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(htmlContent);
  doc.close();

  const prevTitle = document.title;
  document.title = cleanDocTitle;

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        document.title = prevTitle;
      }, 1500);
    }
  }, 350);
}

/** Open the interactive Styled PDF Print & Save Preview Modal (with Vazirmatn font & company logo). */
export function exportStyledPdfReport(options: StyledExcelExportOptions): void {
  window.dispatchEvent(
    new CustomEvent<StyledExcelExportOptions>(PDF_PREVIEW_EVENT, {
      detail: options,
    })
  );
}

/** Trigger direct official table print with company logo, header, and Vazirmatn font. */
export function printStyledTableReport(options: StyledExcelExportOptions): void {
  triggerDirectPdfPrintIframe(options, "landscape");
}

// ============================================================================
// 1C. Compact Icon-Only Export & Print Action Buttons (Excel + PDF + Print)
// ============================================================================

export function CompactExportActionButtons({
  disabled = false,
  onExportExcel,
  onExportPdf,
  onPrint,
}: {
  disabled?: boolean;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onPrint: () => void;
  excelTooltip?: string;
  pdfTooltip?: string;
  printTooltip?: string;
}) {
  return (
    <div
      className="omid-compact-export-group"
      role="group"
      aria-label="ابزارهای خروجی اکسل، PDF و چاپ"
    >
      {/* Excel (XLSX) Compact Icon Button */}
      <button
        type="button"
        className="omid-compact-export-btn excel"
        disabled={disabled}
        onClick={onExportExcel}
        aria-label="خروجی اکسل"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 2v6h6M9.5 12.5l5 5m0-5-5 5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* PDF Compact Icon Button */}
      <button
        type="button"
        className="omid-compact-export-btn pdf"
        disabled={disabled}
        onClick={onExportPdf}
        aria-label="خروجی PDF"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 2v6h6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="12"
            y="17.2"
            textAnchor="middle"
            fill="currentColor"
            fontSize="6.4"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            PDF
          </text>
        </svg>
      </button>

      {/* Direct Printer Compact Icon Button */}
      <button
        type="button"
        className="omid-compact-export-btn print"
        disabled={disabled}
        onClick={onPrint}
        aria-label="چاپ"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="6"
            y="14"
            width="12"
            height="7"
            rx="1"
            stroke="currentColor"
            strokeWidth="1.85"
          />
          <circle cx="17.5" cy="11.5" r="1" fill="currentColor" />
        </svg>
      </button>
    </div>
  );
}

/** Global listener modal component that renders the Styled PDF Print & Save Preview whenever exportStyledPdfReport is called. */
export function StyledPdfPreviewHost() {
  const [report, setReport] = useState<StyledExcelExportOptions | null>(null);
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<StyledExcelExportOptions>;
      if (custom.detail) {
        setReport(custom.detail);
        setOrientation("landscape");
      }
    };
    window.addEventListener(PDF_PREVIEW_EVENT, handler);
    return () => window.removeEventListener(PDF_PREVIEW_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!report) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReport(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [report]);

  if (!report) return null;

  const branding = getStoredBrandingForExports();
  const nowStr = new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  return (
    <div
      className="modal-backdrop omid-pdf-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`پیش‌نمایش و ذخیره خروجی PDF — ${report.title}`}
      onClick={() => setReport(null)}
    >
      <div
        className="omid-pdf-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="omid-pdf-modal-toolbar">
          <div className="omid-pdf-modal-toolbar-right">
            <span className="omid-pdf-badge">PDF · فونت وزیرمتن</span>
            <strong>{report.title}</strong>
            <small>({report.rows.length.toLocaleString("fa-IR")} رکورد)</small>
          </div>
          <div className="omid-pdf-modal-toolbar-actions">
            <div className="omid-pdf-orient-group" role="group" aria-label="جهت صفحه PDF">
              <button
                type="button"
                className={`omid-pdf-orient-btn${orientation === "landscape" ? " active" : ""}`}
                onClick={() => setOrientation("landscape")}
              >
                افقی (A4 Landscape)
              </button>
              <button
                type="button"
                className={`omid-pdf-orient-btn${orientation === "portrait" ? " active" : ""}`}
                onClick={() => setOrientation("portrait")}
              >
                عمودی (A4 Portrait)
              </button>
            </div>
            <CompactExportActionButtons
              onExportExcel={() => exportStyledExcelXlsx(report)}
              onExportPdf={() => triggerDirectPdfPrintIframe(report, orientation)}
              onPrint={() => triggerDirectPdfPrintIframe(report, orientation)}
              excelTooltip="دانلود همین گزارش با فرمت اکسل (XLSX) و فونت وزیر"
              pdfTooltip="ذخیره مستقیم فایل PDF با سربرگ شرکت و فونت وزیر"
              printTooltip="ارسال مستقیم به چاپگر با سربرگ و لوگوی شرکت"
            />
            <button
              type="button"
              className="btn primary"
              onClick={() => triggerDirectPdfPrintIframe(report, orientation)}
            >
              ذخیره PDF / چاپ رسمی
            </button>
            <button
              type="button"
              className="btn close-modal-button btn-sm"
              onClick={() => setReport(null)}
            >
              ✕ بستن
            </button>
          </div>
        </div>

        <div className="omid-pdf-preview-scroll">
          <div className={`omid-pdf-sheet ${orientation}`}>
            <header className="omid-pdf-sheet-header">
              <div className="omid-pdf-sheet-brand">
                {branding.logo ? (
                  <img src={branding.logo} alt="لوگوی شرکت" className="omid-pdf-sheet-logo" />
                ) : (
                  <span className="omid-pdf-sheet-logo-fallback">امید</span>
                )}
                <div>
                  <h3>{branding.name}</h3>
                  <p>{branding.subtitle}</p>
                </div>
              </div>
              <div className="omid-pdf-sheet-title">
                <h2>{toPersianDigitsLocal(report.title)}</h2>
              </div>
              <div className="omid-pdf-sheet-meta">
                <div>تاریخ استخراج: <b>{nowStr}</b></div>
                <div>تعداد رکورد: <b>{report.rows.length.toLocaleString("fa-IR")}</b></div>
              </div>
            </header>

            <div className="omid-pdf-sheet-subtitle">
              <span>{toPersianDigitsLocal(report.subtitle || "گزارش رسمی جدول‌بندی‌شده سامانه")}</span>
              <span>فونت خروجی: وزیرمتن (Vazirmatn)</span>
            </div>

            <div className="omid-pdf-table-wrap">
              <table className="omid-pdf-table">
                <thead>
                  <tr>
                    <th style={{ width: 42 }}>ردیف</th>
                    {report.headers.map((h, idx) => (
                      <th key={idx}>{toPersianDigitsLocal(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx % 2 === 1 ? "odd" : "even"}>
                      <td className="center-cell">{(rIdx + 1).toLocaleString("fa-IR")}</td>
                      {report.headers.map((_, cIdx) => {
                        const rawVal = row?.[cIdx];
                        const text = formatPdfCellText(rawVal);
                        const prio = getPdfCellPriorityClass(text);
                        const isNumeric = typeof rawVal === "number" && Number.isFinite(rawVal);
                        return (
                          <td
                            key={cIdx}
                            className={prio || isNumeric ? "center-cell" : ""}
                          >
                            {prio ? (
                              <span className={`omid-pdf-prio-pill ${prio}`}>{text}</span>
                            ) : (
                              text
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {report.rows.length === 0 && (
                    <tr>
                      <td colSpan={report.headers.length + 1} className="center-cell" style={{ padding: 20 }}>
                        رکوردی برای نمایش در گزارش وجود ندارد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="omid-pdf-sheet-footer">
              <span>استخراج‌شده از {branding.name} — جهت ذخیره مستقیم در پنجره چاپ گزینه «Save as PDF» را انتخاب کنید</span>
              <span>زمان تولید گزارش: {nowStr}</span>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. Column Header with 3-State Sort + Quick Priority Filter Popover Dropdown
// ============================================================================

export interface PriorityCounts {
  all: number;
  high: number;
  medium: number;
  low: number;
}

export interface PrioritySortableFilterThProps<K extends string> {
  label?: string;
  sortKey: K;
  initialDirection?: SortDirection;
  sortState: SortState<K>;
  onToggleSort: (key: K, initialDirection: SortDirection) => void;
  defaultDirectionIndicator?: SortDirection;
  filterValue: PriorityFilterValue;
  onFilterChange: (next: PriorityFilterValue) => void;
  counts?: PriorityCounts;
  className?: string;
  style?: CSSProperties;
}

export function PrioritySortableFilterTh<K extends string>({
  label = "اولویت رسیدگی",
  sortKey,
  initialDirection = "desc",
  sortState,
  onToggleSort,
  defaultDirectionIndicator,
  filterValue,
  onFilterChange,
  counts,
  className,
  style,
}: PrioritySortableFilterThProps<K>) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLTableCellElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const isActiveSort = sortState?.key === sortKey;
  const activeDir: SortDirection | null = isActiveSort ? sortState!.direction : null;
  const isDefaultHint = !sortState && Boolean(defaultDirectionIndicator);
  const visualDir: SortDirection | null =
    activeDir || (isDefaultHint ? defaultDirectionIndicator! : null);

  const ariaSort: "ascending" | "descending" | "none" =
    activeDir === "asc" ? "ascending" : activeDir === "desc" ? "descending" : "none";

  const isFiltered = filterValue !== "all";

  const options: Array<{
    key: PriorityFilterValue;
    label: string;
    dotColor?: string;
    count?: number;
  }> = [
    { key: "all", label: "همه اولویت‌ها", count: counts?.all },
    { key: "high", label: "اولویت بالا", dotColor: "#DC2626", count: counts?.high },
    { key: "medium", label: "اولویت متوسط", dotColor: "#D97706", count: counts?.medium },
    { key: "low", label: "اولویت پایین", dotColor: "#16A34A", count: counts?.low },
  ];

  return (
    <th
      ref={wrapRef}
      className={`omid-sort-th omid-priority-filter-th${isActiveSort ? " is-sorted" : ""}${
        isDefaultHint ? " is-default-sorted" : ""
      }${isFiltered ? " is-filtered" : ""}${className ? ` ${className}` : ""}`}
      style={{ position: "relative", ...style }}
      aria-sort={ariaSort}
    >
      <div className="omid-th-split-wrap">
        <button
          type="button"
          className={`omid-sort-th-btn${isActiveSort ? " active" : ""}${
            isDefaultHint ? " default-active" : ""
          }`}
          onClick={() => onToggleSort(sortKey, initialDirection)}
          title={`مرتب‌سازی بر اساس ${label}`}
        >
          <span className="omid-sort-th-label">{label}</span>
          <span className="omid-sort-icon" aria-hidden="true">
            <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
              <path
                d="M6 1.5L9.5 5.5H2.5L6 1.5Z"
                className={`omid-sort-arrow-up${visualDir === "asc" ? " on" : ""}`}
              />
              <path
                d="M6 12.5L2.5 8.5H9.5L6 12.5Z"
                className={`omid-sort-arrow-down${visualDir === "desc" ? " on" : ""}`}
              />
            </svg>
          </span>
        </button>

        <button
          type="button"
          className={`omid-th-filter-trigger${isFiltered || open ? " active" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          aria-haspopup="menu"
          aria-expanded={open}
          title={
            isFiltered
              ? `فیلتر فعال: ${getPriorityLabel(filterValue as PriorityLevel)} (کلیک برای تغییر)`
              : "فیلتر سریع ستون اولویت رسیدگی"
          }
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={isFiltered ? "currentColor" : "none"}
              fillOpacity={isFiltered ? 0.22 : 0}
            />
          </svg>
          {isFiltered && <span className={`omid-th-filter-dot ${filterValue}`} />}
        </button>
      </div>

      {open && (
        <div
          className="omid-th-filter-popover"
          role="menu"
          aria-label="منوی فیلتر سریع اولویت رسیدگی"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="omid-th-filter-popover-head">
            <span>فیلتر سریع اولویت رسیدگی</span>
            {isFiltered && (
              <button
                type="button"
                className="omid-th-filter-reset"
                onClick={() => {
                  onFilterChange("all");
                  setOpen(false);
                }}
              >
                پاک‌سازی
              </button>
            )}
          </div>
          <div className="omid-th-filter-popover-list">
            {options.map((opt) => {
              const selected = filterValue === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  className={`omid-th-filter-item${selected ? " selected" : ""}`}
                  onClick={() => {
                    onFilterChange(opt.key);
                    setOpen(false);
                  }}
                >
                  <span className="omid-th-filter-item-main">
                    {opt.dotColor ? (
                      <i
                        className="omid-th-item-dot"
                        style={{ backgroundColor: opt.dotColor }}
                        aria-hidden="true"
                      />
                    ) : (
                      <i className="omid-th-item-dot all" aria-hidden="true" />
                    )}
                    <span>{opt.label}</span>
                  </span>
                  {typeof opt.count === "number" && (
                    <b className="omid-th-item-count">{opt.count.toLocaleString("fa-IR")}</b>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </th>
  );
}

// ============================================================================
// 3. Quick Priority Filter Bar Above Tables + Standardized Priority Badge Cell
// ============================================================================

export function PriorityQuickFilterBar({
  value,
  onChange,
  counts,
  title = "فیلتر سریع اولویت رسیدگی:",
}: {
  value: PriorityFilterValue;
  onChange: (next: PriorityFilterValue) => void;
  counts: PriorityCounts;
  title?: string;
}) {
  return (
    <div
      className="risk-filter-bar omid-priority-quick-bar"
      role="region"
      aria-label="نوار فیلتر سریع اولویت رسیدگی"
    >
      <div className="risk-filter-chips">
        <span className="risk-filter-title">{title}</span>
        <button
          type="button"
          className={"risk-chip all " + (value === "all" ? "active" : "")}
          onClick={() => onChange("all")}
        >
          <span>همه اولویت‌ها</span>
          <b>{counts.all.toLocaleString("fa-IR")}</b>
        </button>
        <button
          type="button"
          className={"risk-chip high " + (value === "high" ? "active" : "")}
          onClick={() => onChange(value === "high" ? "all" : "high")}
        >
          <i className="risk-dot high" aria-hidden="true" />
          <span>اولویت بالا</span>
          <b>{counts.high.toLocaleString("fa-IR")}</b>
        </button>
        <button
          type="button"
          className={"risk-chip medium " + (value === "medium" ? "active" : "")}
          onClick={() => onChange(value === "medium" ? "all" : "medium")}
        >
          <i className="risk-dot medium" aria-hidden="true" />
          <span>اولویت متوسط</span>
          <b>{counts.medium.toLocaleString("fa-IR")}</b>
        </button>
        <button
          type="button"
          className={"risk-chip low " + (value === "low" ? "active" : "")}
          onClick={() => onChange(value === "low" ? "all" : "low")}
        >
          <i className="risk-dot low" aria-hidden="true" />
          <span>اولویت پایین</span>
          <b>{counts.low.toLocaleString("fa-IR")}</b>
        </button>
      </div>
      {value !== "all" && (
        <button
          type="button"
          className="subtle-btn"
          style={{ fontSize: 12.5, fontWeight: 700 }}
          onClick={() => onChange("all")}
        >
          نمایش همه اولویت‌ها ✕
        </button>
      )}
    </div>
  );
}

export function PriorityBadgeCell({ info }: { info: PriorityInfo }) {
  return (
    <div className="risk-cell">
      <span className={"risk-level-badge " + info.level}>
        <i className={"risk-dot " + info.level} aria-hidden="true" />
        {info.label}
        {typeof info.probability === "number"
          ? ` · \u200E٪\u200E${info.probability.toLocaleString("fa-IR")}`
          : ""}
      </span>
      {info.reason && <small className="risk-reason-sub">{info.reason}</small>}
    </div>
  );
}
