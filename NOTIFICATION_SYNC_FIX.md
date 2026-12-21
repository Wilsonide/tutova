# Notification synchronization update

- Notification unread count now lives in the authenticated root provider and is shared by the public header, dashboard shell, and notification centre.
- The WebSocket stream updates that shared state from backend unread-count snapshots. New notification events trigger an authoritative REST reconciliation instead of blindly incrementing a client counter, preventing duplicate/replayed events from inflating the badge.
- Reconnect triggers both an unread-count refresh and a notification-list reconciliation. The notification centre reloads its page data when it is open.
- Mark-read and mark-all-read update the shared count immediately, then reconcile against the backend response.
- The count is reset and in-flight refresh responses invalidated when the authenticated user changes or signs out.
- The backend WebSocket sends an authoritative unread count on connection and whenever the aggregate changes, including reads performed in another tab/device. It continues polling the database so notifications created by any API worker are observed.
- WebSocket notification paging uses `(created_at, id)` ordering so batches larger than 100 rows with equal timestamps are not skipped.

The frontend build/typecheck could not be completed in this environment because dependency installation timed out and `node_modules` is absent. Backend notification router syntax was checked with `py_compile`.
