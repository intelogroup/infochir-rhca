
/**
 * Error logging utilities for edge functions
 *
 * Persistence (observability plan F5, 2026-12-11): logError also writes a
 * durable row to public.function_errors via PostgREST, fire-and-forget —
 * console logs rotate away unread (the autumn 2026 email failures left no
 * queryable trace). Persistence NEVER throws and never blocks the caller:
 * any failure falls back to console-only, exactly the old behavior.
 */

function envGet(name: string): string | undefined {
  try {
    const d = (globalThis as any).Deno?.env?.get?.(name);
    if (d) return d;
  } catch { /* not Deno */ }
  try {
    return (globalThis as any).process?.env?.[name];
  } catch { /* no process */ }
  return undefined;
}

/** Pure payload builder for the function_errors insert (unit-tested). */
export function buildErrorRow(context: string, error: any): Record<string, unknown> {
  return {
    context: String(context).slice(0, 500),
    message: String(error?.message ?? error).slice(0, 2000),
    stack: error?.stack ? String(error.stack).slice(0, 8000) : null,
  };
}

/**
 * Best-effort durable write of an error row. Resolves false (never
 * rejects) when env is missing or the write fails.
 */
export async function persistError(context: string, error: any): Promise<boolean> {
  try {
    const url = envGet("SUPABASE_URL");
    const key = envGet("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return false;
    const res = await fetch(`${url}/rest/v1/function_errors`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": key,
        "Authorization": `Bearer ${key}`,
        "Prefer": "return=minimal",
      },
      body: JSON.stringify(buildErrorRow(context, error)),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Log an error with a context message and additional details
 * @param context Description of where/when the error occurred
 * @param error The error object
 * @param additionalInfo Optional additional information
 */
export function logError(
  context: string, 
  error: any, 
  additionalInfo?: any
): void {
  // Durable record first (floating promise; waitUntil keeps it alive).
  try {
    const p = persistError(context, error);
    (globalThis as any).EdgeRuntime?.waitUntil?.(p);
  } catch { /* persistence must never break logging */ }
  console.error(`${context}:`, error);
  
  if (error.stack) {
    console.error(`${context} stack:`, error.stack);
  }
  
  if (additionalInfo) {
    console.error(`${context} additional info:`, additionalInfo);
  }
}

/**
 * Create an error response with proper headers
 * @param message Error message
 * @param status HTTP status code
 * @param headers Additional headers to include
 * @param error Original error object
 * @returns Response object
 */
export function createErrorResponse(
  message: string,
  status: number = 500,
  headers: Record<string, string> = {},
  error?: any
): Response {
  // Correlation id so support can match a client report to server logs.
  const correlationId = crypto.randomUUID();

  if (error) {
    // Full detail (message + stack) stays in server logs only.
    logError(`[${correlationId}] ${message || 'Internal server error'}`, error);
  }

  const errorBody: Record<string, unknown> = {
    error: message || 'Internal server error',
    success: false,
    correlationId,
  };

  return new Response(
    JSON.stringify(errorBody),
    { 
      status: status, 
      headers: { 
        'Content-Type': 'application/json',
        ...headers
      }
    }
  );
}


/**
 * Create a success response with proper headers
 * @param data Response data
 * @param status HTTP status code
 * @param headers Additional headers to include
 * @returns Response object
 */
export function createSuccessResponse(
  data: any,
  status: number = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(
    JSON.stringify(data),
    { 
      status: status, 
      headers: { 
        'Content-Type': 'application/json',
        ...headers
      }
    }
  );
}
