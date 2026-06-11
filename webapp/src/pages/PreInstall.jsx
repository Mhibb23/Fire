import React from "react";
import { useProject } from "./ProjectLayout.jsx";
import { Section } from "../components/ui.jsx";
import Checklist from "../components/Checklist.jsx";
import Variations from "../components/Variations.jsx";

export default function PreInstall() {
  const { collections, reload } = useProject();
  const items = collections.checklist_items.filter((i) => i.stage === "pre_install");
  return (
    <div>
      <Section
        title="Pre-installation checklist"
        clause="34.1 / 5"
        intro="Responsibilities to confirm are agreed and documented in writing before work starts."
      >
        <Checklist items={items} reload={reload} />
      </Section>
      <Variations stage="Pre-installation" />
    </div>
  );
}
