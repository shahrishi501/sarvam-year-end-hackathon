import { apiOrigin } from "@/lib/auth";

export type Business = {
  id: string;
  name: string;
  spokenLanguage: string;
  categories: string[];
};
export type Product = {
  id: string;
  name: string;
  price: string;
  stock: number;
};
export type Draft = {
  id: string;
  name: string | null;
  price: string | null;
  stock: number | null;
  version: number;
  revisionCount: number;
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
  const result = await response.json();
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

