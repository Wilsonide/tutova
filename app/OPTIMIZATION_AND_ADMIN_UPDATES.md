# Tutova frontend admin and workflow updates

- Admin navigation now links directly to separate tutor management, verification, payments/payouts, and tutoring requests pages. The old in-page admin section switcher was removed.
- Tutor management now defaults to All tutors and includes a Verified tutors filter, while retaining account-status filters and activation/suspension/deactivation controls.
- Admin data loading is scoped to the current admin section instead of loading tutor, verification, payout, and refund datasets on every admin route.
- Tutor directory requests use a larger page size to reduce pagination round trips while retaining the existing UI pagination.
- Learner and admin request lists now order requests newest-first, rather than prioritizing older accepted/booked requests above newly submitted requests.
- After a learner submits a request, the refreshed request history is brought into view. Tutor responses and lesson bookings continue to render within the existing request workflow.

Validation performed:
- TypeScript/TSX syntax transpilation completed without syntax diagnostics.
- A full Next.js typecheck/build was not run because frontend dependencies were not installed in this working environment.

## Tutor onboarding reminder and request workflow update (December 2026)
- Added an administrator action on incomplete tutor profiles to queue an onboarding completion reminder.
- The reminder uses the existing onboarding email template and onboarding URL; delivery is handled as a FastAPI background task.
- Requests remain sorted newest-first, and lesson bookings retain workflow-priority sorting so actionable bookings are surfaced before completed/cancelled history.
- Existing request and lesson booking forms already use dropdown controls for their enumerated choices; the subject picker uses the browser's native suggestion dropdown to retain quick search without adding a heavier UI dependency.
