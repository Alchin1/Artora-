import type { ApiResult } from "./forms";

export type ApiResponse = ApiResult & { status?: number; id?: number };

const unexpected = (status: number): ApiResponse => ({
  ok: false,
  status,
  message: status === 413 ? "That file is too large. Images must be 4 MB or smaller." : `Unexpected response from the server (${status}). Please try again.`,
});

/** Sends JSON to one of our endpoints and always resolves to an ApiResult. */
export async function sendJson(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<ApiResponse> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await res.json().catch(() => null)) as ApiResponse | null;
    if (data && typeof data.ok === "boolean") return { ...data, status: res.status };
    return unexpected(res.status);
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

/** POSTs JSON (used by the contact and newsletter forms). */
export const postForm = (url: string, body: unknown): Promise<ApiResult> => sendJson(url, "POST", body);

/** Uploads multipart form data, reporting progress from 0 to 1. */
export function uploadForm(url: string, method: "POST" | "PATCH", form: FormData, onProgress?: (p: number) => void): Promise<ApiResponse> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText) as ApiResponse;
        resolve(typeof data.ok === "boolean" ? { ...data, status: xhr.status } : unexpected(xhr.status));
      } catch {
        resolve(unexpected(xhr.status));
      }
    };
    xhr.onerror = () => resolve({ ok: false, message: "The upload failed — please check your connection and try again." });
    xhr.ontimeout = () => resolve({ ok: false, message: "The upload took too long. Please try a smaller image." });
    xhr.send(form);
  });
}

/** Only allow redirects to paths on this site. */
export function safeNext(next: string | null | undefined, fallback = "/my-artworks") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
