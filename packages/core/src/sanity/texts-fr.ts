import { name } from "./template";
import type { SanityTexts } from "./template";

/*
 * French elides "de", "que" and "lorsque" before a vowel ("d’Anne"), which a
 * template cannot know. The sentences therefore never put a name right
 * after such a word, and they avoid participles that agree with the
 * person's sex ("né", "âgée").
 */

/** French counts 0 and 1 as singular. */
const plural = (count: number, one: string, many: string): string =>
  `${count}\u00A0${count < 2 ? one : many}`;

const years = (count: number): string => plural(count, "an", "ans");
const days = (count: number): string => plural(count, "jour", "jours");

const born = (when: string): string =>
  when ? `naissance en ${when}` : "naissance inconnue";

export const french: SanityTexts = {
  codes: {
    age_over_limit: "Âge très avancé",
    baptism_before_birth: "Baptême avant la naissance",
    birth_after_death: "Naissance après le décès",
    burial_before_death: "Inhumation avant le décès",
    child_after_father_death: "Enfant né après le décès du père",
    child_after_mother_death: "Enfant né après le décès de la mère",
    child_before_parent_birth: "Enfant plus âgé que son parent",
    cycle_in_ancestry: "Ascendance en boucle",
    duplicate_candidate: "Doublon possible",
    duplicate_family: "Famille en double",
    event_after_death: "Événement après le décès",
    event_before_birth: "Événement avant la naissance",
    event_no_source: "Événement sans citation",
    father_too_old: "Paternité tardive",
    marriage_after_death: "Mariage après le décès",
    marriage_before_birth: "Mariage avant la naissance",
    marriage_too_young: "Mariage très précoce",
    media_files_missing: "Fichiers manquants",
    mother_too_old: "Maternité tardive",
    no_sources: "Pas encore de citations",
    parent_too_young: "Parent très jeune",
    partner_age_gap: "Grand écart d’âge",
    probably_dead_no_death: "Décès probable",
    sibling_too_close: "Naissances rapprochées",
    too_many_biological_parents: "Plus de deux parents biologiques",
  },
  events: {
    adoption: "Adoption",
    baptism: "Baptême",
    bar_mitzvah: "Bar-mitsva",
    bat_mitzvah: "Bat-mitsva",
    birth: "Naissance",
    blessing: "Bénédiction",
    burial: "Inhumation",
    census: "Recensement",
    circumcision: "Circoncision",
    confirmation: "Confirmation",
    cremation: "Crémation",
    custom: "Événement",
    death: "Décès",
    divorce: "Divorce",
    annulment: "Annulation",
    separation: "Séparation",
    partnership: "Début de la relation",
    education: "Études",
    emigration: "Émigration",
    engagement: "Fiançailles",
    first_communion: "Première communion",
    gender_change: "Changement de mention du sexe",
    graduation: "Diplôme",
    immigration: "Immigration",
    marriage: "Mariage",
    marriage_banns: "Publication des bans",
    military: "Service militaire",
    naming: "Cérémonie du nom",
    nationality: "Nationalité",
    naturalization: "Naturalisation",
    occupation: "Profession",
    ordination: "Ordination",
    probate: "Succession",
    religion: "Religion",
    residence: "Domicile",
    retirement: "Retraite",
    title: "Titre",
    will: "Testament",
  },
  templates: {
    age_over_limit: (a) => ({
      detail: `${name(a, 0)} aurait vécu au moins ${years(a.num("age"))} (seuil\u00A0: ${a.num("limit")}).`,
      title: `Âge de ${years(a.num("age"))}`,
    }),
    baptism_before_birth: (a) => ({
      detail: `${name(a, 0)}\u00A0: le baptême précède la naissance d’au moins ${days(a.num("days"))}.`,
      title: "Baptême avant la naissance",
    }),
    birth_after_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: la naissance est enregistrée en ${a.year("birthYear")}, mais le décès dès ${a.year("deathYear")}.`,
      title: "Naissance après le décès",
    }),
    burial_before_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: l’inhumation précède le décès d’au moins ${days(a.num("days"))}.`,
      title: "Inhumation avant le décès",
    }),
    child_after_father_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: naissance en ${a.year("childYear")}, plus de dix mois après le décès du père, ${name(a, 1)} (${a.year("deathYear")}).`,
      title: "Naissance longtemps après le décès du père",
    }),
    child_after_mother_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: naissance en ${a.year("childYear")}, alors que le décès de la mère, ${name(a, 1)}, est enregistré dès ${a.year("deathYear")}.`,
      title: "Naissance après le décès de la mère",
    }),
    child_before_parent_birth: (a) => ({
      detail: `${name(a, 0)} (naissance en ${a.year("childYear")}) a vu le jour avant son parent, ${name(a, 1)} (naissance en ${a.year("parentYear")}).`,
      title: "Enfant plus âgé que son parent",
    }),
    cycle_in_ancestry: (a) => ({
      detail: `${name(a, 0)} figure parmi ses propres ancêtres.`,
      title: "Ascendance en boucle",
    }),
    duplicate_candidate: (a) => ({
      detail: `${name(a, 0)} (${born(a.years("birth"))}) et ${name(a, 1)} (${born(a.years("otherBirth"))}) pourraient être une seule et même personne.`,
      title: "Doublon possible",
    }),
    duplicate_family: (a) => ({
      detail: `${name(a, 0)} et ${name(a, 1)} ont ${a.num("count") === 2 ? "deux" : a.num("count")} familles. Un couple forme une seule famille, même après un divorce et un remariage. Une fois les familles fusionnées, tous leurs enfants apparaissent ensemble.`,
      title: "Famille en double",
    }),
    event_after_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: l’événement «\u00A0${a.event}\u00A0» (${a.year("eventYear")}) est postérieur au décès (${a.year("deathYear")}).`,
      title: `${a.event} après le décès`,
    }),
    event_before_birth: (a) => ({
      detail: `${name(a, 0)}\u00A0: l’événement «\u00A0${a.event}\u00A0» (${a.year("eventYear")}) est antérieur à la naissance (${a.year("birthYear")}).`,
      title: `${a.event} avant la naissance`,
    }),
    event_no_source: (a) => ({
      detail: `${a.names.join(" et ")}\u00A0: l’événement «\u00A0${a.event}\u00A0» n’a pas encore de citation.`,
      title: `${a.event} sans citation`,
    }),
    father_too_old: (a) => ({
      detail: `${name(a, 0)} avait au moins ${years(a.num("age"))} à la naissance de son enfant, ${name(a, 1)} (seuil\u00A0: ${a.num("limit")}).`,
      title: `Père à ${years(a.num("age"))}`,
    }),
    marriage_after_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: le mariage (${a.year("marriageYear")}) est postérieur au décès (${a.year("deathYear")}).`,
      title: "Mariage après le décès",
    }),
    marriage_before_birth: (a) => ({
      detail: `${name(a, 0)}\u00A0: le mariage (${a.year("marriageYear")}) est antérieur à la naissance (${a.year("birthYear")}).`,
      title: "Mariage avant la naissance",
    }),
    marriage_too_young: (a) => ({
      detail: `${name(a, 0)} avait environ ${years(a.num("age"))} au moment du mariage (seuil\u00A0: ${a.num("limit")}).`,
      title: `Mariage à ${years(a.num("age"))}`,
    }),
    media_files_missing: (a) => ({
      detail:
        a.num("count") === 1
          ? "Un média est enregistré, mais son fichier ne se trouve pas dans le projet. Ajoutez-le dans Médias : Urahn le reconnaît à son nom de fichier."
          : `${a.num("count")} médias sont enregistrés, mais leurs fichiers ne se trouvent pas dans le projet. Ajoutez-les dans Médias : Urahn les reconnaît à leur nom de fichier.`,
      title:
        a.num("count") === 1
          ? "Un fichier manque"
          : `${a.num("count")} fichiers manquent`,
    }),
    mother_too_old: (a) => ({
      detail: `${name(a, 0)} avait au moins ${years(a.num("age"))} à la naissance de son enfant, ${name(a, 1)} (seuil\u00A0: ${a.num("limit")}).`,
      title: `Mère à ${years(a.num("age"))}`,
    }),
    no_sources: (a) => ({
      detail: `Aucune citation n’est encore liée à ${name(a, 0)}.`,
      title: "Pas encore de citations",
    }),
    parent_too_young: (a) => ({
      detail: `${name(a, 0)} avait au plus ${years(a.num("age"))} à la naissance de son enfant, ${name(a, 1)} (seuil\u00A0: ${a.num("limit")}).`,
      title: `Parent à ${years(a.num("age"))}`,
    }),
    partner_age_gap: (a) => ({
      detail: `${name(a, 0)} et ${name(a, 1)}\u00A0: au moins ${years(a.num("years"))} d’écart.`,
      title: `Écart d’âge de ${years(a.num("years"))}`,
    }),
    probably_dead_no_death: (a) => ({
      detail: `${name(a, 0)}\u00A0: naissance en ${a.year("birthYear")}, soit au moins ${years(a.num("age"))} aujourd’hui. Aucun décès n’est enregistré.`,
      title: "Décès probable",
    }),
    sibling_too_close: (a) => ({
      detail: `${name(a, 0)} et ${name(a, 1)} ont la même mère (${name(a, 2)}), mais leurs naissances sont espacées d’au plus ${days(a.num("days"))}.`,
      title: "Naissances rapprochées",
    }),
    too_many_biological_parents: (a) => ({
      detail: `${a.num("count")} parents biologiques sont enregistrés pour ${name(a, 0)}.`,
      title: "Plus de deux parents biologiques",
    }),
  },
  unnamed: "Personne sans nom",
};
