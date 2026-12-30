import { name, plural } from "./template";
import type { SanityTexts } from "./template";

const years = (count: number): string => plural(count, "año", "años");
const days = (count: number): string => plural(count, "día", "días");

const born = (when: string): string =>
  when ? `n. ${when}` : "nacimiento desconocido";

export const spanish: SanityTexts = {
  codes: {
    age_over_limit: "Edad muy avanzada",
    baptism_before_birth: "Bautismo antes del nacimiento",
    birth_after_death: "Nacimiento después del fallecimiento",
    burial_before_death: "Entierro antes del fallecimiento",
    child_after_father_death: "Hijo tras el fallecimiento del padre",
    child_after_mother_death: "Hijo tras el fallecimiento de la madre",
    child_before_parent_birth: "Hijo mayor que su progenitor",
    cycle_in_ancestry: "Ascendencia circular",
    duplicate_candidate: "Posible duplicado",
    duplicate_family: "Familia duplicada",
    event_after_death: "Evento después del fallecimiento",
    event_before_birth: "Evento antes del nacimiento",
    event_no_source: "Evento sin cita",
    father_too_old: "Paternidad tardía",
    marriage_after_death: "Matrimonio después del fallecimiento",
    marriage_before_birth: "Matrimonio antes del nacimiento",
    marriage_too_young: "Matrimonio muy temprano",
    media_files_missing: "Archivos que faltan",
    mother_too_old: "Maternidad tardía",
    no_sources: "Aún sin citas",
    parent_too_young: "Progenitor muy joven",
    partner_age_gap: "Gran diferencia de edad",
    probably_dead_no_death: "Probable fallecimiento",
    sibling_too_close: "Nacimientos muy seguidos",
    too_many_biological_parents: "Más de dos progenitores biológicos",
  },
  events: {
    adoption: "Adopción",
    baptism: "Bautismo",
    bar_mitzvah: "Bar mitzvá",
    bat_mitzvah: "Bat mitzvá",
    birth: "Nacimiento",
    blessing: "Bendición",
    burial: "Entierro",
    census: "Censo",
    circumcision: "Circuncisión",
    confirmation: "Confirmación",
    cremation: "Cremación",
    custom: "Evento",
    death: "Defunción",
    divorce: "Divorcio",
    annulment: "Anulación",
    separation: "Separación",
    partnership: "Inicio de la relación",
    education: "Estudios",
    emigration: "Emigración",
    engagement: "Compromiso",
    first_communion: "Primera comunión",
    gender_change: "Cambio de sexo registral",
    graduation: "Graduación",
    immigration: "Inmigración",
    marriage: "Matrimonio",
    marriage_banns: "Amonestaciones",
    military: "Servicio militar",
    naming: "Imposición del nombre",
    nationality: "Nacionalidad",
    naturalization: "Naturalización",
    occupation: "Profesión",
    ordination: "Ordenación",
    probate: "Sucesión",
    religion: "Religión",
    residence: "Residencia",
    retirement: "Jubilación",
    title: "Título",
    will: "Testamento",
  },
  templates: {
    age_over_limit: (a) => ({
      detail: `${name(a, 0)} habría vivido al menos ${years(a.num("age"))} (límite: ${a.num("limit")}).`,
      title: `Edad de ${years(a.num("age"))}`,
    }),
    baptism_before_birth: (a) => ({
      detail: `El bautismo de ${name(a, 0)} es al menos ${days(a.num("days"))} anterior al nacimiento.`,
      title: "Bautismo antes del nacimiento",
    }),
    birth_after_death: (a) => ({
      detail: `Para ${name(a, 0)} consta el nacimiento en ${a.year("birthYear")}, pero el fallecimiento ya en ${a.year("deathYear")}.`,
      title: "Nacimiento después del fallecimiento",
    }),
    burial_before_death: (a) => ({
      detail: `El entierro de ${name(a, 0)} es al menos ${days(a.num("days"))} anterior al fallecimiento.`,
      title: "Entierro antes del fallecimiento",
    }),
    child_after_father_death: (a) => ({
      detail: `${name(a, 0)} nació en ${a.year("childYear")}, más de diez meses después del fallecimiento de su padre, ${name(a, 1)} (${a.year("deathYear")}).`,
      title: "Nacimiento mucho después del fallecimiento del padre",
    }),
    child_after_mother_death: (a) => ({
      detail: `${name(a, 0)} nació en ${a.year("childYear")}, pero el fallecimiento de su madre, ${name(a, 1)}, consta ya en ${a.year("deathYear")}.`,
      title: "Nacimiento tras el fallecimiento de la madre",
    }),
    child_before_parent_birth: (a) => ({
      detail: `${name(a, 0)} (n. ${a.year("childYear")}) es mayor que su progenitor, ${name(a, 1)} (n. ${a.year("parentYear")}).`,
      title: "Hijo mayor que su progenitor",
    }),
    cycle_in_ancestry: (a) => ({
      detail: `${name(a, 0)} aparece entre sus propios antepasados.`,
      title: "Ascendencia circular",
    }),
    duplicate_candidate: (a) => ({
      detail: `${name(a, 0)} (${born(a.years("birth"))}) y ${name(a, 1)} (${born(a.years("otherBirth"))}) podrían ser la misma persona.`,
      title: "Posible duplicado",
    }),
    duplicate_family: (a) => ({
      detail: `${name(a, 0)} y ${name(a, 1)} tienen ${a.num("count") === 2 ? "dos" : a.num("count")} familias. Una pareja es una sola familia, también después de un divorcio y una segunda boda. Al unirlas, todos sus hijos aparecen juntos.`,
      title: "Familia duplicada",
    }),
    event_after_death: (a) => ({
      detail: `${a.event} (${a.year("eventYear")}) de ${name(a, 0)} es posterior al fallecimiento (${a.year("deathYear")}).`,
      title: `${a.event} después del fallecimiento`,
    }),
    event_before_birth: (a) => ({
      detail: `${a.event} (${a.year("eventYear")}) de ${name(a, 0)} es anterior al nacimiento (${a.year("birthYear")}).`,
      title: `${a.event} antes del nacimiento`,
    }),
    event_no_source: (a) => ({
      detail: `${a.event} de ${a.names.join(" y ")} aún no tiene ninguna cita.`,
      title: `${a.event} sin cita`,
    }),
    father_too_old: (a) => ({
      detail: `${name(a, 0)} tenía al menos ${years(a.num("age"))} cuando nació ${name(a, 1)} (límite: ${a.num("limit")}).`,
      title: `Padre a los ${years(a.num("age"))}`,
    }),
    marriage_after_death: (a) => ({
      detail: `El matrimonio de ${name(a, 0)} (${a.year("marriageYear")}) es posterior al fallecimiento (${a.year("deathYear")}).`,
      title: "Matrimonio después del fallecimiento",
    }),
    marriage_before_birth: (a) => ({
      detail: `El matrimonio de ${name(a, 0)} (${a.year("marriageYear")}) es anterior al nacimiento (${a.year("birthYear")}).`,
      title: "Matrimonio antes del nacimiento",
    }),
    marriage_too_young: (a) => ({
      detail: `${name(a, 0)} tenía unos ${years(a.num("age"))} al casarse (límite: ${a.num("limit")}).`,
      title: `Matrimonio a los ${years(a.num("age"))}`,
    }),
    media_files_missing: (a) => ({
      detail:
        a.num("count") === 1
          ? "Hay un elemento multimedia registrado, pero su archivo no está en el proyecto. Añádelo en Medios: Urahn lo reconoce por el nombre del archivo."
          : `Hay ${a.num("count")} elementos multimedia registrados, pero sus archivos no están en el proyecto. Añádelos en Medios: Urahn los reconoce por el nombre del archivo.`,
      title:
        a.num("count") === 1
          ? "Falta un archivo"
          : `Faltan ${a.num("count")} archivos`,
    }),
    mother_too_old: (a) => ({
      detail: `${name(a, 0)} tenía al menos ${years(a.num("age"))} cuando nació ${name(a, 1)} (límite: ${a.num("limit")}).`,
      title: `Madre a los ${years(a.num("age"))}`,
    }),
    no_sources: (a) => ({
      detail: `${name(a, 0)} aún no tiene ninguna cita vinculada.`,
      title: "Aún sin citas",
    }),
    parent_too_young: (a) => ({
      detail: `${name(a, 0)} tenía como mucho ${years(a.num("age"))} cuando nació ${name(a, 1)} (límite: ${a.num("limit")}).`,
      title: `Progenitor a los ${years(a.num("age"))}`,
    }),
    partner_age_gap: (a) => ({
      detail: `${name(a, 0)} es al menos ${years(a.num("years"))} mayor que ${name(a, 1)}.`,
      title: `Diferencia de edad de ${years(a.num("years"))}`,
    }),
    probably_dead_no_death: (a) => ({
      detail: `${name(a, 0)} nació en ${a.year("birthYear")} y hoy tendría al menos ${years(a.num("age"))}. No consta ningún fallecimiento.`,
      title: "Probable fallecimiento",
    }),
    sibling_too_close: (a) => ({
      detail: `${name(a, 0)} y ${name(a, 1)} tienen la misma madre (${name(a, 2)}), pero entre sus nacimientos hay como mucho ${days(a.num("days"))}.`,
      title: "Nacimientos muy seguidos",
    }),
    too_many_biological_parents: (a) => ({
      detail: `Para ${name(a, 0)} constan ${a.num("count")} progenitores biológicos.`,
      title: "Más de dos progenitores biológicos",
    }),
  },
  unnamed: "Persona sin nombre",
};
