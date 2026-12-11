import type { DnsAnswers, DnsRecordType } from "@watchdog/caps/tools/http";

/** One scripted HTTP response, as the provider would send it. */
export type WorldResponse = {
  status: number;
  /** Lowercase names. A redirect carries `location`. */
  headers?: Record<string, string>;
  /** A string is sent as is, anything else as JSON. */
  body?: unknown;
  /** Time to the response headers, then to the end of the body. */
  latencyMs?: number;
  transferMs?: number;
};

/** What the resolver answered: the parsed records and the response code. */
export type WorldDnsAnswer<T extends DnsRecordType> = {
  answers: DnsAnswers[T];
  /** 0 NOERROR (default), 3 NXDOMAIN. */
  rcode?: number;
  latencyMs?: number;
};

/**
 * The scripted internet the demo Caps run against: the one place the seed's fiction (hosts,
 * addresses, registrations) meets the providers' wire formats. A request the world does not
 * answer fails the seed, so a Case never records a call to nowhere.
 */
export type World = {
  /** A redirect chain ends in the response the caller gets; a single response is not a chain. */
  http: (
    url: URL,
    method: string
  ) => WorldResponse | WorldResponse[] | undefined;
  dns: { [T in DnsRecordType]: (name: string) => WorldDnsAnswer<T> };
};
