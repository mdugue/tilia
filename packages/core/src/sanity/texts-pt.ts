import { name, plural } from "./template";
import type { SanityTexts } from "./template";

const years = (count: number): string => plural(count, "ano", "anos");
const days = (count: number): string => plural(count, "dia", "dias");

const born = (when: string): string =>
  when ? `n. ${when}` : "nascimento desconhecido";

export const portuguese: SanityTexts = {
  codes: {
    age_over_limit: "Idade muito avançada",
    baptism_before_birth: "Batismo antes do nascimento",
    birth_after_death: "Nascimento depois da morte",
    burial_before_death: "Sepultamento antes da morte",
    child_after_father_death: "Filho após a morte do pai",
    child_after_mother_death: "Filho após a morte da mãe",
    child_before_parent_birth: "Filho mais velho que o pai ou a mãe",
    cycle_in_ancestry: "Ascendência circular",
    duplicate_candidate: "Possível duplicata",
    duplicate_family: "Família duplicada",
    event_after_death: "Evento depois da morte",
    event_before_birth: "Evento antes do nascimento",
    event_no_source: "Evento sem citação",
    father_too_old: "Paternidade tardia",
    marriage_after_death: "Casamento depois da morte",
    marriage_before_birth: "Casamento antes do nascimento",
    marriage_too_young: "Casamento muito precoce",
    media_files_missing: "Arquivos ausentes",
    mother_too_old: "Maternidade tardia",
    no_sources: "Ainda sem citações",
    parent_too_young: "Pai ou mãe muito jovem",
    partner_age_gap: "Grande diferença de idade",
    probably_dead_no_death: "Provável falecimento",
    sibling_too_close: "Nascimentos muito próximos",
    too_many_biological_parents: "Mais de dois pais biológicos",
  },
  events: {
    adoption: "Adoção",
    baptism: "Batismo",
    bar_mitzvah: "Bar mitzvá",
    bat_mitzvah: "Bat mitzvá",
    birth: "Nascimento",
    blessing: "Bênção",
    burial: "Sepultamento",
    census: "Censo",
    circumcision: "Circuncisão",
    confirmation: "Crisma",
    cremation: "Cremação",
    custom: "Evento",
    death: "Falecimento",
    divorce: "Divórcio",
    annulment: "Anulação",
    separation: "Separação",
    partnership: "Início do relacionamento",
    education: "Estudos",
    emigration: "Emigração",
    engagement: "Noivado",
    first_communion: "Primeira comunhão",
    gender_change: "Alteração do gênero no registro",
    graduation: "Formatura",
    immigration: "Imigração",
    marriage: "Casamento",
    marriage_banns: "Proclamas",
    military: "Serviço militar",
    naming: "Cerimônia do nome",
    nationality: "Nacionalidade",
    naturalization: "Naturalização",
    occupation: "Profissão",
    ordination: "Ordenação",
    probate: "Inventário",
    religion: "Religião",
    residence: "Residência",
    retirement: "Aposentadoria",
    title: "Título",
    will: "Testamento",
  },
  templates: {
    age_over_limit: (a) => ({
      detail: `${name(a, 0)} teria vivido pelo menos ${years(a.num("age"))} (limite: ${a.num("limit")}).`,
      title: `Idade de ${years(a.num("age"))}`,
    }),
    baptism_before_birth: (a) => ({
      detail: `O batismo de ${name(a, 0)} ocorreu pelo menos ${days(a.num("days"))} antes do nascimento.`,
      title: "Batismo antes do nascimento",
    }),
    birth_after_death: (a) => ({
      detail: `Para ${name(a, 0)}, o nascimento está registrado em ${a.year("birthYear")}, mas a morte já em ${a.year("deathYear")}.`,
      title: "Nascimento depois da morte",
    }),
    burial_before_death: (a) => ({
      detail: `O sepultamento de ${name(a, 0)} ocorreu pelo menos ${days(a.num("days"))} antes da morte.`,
      title: "Sepultamento antes da morte",
    }),
    child_after_father_death: (a) => ({
      detail: `${name(a, 0)} nasceu em ${a.year("childYear")}, mais de dez meses depois da morte do pai, ${name(a, 1)} (${a.year("deathYear")}).`,
      title: "Nascimento muito depois da morte do pai",
    }),
    child_after_mother_death: (a) => ({
      detail: `${name(a, 0)} nasceu em ${a.year("childYear")}, mas a morte da mãe, ${name(a, 1)}, já está registrada em ${a.year("deathYear")}.`,
      title: "Nascimento depois da morte da mãe",
    }),
    child_before_parent_birth: (a) => ({
      detail: `${name(a, 0)} (n. ${a.year("childYear")}) nasceu antes de ${name(a, 1)} (n. ${a.year("parentYear")}), que consta como pai ou mãe.`,
      title: "Filho mais velho que o pai ou a mãe",
    }),
    cycle_in_ancestry: (a) => ({
      detail: `${name(a, 0)} aparece entre os próprios antepassados.`,
      title: "Ascendência circular",
    }),
    duplicate_candidate: (a) => ({
      detail: `${name(a, 0)} (${born(a.years("birth"))}) e ${name(a, 1)} (${born(a.years("otherBirth"))}) podem ser a mesma pessoa.`,
      title: "Possível duplicata",
    }),
    duplicate_family: (a) => ({
      detail: `${name(a, 0)} e ${name(a, 1)} têm ${a.num("count") === 2 ? "duas" : a.num("count")} famílias. Um casal é uma só família, mesmo depois de um divórcio e de um novo casamento. Depois de mesclá-las, todos os filhos aparecem juntos.`,
      title: "Família duplicada",
    }),
    event_after_death: (a) => ({
      detail: `${a.event} (${a.year("eventYear")}) de ${name(a, 0)} é posterior à morte (${a.year("deathYear")}).`,
      title: `${a.event} depois da morte`,
    }),
    event_before_birth: (a) => ({
      detail: `${a.event} (${a.year("eventYear")}) de ${name(a, 0)} é anterior ao nascimento (${a.year("birthYear")}).`,
      title: `${a.event} antes do nascimento`,
    }),
    event_no_source: (a) => ({
      detail: `${a.event} de ${a.names.join(" e ")} ainda não tem citação.`,
      title: `${a.event} sem citação`,
    }),
    father_too_old: (a) => ({
      detail: `${name(a, 0)} tinha pelo menos ${years(a.num("age"))} quando ${name(a, 1)} nasceu (limite: ${a.num("limit")}).`,
      title: `Pai aos ${years(a.num("age"))}`,
    }),
    marriage_after_death: (a) => ({
      detail: `O casamento de ${name(a, 0)} (${a.year("marriageYear")}) é posterior à morte (${a.year("deathYear")}).`,
      title: "Casamento depois da morte",
    }),
    marriage_before_birth: (a) => ({
      detail: `O casamento de ${name(a, 0)} (${a.year("marriageYear")}) é anterior ao nascimento (${a.year("birthYear")}).`,
      title: "Casamento antes do nascimento",
    }),
    marriage_too_young: (a) => ({
      detail: `${name(a, 0)} tinha cerca de ${years(a.num("age"))} ao se casar (limite: ${a.num("limit")}).`,
      title: `Casamento aos ${years(a.num("age"))}`,
    }),
    media_files_missing: (a) => ({
      detail:
        a.num("count") === 1
          ? "Há uma mídia registrada, mas o arquivo dela não está no projeto. Adicione-o em Mídias: o Urahn o reconhece pelo nome do arquivo."
          : `Há ${a.num("count")} mídias registradas, mas os arquivos delas não estão no projeto. Adicione-os em Mídias: o Urahn os reconhece pelo nome do arquivo.`,
      title:
        a.num("count") === 1
          ? "Falta um arquivo"
          : `Faltam ${a.num("count")} arquivos`,
    }),
    mother_too_old: (a) => ({
      detail: `${name(a, 0)} tinha pelo menos ${years(a.num("age"))} quando ${name(a, 1)} nasceu (limite: ${a.num("limit")}).`,
      title: `Mãe aos ${years(a.num("age"))}`,
    }),
    no_sources: (a) => ({
      detail: `Ainda não há nenhuma citação vinculada a ${name(a, 0)}.`,
      title: "Ainda sem citações",
    }),
    parent_too_young: (a) => ({
      detail: `${name(a, 0)} tinha no máximo ${years(a.num("age"))} quando ${name(a, 1)} nasceu (limite: ${a.num("limit")}).`,
      title: `Pai ou mãe aos ${years(a.num("age"))}`,
    }),
    partner_age_gap: (a) => ({
      detail: `${name(a, 0)} tem pelo menos ${years(a.num("years"))} a mais que ${name(a, 1)}.`,
      title: `Diferença de idade de ${years(a.num("years"))}`,
    }),
    probably_dead_no_death: (a) => ({
      detail: `${name(a, 0)} nasceu em ${a.year("birthYear")} e teria hoje pelo menos ${years(a.num("age"))}. Não há falecimento registrado.`,
      title: "Provável falecimento",
    }),
    sibling_too_close: (a) => ({
      detail: `${name(a, 0)} e ${name(a, 1)} têm a mesma mãe (${name(a, 2)}), mas nasceram com no máximo ${days(a.num("days"))} de diferença.`,
      title: "Nascimentos muito próximos",
    }),
    too_many_biological_parents: (a) => ({
      detail: `Há ${a.num("count")} pais biológicos registrados para ${name(a, 0)}.`,
      title: "Mais de dois pais biológicos",
    }),
  },
  unnamed: "Pessoa sem nome",
};
