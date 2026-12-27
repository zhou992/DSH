import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ARCHIVE_CLEANER_PATH,
  apply,
  deleteArchivedSession,
} from '../index.js'

function request(body) {
  return new Request('http://127.0.0.1:3301' + ARCHIVE_CLEANER_PATH, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  })
}

function context({
  archived = ['s-archived'],
  deleteError,
  deleted = ['s-archived', 's-child'],
} = {}) {
  const calls = []
  return {
    calls,
    ctx: {
      workspaceRegistry: {
        archivedSessionIds: archived,
        async deleteSession(sessionId) {
          calls.push(sessionId)
          if (deleteError !== undefined) throw deleteError
          return deleted
        },
      },
      logger: { warn() {} },
    },
  }
}

test('registers one authenticated, buffered POST route owned by the plugin effect', () => {
  let route
  let disposed = false
  let label
  apply({
    connection: {
      fetch: {
        register(value) {
          route = value
          return () => { disposed = true }
        },
      },
    },
    effect(effect, effectLabel) {
      label = effectLabel
      assert.equal(typeof effect(), 'function')
    },
  })
  assert.equal(route.path, '/api/archive-cleaner.delete')
  assert.deepEqual(route.methods, ['POST'])
  assert.equal(route.requestBody, 'buffered')
  assert.match(label, /permanent deletion route/)
  assert.equal(disposed, false)
})

test('deletes an archived root through the Workspace registry', async () => {
  const { ctx, calls } = context()
  const response = await deleteArchivedSession(ctx, request('{"sessionId":"s-archived"}'))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), {
    ok: true,
    deletedSessionIds: ['s-archived', 's-child'],
  })
  assert.deepEqual(calls, ['s-archived'])
})

test('refuses a non-archived session without touching its history', async () => {
  const { ctx, calls } = context({ archived: ['other'] })
  const response = await deleteArchivedSession(ctx, request('{"sessionId":"s-archived"}'))
  assert.equal(response.status, 409)
  assert.deepEqual(await response.json(), {
    ok: false,
    error: { code: 'not-archived' },
  })
  assert.deepEqual(calls, [])
})

test('rejects malformed bodies before reaching the registry', async (t) => {
  for (const body of ['not json', 'null', '[]', '{}', '{"sessionId":""}', '{"sessionId":42}']) {
    await t.test(body, async () => {
      let called = false
      const ctx = {
        workspaceRegistry: {
          archivedSessionIds: ['s-archived'],
          deleteSession() { called = true },
        },
      }
      const response = await deleteArchivedSession(ctx, request(body))
      assert.equal(response.status, 400)
      assert.deepEqual(await response.json(), {
        ok: false,
        error: { code: 'bad-request' },
      })
      assert.equal(called, false)
    })
  }
})

test('maps DSH deletion failures to stable client-facing codes', async (t) => {
  const cases = [
    ['WorkspaceUnknownSessionError', 'session-not-found', 404],
    ['WorkspaceSessionDeleteOriginError', 'subagent-origin', 409],
    ['WorkspaceSessionDeleteUnsupportedError', 'delete-unsupported', 501],
    ['WorkspaceSessionReleaseTimeoutError', 'release-timeout', 503],
    ['SessionAlreadyOwnedError', 'session-owned', 409],
    ['WorkspaceSessionDeleteFailedError', 'delete-failed', 500],
    ['SomethingElse', 'internal', 500],
  ]
  for (const [name, code, status] of cases) {
    await t.test(name, async () => {
      const error = new Error('test failure')
      error.name = name
      const { ctx } = context({ deleteError: error })
      const response = await deleteArchivedSession(ctx, request('{"sessionId":"s-archived"}'))
      assert.equal(response.status, status)
      assert.deepEqual(await response.json(), {
        ok: false,
        error: { code },
      })
    })
  }
})

test('a logger failure does not replace the handled deletion response', async () => {
  const error = new Error('delete failed')
  error.name = 'WorkspaceSessionDeleteFailedError'
  const { ctx } = context({ deleteError: error })
  ctx.logger.warn = () => { throw new Error('logger unavailable') }
  const response = await deleteArchivedSession(ctx, request('{"sessionId":"s-archived"}'))
  assert.equal(response.status, 500)
  assert.deepEqual(await response.json(), {
    ok: false,
    error: { code: 'delete-failed' },
  })
})
