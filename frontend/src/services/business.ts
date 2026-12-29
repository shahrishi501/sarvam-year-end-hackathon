import { apiOrigin } from "@/lib/auth";

export type Category = { id: string; name: string };
export type Business = {
  id: string;
  name: string;
  city: string;
  state: string;
  businessType: string;
  spokenLanguage: string;
  catalogLanguage: string;
  categories: string[];
  categoryOptions: Category[];
  description: string | null;
  pincode: string | null;
  estimatedSkus: string | null;
};
type RecordFields = {
  id: string;
  categoryId: string | null;
  category: Category | null;
  description: string | null;
  createdAt: string;
};
export type Product = RecordFields & {
  name: string;
  price: string;
  stock: number;
  unit: string | null;
  status: "ACTIVE" | "INACTIVE";
};
export type Draft = RecordFields & {
  name: string | null;
  price: string | null;
  stock: number | null;
  revisionCount: number;
  status: "PENDING" | "DISCARDED";
};
export type Review = {
  draft: Draft;
  missingFields: string[];
  canApprove: boolean;
  canVoiceUpdate: boolean;
  remainingRevisions: number;
};
export type DashboardData = {
  business: Business;
  drafts: Draft[];
  products: Product[];
};
export async function dashboardData(): Promise<DashboardData> {
  const [business, drafts, products] = await Promise.all([
    request<Business>("/business"),
    request<Draft[]>("/catalog/drafts"),
    request<Product[]>("/catalog/products"),
  ]);
  return { business, drafts, products };
}
export const catalogApi = {
  create: (transcript: string) =>
    request<Draft>("/catalog/drafts", { transcript }),
  revise: (id: string, transcript: string) =>
    request<Review>(
      "/catalog/drafts/" + encodeURIComponent(id),
      { transcript },
      "PATCH",
    ),
  approve: (id: string) =>
    request<Product>(
      "/catalog/drafts/approve/" + encodeURIComponent(id),
      undefined,
      "POST",
    ),
  discard: (id: string) =>
    request<Draft>(
      "/catalog/drafts/" + encodeURIComponent(id) + "/discard",
      undefined,
      "POST",
    ),
};
export type Profile = {
  business: Pick<Business, "id"> | null;
  productCount: number;
};

export async function request<T>(
  path: string,
  body?: object,
  method = body ? "POST" : "GET",
): Promise<T> {
  const response = await fetch(apiOrigin + "/api/v1" + path, {
    method,
    credentials: "include",
    cache: "no-store",
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (response.status === 401) {
    window.location.replace("/auth");
    throw new Error("Please sign in again.");
  }
  const result = await response.json().catch(() => null);
  if (!result)
    throw new Error(
      "Could not read the server response. Refresh to check for changes.",
    );
  if (!response.ok)
    throw new Error(
      result.error?.details?.[0]?.message ||
        result.message ||
        "Please try again.",
    );
  return result.data;
}

export const languages = {
  "hi-IN": "Hindi",
  "en-IN": "English",
  "gu-IN": "Gujarati",
  "mr-IN": "Marathi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "bn-IN": "Bengali",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "pa-IN": "Punjabi",
  "ur-IN": "Urdu",
  "or-IN": "Odia",
};
