"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const examples = [
  { name: "Bisleri", size: "20 L", unit: "can", quantity: 50, price: 90,
    note: "Bisleri ke pachaas can, nabbe rupaye ek ka." },
  { name: "Kinley", size: "1 L", unit: "bottle", quantity: 100, price: 20,
    note: "Kinley ki sau bottles, bees rupaye ek ki." },
];

function Wave({ seed }: { seed: number }) {
  return <svg className="wave" viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({length: 201}, (_, i) => {
      const t = i / 200;
      const peak = Math.sin(t * Math.PI * 3) ** 2;
      const h = 3 + peak * (36 + 50 * Math.sin(i * .14 + seed) ** 2 + 38 * Math.sin(i * 2.3) ** 2);
      return <path key={i} d={`M${6*i} ${130-h}v${2*h}`}/>;
    })}
  </svg>;
}

export function Preview() {
  const [index, setIndex] = useState(0);
  const item = examples[index];
  const move = (step: number) => setIndex(i => (i + step + examples.length) % examples.length);
  return <section className="demo" aria-label="Sample catalog entries">
    <Wave seed={index}/>
    <div aria-live="polite" aria-atomic="true">
      {/* Adapted from SmoothUI Swap Panel by Eduardo Calvo. CSS handles the keyed entrance. */}
      <div className="slip" key={index}>
        <blockquote lang="hi-Latn">“{item.note}”</blockquote>
        <div className="product">
          <div><strong>{item.name} {item.size}</strong><span>{item.quantity} {item.unit}s in stock</span></div>
          <div><strong>₹{item.price}</strong><span>per {item.unit}</span></div>
        </div>
      </div>
    </div>
    <div className="pager">
      <button aria-label="Previous example" onClick={()=>move(-1)}><ChevronLeft/></button>
      Example {index+1} of {examples.length}
      <button aria-label="Next example" onClick={()=>move(1)}><ChevronRight/></button>
    </div>
  </section>;
}
