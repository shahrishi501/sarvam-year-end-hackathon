import { API_BASE_PATH } from "@/constants/api";
import { getJson } from "@/services/http";
import type { ListProjectsRequest, ListProjectsResponse } from "./types";

export function listProjects({ status }: ListProjectsRequest, signal?: AbortSignal) {
  const query = status ? `?status=${status}` : "";
  return getJson<ListProjectsResponse>(`${API_BASE_PATH}/projects${query}`, signal);
}
