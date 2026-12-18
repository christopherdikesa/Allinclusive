import { NextRequest, NextResponse } from "next/server";
import { calculateEstimate, type Traveler, type TransferLeg } from "@/lib/package-engine";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body || !Array.isArray(body.travelers) || !body.trip) return NextResponse.json({error:"trip and travelers are required"},{status:400});
    const trip=body.trip as Record<string,string>;
    if (!trip.destination?.trim() || !trip.origin?.trim()) return NextResponse.json({error:"Origin and destination are required"},{status:400});
    if (!/^[A-Z]{2}$/.test(trip.nationality||"") || !/^[A-Z]{2}$/.test(trip.residence||"")) return NextResponse.json({error:"Nationality and residence must be ISO alpha-2 country codes"},{status:400});
    if (!["automatic","manual","both"].includes(trip.roomSelectionMode||"")) return NextResponse.json({error:"Invalid room selection mode"},{status:400});
    const departure=Date.parse(trip.departureDate||""), returning=Date.parse(trip.returnDate||"");
    if (!Number.isFinite(departure)||!Number.isFinite(returning)||returning<=departure) return NextResponse.json({error:"A valid return date after departure is required"},{status:400});
    const days=Math.round((returning-departure)/86400000);
    const travelers=body.travelers as Traveler[];
    if (travelers.length>35 || travelers.some(t=>!t || !t.id || !["adult","child","infant"].includes(t.type) || (t.type==="child" && (!Number.isInteger(t.age)||t.age!<0||t.age!>17)))) {
      return NextResponse.json({error:"Invalid traveler list or missing child age"},{status:400});
    }
    const estimate=calculateEstimate({travelers,days,transferLegs:Array.isArray(body.transferLegs)?body.transferLegs as TransferLeg[]:[],marginPercent:Number(body.marginPercent??0)});
    return NextResponse.json({...estimate,trip,status:"estimate_only",supplierComponents:["flight","hotel","activity"],supplierPricingStatus:"not_connected"});
  } catch(error) {
    return NextResponse.json({error:error instanceof Error?error.message:"Invalid estimate request"},{status:400});
  }
}