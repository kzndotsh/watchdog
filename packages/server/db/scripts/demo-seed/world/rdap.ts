import { jsonOk, redirectTo } from "./respond";
import type { WorldResponse } from "./types";

type Registration = {
  registrar: string;
  registrant: { name: string; org: string; street: string };
  nameservers: string[];
  registeredAt: string;
  expiresAt: string;
};

const REGISTRATIONS: Readonly<Record<string, Registration>> = {
  "ashmerefulfillment.example": {
    registrar: "Example Registrar, Inc.",
    registrant: {
      name: "Lena Voss",
      org: "Ashmere Fulfillment LLC",
      street: "Northwharf Storage, Box 14",
    },
    nameservers: [
      "ns1.northwharf-storage.example",
      "ns2.northwharf-storage.example",
    ],
    registeredAt: "2026-03-02T09:14:07Z",
    expiresAt: "2027-03-02T09:14:07Z",
  },
};

function vcard(fields: [string, string][]) {
  return [
    "vcard",
    [
      ["version", {}, "text", "4.0"],
      ...fields.map(([name, value]) => [name, {}, "text", value]),
    ],
  ];
}

function rdapDomain(host: string, row: Registration) {
  return {
    rdapConformance: ["rdap_level_0"],
    objectClassName: "domain",
    handle: `D-${host.toUpperCase().replaceAll(".", "-")}`,
    ldhName: host,
    status: ["client transfer prohibited"],
    events: [
      { eventAction: "registration", eventDate: row.registeredAt },
      { eventAction: "last changed", eventDate: row.registeredAt },
      { eventAction: "expiration", eventDate: row.expiresAt },
    ],
    nameservers: row.nameservers.map((ldhName) => ({
      objectClassName: "nameserver",
      ldhName,
    })),
    entities: [
      {
        objectClassName: "entity",
        roles: ["registrar"],
        vcardArray: vcard([["fn", row.registrar]]),
      },
      {
        objectClassName: "entity",
        roles: ["registrant"],
        vcardArray: vcard([
          ["fn", row.registrant.name],
          ["org", row.registrant.org],
          ["adr", row.registrant.street],
        ]),
      },
    ],
  };
}

/** rdap.org is a bootstrap: it redirects to the registry that holds the domain. */
export function rdapRoute(url: URL): WorldResponse[] | undefined {
  const match = /^\/domain\/([^/]+)$/.exec(url.pathname);
  if (url.hostname !== "rdap.org" || match?.[1] === undefined) return undefined;
  const host = decodeURIComponent(match[1]);
  const row = REGISTRATIONS[host];
  if (row === undefined) return undefined;
  return [
    redirectTo(302, `https://rdap.registry.example/domain/${host}`),
    jsonOk(rdapDomain(host, row), {
      "content-type": "application/rdap+json",
      server: "rdap-gateway",
    }),
  ];
}
