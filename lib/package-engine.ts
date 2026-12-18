export type Traveler = { id: string; type: "adult" | "child" | "infant"; age?: number };
export type RoomRules = { code: string; maxOccupants: number; maxAdults: number; maxChildren: number; maxInfants: number; maxChildAge?: number };
export type RoomAssignment = { roomCode: string; travelerIds: string[] };
export type TransferLeg = { distanceKm: number; vehicles: number };
export type PackageEstimateInput = {
  travelers: Traveler[]; days: number; transferLegs?: TransferLeg[];
  transferDistanceKm?: number; transferVehicles?: number;
  insuranceRate?: number; transferRatePerKm?: number; transferMinimum?: number; marginPercent?: number;
};
export type EstimateLine = { code: string; quantity: number; unitPrice: number; total: number; currency: "USD" };
const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateEstimate(input: PackageEstimateInput) {
  if (!Number.isInteger(input.days) || input.days < 1 || input.days > 365) throw new Error("days must be between 1 and 365");
  if (!input.travelers.length || !input.travelers.some(t => t.type === "adult")) throw new Error("At least one adult traveler is required");
  if (input.travelers.some(t => !t.id || !["adult", "child", "infant"].includes(t.type))) throw new Error("Invalid traveler");
  const insuranceRate = input.insuranceRate ?? 0.89;
  const transferRate = input.transferRatePerKm ?? 5;
  const minimum = input.transferMinimum ?? 0;
  const marginPercent = input.marginPercent ?? 0;
  const legs = input.transferLegs ?? [{ distanceKm: input.transferDistanceKm ?? 0, vehicles: input.transferVehicles ?? 0 }];
  for (const n of [insuranceRate, transferRate, minimum, marginPercent, ...legs.flatMap(l => [l.distanceKm, l.vehicles])]) {
    if (!Number.isFinite(n) || n < 0) throw new Error("Pricing values must be finite and non-negative");
  if (legs.some(l => !Number.isInteger(l.vehicles))) throw new Error("Vehicle counts must be whole numbers");
  }
  if (marginPercent > 100) throw new Error("marginPercent cannot exceed 100");
  const insuredPeople = input.travelers.length;
  const insurance = money(insuredPeople * input.days * insuranceRate);
  const transfer = money(legs.reduce((sum, leg) => sum + Math.max(leg.distanceKm * transferRate, minimum) * leg.vehicles, 0));
  const totalVehicles = legs.reduce((sum, leg) => sum + leg.vehicles, 0);
  const lines: EstimateLine[] = [
    { code: "insurance", quantity: insuredPeople * input.days, unitPrice: insuranceRate, total: insurance, currency: "USD" },
    { code: "transfer", quantity: totalVehicles, unitPrice: totalVehicles ? money(transfer / totalVehicles) : 0, total: transfer, currency: "USD" }
  ];
  const subtotal = money(insurance + transfer);
  const margin = money(subtotal * marginPercent / 100);
  return { currency: "USD" as const, lines, subtotal, marginPercent, margin, total: money(subtotal + margin), insuredPeople, days: input.days };
}

/** Allocate only against room rules returned by the hotel/provider. No universal room capacity is assumed. */
export function allocateRooms(travelers: Traveler[], rooms: RoomRules[]): RoomAssignment[] {
  if (!travelers.length || !rooms.length) throw new Error("Travelers and provider room rules are required");
  const ordered = [...travelers].sort((a, b) => {
    const rank = (t: Traveler) => t.type === "adult" ? 0 : t.type === "child" ? 1 : 2;
    return rank(a) - rank(b) || (b.age ?? 0) - (a.age ?? 0);
  });
  const bins: Traveler[][] = rooms.map(() => []);
  const canFit = (room: RoomRules, group: Traveler[]) => {
    const adults = group.filter(t => t.type === "adult").length;
    const children = group.filter(t => t.type === "child").length;
    const infants = group.filter(t => t.type === "infant").length;
    return group.length <= room.maxOccupants && adults <= room.maxAdults &&
      children <= room.maxChildren && infants <= room.maxInfants &&
      group.every(t => t.type !== "child" || room.maxChildAge === undefined || (t.age ?? Infinity) <= room.maxChildAge);
  };
  function place(index: number): boolean {
    if (index === ordered.length) return true;
    const traveler = ordered[index];
    for (let i = 0; i < rooms.length; i++) {
      if (!canFit(rooms[i], [...bins[i], traveler])) continue;
      bins[i].push(traveler);
      if (place(index + 1)) return true;
      bins[i].pop();
    }
    return false;
  }
  if (!place(0)) throw new Error("No valid room allocation exists for the provider's occupancy rules");
  return bins.flatMap((group, i) => group.length ? [{ roomCode: rooms[i].code, travelerIds: group.map(t => t.id) }] : []);
}

export function validateManualAllocation(travelers: Traveler[], rules: RoomRules[], assignments: RoomAssignment[]) {
  const ids = assignments.flatMap(a => a.travelerIds);
  if (ids.length !== travelers.length || new Set(ids).size !== ids.length || travelers.some(t => !ids.includes(t.id))) {
    throw new Error("Each traveler must be assigned to exactly one room");
  }
  for (const assignment of assignments) {
    const rule = rules.find(r => r.code === assignment.roomCode);
    if (!rule) throw new Error(`Unknown provider room code: ${assignment.roomCode}`);
    const group = assignment.travelerIds.map(id => travelers.find(t => t.id === id)!);
    const adults = group.filter(t => t.type === "adult").length;
    const children = group.filter(t => t.type === "child").length;
    const infants = group.filter(t => t.type === "infant").length;
    if (group.length > rule.maxOccupants || adults > rule.maxAdults || children > rule.maxChildren || infants > rule.maxInfants ||
      group.some(t => t.type === "child" && rule.maxChildAge !== undefined && (t.age ?? Infinity) > rule.maxChildAge)) {
      throw new Error(`Room ${rule.code} violates provider occupancy rules`);
    }
  }
  return assignments;
}