import type { Source } from "../types.ts";

const read = "2026-12-31";
export const sources: Record<string, Source> = {
  checklist: {
    id: "checklist", title: "NSPIRE HCV/PBV Inspection Checklist", publisher: "HUD form, copy published by the Pennsylvania Department of Community and Economic Development",
    url: "https://dced.pa.gov/download/7-11-nspire-hcv-pbv-inspection-checklist/", date: "2024-09-24", read,
    note: "HUD updates this form. HUD's own site is where the newest copy lives.",
  },
  lifelist: {
    id: "lifelist", title: "Table 65, life-threatening conditions (91 FR 19193)", publisher: "HUD, in the Federal Register",
    url: "https://www.govinfo.gov/content/pkg/FR-2026-04-14/pdf/2026-07176.pdf", date: "2026-04-14", read,
  },
  notice: {
    id: "notice", title: "Notice PIH 2026-18, voucher inspection procedures", publisher: "HUD, copy published by the Glassboro Housing Authority",
    url: "https://www.glassborohousing.org/assets/PIH-2026-18.pdf", date: "2026-07-15", read,
  },
  startdate: {
    id: "startdate", title: "Extension of the compliance date to February 1, 2027 (90 FR 46911)", publisher: "HUD, in the Federal Register",
    url: "https://www.govinfo.gov/content/pkg/FR-2025-09-30/html/2025-19070.htm", date: "2025-09-30", read,
  },
  standards: {
    id: "standards", title: "NSPIRE inspection standards notice (88 FR 40832)", publisher: "HUD, in the Federal Register",
    url: "https://www.govinfo.gov/content/pkg/FR-2023-06-22/html/2023-13293.htm", date: "2023-06-22", read,
  },
  condition: {
    id: "condition", title: "24 CFR 5.703, what every home must have", publisher: "Code of Federal Regulations",
    url: "https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol1/xml/CFR-2025-title24-vol1-sec5-703.xml", date: "2025-04-01", read,
  },
  remedies: {
    id: "remedies", title: "24 CFR 982.404, repairs and stopped payments", publisher: "Code of Federal Regulations",
    url: "https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol4/xml/CFR-2025-title24-vol4-sec982-404.xml", date: "2025-04-01", read,
  },
  leadyear: {
    id: "leadyear", title: "24 CFR 35.110, lead paint rules and homes built before 1978", publisher: "Code of Federal Regulations",
    url: "https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol1/xml/CFR-2025-title24-vol1-sec35-110.xml", date: "2025-04-01", read: "2027-01-01",
  },
  leadlaw: {
    id: "leadlaw", title: "42 U.S.C. 4851b(27), homes without a bedroom", publisher: "United States Code",
    url: "https://www.govinfo.gov/content/pkg/USCODE-2024-title42/html/USCODE-2024-title42-chap63A-sec4851b.htm", date: "2025-01-06", read: "2027-01-01",
  },
  leadchild: {
    id: "leadchild", title: "24 CFR 35.1200, tenant vouchers and children under 6", publisher: "Code of Federal Regulations",
    url: "https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol1/xml/CFR-2025-title24-vol1-sec35-1200.xml", date: "2025-04-01", read: "2027-01-01",
  },
  leadproject: {
    id: "leadproject", title: "24 CFR 35.700, project-based assistance", publisher: "Code of Federal Regulations",
    url: "https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol1/xml/CFR-2025-title24-vol1-sec35-700.xml", date: "2025-04-01", read: "2027-01-01",
  },
  leadsize: {
    id: "leadsize", title: "24 CFR 35.1350(d), small areas of paint", publisher: "Code of Federal Regulations",
    url: "https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol1/xml/CFR-2025-title24-vol1-sec35-1350.xml", date: "2025-04-01", read,
  },
  sandiego: {
    id: "sandiego", title: "Most common items that fail NSPIRE-V inspections", publisher: "San Diego Housing Commission",
    url: "https://sdhc.org/wp-content/uploads/2026/08/NSPIRE-V-Most-Common-Fail-Items.pdf", date: "2026-08-01", read,
    note: "One housing authority's advice to its landlords. Yours may differ.",
  },
  sandiegodate: {
    id: "sandiegodate", title: "Landlord inspections, with the date of its move to NSPIRE", publisher: "San Diego Housing Commission",
    url: "https://sdhc.org/doing-business-with-us/landlords/inspections/", date: "2026-11-03", read: "2027-01-01",
  },
  sanbernardino: {
    id: "sanbernardino", title: "NSPIRE HCV/PBV Inspection Checklist, local version", publisher: "Housing Authority of the County of San Bernardino",
    url: "https://hacsb.com/wp-content/uploads/2026/08/NSPIRE-Inspection-Checklist.pdf", date: "2026-08-12", read,
  },
  workbook: {
    id: "workbook", title: "NSPIRE for Housing Choice Voucher, Day 1, a workbook for inspectors", publisher: "Nan McKay & Associates",
    url: "https://nanmckay.com/hubfs/Workbooks/7-26%20NSPIRE%20for%20HCV%20PPTs%20Day%201%20Handout.pdf", date: "2026-07-01", read: "2027-01-01",
    note: "It prints HUD's detailed wording for items from Address to GFCI. We couldn't open HUD's own copy.",
  },
  sonoma: {
    id: "sonoma", title: "Administrative plan, chapter 8", publisher: "Sonoma County Housing Authority",
    url: "https://sonomacounty.gov/Main%20County%20Site/Development%20Services/CDC/Divisions/Sonoma%20County%20Housing%20Authority/CH08-NSPIRE.pdf", date: "2024-10-01", read,
  },
  rhodeisland: {
    id: "rhodeisland", title: "NSPIRE inspections for landlords", publisher: "RIHousing",
    url: "https://www.rihousing.com/wp-content/uploads/2026/05/HCVP-NSPIRE-Inspections-for-Landlords.pdf", date: "2026-05-01", read,
  },
};

/** The sources in one line. A publisher is named once when the next source has the same one. */
export function credit(ids: string[]): string {
  return ids.map((id, i) => { const s = sources[id]!, next = ids[i + 1]; return next && sources[next]!.publisher === s.publisher ? s.title : `${s.title}, ${s.publisher}`; }).join("; ");
}
