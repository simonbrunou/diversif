import type { ZodType } from 'zod';
import { fail, type ActionFailure } from '@sveltejs/kit';

type ParseFormWithKeyResult<T, TField extends string, TEcho extends string> =
  | { ok: true; data: T }
  | {
      ok: false;
      failure: ActionFailure<Record<TField, string> & { [K in TEcho]?: string }>;
    };

/**
 * Parses a form request against a zod schema. It returns a discriminated
 * result, so a caller writes `if (!parsed.ok) return parsed.failure`. The
 * failure is shaped as `{ [field]: badInputKey }`, for routes whose `+page.svelte`
 * surfaces errors through `resolveMessageKey()`, inline with FormError's
 * `messageKey` prop (signup, login) or as a toast (account/password, profile
 * and passkeys).
 *
 * When `echo` is provided, those named form fields are coerced to strings and
 * spread into the failure payload as top-level keys so the page can re-bind
 * them (e.g. `value={form?.email}`). Password / secret fields should never
 * be echoed.
 *
 * Usage:
 *   const parsed = await parseFormWithKey(request, loginSchema, {
 *     field: 'errorKey',
 *     badInputKey: 'errorsAuthBadInput',
 *     echo: ['email']
 *   });
 *   if (!parsed.ok) return parsed.failure;
 */
export async function parseFormWithKey<T, TField extends string, TEcho extends string = never>(
  request: Request,
  schema: ZodType<T>,
  opts: { field: TField; badInputKey: string; echo?: readonly TEcho[] }
): Promise<ParseFormWithKeyResult<T, TField, TEcho>> {
  const formData = await request.formData();
  const values = Object.fromEntries(formData);
  const result = schema.safeParse(values);
  if (!result.success) {
    const echoed: Record<string, string> = {};
    if (opts.echo) {
      for (const name of opts.echo) {
        const v = values[name];
        /* v8 ignore next : File branch — none of the echoing forms accept file uploads */
        if (v !== undefined) echoed[name] = typeof v === 'string' ? v : v.name;
      }
    }
    return {
      ok: false,
      failure: fail(400, { [opts.field]: opts.badInputKey, ...echoed } as Record<TField, string> & {
        [K in TEcho]?: string;
      })
    };
  }
  return { ok: true, data: result.data };
}
