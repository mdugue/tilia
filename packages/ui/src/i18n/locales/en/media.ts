export default {
  actions: {
    saveCopy: "Save a copy",
  },
  count_one: "{{count}} media item",
  count_other: "{{count}} media items",
  delete: {
    description_one:
      "The catalogue entry and {{count}} link are removed. You can undo this.",
    description_other:
      "The catalogue entry and {{count}} links are removed. You can undo this.",
    pruned_one: "Cleaned up {{count}} file that was no longer needed",
    pruned_other: "Cleaned up {{count}} files that were no longer needed",
    title: "Delete “{{title}}”?",
  },
  empty: {
    description:
      "Import photos, scans and documents – with the button or by dragging files here.",
    title: "No media yet",
  },
  facts: {
    dimensions: "Dimensions",
    imported: "Imported on",
    originalName: "File name",
    sha256: "SHA-256",
    size: "Size",
    type: "File type",
  },
  fields: {
    date: "Date taken",
    description: "Description",
    title: "Title",
    transcription: "Transcription",
    transcriptionStatus: "Transcription status",
  },
  filter: {
    kind: {
      all: "All files",
      documents: "Documents",
      images: "Images",
      label: "File kind",
    },
    link: {
      all: "All media",
      label: "Links",
      linked: "Linked",
      unlinked: "Not linked",
    },
  },
  gallery: {
    count: "{{shown}} of {{total}}",
    label: "Media",
    search: "Search media",
  },
  import: {
    action: "Import",
    busy: "Importing …",
    dropHint: "Drop files here to import them",
    duplicates_one: "{{count}} file was already there",
    duplicates_other: "{{count}} files were already there",
    failed_one: "{{count}} file could not be read",
    failed_other: "{{count}} files could not be read",
    imported_one: "Imported {{count}} file",
    imported_other: "Imported {{count}} files",
  },
  links: {
    add: "Link",
    empty: "This item is not linked to any record yet.",
    person: "Link to a person",
    personPlaceholder: "Search person …",
    title: "Linked records",
    unlink: "Remove link",
  },
  noMatch: {
    description: "Change the search or the filters.",
    title: "No media found",
  },
  preview: {
    loading: "Loading the original …",
    missing: "The original file is missing from the project.",
    unavailable:
      "There is no preview for {{type}} files. Save a copy to open it.",
  },
  regions: {
    add: "Image region",
    height: "Height %",
    hint: "Region in percent of the image size, measured from the top left.",
    invalid: "Values between 0 and 100; the region must lie inside the image.",
    remove: "Remove region",
    save: "Save region",
    width: "Width %",
    x: "Left %",
    y: "Top %",
  },
  sections: {
    details: "Description and transcription",
    file: "File",
  },
  title: "Media",
} as const;
