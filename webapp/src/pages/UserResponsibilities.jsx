import React from "react";
import { useProject } from "./ProjectLayout.jsx";
import { Section, Alert } from "../components/ui.jsx";
import Checklist from "../components/Checklist.jsx";

export default function UserResponsibilities() {
  const { project, collections, summary, reload } = useProject();
  const items = collections.checklist_items.filter((i) => i.stage === "user_responsibilities");
  return (
    <div>
      <Section
        title="User responsibilities handover checklist"
        clause="40 / Section 8"
        intro="All items below must be confirmed before the project can be marked as handed over."
      >
        <Alert tone="blue">
          This system has {project.num_mcps || 0} manual call point(s) — <b>{summary.spare_mcp_required} spare MCP
          elements</b> (plus tools) must be handed over per clause 47.1j.
          {project.arc_required && " An ARC connection is fitted, so the false alarm notice at the CIE is mandatory (cl. 14.22)."}
        </Alert>
        <Checklist items={items} reload={reload} />
      </Section>
    </div>
  );
}
