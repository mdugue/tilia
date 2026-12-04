export default {
  actions: {
    load: "Load",
    saveCopy: "Save a copy",
  },
  count_one: "{{count}} media item",
  count_other: "{{count}} media items",
  delete: {
    description_one:
      "This item is linked to one record and is removed from it.",
    description_other:
      "This item is linked to {{count}} records and is removed from them.",
    pruned_one: "Deleted {{count}} unused file",
    pruned_other: "Deleted {{count}} unused files",
    title: "Delete “{{title}}”?",
  },
  empty: {
    description:
      "Add photos, scans, videos, audio recordings and documents. Click “Import” or drag the files here.",
    title: "No media yet",
  },
  facts: {
    dimensions: "Dimensions",
    imported: "Imported on",
    originalName: "File name",
    originalPath: "Original path",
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
    file: "File in the project",
    kind: {
      all: "All",
      audio: "Audio",
      documents: "Documents",
      images: "Images",
      label: "Type",
      videos: "Videos",
    },
    link: {
      all: "All media",
      label: "Links",
      linked: "Linked",
      missing: "Without file",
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
    busy: "Importing…",
    dropHint: "Drop files here to import them",
    duplicates_one: "{{count}} file was already here",
    duplicates_other: "{{count}} files were already here",
    failed_one: "{{count}} file couldn’t be read",
    failed_other: "{{count}} files couldn’t be read",
    imported_one: "Imported {{count}} file",
    imported_other: "Imported {{count}} files",
    supplied_one: "{{count}} missing file added",
    supplied_other: "{{count}} missing files added",
    unsupported: {
      description:
        "This file type isn’t supported ({{types}}): {{names}}. Urahn imports images, videos, audio and documents, for example JPG, PNG, MOV, MP4, MP3 and PDF. Unpack ZIP files first.",
      pickAgain:
        "Nothing from this selection was imported. Choose the remaining files again.",
      title_one: "{{count}} file not imported",
      title_other: "{{count}} files not imported",
    },
  },
  kind: {
    audio: "Audio",
    file: "File",
    image: "Image",
    pdf: "PDF",
    text: "Text",
    video: "Video",
  },
  links: {
    unlinkNamed: "Remove the link to {{name}}",
    person: "Link to a person",
    title: "Linked to",
  },
  missing: {
    badge: "File missing",
    banner_one:
      "The file of one media item is missing. Import it or drop it here: Urahn recognises it by its file name.",
    banner_other:
      "The files of {{count}} media items are missing. Import them or drop them here: Urahn recognises them by their file names.",
    preview:
      "The file “{{name}}” did not come with the import. Add it under Media: Urahn recognises it by its file name.",
    show: "Show",
  },
  noMatch: {
    description: "Change the search or the filters.",
    title: "No media found",
  },
  playback: {
    background_one: "Creating a playback copy for {{count}} video…",
    background_other: "Creating playback copies for {{count}} videos…",
    badge: "Playback copy · original unchanged",
    create: "Create playback copy",
    creating: "Creating the playback copy…",
    done_one: "Created {{count}} playback copy",
    done_other: "Created {{count}} playback copies",
    failed: "The playback copy couldn’t be created. The original is unchanged.",
    hint: "Urahn can create a playback copy (H.264/AAC, MP4) that plays everywhere. The original stays unchanged.",
    saveOriginal: "Save original",
    unavailable: {
      desktop:
        "No converter was found on this computer (macOS: avconvert, otherwise ffmpeg on the PATH).",
      web: "Urahn can’t create a playback copy in this browser.",
    },
  },
  preview: {
    audioOnly:
      "Only the sound of this video can be played here, not the picture. The file itself is unchanged.",
    cannotPlay: {
      desktop: "The app can’t play this format. The file itself is unchanged.",
      web: "This browser can’t play this format. The file itself is unchanged.",
    },
    cannotPlayHint: {
      apple:
        "MOV and MP4 videos with H.264 or HEVC play in Safari and in the Urahn app for macOS. You can also save a copy and open it in a video player.",
      generic: "Save a copy to open the file in another program.",
    },
    large: "This file is {{size}}, so it isn’t loaded automatically.",
    loading: "Loading the original…",
    missing: "The original file is missing from the project.",
    pdf: {
      fallback: "PDF not showing?",
      open: "Open in a new tab",
    },
    textTruncated: "Showing the first {{size}} of the file.",
    unavailable:
      "There’s no preview for {{type}} files. Save a copy to open the file.",
  },
  regions: {
    add: "Image region",
    dragHint: "Move the region or drag its edges. The arrow keys work too.",
    handle: {
      e: "Right edge",
      n: "Top edge",
      ne: "Top right corner",
      nw: "Top left corner",
      s: "Bottom edge",
      se: "Bottom right corner",
      sw: "Bottom left corner",
      w: "Left edge",
    },
    height: "Height\u00A0%",
    hint: "Region as a percentage of the image size, measured from the top left.",
    invalid:
      "Enter values from 0 to 100. The region must lie inside the image.",
    markOnPicture: "Mark on the picture",
    remove: "Remove region",
    save: "Apply region",
    selection: "Region",
    typeValues: "Enter values",
    width: "Width\u00A0%",
    x: "Left\u00A0%",
    y: "Top\u00A0%",
  },
  sections: {
    details: "Description and transcription",
    file: "File",
  },
  title: "Media",
} as const;
