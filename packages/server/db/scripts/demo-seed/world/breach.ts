import { jsonOk, jsonStatus } from "./respond";
import type { WorldResponse } from "./types";

const HIBP_BREACHES: Readonly<Record<string, object[]>> = {
  "nora.halden@halden-field.example": [
    {
      Name: "LakesideOutdoor",
      Title: "Lakeside Outdoor Supply",
      Domain: "lakesideoutdoor.example",
      BreachDate: "2021-08-14",
      PwnCount: 1_204_332,
      DataClasses: ["Email addresses", "Names", "Passwords", "Phone numbers"],
    },
    {
      Name: "TrailheadForum",
      Title: "Trailhead Forum",
      Domain: "trailhead-forum.example",
      BreachDate: "2019-02-03",
      PwnCount: 380_117,
      DataClasses: ["Email addresses", "IP addresses", "Usernames"],
    },
  ],
};

/** HIBP v3: `GET /api/v3/breachedaccount/<email>`; 404 when the address is in no breach. */
export function hibpRoute(url: URL): WorldResponse | undefined {
  const match = /^\/api\/v3\/breachedaccount\/(.+)$/.exec(url.pathname);
  if (url.hostname !== "haveibeenpwned.com" || match?.[1] === undefined) {
    return undefined;
  }
  const rows = HIBP_BREACHES[decodeURIComponent(match[1])];
  return rows === undefined ? { status: 404 } : jsonOk(rows);
}

/** Hudson Rock Cavalier: `POST /json/v3/search-by-login/emails`; nothing found is a 404. */
export function hudsonrockRoute(
  url: URL,
  method: string
): WorldResponse | undefined {
  if (
    method !== "POST" ||
    url.hostname !== "api.hudsonrock.com" ||
    url.pathname !== "/json/v3/search-by-login/emails"
  ) {
    return undefined;
  }
  return jsonStatus(404, {
    error: "No results found for the requested login.",
  });
}
