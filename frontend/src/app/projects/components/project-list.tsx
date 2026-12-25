"use client";

import { useProjects } from "../hooks/use-projects";
import styles from "../projects.module.css";

export function ProjectList() {
  const state = useProjects();
  if (state.loading) return <p role="status">Loading projects…</p>;
  if (!state.projects) return <p role="alert">Couldn’t load projects. Please refresh.</p>;
  if (!state.projects.length) return <p>No projects yet.</p>;

  return (
    <ul className={styles.list}>
      {state.projects.map((project) => (
        <li key={project.id}>
          {project.name}
          <span>{project.statusLabel}</span>
        </li>
      ))}
    </ul>
  );
}
