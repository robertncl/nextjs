import { forgetProfile, getProfile, hasStaleCookie, summarize } from "@/lib/wallet";

// What one-click buying would use, or null. Product pages are static, so they
// ask for this from the browser rather than reading the cookie while rendering.
export async function GET() {
  const profile = await getProfile();
  const summary = profile ? await summarize(profile) : null;

  // A cookie for a profile that's gone (server restart) or no longer usable
  // (the saved card has expired): clear it so the browser stops sending it.
  if (!summary && (profile || (await hasStaleCookie()))) await forgetProfile();

  return Response.json(summary, { headers: { "Cache-Control": "private, no-store" } });
}
