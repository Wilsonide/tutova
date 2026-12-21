# Tutova frontend targeted updates — December 2026

- Email verification failure state now asks for the account email and offers a public, non-enumerating resend action.
- Expired referee invitations show a **Resend invitation** action in tutor onboarding.
- Logout removes query parameters and hash fragments and navigates to a clean root URL.
- A global authenticated WebSocket connection listens for new notifications, refreshes the header unread badge and notification page, and reconnects with exponential backoff.

The existing Next.js app structure and API client remain in place. `.env.local` is intentionally not included in the archive; retain your local copy.
