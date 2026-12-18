# Allinclusive

Dynamic travel-package platform for travel agencies. The application separates supplier-backed inventory (flights, hotels and experiences) from internal services (transfers, insurance and margin).

## Implemented
- Next.js package estimate interface with trip dates, origin/destination, nationality/residence, traveler counts and per-child ages.
- Internal pricing engine: insurance = **$0.89 × travelers × trip days**; transfers = **$5 × road km × vehicle**, calculated independently for outbound and return legs.
- Automatic and manual room-allocation validation functions. They require exact room occupancy constraints returned by the hotel/provider; no generic room capacity is assumed.
- Supabase package data model: searches, travelers, room requests/occupants, quotes, quote lines, provider results, price snapshots, provider bookings and room allocations.
- Organization-scoped RLS on package records.

## Run locally
```bash
cp .env.example .env.local
npm install
npm run dev
```

## Supplier integration status
The current UI and API calculate internal costs only. Live Nuitee Connect flights/hotels and Nuitee Experiences are **not connected yet**. No supplier API contract or credentials were available in this repository, so no endpoint or booking behavior has been fabricated. Add server-only adapters using the enabled Nuitee account documentation and credentials. Never expose provider secrets in browser code.

Before production booking:
1. Connect and test flight, hotel and experiences search adapters.
2. Revalidate price and availability immediately before booking/payment.
3. Add a routing provider to calculate actual road distances; do not trust a browser-entered distance for a confirmed booking.
4. Connect authenticated Supabase sessions and agency onboarding; authorize every write by organization membership.
5. Persist supplier result snapshots and expiry times, then implement provider booking and cancellation workflows.
6. Run sandbox end-to-end tests and payment reconciliation.

## Room occupancy
Fetch occupancy constraints for each room/rate plan from the provider. Use `allocateRooms` for automatic assignment or `validateManualAllocation` for customer-selected rooms. Keep the room/rate-plan price intact; never divide it by traveler count.

## Database
Supabase project: `luce agent` (`hanqcwxmlmklikeoybif`). Package schema changes were applied additively to the existing database. Existing tables were retained.