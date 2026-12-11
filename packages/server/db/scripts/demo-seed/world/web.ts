import { jsonOk, redirectTo } from "./respond";
import type { WorldResponse } from "./types";

const LANDING_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Plover spring offer</title></head>
<body>
<h1>Plover spring offer</h1>
<p>Reserve your spring order before the 30th. Questions: <a href="mailto:hello@plover.example">hello@plover.example</a></p>
<p><a href="https://landing-plover.example/terms">Offer terms</a> · <a href="https://plover.example/r/22">Track a parcel</a></p>
</body>
</html>
`;

/** Short links and the page they land on. HEAD and GET answer alike. */
export function webRoute(
  url: URL,
  method: string
): WorldResponse | WorldResponse[] | undefined {
  const key = `${url.hostname}${url.pathname}`;
  if (key === "checkout-brine.example/c/441") {
    return redirectTo(302, "https://brinecopper-pay.example/pay");
  }
  if (key === "brinecopper-pay.example/pay") {
    return {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        server: "cloudflare",
      },
      body: method === "HEAD" ? undefined : "<!doctype html><title>Pay</title>",
    };
  }
  if (key === "plover.example/r/18") {
    return [
      redirectTo(302, "https://landing-plover.example/offer"),
      {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          server: "nginx",
        },
        body: LANDING_HTML,
        latencyMs: 96,
      },
    ];
  }
  return undefined;
}

/** Wayback CDX: no capture of the short link, so URL enrich records an empty history. */
export function waybackCdxRoute(url: URL): WorldResponse | undefined {
  if (
    url.hostname !== "web.archive.org" ||
    !url.pathname.startsWith("/cdx/search/cdx")
  ) {
    return undefined;
  }
  return jsonOk([]);
}
