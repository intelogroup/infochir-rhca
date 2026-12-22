import { describe, expect, test } from "bun:test";
import {
  buildDownloadHopUrl,
  parseDownloadHopPath,
  shapeDownloadHit,
  isDeclaredBotUa,
} from "./download-hop";

const ID = "46f01f25-0000-4000-8000-000000000000";
const STORAGE =
  "https://llxzstqejdrplmxdjxlu.supabase.co/storage/v1/object/public";

describe("buildDownloadHopUrl", () => {
  test("rewrites a storage PDF URL into the hop URL", () => {
    expect(
      buildDownloadHopUrl(`${STORAGE}/rhca-pdfs/RHCA_vol_07.pdf`, ID),
    ).toBe(`/dl/${ID}/rhca-pdfs/RHCA_vol_07.pdf`);
  });

  test("keeps nested storage paths", () => {
    expect(
      buildDownloadHopUrl(`${STORAGE}/indexmedicuspdf/2025/Gassant.pdf`, ID),
    ).toBe(`/dl/${ID}/indexmedicuspdf/2025/Gassant.pdf`);
  });

  test("leaves non-storage URLs unchanged", () => {
    const url = "https://example.com/some/file.pdf";
    expect(buildDownloadHopUrl(url, ID)).toBe(url);
  });

  test("leaves unknown buckets unchanged", () => {
    const url = `${STORAGE}/avatars/pic.pdf`;
    expect(buildDownloadHopUrl(url, ID)).toBe(url);
  });

  test("leaves the URL unchanged without a uuid document id", () => {
    const url = `${STORAGE}/igm-pdfs/IGM_vol_05.pdf`;
    expect(buildDownloadHopUrl(url, "not-a-uuid")).toBe(url);
    expect(buildDownloadHopUrl(url, null)).toBe(url);
    expect(buildDownloadHopUrl(url, undefined)).toBe(url);
  });

  test("returns an empty string for a missing URL", () => {
    expect(buildDownloadHopUrl(null, ID)).toBe("");
    expect(buildDownloadHopUrl(undefined, ID)).toBe("");
  });
});

describe("parseDownloadHopPath", () => {
  test("parses a well-formed hop path", () => {
    const parts = parseDownloadHopPath(`/dl/${ID}/igm-pdfs/IGM_vol_05.pdf`);
    expect(parts).not.toBeNull();
    expect(parts?.documentId).toBe(ID);
    expect(parts?.documentType).toBe("igm");
    expect(parts?.storagePath).toBe("igm-pdfs/IGM_vol_05.pdf");
    expect(parts?.fileName).toBe("IGM_vol_05.pdf");
  });

  test("maps every known bucket to its document type", () => {
    expect(parseDownloadHopPath(`/dl/${ID}/rhca-pdfs/x.pdf`)?.documentType).toBe("rhca");
    expect(parseDownloadHopPath(`/dl/${ID}/indexmedicuspdf/x.pdf`)?.documentType).toBe("article");
    expect(parseDownloadHopPath(`/dl/${ID}/atlas-pdfs/x.pdf`)?.documentType).toBe("article");
  });

  test("decodes the display file name but keeps the storage path encoded", () => {
    const parts = parseDownloadHopPath(`/dl/${ID}/rhca-pdfs/Rapport%20annuel.pdf`);
    expect(parts?.fileName).toBe("Rapport annuel.pdf");
    expect(parts?.storagePath).toBe("rhca-pdfs/Rapport%20annuel.pdf");
  });

  test("rejects malformed paths", () => {
    expect(parseDownloadHopPath("/dl/")).toBeNull();
    expect(parseDownloadHopPath(`/dl/not-a-uuid/rhca-pdfs/x.pdf`)).toBeNull();
    expect(parseDownloadHopPath(`/dl/${ID}/avatars/x.pdf`)).toBeNull();
    expect(parseDownloadHopPath(`/dl/${ID}/rhca-pdfs`)).toBeNull();
    expect(parseDownloadHopPath("/rhca/x.pdf")).toBeNull();
    expect(parseDownloadHopPath("")).toBeNull();
  });
});

describe("shapeDownloadHit", () => {
  test("shapes a browser hit into the download_events payload", () => {
    const hit = shapeDownloadHit({
      url: `https://info-chir.org/dl/${ID}/atlas-pdfs/ADC_ch_13.pdf`,
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      referer: "https://info-chir.org/adc",
    });
    expect(hit).toEqual({
      document_id: ID,
      document_type: "article",
      file_name: "ADC_ch_13.pdf",
      user_agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      referrer: "https://info-chir.org/adc",
    });
  });

  test("drops declared-bot hits", () => {
    expect(
      shapeDownloadHit({
        url: `https://info-chir.org/dl/${ID}/rhca-pdfs/x.pdf`,
        userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1)",
      }),
    ).toBeNull();
    expect(
      shapeDownloadHit({
        url: `https://info-chir.org/dl/${ID}/rhca-pdfs/x.pdf`,
        userAgent: "WhatsApp/2.23",
      }),
    ).toBeNull();
  });

  test("drops malformed hop URLs", () => {
    expect(
      shapeDownloadHit({ url: "https://info-chir.org/adc", userAgent: "Mozilla/5.0" }),
    ).toBeNull();
  });

  test("nulls empty user agent and referer instead of failing", () => {
    const hit = shapeDownloadHit({
      url: `https://info-chir.org/dl/${ID}/igm-pdfs/x.pdf`,
      userAgent: "",
      referer: null,
    });
    expect(hit?.user_agent).toBeNull();
    expect(hit?.referrer).toBeNull();
  });
});

describe("isDeclaredBotUa", () => {
  test("matches crawlers and unfurlers, not browsers", () => {
    expect(isDeclaredBotUa("GPTBot/1.2")).toBe(true);
    expect(isDeclaredBotUa("facebookexternalhit/1.1")).toBe(true);
    expect(isDeclaredBotUa("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1")).toBe(false);
    expect(isDeclaredBotUa(null)).toBe(false);
    expect(isDeclaredBotUa("")).toBe(false);
  });
});
