import type {
  DnsAnswers,
  DnsRecordType,
  MxRecord,
} from "@watchdog/caps/tools/http";

import type { World } from "./types";

type Zone = {
  a?: string[];
  aaaa?: string[];
  mx?: MxRecord[];
  txt?: string[][];
  ns?: string[];
};

/** The names the seeded Caps resolve. Anything else is NXDOMAIN, as an unregistered name is. */
const ZONES: Readonly<Record<string, Zone>> = {
  "ashmerefulfillment.example": {
    a: ["203.0.113.44"],
    mx: [{ exchange: "desk.ashmerefulfillment.example", priority: 10 }],
    txt: [["v=spf1 mx -all"]],
    ns: ["ns1.northwharf-storage.example", "ns2.northwharf-storage.example"],
  },
  "desk.ashmerefulfillment.example": { a: ["203.0.113.44"] },
  "ship-ashmere.example": { a: ["203.0.113.44"] },
  "brinecopper-pay.example": { a: ["203.0.113.90"] },
  "plover.example": { a: ["203.0.113.120"] },
};

const FIELD: { [T in DnsRecordType]: (zone: Zone) => DnsAnswers[T] } = {
  A: (zone) => zone.a ?? [],
  AAAA: (zone) => zone.aaaa ?? [],
  MX: (zone) => zone.mx ?? [],
  TXT: (zone) => zone.txt ?? [],
  NS: (zone) => zone.ns ?? [],
  PTR: () => [],
};

function answer<T extends DnsRecordType>(type: T, name: string) {
  const zone = Object.hasOwn(ZONES, name) ? ZONES[name] : undefined;
  if (zone === undefined) {
    // Names under a registered domain (`_dmarc.`, `<selector>._domainkey.`) have no record.
    return { answers: FIELD[type]({}), rcode: 3 };
  }
  return { answers: FIELD[type](zone) };
}

export const seedDns: World["dns"] = {
  A: (name) => answer("A", name),
  AAAA: (name) => answer("AAAA", name),
  MX: (name) => answer("MX", name),
  TXT: (name) => answer("TXT", name),
  NS: (name) => answer("NS", name),
  PTR: (name) => answer("PTR", name),
};
