window.__ModuleLoader__.load({
  id: '@local/dsh-archive-cleaner',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useId, useRef, useSyncExternalStore } = React

    const NS = 'archiveCleaner'
    const DELETE_ROUTE = 'api/archive-cleaner.delete'
    const ICON_KEY = 'archiveCleaner.trash'

    const en = {
      'menu.deleteArchived': 'Permanently delete archived session…',
      'dialog.title': 'Permanently delete archived session?',
      'dialog.description': '“{title}” and the full history of its subagent and side conversations will be permanently removed from this device. This cannot be undone.',
      'dialog.detail': 'Workspace folders and the files in them are not affected.',
      'dialog.confirm': 'Delete permanently',
      'dialog.retry': 'Try again',
      'dialog.cancel': 'Cancel',
      'dialog.close': 'Close',
      'dialog.pending': 'Deleting permanently…',
      'dialog.error': 'Permanent deletion failed',
      'notify.success': 'Archived session permanently deleted',
      'error.not-archived': 'This session is no longer archived, so it was not deleted. Close this dialog and refresh the list.',
      'error.session-not-found': 'This session no longer exists. It may already have been deleted.',
      'error.delete-unsupported': 'This session store does not support permanent deletion. JSONL storage is required.',
      'error.release-timeout': 'DSH could not stop this session’s work in time. Nothing was deleted; try again shortly.',
      'error.session-owned': 'This session is still open in another window or process. Close it there, then try again.',
      'error.subagent-origin': 'Subagent sessions cannot be deleted on their own. Delete the parent session instead.',
      'error.delete-failed': 'Some or all of this session’s history could not be removed. Try again, or restart DSH before retrying.',
      'error.network': 'Could not reach DSH. Check that it is still running, then try again.',
      'error.internal': 'Permanent deletion failed. Try again; if it keeps failing, restart DSH.',
    }

    const zh = {
      'menu.deleteArchived': '永久删除归档会话…',
      'dialog.title': '永久删除归档会话？',
      'dialog.description': '“{title}”及其子代理、旁支会话的完整历史将从本机永久移除，且无法恢复。',
      'dialog.detail': '工作区文件夹及其中文件不受影响。',
      'dialog.confirm': '永久删除',
      'dialog.retry': '重试删除',
      'dialog.cancel': '取消',
      'dialog.close': '关闭',
      'dialog.pending': '正在永久删除…',
      'dialog.error': '永久删除失败',
      'notify.success': '归档会话已永久删除',
      'error.not-archived': '该会话已不再处于归档状态，因此没有删除。请关闭对话框并刷新列表。',
      'error.session-not-found': '该会话已不存在，可能已经被删除。',
      'error.delete-unsupported': '当前会话存储不支持永久删除；此功能需要 JSONL 存储。',
      'error.release-timeout': 'DSH 未能及时停止该会话的工作，没有删除任何内容。请稍后重试。',
      'error.session-owned': '该会话仍在其他窗口或进程中打开。请先在那里关闭它，再重试。',
      'error.subagent-origin': '不能单独删除子代理会话；请删除它的父会话。',
      'error.delete-failed': '未能删除该会话的全部历史。请重试；如果仍然失败，请重启 DSH。',
      'error.network': '无法连接 DSH。请确认它仍在运行，然后重试。',
      'error.internal': '永久删除失败，请重试；若持续失败，请重启 DSH。',
    }

    const FATAL_ERRORS = new Set([
      'not-archived',
      'session-not-found',
      'delete-unsupported',
      'subagent-origin',
    ])
    const KNOWN_ERRORS = new Set([
      'not-archived',
      'session-not-found',
      'delete-unsupported',
      'release-timeout',
      'session-owned',
      'subagent-origin',
      'delete-failed',
      'network',
      'internal',
    ])

    const CSS = `
.dsh-archive-cleaner__root {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 24px;
  pointer-events: auto;
}
.dsh-archive-cleaner__mask {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent);
  backdrop-filter: blur(2px);
  animation: dsh-archive-cleaner-fade 160ms ease-out;
}
.dsh-archive-cleaner__dialog {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(400px, 100%);
  max-height: 100%;
  overflow: auto;
  padding: 22px 24px 24px;
  border: 0;
  border-radius: 16px;
  outline: none;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 24px 64px color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent);
  animation: dsh-archive-cleaner-rise 160ms ease-out;
}
.dsh-archive-cleaner__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}
.dsh-archive-cleaner__titleRow {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}
.dsh-archive-cleaner__warning {
  flex: none;
  margin-top: 3px;
  color: var(--dsw-alias-state-error-primary);
}
.dsh-archive-cleaner__title {
  margin: 0;
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.dsh-archive-cleaner__close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: -2px -4px 0 0;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.dsh-archive-cleaner__close:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}
.dsh-archive-cleaner__description {
  margin: 0 0 10px;
  font-size: 14px;
  line-height: 22px;
  overflow-wrap: anywhere;
}
.dsh-archive-cleaner__detail {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-archive-cleaner__status {
  margin-top: 14px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-archive-cleaner__error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;
}
.dsh-archive-cleaner__errorIcon {
  flex: none;
  margin-top: 1px;
}
.dsh-archive-cleaner__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}
.dsh-archive-cleaner__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  box-sizing: border-box;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
}
.dsh-archive-cleaner__button:focus-visible,
.dsh-archive-cleaner__close:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dsh-archive-cleaner__button:disabled,
.dsh-archive-cleaner__close:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.dsh-archive-cleaner__button--secondary {
  border-color: var(--dsw-alias-border-l2);
}
.dsh-archive-cleaner__button--secondary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}
.dsh-archive-cleaner__button--danger {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-weight: 500;
}
.dsh-archive-cleaner__button--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
}
@keyframes dsh-archive-cleaner-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes dsh-archive-cleaner-rise {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-archive-cleaner__mask,
  .dsh-archive-cleaner__dialog {
    animation: none;
  }
}
`

    function TrashGlyph() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block' },
      },
      h('path', { d: 'M2.75 4.25h10.5' }),
      h('path', { d: 'M6 4.25V3.5c0-.55.45-1 1-1h2c.55 0 1 .45 1 1v.75' }),
      h('path', { d: 'M4.25 4.25l.6 8.35c.04.6.54 1.07 1.15 1.07h4c.61 0 1.11-.47 1.15-1.07l.6-8.35' }),
      h('path', { d: 'M6.5 6.75v4.25M9.5 6.75v4.25' }))
    }

    function WarningGlyph({ size }) {
      return h('svg', {
        viewBox: '0 0 20 20',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block' },
      },
      h('path', { d: 'M10 2.75l7.25 12.5c.35.6-.08 1.35-.78 1.35H3.53c-.7 0-1.13-.75-.78-1.35L10 2.75z' }),
      h('path', { d: 'M10 7.5v3.75' }),
      h('path', { d: 'M10 14h.01' }))
    }

    function CloseGlyph() {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block' },
      }, h('path', { d: 'M3.5 3.5l9 9M12.5 3.5l-9 9' }))
    }

    return {
      inject: ['slots', 'locale', 'contextMenus', 'workspaces', 'sessions'],
      apply(ctx) {
        let snapshot = null
        let controller = null
        let disposed = false
        let completedDelete = false
        const listeners = new Set()

        const getSnapshot = () => snapshot
        const subscribe = (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        }
        const publish = (next) => {
          if (disposed) return
          snapshot = next
          for (const listener of [...listeners]) listener()
        }

        const openConfirmation = (target) => {
          if (disposed) return
          completedDelete = false
          if (controller !== null) {
            controller.abort()
            controller = null
          }
          publish({
            request: {
              sessionId: target.sessionId,
              displayTitle: target.displayTitle || String(target.sessionId),
            },
            phase: 'confirm',
            error: null,
          })
        }

        const dismiss = () => {
          if (snapshot === null || snapshot.phase === 'deleting') return
          completedDelete = false
          publish(null)
        }

        // The archived row that opened the dialog disappears after deletion.
        // Recover keyboard focus to the remaining session tree when the
        // original trigger is gone, without stealing focus from a newer modal.
        const focusAfterDelete = () => {
          const active = document.activeElement
          if (active !== null && active !== document.body && active !== document.documentElement) return
          const treeItem = document.querySelector('[role="treeitem"][tabindex="0"], [role="treeitem"]')
          const target = treeItem instanceof HTMLElement
            ? treeItem
            : document.querySelector('[role="tree"], [role="navigation"], [role="main"], main')
          if (!(target instanceof HTMLElement)) return
          if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1')
            target.addEventListener('blur', () => { target.removeAttribute('tabindex') }, { once: true })
          }
          target.focus({ preventScroll: true })
        }

        const confirmDelete = async () => {
          if (disposed || snapshot === null || snapshot.phase === 'deleting') return
          const request = snapshot.request
          const abort = new AbortController()
          controller = abort
          publish({ request, phase: 'deleting', error: null })
          try {
            const response = await fetch(DELETE_ROUTE, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ sessionId: request.sessionId }),
              signal: abort.signal,
            })
            let payload = null
            try { payload = await response.json() } catch { payload = null }
            if (!response.ok || payload === null || payload.ok !== true) {
              const code = payload !== null && payload.error !== null
                && typeof payload.error === 'object'
                && typeof payload.error.code === 'string'
                ? payload.error.code
                : 'internal'
              const failure = new Error(`archive-cleaner: ${code}`)
              failure.archiveCleanerCode = code
              throw failure
            }
            if (controller === abort) controller = null
            try {
              await ctx.sessions.refresh()
            } catch (error) {
              console.warn('archive-cleaner: session list refresh failed after deletion:', error)
            }
            if (disposed || abort.signal.aborted) return
            completedDelete = true
            publish(null)
            try {
              ctx.contextMenus.notify(ctx.locale.bind(NS)('notify.success'), true)
            } catch (error) {
              console.warn('archive-cleaner: success notice failed:', error)
            }
          } catch (error) {
            if (abort.signal.aborted || disposed) return
            if (controller === abort) controller = null
            const code = error !== null && typeof error === 'object'
              && typeof error.archiveCleanerCode === 'string'
              ? error.archiveCleanerCode
              : 'network'
            publish({ request, phase: 'error', error: code })
          }
        }

        function ConfirmDialog({ request, phase, error, onConfirm, onCancel, t }) {
          const dialogRef = useRef(null)
          const cancelRef = useRef(null)
          const previousFocus = useRef(null)
          const titleId = useId()
          const descriptionId = useId()
          const deleting = phase === 'deleting'
          const fatal = phase === 'error' && FATAL_ERRORS.has(error)

          useEffect(() => {
            previousFocus.current = document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null
            return () => {
              const previous = previousFocus.current
              if (completedDelete) {
                requestAnimationFrame(focusAfterDelete)
              } else if (previous instanceof HTMLElement && previous.isConnected) {
                previous.focus()
              } else {
                requestAnimationFrame(focusAfterDelete)
              }
            }
          }, [])

          useEffect(() => {
            if (phase === 'deleting') {
              dialogRef.current?.focus()
            } else {
              cancelRef.current?.focus()
            }
          }, [phase])

          const focusables = () => {
            if (dialogRef.current === null) return []
            return [...dialogRef.current.querySelectorAll(
              'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
            )]
          }

          useEffect(() => {
            const onKeyDown = (event) => {
              const dialog = dialogRef.current
              if (dialog === null || event.defaultPrevented) return
              if (event.ctrlKey || event.altKey || event.metaKey) return
              const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
              if (dialogs[dialogs.length - 1] !== dialog) return
              const active = document.activeElement
              const inMenu = active instanceof Element
                && active.closest('[role="menu"], [data-menu-popup]') !== null
              if (inMenu) return
              if (event.key === 'Escape' && !event.shiftKey) {
                event.preventDefault()
                if (!event.repeat && !deleting) onCancel()
                return
              }
              if (event.key !== 'Tab') return
              const items = focusables()
              const first = items[0] ?? dialog
              const last = items[items.length - 1] ?? dialog
              const inside = active instanceof Node && dialog.contains(active)
              if (!inside || active === dialog || items.length === 0) {
                event.preventDefault()
                ;(event.shiftKey ? last : first)?.focus()
              } else if (event.shiftKey && active === first) {
                event.preventDefault()
                last?.focus()
              } else if (!event.shiftKey && active === last) {
                event.preventDefault()
                first?.focus()
              }
            }
            document.addEventListener('keydown', onKeyDown)
            return () => { document.removeEventListener('keydown', onKeyDown) }
          }, [deleting, onCancel])

          const header = h('div', { className: 'dsh-archive-cleaner__header' },
            h('div', { className: 'dsh-archive-cleaner__titleRow' },
              h('span', { className: 'dsh-archive-cleaner__warning' },
                h(WarningGlyph, { size: 18 })),
              h('h2', { id: titleId, className: 'dsh-archive-cleaner__title' }, t('dialog.title'))),
            h('button', {
              type: 'button',
              className: 'dsh-archive-cleaner__close',
              'aria-label': t('dialog.close'),
              disabled: deleting,
              onClick: onCancel,
            }, h(CloseGlyph)))

          const status = deleting && h('div', {
            className: 'dsh-archive-cleaner__status',
            role: 'status',
            'aria-live': 'polite',
          }, t('dialog.pending'))

          const errorBox = phase === 'error' && h('div', {
            className: 'dsh-archive-cleaner__error',
            role: 'alert',
          },
          h('span', { className: 'dsh-archive-cleaner__errorIcon' },
            h(WarningGlyph, { size: 16 })),
          h('span', null, t(`error.${KNOWN_ERRORS.has(error) ? error : 'internal'}`)))

          const cancelButton = !fatal && h('button', {
            ref: cancelRef,
            type: 'button',
            className: 'dsh-archive-cleaner__button dsh-archive-cleaner__button--secondary',
            disabled: deleting,
            onClick: onCancel,
          }, t('dialog.cancel'))

          const primaryButton = fatal
            ? h('button', {
              ref: cancelRef,
              type: 'button',
              className: 'dsh-archive-cleaner__button dsh-archive-cleaner__button--secondary',
              onClick: onCancel,
            }, t('dialog.close'))
            : h('button', {
              type: 'button',
              className: 'dsh-archive-cleaner__button dsh-archive-cleaner__button--danger',
              disabled: deleting,
              onClick: () => { void onConfirm() },
            }, t(phase === 'error' ? 'dialog.retry' : 'dialog.confirm'))

          const footer = h('div', { className: 'dsh-archive-cleaner__footer' },
            cancelButton,
            primaryButton)

          const dialog = h('div', {
            ref: dialogRef,
            className: 'dsh-archive-cleaner__dialog',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': titleId,
            'aria-describedby': descriptionId,
            tabIndex: -1,
          },
          header,
          h('p', { id: descriptionId, className: 'dsh-archive-cleaner__description' },
            t('dialog.description', { title: request.displayTitle })),
          h('p', { className: 'dsh-archive-cleaner__detail' }, t('dialog.detail')),
          status,
          errorBox,
          footer)

          const mask = h('div', {
            className: 'dsh-archive-cleaner__mask',
            'aria-hidden': true,
            onClick: () => { if (!deleting) onCancel() },
          })

          const root = h('div', {
            className: 'dsh-archive-cleaner__root',
            role: 'presentation',
          }, mask, dialog)

          return h(React.Fragment, null, h('style', null, CSS), root)
        }

        function ConfirmOverlay({ t }) {
          const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
          if (current === null) return null
          return h(ConfirmDialog, {
            key: current.request.sessionId,
            request: current.request,
            phase: current.phase,
            error: current.error,
            onConfirm: confirmDelete,
            onCancel: dismiss,
            t,
          })
        }

        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'archive-cleaner: locale')
        ctx.effect(() => () => {
          disposed = true
          if (controller !== null) {
            controller.abort()
            controller = null
          }
        }, 'archive-cleaner: pending deletion')

        ctx.effect(() => ctx.contextMenus.register({
          id: 'archiveCleaner.deleteArchived',
          target: 'session',
          order: 700,
          observe: () => [ctx.workspaces.list, ctx.locale],
          resolve: (target) => {
            const archived = ctx.workspaces.list.getSnapshot().archivedSessionIds
            if (!archived.includes(target.sessionId)) return []
            const t = ctx.locale.bind(NS)
            return [{
              id: 'deleteArchived',
              label: t('menu.deleteArchived'),
              icon: { key: ICON_KEY },
              danger: true,
              separatorBefore: true,
              afterContent: true,
              run: () => { openConfirmation(target) },
            }]
          },
        }), 'archive-cleaner: archived session menu action')

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: ICON_KEY,
        }, TrashGlyph))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'archive-cleaner.confirm',
          order: 100,
          locale: NS,
        }, ConfirmOverlay))
      },
    }
  },
})
