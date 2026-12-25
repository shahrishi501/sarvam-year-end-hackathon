import type { ListProjectsResponse } from "@/lib/projects/types";

const projects: ListProjectsResponse["projects"] = [
  { id: "1", name: "Voice journal", status: "active" },
  { id: "2", name: "Meeting notes", status: "active" },
  { id: "3", name: "Travel translator", status: "completed" },
];

export function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status");
  return Response.json({
    projects: status ? projects.filter((item) => item.status === status) : projects,
  });
}
