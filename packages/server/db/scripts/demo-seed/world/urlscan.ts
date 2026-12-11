import { jsonOk } from "./respond";
import type { WorldResponse } from "./types";

type Scan = {
  uuid: string;
  time: string;
  pageUrl: string;
  ip: string;
  server: string;
};

/** Public scans of a page domain, as urlscan.io lists them. */
const SCANS: Readonly<Record<string, Scan>> = {
  "ship-ashmere.example": {
    uuid: "0197c6d2-5a41-7c3e-9b08-3e5f1a2d4c76",
    time: "2026-11-29T14:22:08.311Z",
    pageUrl: "https://ship-ashmere.example/track",
    ip: "203.0.113.44",
    server: "nginx",
  },
  "brinecopper-pay.example": {
    uuid: "0197c8a0-91be-7d52-8e14-6a07c3b9d150",
    time: "2026-12-04T09:41:55.087Z",
    pageUrl: "https://brinecopper-pay.example/pay",
    ip: "203.0.113.90",
    server: "cloudflare",
  },
};

/** urlscan.io search: `GET /api/v1/search/?q=page.domain:<host>&size=`. */
export function urlscanRoute(url: URL): WorldResponse | undefined {
  if (
    url.hostname !== "urlscan.io" ||
    !url.pathname.startsWith("/api/v1/search")
  ) {
    return undefined;
  }
  const host = /^page\.domain:(.+)$/.exec(url.searchParams.get("q") ?? "")?.[1];
  const scan = host === undefined ? undefined : SCANS[host];
  const results =
    scan === undefined || host === undefined
      ? []
      : [
          {
            _id: scan.uuid,
            task: {
              uuid: scan.uuid,
              time: scan.time,
              url: scan.pageUrl,
              domain: host,
              visibility: "public",
              method: "api",
            },
            page: {
              url: scan.pageUrl,
              domain: host,
              ip: scan.ip,
              country: "US",
              server: scan.server,
              asn: "AS64500",
              asnname: "EXAMPLE-NET, US",
              ptr: "",
              status: "200",
            },
            result: `https://urlscan.io/api/v1/result/${scan.uuid}/`,
            screenshot: `https://urlscan.io/screenshots/${scan.uuid}.png`,
          },
        ];
  return jsonOk(
    { results, total: results.length, took: 31, has_more: false },
    { "x-ratelimit-limit": "120", "x-ratelimit-remaining": "117" }
  );
}
