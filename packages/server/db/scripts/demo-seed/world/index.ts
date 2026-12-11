import { hibpRoute, hudsonrockRoute } from "./breach";
import { certspotterRoute, crtShRoute } from "./ct";
import { seedDns } from "./dns";
import { rdapRoute } from "./rdap";
import type { World } from "./types";
import { urlscanRoute } from "./urlscan";
import { waybackCdxRoute, webRoute } from "./web";

/**
 * The scripted internet of the demo Cases: DNS zones and the provider APIs the seeded Caps call,
 * answering in each provider's wire format, in the seed's fiction (`.example` names, documentation
 * addresses).
 */
export const seedWorld: World = {
  dns: seedDns,
  http: (url, method) =>
    rdapRoute(url) ??
    crtShRoute(url) ??
    certspotterRoute(url) ??
    urlscanRoute(url) ??
    hibpRoute(url) ??
    hudsonrockRoute(url, method) ??
    waybackCdxRoute(url) ??
    webRoute(url, method),
};
