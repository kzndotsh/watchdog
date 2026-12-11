import { jsonOk } from "./respond";
import type { WorldResponse } from "./types";

const ISSUER = "C=ZZ, O=Example Trust Services, CN=Example Trust DV CA R3";

type Issuance = {
  names: string[];
  notBefore: string;
  notAfter: string;
  serial: string;
  logId: number;
  sha256: string;
};

/** The certificates the public logs hold, by the registered domain they were issued under. */
const ISSUANCES: Readonly<Record<string, Issuance[]>> = {
  "ashmerefulfillment.example": [
    {
      names: ["ashmerefulfillment.example", "desk.ashmerefulfillment.example"],
      notBefore: "2026-03-03T08:11:42",
      notAfter: "2026-06-01T08:11:41",
      serial: "04a1c93e5d0b72f6d1ce30a9b84e7712",
      logId: 11_204_881_327,
      sha256:
        "5d1b7c0e9a3f42a8b6d0c4e71f93a2b58e0d6c17a4f93b25c8e1d07a6b3f9c42",
    },
    {
      names: ["ashmerefulfillment.example", "desk.ashmerefulfillment.example"],
      notBefore: "2026-05-02T08:09:15",
      notAfter: "2026-07-31T08:09:14",
      serial: "07be3a41c92d58f0e6a1b7d3c40f9e25",
      logId: 11_873_450_912,
      sha256:
        "a83e60f1d2c47b95e0a1f6c3d85b2749e1c06a3f8d7b4259c0e1a6f93d284b70",
    },
    {
      names: ["ashmerefulfillment.example", "desk.ashmerefulfillment.example"],
      notBefore: "2026-07-01T08:04:56",
      notAfter: "2026-09-29T08:04:55",
      serial: "0c5f8d12a7e340b9c6d1f2a83e47b590",
      logId: 12_540_118_604,
      sha256:
        "1f94c3a70b5e82d6c1a09f4e37b8d256a0c91e5f3b7d48a2e6c01d9f5a73b840",
    },
  ],
};

function registeredDomain(host: string): string | undefined {
  return Object.keys(ISSUANCES).find(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  );
}

/** crt.sh: `GET /?q=%.<host>&output=json`, one row per certificate. */
export function crtShRoute(url: URL): WorldResponse | undefined {
  if (url.hostname !== "crt.sh" || url.searchParams.get("output") !== "json") {
    return undefined;
  }
  const host = (url.searchParams.get("q") ?? "").replace(/^%\./, "");
  const domain = registeredDomain(host);
  if (domain === undefined) return jsonOk([]);
  const rows = (ISSUANCES[domain] ?? []).map((cert) => ({
    issuer_ca_id: 183_267,
    issuer_name: ISSUER,
    common_name: cert.names[0],
    name_value: cert.names.join("\n"),
    id: cert.logId,
    entry_timestamp: `${cert.notBefore}.412`,
    not_before: cert.notBefore,
    not_after: cert.notAfter,
    serial_number: cert.serial,
    result_count: cert.names.length,
  }));
  return jsonOk(rows, { server: "nginx" });
}

/** Cert Spotter: `GET /v1/issuances?domain=&include_subdomains=true&expand=dns_names`. */
export function certspotterRoute(url: URL): WorldResponse | undefined {
  if (
    url.hostname !== "api.certspotter.com" ||
    url.pathname !== "/v1/issuances"
  ) {
    return undefined;
  }
  const domain = registeredDomain(url.searchParams.get("domain") ?? "");
  const rows = (domain === undefined ? [] : (ISSUANCES[domain] ?? [])).map(
    (cert) => ({
      id: String(cert.logId),
      tbs_sha256: `${cert.sha256.slice(32)}${cert.sha256.slice(0, 32)}`,
      cert_sha256: cert.sha256,
      dns_names: cert.names,
      pubkey_sha256: cert.sha256.slice(8) + cert.sha256.slice(0, 8),
      not_before: `${cert.notBefore}Z`,
      not_after: `${cert.notAfter}Z`,
      revoked: false,
    })
  );
  return jsonOk(rows, {
    "x-ratelimit-limit": "100",
    "x-ratelimit-remaining": "99",
  });
}
