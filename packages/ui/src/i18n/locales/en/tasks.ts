export default {
  delete: {
    description: "You can undo this.",
    title: "Delete task “{{title}}”?",
  },
  edit: {
    title: "Edit task",
  },
  empty: {
    description:
      "Note what still needs clarifying: missing dates, archive visits, open questions.",
    title: "No research tasks yet",
  },
  fields: {
    description: "Description",
    person: "Person (optional)",
    personPlaceholder: "Search person …",
    priority: "Priority",
    record: "Belongs to",
    title: "Title",
  },
  filter: {
    priority: {
      all: "All priorities",
      label: "Priority",
    },
    status: {
      active: "Active",
      all: "All",
      dismissed: "Dismissed",
      done: "Done",
      in_progress: "In progress",
      label: "Status",
      open: "Open",
    },
  },
  new: {
    action: "New task",
    description: "A task can stand alone or be attached to a person.",
    title: "New research task",
  },
  noMatch: {
    description: "Change the search or the filters.",
    title: "No task found",
  },
  row: {
    delete: "Delete task “{{title}}”",
    priority: "Priority: {{priority}}",
    status: "Status: {{status}} – change",
    updated: "Last changed",
  },
  search: "Search tasks",
  subtitle: "{{open}} active · {{total}} total",
  title: "Open research tasks",
} as const;
