export default {
  backup: {
    action: "Salvar cópia do projeto",
    description:
      "Tudo em um único arquivo: todos os dados, todas as mídias e o histórico de alterações. Com ele você restaura o projeto inteiro no Urahn, inclusive em outro dispositivo.",
    done: "Backup salvo",
    last: "Último backup: {{when}}",
    never: "Nenhum backup feito neste dispositivo ainda",
    title: "Backup",
  },
  export: {
    description:
      "O GEDCOM é o formato de intercâmbio da genealogia. Para o seu próprio backup, use o arquivo de projeto.",
    excludeLiving: "Deixar de fora pessoas vivas e privadas",
    gedcom551: {
      description:
        "Para programas mais antigos, que não leem a versão 7.0. Sem arquivos de mídia.",
      title: "GEDCOM 5.5.1 (.ged)",
    },
    gedcom7: {
      description: "O padrão atual. Só os dados, sem arquivos de mídia.",
      title: "GEDCOM 7.0 (.ged)",
    },
    gedzip: {
      description: "Dados e arquivos de mídia juntos em um único arquivo.",
      title: "GEDZIP (.gdz)",
    },
    title: "Exportar para outros programas",
  },
  import: {
    action: "Escolher arquivo…",
    description:
      "Um arquivo de projeto (.urahn), um arquivo GEDCOM (.ged) ou um GEDZIP (.gdz) vira um projeto novo. O projeto aberto não é alterado.",
    title: "Importar",
  },
  report: {
    counts: {
      citations: "Citações",
      events: "Eventos",
      families: "Famílias",
      media: "Mídias",
      notes: "Notas",
      persons: "Pessoas",
      places: "Lugares",
      repositories: "Acervos",
      sources: "Fontes",
    },
    format: "GEDCOM {{version}} · {{encoding}}",
    preserved_one: "{{count}} tag desconhecida mantida sem alteração",
    preserved_other: "{{count}} tags desconhecidas mantidas sem alteração",
    title: "Importação concluída",
    warnings_one: "{{count}} aviso",
    warnings_other: "{{count}} avisos",
  },
  title: "Backup, exportação e importação",
} as const;
