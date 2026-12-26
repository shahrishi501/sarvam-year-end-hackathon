import Link from "next/link";
import { AudioLines } from "lucide-react";

export function Brand() {
  return <Link className="brand" href="/"><AudioLines size={26}/>Vyapaar Saathi</Link>;
}
