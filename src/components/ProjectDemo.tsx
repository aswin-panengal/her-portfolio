import { useState } from "react";
import type { DemoId } from "../content/portfolio";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function CoffeeDemo() {
  const [grind, setGrind] = useState("Whole bean");
  const [quantity, setQuantity] = useState(1);
  const [bag, setBag] = useState<{ grind: string; quantity: number } | null>(null);

  return <>
    <p>Araku Valley · 250 g · {currency.format(650)} per bag</p>
    <div className="demo-fields">
      <label>Grind<select value={grind} onChange={(event) => setGrind(event.target.value)}>
        {["Whole bean", "Filter", "French press", "Espresso"].map((choice) => <option key={choice}>{choice}</option>)}
      </select></label>
      <label>Quantity<select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>
        {[1, 2, 3, 4].map((count) => <option key={count}>{count}</option>)}
      </select></label>
    </div>
    <button type="button" onClick={() => setBag({ grind, quantity })}>Add to demo bag · {currency.format(650 * quantity)}</button>
    {bag && <p role="status">Bag summary · {bag.quantity} × Araku Valley, {bag.grind} · {currency.format(650 * bag.quantity)}</p>}
  </>;
}

function WorkshopDemo() {
  const [session, setSession] = useState("Saturday at 10 am");
  const [guests, setGuests] = useState(1);
  const [review, setReview] = useState(false);

  return <>
    <p>Wheel throwing for beginners · 2 hours · Materials included</p>
    <div className="demo-fields" onChange={() => setReview(false)}>
      <label>Sample session<select value={session} onChange={(event) => setSession(event.target.value)}>
        <option>Saturday at 10 am</option><option>Sunday at 3 pm</option>
      </select></label>
      <label>Seats<select value={guests} onChange={(event) => setGuests(Number(event.target.value))}>
        {[1, 2, 3, 4].map((count) => <option key={count}>{count}</option>)}
      </select></label>
    </div>
    <button type="button" onClick={() => setReview(true)}>Review booking · {currency.format(1800 * guests)}</button>
    {review && <p role="status">{session} · {guests} {guests === 1 ? "seat" : "seats"} · {currency.format(1800 * guests)} total. Preview only.</p>}
  </>;
}

export function ProjectDemo({ id }: { id: DemoId }) {
  return <section className="project-demo" aria-labelledby="demo-title">
    <h3 id="demo-title">Try the prototype</h3>
    {id === "monsoon" && <CoffeeDemo />}
    {id === "kindred" && <WorkshopDemo />}
  </section>;
}
