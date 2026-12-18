"use client";

import { FormEvent, useMemo, useState } from "react";

type ComponentKey = "flight" | "hotel" | "insurance" | "transfer" | "activities";
type ProviderStatus = "connected" | "not_configured";
const components: { key: ComponentKey; title: string; subtitle: string; icon: string; required: boolean }[] = [
  { key: "flight", title: "Flights", subtitle: "Round-trip airfare", icon: "✈", required: true },
  { key: "hotel", title: "Hotel", subtitle: "Stay and room selection", icon: "⌂", required: true },
  { key: "insurance", title: "Travel insurance", subtitle: "Protection for every traveler", icon: "＋", required: true },
  { key: "transfer", title: "Private transfers", subtitle: "Airport pickup and drop-off", icon: "↗", required: true },
  { key: "activities", title: "Experiences", subtitle: "Tours, tickets and activities", icon: "◎", required: true },
];

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export default function Home() {
  const [destination, setDestination] = useState("");
  const [origin, setOrigin] = useState("Kinshasa (FIH)");
  const [departure, setDeparture] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [childAges, setChildAges] = useState<number[]>([]);
  const [rooms, setRooms] = useState(1);
  const [activeTab, setActiveTab] = useState<ComponentKey>("flight");
  const [searched, setSearched] = useState(false);
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [includeTransfer, setIncludeTransfer] = useState(true);
  const [outboundKm, setOutboundKm] = useState(0);
  const [returnKm, setReturnKm] = useState(0);
  const [vehicles, setVehicles] = useState(1);
  const [margin, setMargin] = useState(12);
  const [notice, setNotice] = useState("");

  const days = useMemo(() => {
    if (!departure || !returnDate) return 0;
    return Math.max(0, Math.ceil((new Date(returnDate).getTime() - new Date(departure).getTime()) / 86400000));
  }, [departure, returnDate]);
  const travelers = adults + children;
  const insurance = includeInsurance ? travelers * days * 0.89 : 0;
  const transfers = includeTransfer ? (outboundKm + returnKm) * vehicles * 5 : 0;
  const subtotal = insurance + transfers;
  const total = subtotal * (1 + margin / 100);

  function updateChildren(count: number) {
    const next = Math.max(0, Math.min(8, count));
    setChildren(next);
    setChildAges(current => Array.from({ length: next }, (_, i) => current[i] ?? 8));
  }

  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!destination.trim() || !departure || !returnDate || days < 1) {
      setNotice("Choose a destination and valid travel dates before continuing.");
      return;
    }
    if (childAges.some(age => age < 0 || age > 17)) {
      setNotice("Enter a valid age for every child.");
      return;
    }
    setNotice("");
    setSearched(true);
  }

  const selected = components.find(c => c.key === activeTab)!;

  return (
    <main className="app-shell">
      <header className="nav">
        <a className="wordmark" href="#" aria-label="Allinclusive home">allinclusive<span>.</span></a>
        <nav className="nav-links"><a href="#how-it-works">How it works</a><a href="#package">Your package</a></nav>
        <a className="nav-cta" href="#builder">Plan a trip <span>↗</span></a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> THE COMPLETE TRIP, IN ONE BOOKING</div>
          <h1>Everything you need.<br /><em>One journey.</em></h1>
          <p>Flights, stays, airport transfers, travel insurance and experiences — brought together in one carefully built travel package.</p>
          <div className="hero-proof"><span>✈ Flights</span><i /> <span>⌂ Hotels</span><i /> <span>◎ Experiences</span></div>
        </div>
        <div className="hero-art" aria-label="Travel package illustration">
          <div className="sun" />
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-card"><span className="art-card-label">YOUR NEXT ESCAPE</span><strong>One trip.<br />All included.</strong><div className="art-card-footer"><span>FLIGHT + HOTEL + MORE</span><b>↗</b></div></div>
          <div className="floating-chip chip-flight">✈ <span>Flight</span></div>
          <div className="floating-chip chip-stay">⌂ <span>Stay</span></div>
          <div className="floating-chip chip-explore">◎ <span>Explore</span></div>
        </div>
      </section>

      <section className="booking-wrap" id="builder">
        <div className="booking-heading"><div><span className="section-kicker">START WITH THE BASICS</span><h2>Where are we taking you?</h2></div><span className="step-indicator"><b>01</b> / 03</span></div>
        <form className="search-panel" onSubmit={search}>
          <div className="search-grid">
            <label className="search-field destination-field"><span>DESTINATION</span><div className="field-control"><span className="field-icon">⌖</span><input value={destination} onChange={e => setDestination(e.target.value)} placeholder="Where do you want to go?" required /></div></label>
            <label className="search-field"><span>FLYING FROM</span><div className="field-control"><span className="field-icon">↗</span><input value={origin} onChange={e => setOrigin(e.target.value)} placeholder="Departure city" required /></div></label>
            <label className="search-field"><span>DEPARTURE</span><div className="field-control"><span className="field-icon">▦</span><input type="date" value={departure} onChange={e => setDeparture(e.target.value)} required /></div></label>
            <label className="search-field"><span>RETURN</span><div className="field-control"><span className="field-icon">▦</span><input type="date" min={departure || undefined} value={returnDate} onChange={e => setReturnDate(e.target.value)} required /></div></label>
            <div className="search-field"><span>TRAVELERS</span><div className="field-control"><span className="field-icon">♙</span><div className="counter"><button type="button" onClick={() => setAdults(v => Math.max(1, v - 1))}>−</button><b>{adults} adults</b><button type="button" onClick={() => setAdults(v => Math.min(12, v + 1))}>+</button></div></div></div>
            <div className="search-field"><span>CHILDREN</span><div className="field-control"><span className="field-icon">♧</span><div className="counter"><button type="button" onClick={() => updateChildren(children - 1)}>−</button><b>{children} children</b><button type="button" onClick={() => updateChildren(children + 1)}>+</button></div></div></div>
          </div>
          {children > 0 && <div className="child-ages">{childAges.map((age, i) => <label key={i}>Child {i + 1} age<select value={age} onChange={e => setChildAges(current => current.map((v, n) => n === i ? Number(e.target.value) : v))}>{Array.from({ length: 18 }, (_, n) => <option key={n} value={n}>{n} years</option>)}</select></label>)}</div>}
          <div className="search-bottom"><span className="search-note">✦ Build your package. Choose each part of your journey next.</span><button className="primary-button" type="submit">Build my package <span>→</span></button></div>
          {notice && <p className="form-notice" role="alert">{notice}</p>}
        </form>
      </section>

      {searched && <section className="builder-section" id="package">
        <div className="booking-heading"><div><span className="section-kicker">YOUR TRIP CONFIGURATION</span><h2>Build your package</h2><p className="section-description">{origin} → {destination} · {days} nights · {travelers} travelers</p></div><span className="step-indicator"><b>02</b> / 03</span></div>
        <div className="builder-layout">
          <div className="component-area">
            <div className="component-tabs">{components.map(item => <button type="button" key={item.key} className={activeTab === item.key ? "component-tab active" : "component-tab"} onClick={() => setActiveTab(item.key)}><span>{item.icon}</span>{item.title}{item.required && <b>Required</b>}</button>)}</div>
            <div className="provider-panel">
              <div className="provider-icon">{selected.icon}</div>
              <div className="provider-copy"><span className="status-label"><i /> LIVE INVENTORY NOT CONNECTED</span><h3>{selected.title}</h3><p>{selected.key === "flight" ? "Search real airline fares, compare schedules and select your outbound and return flights." : selected.key === "hotel" ? "Browse available properties, compare room types and select the stay that fits your group." : selected.key === "activities" ? "Discover bookable tours, tickets and local experiences at your destination." : selected.key === "transfer" ? "Add airport pickup and return drop-off with vehicle sizing for your party." : "Add travel protection for every traveler for the full duration of the trip."}</p>
                {(selected.key === "insurance" || selected.key === "transfer") ? <div className="internal-controls">
                  {selected.key === "insurance" ? <label className="toggle-row"><span><b>Include travel insurance</b><small>$0.89 per traveler / day · indicative internal rate</small></span><input type="checkbox" checked={includeInsurance} onChange={e => setIncludeInsurance(e.target.checked)} /></label> :
                  <><label className="toggle-row"><span><b>Include private transfers</b><small>Airport ↔ hotel · $5 per road km per vehicle</small></span><input type="checkbox" checked={includeTransfer} onChange={e => setIncludeTransfer(e.target.checked)} /></label>
                  {includeTransfer && <div className="transfer-inputs"><label>Outbound distance (km)<input type="number" min="0" value={outboundKm} onChange={e => setOutboundKm(Math.max(0, Number(e.target.value)))} /></label><label>Return distance (km)<input type="number" min="0" value={returnKm} onChange={e => setReturnKm(Math.max(0, Number(e.target.value)))} /></label><label>Vehicles<input type="number" min="1" max="10" value={vehicles} onChange={e => setVehicles(Math.max(1, Number(e.target.value)))} /></label></div>}</>}
                </div> : <div className="integration-notice"><span>↗</span><div><b>Supplier connection required</b><small>Live search, availability and booking will appear here once the provider API is configured. No sample inventory or invented prices are shown.</small></div></div>}
              </div>
            </div>
            <div className="provider-footnote">Prices and availability for flights, hotels and activities must be confirmed directly with suppliers before checkout.</div>
          </div>
          <aside className="summary-card">
            <div className="summary-top"><span>PACKAGE SUMMARY</span><b>LIVE ESTIMATE</b></div>
            <h3>{destination}</h3><p>{departure} — {returnDate}</p>
            <div className="summary-divider" />
            <div className="summary-line"><span>Flights</span><b>Awaiting supplier</b></div><div className="summary-line"><span>Hotel</span><b>Awaiting supplier</b></div><div className="summary-line"><span>Experiences</span><b>Awaiting supplier</b></div>
            <div className="summary-divider" />
            <div className="summary-line"><span>Insurance</span><b>{money(insurance)}</b></div><div className="summary-line"><span>Transfers</span><b>{money(transfers)}</b></div>
            <label className="margin-field">Package margin <span><input type="number" min="0" max="100" value={margin} onChange={e => setMargin(Math.max(0, Math.min(100, Number(e.target.value))))} />%</span></label>
            <div className="summary-divider" />
            <div className="total-line"><span>Internal subtotal</span><b>{money(subtotal)}</b></div><div className="total-line grand-total"><span>Current estimate</span><b>{money(total)}</b></div>
            <p className="summary-disclaimer">This is not a final package price. Flight, hotel and activity prices are excluded until live supplier integrations are active.</p>
            <button type="button" className="checkout-button" disabled>Continue to booking <span>→</span></button>
            <span className="checkout-hint">Booking opens when all five components are priced and confirmed.</span>
          </aside>
        </div>
      </section>}

      <section className="how-section" id="how-it-works"><span className="section-kicker">A BETTER WAY TO TRAVEL</span><h2>One package. No loose ends.</h2><div className="benefit-grid"><article><span>01</span><h3>Choose your trip</h3><p>Tell us where you are going, when, and who is coming with you.</p></article><article><span>02</span><h3>Make it yours</h3><p>Bring flights, accommodation, transfers, insurance and experiences into one itinerary.</p></article><article><span>03</span><h3>Book in one place</h3><p>Review the complete price and manage your trip from one booking.</p></article></div></section>
      <footer className="footer"><a className="wordmark" href="#">allinclusive<span>.</span></a><span>THE WHOLE TRIP, THOUGHT THROUGH.</span><span>© {new Date().getFullYear()} Allinclusive</span></footer>
    </main>
  );
}
