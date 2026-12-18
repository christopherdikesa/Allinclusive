import test from "node:test";
import assert from "node:assert/strict";
import { calculateEstimate, allocateRooms, validateManualAllocation } from "../lib/package-engine";

test("insurance is charged per traveler per day", () => {
  const result = calculateEstimate({ travelers:[{id:"a",type:"adult"},{id:"b",type:"adult"},{id:"c",type:"child",age:8}], days:5 });
  assert.equal(result.lines[0].total, 13.35);
});

test("outbound and return transfers are priced as separate legs", () => {
  const result = calculateEstimate({
    travelers:[{id:"a",type:"adult"}], days:2,
    transferLegs:[{distanceKm:10,vehicles:1},{distanceKm:12,vehicles:1}]
  });
  assert.equal(result.lines[1].total, 110);
});

test("margin is applied after internal component subtotal", () => {
  const result = calculateEstimate({travelers:[{id:"a",type:"adult"}],days:1,marginPercent:10});
  assert.equal(result.subtotal,0.89);
  assert.equal(result.margin,0.09);
  assert.equal(result.total,0.98);
});

test("automatic room allocation obeys provider occupancy rules", () => {
  const travelers=[{id:"a",type:"adult" as const},{id:"b",type:"adult" as const},{id:"c",type:"child" as const,age:7}];
  const rules=[{code:"DBL",maxOccupants:2,maxAdults:2,maxChildren:1,maxInfants:0},{code:"FAM",maxOccupants:3,maxAdults:2,maxChildren:2,maxInfants:1}];
  const allocation=allocateRooms(travelers,rules);
  assert.equal(allocation.flatMap(x=>x.travelerIds).length,3);
  assert.ok(allocation.every(x=>rules.some(r=>r.code===x.roomCode)));
});

test("manual room assignment rejects an over-capacity room", () => {
  const travelers=[{id:"a",type:"adult" as const},{id:"b",type:"adult" as const},{id:"c",type:"child" as const,age:7}];
  assert.throws(()=>validateManualAllocation(travelers,[{code:"DBL",maxOccupants:2,maxAdults:2,maxChildren:0,maxInfants:0}],[{roomCode:"DBL",travelerIds:["a","b","c"]}]));
});
