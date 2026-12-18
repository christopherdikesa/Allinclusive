"use client";
import { FormEvent, useState } from "react";
type Result = { total:number; currency:string; subtotal:number; margin:number; lines:{code:string;quantity:number;unitPrice:number;total:number}[]; days:number; insuredPeople:number };
export default function Home() {
  const [busy,setBusy]=useState(false), [result,setResult]=useState<Result|null>(null), [error,setError]=useState("");
  const [childCount,setChildCount]=useState(0);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setResult(null);
    const f=new FormData(e.currentTarget);
    const adults=Number(f.get("adults")), infants=Number(f.get("infants"));
    const travelers:{id:string;type:"adult"|"child"|"infant";age?:number}[]=[];
    for(let i=0;i<adults;i++) travelers.push({id:`adult-${i+1}`,type:"adult"});
    for(let i=0;i<childCount;i++) travelers.push({id:`child-${i+1}`,type:"child",age:Number(f.get(`childAge${i+1}`))});
    for(let i=0;i<infants;i++) travelers.push({id:`infant-${i+1}`,type:"infant"});
    const transferLegs=[{distanceKm:Number(f.get("outboundKm")||0),vehicles:Number(f.get("outboundVehicles")||0)},{distanceKm:Number(f.get("inboundKm")||0),vehicles:Number(f.get("inboundVehicles")||0)}];
    const trip={destination:String(f.get("destination")),origin:String(f.get("origin")),nationality:String(f.get("nationality")).toUpperCase(),residence:String(f.get("residence")).toUpperCase(),departureDate:String(f.get("departure")),returnDate:String(f.get("return")),roomSelectionMode:String(f.get("rooms"))};
    try {
      const response=await fetch("/api/package/estimate",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({trip,travelers,transferLegs,marginPercent:Number(f.get("margin")||0)})});
      const data=await response.json(); if(!response.ok) throw new Error(data.error||"Unable to calculate estimate"); setResult(data);
    } catch(err) { setError(err instanceof Error?err.message:"Unexpected error"); } finally { setBusy(false); }
  }
  return <main className="shell">
    <header className="top"><div className="brand">allinclusive<span style={{color:"#8793a1"}}>.</span></div><span className="pill">TRAVEL PACKAGE BUILDER</span></header>
    <section className="hero"><div className="eyebrow">One trip. One package.</div><h1>Build a trip that fits.</h1><p>Define the trip and travelers, then calculate the internal services. Supplier search and booking are separate live integrations.</p></section>
    <form className="panel" onSubmit={submit}>
      <h2 className="section-title" style={{marginTop:0}}>Trip details</h2><div className="grid">
        <div className="field"><label>Destination city</label><input name="destination" placeholder="e.g. Dubai" required /></div>
        <div className="field"><label>Departure city</label><input name="origin" placeholder="e.g. Kinshasa" required /></div>
        <div className="field"><label>Departure date</label><input type="date" name="departure" required /></div>
        <div className="field"><label>Return date</label><input type="date" name="return" required /></div>
        <div className="field"><label>Nationality (ISO country code)</label><input name="nationality" placeholder="CD" minLength={2} maxLength={2} required /></div>
        <div className="field"><label>Country of residence (ISO code)</label><input name="residence" placeholder="CD" minLength={2} maxLength={2} required /></div>
      </div>
      <h2 className="section-title">Travelers</h2><div className="grid">
        <div className="field"><label>Adults</label><input name="adults" type="number" min="1" max="20" defaultValue="2" required /></div>
        <div className="field"><label>Children</label><input name="children" type="number" min="0" max="10" value={childCount} onChange={e=>setChildCount(Math.max(0,Math.min(10,Number(e.target.value)||0)))} /></div>
        <div className="field"><label>Infants</label><input name="infants" type="number" min="0" max="5" defaultValue="0" /></div>
        <div className="field"><label>Room selection preference</label><select name="rooms"><option value="both">Automatic or manual</option><option value="automatic">Automatic allocation</option><option value="manual">Choose rooms manually</option></select></div>
        {Array.from({length:childCount},(_,i)=><div className="field" key={i}><label>Child {i+1} age</label><input name={`childAge${i+1}`} type="number" min="0" max="17" required /></div>)}
      </div>
      <p className="hint">Room allocation is performed only after the hotel returns its exact room occupancy rules. This estimate does not reserve rooms.</p>
      <h2 className="section-title">Internal services</h2><div className="grid">
        <div className="field"><label>Outbound road distance (km)</label><input name="outboundKm" type="number" min="0" step="0.1" defaultValue="0" /></div>
        <div className="field"><label>Outbound vehicles</label><input name="outboundVehicles" type="number" min="0" step="1" defaultValue="0" /></div>
        <div className="field"><label>Return road distance (km)</label><input name="inboundKm" type="number" min="0" step="0.1" defaultValue="0" /></div>
        <div className="field"><label>Return vehicles</label><input name="inboundVehicles" type="number" min="0" step="1" defaultValue="0" /></div>
        <div className="field"><label>Sales margin (%)</label><input name="margin" type="number" min="0" max="100" step="0.1" defaultValue="0" /></div>
      </div>
      <p className="hint">Insurance: $0.89 per traveler per day. Transfer: $5 per road km per vehicle, calculated independently for each leg.</p>
      <button className="btn" disabled={busy}>{busy?"Calculating…":"Calculate internal estimate"}</button>
      {error&&<p className="error">{error}</p>}
      {result&&<div className="result"><div className="eyebrow">Internal estimate only · {result.days} days · {result.insuredPeople} travelers</div><strong>{result.currency} {result.total.toFixed(2)}</strong><p>Subtotal: {result.subtotal.toFixed(2)} · Margin: {result.margin.toFixed(2)}</p>{result.lines.map(line=><p key={line.code}>{line.code}: {line.quantity} × {line.unitPrice.toFixed(2)} = {line.total.toFixed(2)}</p>)}<p className="hint">Flights, hotels and activities are excluded until live supplier prices are retrieved and revalidated.</p></div>}
    </form>
    <p className="hint" style={{marginTop:24}}>No availability, fare or room is guaranteed until provider revalidation at booking.</p>
  </main>;
}