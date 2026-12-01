import type { ApiResult } from "./forms";

/** POSTs JSON to one of our form endpoints and always resolves to an ApiResult. */
export async function postForm(url: string, body: unknown): Promise<ApiResult> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => null)) as ApiResult | null;
    if (data && typeof data.ok === "boolean") return data;
    return { ok: false, message: `Unexpected response from the server (${res.status}). Please try again.` };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return {
      ok: false,
      message: timedOut
        ? "The server took too long to respond. Please try again."
        : "We couldn't reach the server — please check your connection and try again.",
    };
  }
}
