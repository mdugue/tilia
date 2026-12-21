export default {
  actions: {
    compare: "Comparar",
    ignore: "Ocultar",
    openFamily: "Ver família",
    openMedia: "Ver mídias",
    openPerson: "Ver perfil",
    restore: "Mostrar de novo",
  },
  allClear: {
    hint: "A verificação não encontrou nada fora do comum.",
    ignoredHint_one: "Nenhum aviso pendente. {{count}} aviso está oculto.",
    ignoredHint_other: "Nenhum aviso pendente. {{count}} avisos estão ocultos.",
    title: "Tudo em ordem",
  },
  fields: {
    check: "Verificação",
    severity: "Importância",
  },
  filter: {
    duplicates: "Possíveis duplicatas",
    missingSources: "Citações ausentes",
    person: "Filtrar por pessoa",
    showIgnored: "Mostrar ocultos ({{count}})",
  },
  group: {
    label: "Agrupar",
    noPerson: "Sem pessoa",
    person: "Por pessoa",
    severity: "Por importância",
  },
  kept: {
    detail:
      "O Urahn guarda esses dados no projeto e os escreve de volta no arquivo ao exportar. Se você não precisa deles, pode removê-los.",
    keep: "Deixar como está",
    remove: "Remover",
    removeDescription_one:
      "O dado é removido do projeto e não é mais escrito ao exportar. Tudo o que o Urahn mostra continua.",
    removeDescription_other:
      "Os {{count}} dados são removidos do projeto e não são mais escritos ao exportar. Tudo o que o Urahn mostra continua.",
    removeTitle: "Remover os dados que o Urahn não mostra?",
    removed: "Removido",
    title_one: "O Urahn não mostra um dado de arquivos GEDCOM",
    title_other: "O Urahn não mostra {{count}} dados de arquivos GEDCOM",
  },
  mergeFamilies: {
    action: "Mesclar",
    done: "Uma só família: {{first}} e {{second}}",
  },
  merge: {
    action: "Mesclar",
    description:
      "Os dois registros lado a lado. Onde eles diferem, você escolhe o que vem primeiro. Os parentes destacados também são mesclados.",
    different: "São pessoas diferentes",
    done: "Mesclado em: {{name}}",
    doneWith_one: "Mesclado em: {{name}} e mais {{count}} pessoa",
    doneWith_other: "Mesclado em: {{name}} e mais {{count}} pessoas",
    noTwin: "Não aparece",
    parentAndChild:
      "Os dois estão ligados como pai ou mãe e filho, por isso não podem ser mesclados.",
    portraitOf: "Retrato do registro {{number}}: {{name}}",
    rows: {
      child: "Filhos",
      name: "Nome",
      parent: "Pais",
      partner: "Cônjuges",
      portrait: "Retrato",
      sex: "Sexo",
    },
    summary:
      "Os dois registros se tornam um só. Os nomes e as datas que você não escolher são mantidos como informações adicionais, assim como todas as citações, notas e mídias.",
    title: "A mesma pessoa?",
    twinOf: "Quem é {{name}} no outro registro?",
  },
  noMatch: {
    hint: "Nenhum aviso corresponde aos filtros.",
    reset: "Redefinir filtros",
    title: "Nenhum aviso encontrado",
  },
  options: {
    button: "Opções",
    decrease: "Diminuir",
    hint: "A verificação roda de novo depois de cada alteração. Os limites valem para todos os projetos deste dispositivo.",
    increase: "Aumentar",
    maxAge: "Idade máxima (anos)",
    maxFatherAge: "Idade máxima do pai no nascimento",
    maxMotherAge: "Idade máxima da mãe no nascimento",
    maxPartnerAgeGap: "Diferença de idade entre os cônjuges",
    minMarriageAge: "Idade mínima no casamento",
    minParentAge: "Idade mínima dos pais no nascimento",
    reset: "Restaurar padrões",
    thresholds: "Limites",
    title: "Opções de verificação",
  },
  presets: {
    all: "Todas",
  },
  running: "Verificando os dados…",
  severityTitle: {
    error: "Contradições",
    info: "Sugestões",
    warning: "Anomalias",
  },
  subtitlePersons_one: "{{count}} pessoa",
  subtitlePersons_other: "{{count}} pessoas",
  subtitle_one: "{{count}} aviso em {{persons}}",
  subtitle_other: "{{count}} avisos em {{persons}}",
  title: "Verificação",
} as const;
