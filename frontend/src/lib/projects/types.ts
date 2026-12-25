export type ListProjectsRequest = { status?: "active" | "completed" };

export type ListProjectsResponse = {
  projects: {
    id: string;
    name: string;
    status: "active" | "completed";
  }[];
};
