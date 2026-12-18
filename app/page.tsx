"use client";
import { FormEvent, useState } from "react";

type Result = { total: number; currency: string; subtotal: number; margin: number; lines: { code: string; quantity: number; unitPrice: number; total: number }[] };
export default function Home() {
  const [busy,setBusy]=useState(false); const [result,setResult]=useState<Result|null>(null); const [error,setError]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setResult(null);
    const f=new FormData(e.currentTarget);
    const adults=Number(f.get("adults")); const children=Number(f.get("children")); const infants=Number(f.get("infants"));
    const travelers=[...Array(adults)].map((_,i)=>({id:`adult-${i+1}`,type:"adult"}));
    for(let i=0;i<children;i++) travelers.push({id:`child-${i+1}`,type:"child",age:Number(f.get(`childAge${i+1}")||0)} as never);
    for(let i=0;i<infants;i++) travelers.push({id:`infant-${i+1}`,type:"infant"} as never);
    const departure=new Date(String(f.get("departure"))); const returning=new Date(String(f.get("return")));
    const days=Math.ceil((returning.getTime()-departure.getTime())/86400000);
    try {
      const response=await fetch("/api/package/estimate",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({travelers,days,transferDistanceKm:Number(f.get("distance")||0),transferVehicles:Number(f.get("vehicles")||0),marginPercent:Number(f.get("margin")||0)})});
      const data=await response.json(); if(!response.ok) throw new Error(data.error||"Unable to calculate estimate"); setResult(data);
    } catch(err) { setError(err instanceof Error?err.message:"Unexpected error"); } finally { setBusy(false); }
  }
  return <main className="shell">
    <header className="top"><div className="brand">allinclusive<span style={{color:"#8793a1"}}>.</span></div><span className="pill">TRAVEL PACKAGE BUILDER</span></header>
    <section className="hero"><div className="eyebrow">One trip. One package.</div><h1>Build a trip that fits.</h1><p>Combine flights, stays, experiences, transfers and insurance. Start with traveler details and calculate the internal package costs.</p></section>
    <form className="panel" onSubmit={submit}>
      <h2 className="section-title" style={{marginTop:0}}>Trip details</h2><div className="grid">
        <div className="field"><label>Destination city</label><input name="destination" placeholder="e.g. Dubai" required /></div>
        <div className="field"><label>Departure city</label><input name="origin" placeholder="e.g. Kinshasa" required /></div>
        <div className="field"><label>Departure date</label><input type="date" name="departure" required /></div>
        <div className="field"><label>Return date</label><input type="date" name="return" required /></div>
        <div className="field"><label>Nationality (ISO country code)</label><input name="nationality" placeholder="CD" maxLength={2} required /></div>
        <div className="field"><label>Country of residence (ISO code)</label><input name="residence" placeholder="CD" maxLength={2} required /></div>
      </div>
      <h2 className="section-title">Travelers</h2><div className="grid">
        <div className="field"><label>Adults</label><input name="adults" type="number" min="1" max="20" defaultValue="2" required /></div>
        <div className="field"><label>Children</label><input name="children" type="number" min="0" max="10" defaultValue="0" /></div>
        <div className="field"><label>Infants</label><input name="infants" type="number" min="0" max="5" defaultValue="0" /></div>
        <div className="field"><label>Room selection</label><select name="rooms"><option value="both">Automatic or manual</option><option value="automatic">Automatic allocation</option><option value="manual">Choose rooms manually</option></select></div>
      </div>
      <p className="hint">Children's exact ages and provider room rules are required before hotel room allocation. This first estimate does not reserve rooms.</p>
      <h2 className="section-title">Internal services</h2><div className="grid">
        <div className="field"><label>Transfer road distance (km, one way)</label><input name="distance" type="number" min="0" step="0.1" defaultValue="0" /></div>
        <div className="field"><label>Vehicles per transfer leg</label><input name="vehicles" type="number" min="0" step="1" defaultValue="0" /></div>
        <div className="field"><label>Sales margin (%)</label><input name="margin" type="number" min="0" max="100" step="0.1" defaultValue="0" /></div>
      </div>
      <p className="hint">Insurance is calculated at $0.89 per traveler per day. Transfers are $5/km/vehicle. Enter a road distance returned by a routing service; round trips must be priced as two separate legs.</p>
      <button className="btn" disabled={busy}>{busy?"Calculating…":"Calculate internal estimate"}</button>
      {error&&<p className="error">{error}</p>}
      {result&&<div className="result"><div className="eyebrow">Internal estimate only</div><strong>{result.currency} {result.total.toFixed(2)}</strong><p>Subtotal: {result.subtotal.toFixed(2)} · Margin: {result.margin.toFixed(2)}</p>{result.lines.map(line=><p key={line.code}>{line.code}: {line.quantity} × {line.unitPrice.toFixed(2)} = {line.total.toFixed(2)}</p>)}<p className="hint">Flights, hotels and activities are not included until live supplier prices are retrieved and revalidated.</p></div>}
    </form>
    <p className="hint" style={{marginTop:24}}>Supplier availability and prices are not guaranteed until revalidated at booking.</p>
  </main>;
}