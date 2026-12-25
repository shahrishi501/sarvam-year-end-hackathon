import { PageHeading } from "@/components/page-heading";
import { ProjectList } from "./components/project-list";

export default function ProjectsPage() {
  return (
    <main>
      <PageHeading title="Hackathon projects" />
      <ProjectList />
    </main>
  );
}
