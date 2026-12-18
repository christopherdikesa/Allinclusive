import { NextRequest, NextResponse } from "next/server";
import { nuiteeRequest, providerError } from "@/lib/nuitee";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchInput = {
  origin?: string;
  destination?: string;
  departureDate?: string;
  returnDate?: string;
  adults?: number;
  childAges?: number[];
  nationality?: string;
  residence?: string;
  currency?: string;
};

const isoDate = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const countryCode = (value: unknown) => typeof value === "string" && /^[A-Z]{2}$/.test(value);
const iataCode = (value: unknown) => typeof value === "string" && /^[A-Z]{3}$/.test(value);

function cityAndIata(value: string) {
  const match = value.trim().match(/\(([A-Za-z]{3})\)\s*$/);
  return { city: value.replace(/\s*\([A-Za-z]{3}\)\s*$/, "").trim(), iata: match?.[1]?.toUpperCase() || "" };
}

export async function POST(request: NextRequest) {
  try {
    const input = await request.json() as SearchInput;
    const origin = cityAndIata(input.origin || "");
    const destination = cityAndIata(input.destination || "");
    const adults = Number(input.adults);
    const childAges = Array.isArray(input.childAges) ? input.childAges.map(Number) : [];
    const nationality = (input.nationality || "").toUpperCase();
    const residence = (input.residence || "").toUpperCase();
    const currency = (input.currency || "USD").toUpperCase();

    if (!origin.city || !destination.city || !isoDate(input.departureDate) || !isoDate(input.returnDate) ||
      Date.parse(input.returnDate!) <= Date.parse(input.departureDate!)) {
      return NextResponse.json({ error: "Origin, destination and a valid date range are required." }, { status: 400 });
    }
    if (!Number.isInteger(adults) || adults < 1 || adults > 12 || childAges.length > 8 ||
      childAges.some(age => !Number.isInteger(age) || age < 0 || age > 17)) {
      return NextResponse.json({ error: "Invalid passenger counts or child ages." }, { status: 400 });
    }
    if (!countryCode(nationality) || !countryCode(residence) || !/^[A-Z]{3}$/.test(currency)) {
      return NextResponse.json({ error: "Nationality, residence or currency code is invalid." }, { status: 400 });
    }

    const hotelOccupancy = [{ adults, children: childAges }];
    const hotelTask = () => nuiteeRequest("/hotels/rates", {
      method: "POST",
      body: JSON.stringify({
        cityName: destination.city,
        occupancies: hotelOccupancy,
        currency,
        guestNationality: nationality,
        checkin: input.departureDate,
        checkout: input.returnDate,
        roomMapping: true,
        maxRatesPerHotel: 3,
        timeout: 12,
      }),
    });

    const flightTask = () => {
      if (!iataCode(origin.iata) || !iataCode(destination.iata)) {
        throw new Error("Flight search needs IATA airport codes. Enter cities like Kinshasa (FIH) and Dubai (DXB).");
      }
      return nuiteeRequest("/flights/rates", {
        method: "POST",
        body: JSON.stringify({
          legs: [
            { origin: origin.iata, destination: destination.iata, date: input.departureDate, direction: "OUTBOUND" },
            { origin: destination.iata, destination: origin.iata, date: input.returnDate, direction: "INBOUND" },
          ],
          adults,
          ...(childAges.length ? { children: childAges.length, childrenAges: childAges } : {}),
          currency,
          country: residence,
          sort: { sortBy: "price", sortOrder: "asc" },
        }),
      });
    };

    const experienceTask = () => {
      const params = new URLSearchParams({
        language: "en",
        currency,
        textSearch: destination.city,
        "dateRange[from]": input.departureDate!,
        "dateRange[to]": input.returnDate!,
        "pagination[limit]": "20",
        "pagination[offset]": "0",
        "sort[field]": "popularity",
      });
      return nuiteeRequest(`/experiences/tours?${params.toString()}`);
    };

    // Defer each supplier invocation so synchronous validation errors (for example,
    // missing IATA codes) are captured as that supplier's rejection rather than
    // escaping before Promise.allSettled can isolate the provider failures.
    const tasks = await Promise.allSettled([
      Promise.resolve().then(flightTask),
      Promise.resolve().then(hotelTask),
      Promise.resolve().then(experienceTask),
    ]);
    const keys = ["flights", "hotels", "experiences"] as const;
    const results = Object.fromEntries(tasks.map((task, index) => [
      keys[index],
      task.status === "fulfilled"
        ? { status: "ok", data: task.value }
        : providerError(task.reason),
    ]));
    return NextResponse.json({
      search: { origin: input.origin, destination: input.destination, departureDate: input.departureDate, returnDate: input.returnDate, adults, childAges, currency },
      results,
      searchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[package-search] Invalid request", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid search request." }, { status: 400 });
  }
}
