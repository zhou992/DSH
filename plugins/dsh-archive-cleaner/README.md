# Archive cleaner

Adds **Permanently delete archived session…** to the `•••` menu of an archived session. It removes that session and its subagent and side-conversation histories from DSH's session storage. Workspace folders and the files in them are not touched.

## Usage

1. In the sidebar, open **Filter sessions** and choose **Archived only** (or **All conversations (show archived)**).
2. Open the archived session's `•••` menu.
3. Choose **Permanently delete archived session…** at the bottom of the menu.
4. Review the confirmation and choose **Delete permanently**.

The action is absent from every non-archived session. The Host checks the archived state again before deleting. This operation cannot be undone.

## Requirements and limits

- Only archived sessions can be deleted; a session that is no longer archived is refused without changes.
- The storage backend must support permanent deletion. DSH's JSONL session store does; SQLite does not.
- Deleting a session removes its subagent and side-conversation descendants, but keeps ordinary forks.
- If the session is open in another window or process, DSH refuses the deletion. Close that holder and try again.
- A session deletion can stop work running for the session before removing its history; stopped work does not resume.
- DSH's public API checks the archived state and deletes in separate steps. Unarchiving the session from another window while a deletion is already in progress can therefore still result in deletion; avoid concurrent archive changes during that time.
- This plugin adds no agent tool. Permanent deletion stays an explicit user action in the Web UI.

## Implementation

The Host registers the authenticated owner-only route `POST /api/archive-cleaner.delete`. It accepts `{ "sessionId": "..." }`, verifies membership in `workspaceRegistry.archivedSessionIds`, and calls `workspaceRegistry.deleteSession(sessionId)`. The Client registers a structured context-menu contribution that appears only for archived sessions and a shell overlay confirmation dialog.

DSH version used for this bundle: `0.4.0-rc.1`.
