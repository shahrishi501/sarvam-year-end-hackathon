"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Brand } from "./brand";
import { SignOut } from "@/app/onboarding/sign-out";
import {
  request,
  dashboardData,
  type DashboardData,
  type Profile,
} from "@/services/business";
import { BusinessForm } from "@/app/onboard/business-form";
import { Catalog } from "@/app/catalog/catalog";
import "./workspace.css";

export function Workspace({
  page,
}: {
  page: "onboard" | "catalog" | "preview";
}) {
  const router = useRouter();
  const [view, setView] = useState<"new" | DashboardData>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const { business } = await request<Profile>("/users/me");
      if (!active) return;
      if (!business) {
        if (page !== "onboard") router.replace("/onboard");
        else setView("new");
      } else if (page === "onboard") router.replace("/dashboard");
      else {
        const data = await dashboardData();
        if (active) setView(data);
      }
    }
    load().catch((err) => {
      if (active) setError(err.message);
    });
    return () => {
      active = false;
    };
  }, [page, router]);

  return (
    <div className="site workspace">
      <header>
        <Brand />
        <SignOut />
      </header>
      <main className={view && view !== "new" ? "dashboard" : ""}>
        {error ? (
          <p role="alert">
            {error} <button onClick={() => location.reload()}>Retry</button>
          </p>
        ) : !view ? (
          <p role="status">Loading your business…</p>
        ) : view === "new" ? (
          <BusinessForm />
        ) : (
          <Catalog
            key={view.business.id}
            initial={view}
            preview={page === "preview"}
          />
        )}
      </main>
    </div>
  );
}
