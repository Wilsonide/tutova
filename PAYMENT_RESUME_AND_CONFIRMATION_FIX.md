# Payment resume and booking confirmation adjustment

- The Agreements page routes a learner with a prior pending/failed attempt to Payment History.
- The Payments page provides Resume Payment for pending attempts and Try Payment Again for failed attempts. Each action calls the backend so it can reuse or safely replace the payment attempt.
- The callback page directs pending/failed users to Payment History.
- The Lessons workspace excludes unpaid pending bookings; these remain accessible from Requests and Agreements until payment is successful.
