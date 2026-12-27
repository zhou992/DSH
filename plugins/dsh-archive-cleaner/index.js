/**
 * Host half of the archive cleaner.
 *
 * The browser calls the authenticated POST route below. The route only accepts
 * a session that is still archived, then delegates the irreversible removal to
 * the Workspace registry's permanent Session deletion.
 */

export const inject = ['connection', 'workspaceRegistry']

/** Absolute Host route. The browser calls it as `api/archive-cleaner.delete`. */
export const ARCHIVE_CLEANER_PATH = '/api/archive-cleaner.delete'

const ERROR_CODES = {
  'WorkspaceUnknownSessionError': 'session-not-found',
  'WorkspaceSessionDeleteOriginError': 'subagent-origin',
  'WorkspaceSessionDeleteUnsupportedError': 'delete-unsupported',
  'WorkspaceSessionReleaseTimeoutError': 'release-timeout',
  'SessionAlreadyOwnedError': 'session-owned',
  'WorkspaceSessionDeleteFailedError': 'delete-failed',
}

const ERROR_STATUS = {
  'bad-request': 400,
  'not-archived': 409,
  'session-not-found': 404,
  'subagent-origin': 409,
  'delete-unsupported': 501,
  'release-timeout': 503,
  'session-owned': 409,
  'delete-failed': 500,
  'internal': 500,
}

/**
 * Register the Host endpoint owned by this plugin.
 * @param {object} ctx - Host context carrying Connection and the Workspace registry.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.connection.fetch.register({
    path: ARCHIVE_CLEANER_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: request => deleteArchivedSession(ctx, request),
  }), 'archive-cleaner: permanent deletion route')
}

/**
 * Validate one request and permanently delete only an archived Session.
 * @param {object} ctx - Host context with workspaceRegistry and an optional logger.
 * @param {Request} request - authenticated same-origin Fetch request.
 * @returns {Promise<Response>} JSON success or a stable machine error code.
 */
export async function deleteArchivedSession(ctx, request) {
  let payload
  try {
    payload = await request.json()
  } catch {
    return failure('bad-request')
  }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return failure('bad-request')
  }
  const sessionId = payload.sessionId
  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    return failure('bad-request')
  }

  const registry = ctx.workspaceRegistry
  if (!registry.archivedSessionIds.includes(sessionId)) {
    return failure('not-archived')
  }

  try {
    const deletedSessionIds = await registry.deleteSession(sessionId)
    return json({ ok: true, deletedSessionIds }, 200)
  } catch (error) {
    const code = errorCodeOf(error)
    try {
      ctx.logger?.warn?.(`archive-cleaner: permanent deletion failed (${code})`, error)
    } catch {
      // Logging must never turn a handled failure into an unhandled rejection.
    }
    return failure(code)
  }
}

function errorCodeOf(error) {
  const name = error !== null && typeof error === 'object' ? error.name : undefined
  return typeof name === 'string' && Object.hasOwn(ERROR_CODES, name)
    ? ERROR_CODES[name]
    : 'internal'
}

function failure(code) {
  return json({ ok: false, error: { code } }, ERROR_STATUS[code] ?? 500)
}

function json(value, status) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}
