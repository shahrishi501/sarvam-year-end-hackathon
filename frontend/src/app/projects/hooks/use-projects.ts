import { useEffect, useState } from "react";
import { listProjects } from "@/lib/projects/api";
import type { Project } from "../models/project";

type State = { loading: true } | { loading: false; projects: Project[] | null };

export function useProjects() {
  const [state, setState] = useState<State>({ loading: true });

  useEffect(() => {
    const controller = new AbortController();
    listProjects({}, controller.signal)
      .then(({ projects }) => {
        if (controller.signal.aborted) return;
        setState({
          loading: false,
          projects: projects.map(({ id, name, status }) => ({
            id,
            name,
            statusLabel: status === "active" ? "Active" : "Completed",
          })),
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ loading: false, projects: null });
      });
    return () => controller.abort();
  }, []);

  return state;
}
