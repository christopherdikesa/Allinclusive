# Allinclusive

Allinclusive is a package-first online travel agency. The product being sold is one complete trip assembled from five components:

1. Flights
2. Hotel accommodation
3. Travel insurance
4. Airport / local transfers
5. Tours and activities

The customer searches once, configures the components of one itinerary, reviews a consolidated package price, and should ultimately book and manage that trip in one place.

## Current implementation

- Responsive customer-facing package-first storefront and trip search form.
- Search orchestration API for Nuitee Connect flights, hotel rates, and Experiences.
- Server-only Nuitee client. The API key is never sent to the browser.
- Flight search uses Nuitee's two-leg `/flights/rates` request and requires IATA airport codes in the origin and destination fields (for example `Kinshasa (FIH)`).
- Hotel rates use `/hotels/rates` with destination, dates, guest nationality and occupancy.
- Activities use `/experiences/tours` with destination text search and travel dates.
- Internal estimate for insurance (**$0.89 × travelers × trip days**) and transfers (**$5 × road km × vehicle**) with configurable margin.
- Existing package pricing and provider room-allocation validation engine remains available.

## Important: booking is not complete yet

Search requests are now wired to Nuitee. The storefront currently reports provider response status; it does not yet render selectable normalized offers or complete checkout.

Still required before Allinclusive can accept real bookings:

1. Normalize Nuitee flight journeys, hotel room/rate offers and experience tour results into selectable product cards.
2. Persist selected provider offer IDs and search/session references server-side.
3. Implement provider-specific price verification / availability checks, prebook, payment, booking confirmation, cancellation and refund workflows.
4. Add an actual routing API to calculate road distance and a transfer supplier / dispatch workflow. Do not trust user-entered road distances as confirmed fares.
5. Connect an insurance underwriter / policy issuer. The current $0.89 calculation is an internal estimate, not an insurance policy or binding quote.
6. Add customer accounts, booking history, email/voucher delivery, support workflows and an agency/admin back office.
7. Run end-to-end sandbox tests for every component, then obtain production access and payment configuration.

A booking must not be enabled until all five package components have valid prices, availability / service confirmation, and a defined failure-compensation flow. A partial supplier booking must not be represented as a confirmed complete package.

## Nuitee access

Nuitee Connect uses the `X-API-Key` request header. Keep the key in server-side environment variables only.

- Hotels: Nuitee Connect `POST /hotels/rates`.
- Flights: `POST /flights/rates`; production Flights access must be activated for the account.
- Experiences: `GET /experiences/tours`; Experiences access must be enabled for the account.

Sandbox is for integration testing, not proof of production inventory or pricing. Flights and Experiences have separate account-access requirements. See the [Nuitee Connect documentation](https://docs.nuitee.com/).

## Environment

Copy `.env.example` to `.env.local` and set:

- `NUITEE_API_KEY`
- `NUITEE_BASE_URL` (defaults to the Nuitee Connect v3 API base)

Never expose provider keys in `NEXT_PUBLIC_*` variables or browser code.

## Development

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
```
