/**
 * The GEDCOM extension tags Urahn writes, as the pages behind the addresses
 * a GEDCOM 7 file declares them with (`HEAD.SCHMA`). The exporter lives in
 * `packages/core/src/gedcom`; a test there fails when it writes a tag that
 * has no entry here.
 */

/** Where the addresses of the tags start; the tag follows. */
export const GEDCOM_EXTENSIONS_PATH = "/gedcom/ext/";

export interface GedcomExtension {
  /** What the structure means and how it is read. */
  meaning: string;
  /** Who defined the tag, where it was not Urahn. */
  origin?: string;
  /** What the line carries after the tag. */
  payload: string;
  tag: string;
  /** The structures it stands under. */
  under: string;
}

const GEDCOM_L = "GEDCOM-L addendum to GEDCOM 5.5.1";
const VENDORS = "Family Tree Maker, RootsMagic, Legacy and others";

export const GEDCOM_EXTENSIONS: readonly GedcomExtension[] = [
  {
    meaning:
      "A place as a record of its own: its names (NAME, each with an optional DATE and LANG), its TYPE, its coordinates (MAP with LATI and LONG), its id in the GOV gazetteer (_GOV), notes, source citations and media. Under a _LOC record, a _LOC pointer with TYPE POLI names the place it belongs to. Under PLAC, a _LOC pointer names the record of the place the line means; the text of the line then only repeats its names.",
    origin: GEDCOM_L,
    payload: "None as a record; a pointer to a _LOC record elsewhere",
    tag: "_LOC",
    under: "Record (level 0), _LOC, PLAC",
  },
  {
    meaning:
      "The id of the place in the GOV gazetteer (gov.genealogy.net). In GEDCOM 7 files Urahn writes the id under PLAC as EXID with the TYPE https://gov.genealogy.net/ instead, and reads both.",
    origin: GEDCOM_L,
    payload: "A GOV id, for example LINTHAJO61KB",
    tag: "_GOV",
    under: "_LOC, PLAC (GEDCOM 5.5.1)",
  },
  {
    meaning:
      "The given name a person actually goes by (German “Rufname”), where GIVN lists several.",
    origin: GEDCOM_L,
    payload: "One of the given names",
    tag: "_RUFNAME",
    under: "INDI.NAME",
  },
  {
    meaning:
      "The language of this form of the name. Under ROMN and FONE in GEDCOM 5.5.1, the language a transcription is written in, where TYPE does not say it.",
    payload: "A BCP 47 language tag, for example pl or zh-Latn-pinyin",
    tag: "_LANG",
    under: "INDI.NAME, ROMN, FONE",
  },
  {
    meaning:
      "Under NAME: the time in which the person bore this name. Under OBJE: when the picture or document was made.",
    payload: "A GEDCOM date value, with PHRASE in GEDCOM 7",
    tag: "_DATE",
    under: "INDI.NAME, OBJE",
  },
  {
    meaning:
      "GEDCOM 5.5.1 only: the sex where 5.5.1 has no value for it. SEX is U, _SEX carries X.",
    payload: "X",
    tag: "_SEX",
    under: "INDI",
  },
  {
    meaning:
      "Whether the person is alive, where that does not follow from a death, burial or cremation in the file. It decides which persons an export without living persons leaves out.",
    payload: "Y or N",
    tag: "_LIVING",
    under: "INDI",
  },
  {
    meaning:
      "GEDCOM 5.5.1 only: another person who took part in the event, with ROLE for the part they played. GEDCOM 7 files use ASSO with ROLE.",
    origin: VENDORS,
    payload: "A pointer to an INDI record",
    tag: "_SHAR",
    under: "Events and attributes",
  },
  {
    meaning:
      "GEDCOM 5.5.1 only: like _SHAR, for somebody known by name only. GEDCOM 7 files use ASSO @VOID@ with PHRASE.",
    origin: VENDORS,
    payload: "The name as the record gives it",
    tag: "_SHAN",
    under: "Events and attributes",
  },
  {
    meaning: "The age of this participant as the record states it.",
    payload: "An age, for example 32y, or the words of the record",
    tag: "_AGE",
    under: "ASSO, _SHAR, _SHAN under an event",
  },
  {
    meaning:
      "Under an event: the preferred one of several events of its type, where that is not the first. Under OBJE: the picture that shows the person.",
    origin: VENDORS,
    payload: "Y",
    tag: "_PRIM",
    under: "Events, INDI.OBJE",
  },
  {
    meaning:
      "The picture that shows the person, where it is not among the media linked to the person.",
    origin: VENDORS,
    payload: "A pointer to an OBJE record",
    tag: "_PHOTO",
    under: "INDI",
  },
  {
    meaning:
      "Marks the note as the description of the event itself, as opposed to a research note about it.",
    payload: "Y",
    tag: "_DESC",
    under: "NOTE under an event",
  },
  {
    meaning:
      "How the child is related to the father, where the relation differs between the parents or PEDI has no value for it.",
    origin: VENDORS,
    payload: "Natural, Adopted, Step, Foster, Guardian or Unknown",
    tag: "_FREL",
    under: "FAM.CHIL",
  },
  {
    meaning: "Like _FREL, for the mother.",
    origin: VENDORS,
    payload: "Natural, Adopted, Step, Foster, Guardian or Unknown",
    tag: "_MREL",
    under: "FAM.CHIL",
  },
  {
    meaning:
      "The kind of union, where it does not follow from the events of the family. GEDCOM 7 files say “never married” with NO MARR instead.",
    origin: VENDORS,
    payload:
      "Married, Civil Union, Never Married or Unknown; Partners from other programs is read as never married",
    tag: "_STAT",
    under: "FAM",
  },
  {
    meaning:
      "Military service, as an event with its date, place and description. Read from _MILI as well.",
    origin: VENDORS,
    payload: "A description of the service, or nothing",
    tag: "_MILT",
    under: "INDI",
  },
  {
    meaning: "The kind of source.",
    payload:
      "Church Book, Civil Register, Census, Book, Newspaper, Letter, Photo, Gravestone, Oral, Website or Other",
    tag: "_TYPE",
    under: "SOUR (record)",
  },
  {
    meaning:
      "GEDCOM 5.5.1 only: the shelf mark of a source that names no archive. GEDCOM 7 files use REPO @VOID@ with CALN.",
    payload: "The shelf mark",
    tag: "_CALN",
    under: "SOUR (record)",
  },
  {
    meaning: "Where the cited entry can be read online.",
    payload: "A web address",
    tag: "_URL",
    under: "SOUR (citation)",
  },
  {
    meaning:
      "What the researcher worked from, in the terms of Evidence Explained: the original record (also as a scan), a derivative of it (transcript, index, abstract) or an authored work that draws conclusions from other sources. QUAY is then worked out from this and _INFO.",
    payload: "ORIGINAL, DERIVATIVE or AUTHORED",
    tag: "_KIND",
    under: "SOUR (citation)",
  },
  {
    meaning:
      "Who knew what the cited entry says about the structure it stands under: someone who was there (primary), someone who heard of it (secondary), or nobody can tell. It belongs to this one use: the same burial entry is primary for the death and secondary for the age.",
    payload: "PRIMARY, SECONDARY or UNKNOWN",
    tag: "_INFO",
    under: "SOUR (citation)",
  },
  {
    meaning:
      "A source citation for the parentage itself: the entry that names these parents of this child. GEDCOM has no SOUR under FAMC, so the structure is that of a SOUR citation under another tag. Urahn also reads a plain SOUR there, which some programs write.",
    payload: "A pointer to a SOUR record, with the substructures of a citation",
    tag: "_SOUR",
    under: "INDI.FAMC",
  },
  {
    meaning:
      "Who the transcription under TEXT comes from: typed by hand, a draft made by a machine, or checked.",
    payload: "manual, ai_draft or verified",
    tag: "_TSTAT",
    under: "SOUR.DATA.TEXT",
  },
  {
    meaning:
      "Marks the note as the transcription of the document, and says who it comes from.",
    payload: "manual, ai_draft or verified",
    tag: "_TRANSCRIPT",
    under: "NOTE under OBJE (record)",
  },
  {
    meaning:
      "The name the file had when it was added, where it differs from the name in the archive.",
    payload: "A file name",
    tag: "_ONAME",
    under: "OBJE.FILE",
  },
  {
    meaning: "The person the tree opens with.",
    payload: "A pointer to an INDI record",
    tag: "_HOME",
    under: "HEAD",
  },
  {
    meaning:
      "The version of the tree this file was written from. A copy made from the file keeps it, so the file that later comes back from that copy is merged three ways: what changed on one side only is taken over.",
    payload: "A UUID",
    tag: "_STAND",
    under: "HEAD",
  },
  {
    meaning:
      "An earlier version of the tree the file grew from, one line for each that the project still knows.",
    payload: "A UUID",
    tag: "_FROM",
    under: "HEAD._STAND",
  },
];

/**
 * Standard tags of GEDCOM 5.5.1 that GEDCOM 7 no longer has. Urahn keeps
 * what a 5.5.1 file said with them and writes them into a GEDCOM 7 file
 * with an underscore.
 */
export const CARRIED_TO_SEVEN = [
  "_AFN",
  "_BLOB",
  "_FONE",
  "_RELA",
  "_RFN",
  "_RIN",
  "_ROMN",
  "_SUBN",
] as const;

/**
 * Standard tags of GEDCOM 7 that 5.5.1 does not have, written into a 5.5.1
 * file with an underscore. A 5.5.1 file declares no addresses; they are
 * listed so that a reader knows what they are.
 */
export const CARRIED_TO_FIVE = [
  "_CREA",
  "_CROP",
  "_EXID",
  "_INIL",
  "_MIME",
  "_NO",
  "_PHRASE",
  "_SCHMA",
  "_SDATE",
  "_TRAN",
  "_UID",
] as const;
