import Link from "next/link";
import { Brand } from "@/components/brand";
import { Preview } from "@/components/preview";

export default function Home() {
  return <div className="site">
    <header>
      <Brand/>
      <nav>
        <a href="#steps">How it works</a>
        <Link href="/auth">Sign in</Link>
        <Link className="btn" href="/auth?mode=signup">Get started</Link>
      </nav>
    </header>
    <main className="hero">
      <h1>Turn a voice note<br/>into a catalog.</h1>
      <p>Describe your products in your language. Share the catalog on WhatsApp.</p>
      <Link className="btn" href="/auth?mode=signup">Create my catalog</Link>
      <Preview/>
    </main>
    <section id="steps">
      <h2>How it works</h2>
      <ol>
        <li>Say the product name, quantity and price.</li>
        <li>Check the details for each item.</li>
        <li>Send your customers one catalog link.</li>
      </ol>
    </section>
  </div>;
}
