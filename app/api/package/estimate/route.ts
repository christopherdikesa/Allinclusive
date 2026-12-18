import { NextRequest, NextResponse } from "next/server";
import { calculateEstimate, type Traveler, type TransferLeg } from "@/lib/package-engine";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body || !Array.isArray(body.travelers)) return NextResponse.json({error:"travelers array is required"}, {status:400});
    const estimate = calculateEstimate({
      travelers: body.travelers as Traveler[], days: Number(body.days),
      transferLegs: Array.isArray(body.transferLegs) ? body.transferLegs as TransferLeg[] : undefined,
      transferDistanceKm: Number(body.transferDistanceKm ?? 0),
      transferVehicles: Number(body.transferVehicles ?? 0), marginPercent: Number(body.marginPercent ?? 0)
    });
    return NextResponse.json({...estimate,status:"estimate_only",supplierComponents:["flight","hotel","activity"],supplierPricingStatus:"not_connected"});
  } catch (error) {
    return NextResponse.json({error:error instanceof Error?error.message:"Invalid estimate request"},{status:400});
  }
}