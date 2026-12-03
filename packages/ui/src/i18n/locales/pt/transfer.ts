export default {
  backup: {
    action: "Salvar um backup",
    description:
      "Um arquivo com todos os dados, as mídias e o histórico de alterações. Com ele você restaura o projeto quando quiser, inclusive em outro dispositivo.",
    done: "Backup salvo",
    last: "Último backup",
    never: "Nenhum ainda",
    remindAction: "Fazer backup",
    remind_one: "{{count}} alteração ainda não está em nenhum backup.",
    remind_other: "{{count}} alterações ainda não estão em nenhum backup.",
    since: "Desde então",
    title: "Backup",
  },
  changes_one: "{{count}} alteração",
  changes_other: "{{count}} alterações",
  desktopApp: {
    hint: "Sempre no seu computador",
    label: "Urahn para Mac e Windows",
  },
  export: {
    action: "Exportar",
    excludeLiving: "Deixar de fora pessoas vivas e privadas",
    legacy: "Salvar para programas mais antigos",
    legacyHint: "GEDCOM 5.5.1 em vez de 7.0, sem arquivos de mídia.",
    other: {
      description:
        "Em GEDCOM, o formato de intercâmbio da genealogia. O histórico de alterações fica no Urahn.",
      title: "Para outro programa ou um site",
    },
    question: "Para que você precisa do arquivo?",
    title: "Exportar",
    urahn: {
      description:
        "Em um arquivo de projeto com todos os dados, as mídias e o histórico de alterações. Serve também para parentes que usam o Urahn.",
      title: "Para o Urahn em outro dispositivo",
    },
    withMedia: "Incluir os arquivos de mídia",
    withMediaHint: "O resultado é um GEDZIP (.gdz), que nem todo programa lê.",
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
  status: {
    local: "Só neste navegador",
    never: "Nenhum backup ainda",
    safe: "Backup feito {{when}}",
    unsaved_one: "{{count}} alteração sem backup",
    unsaved_other: "{{count}} alterações sem backup",
    volatile: "Nada é guardado de forma permanente",
  },
  where: {
    browser:
      "Fica neste navegador, neste dispositivo. Se você limpar os dados do navegador, o projeto também é apagado.",
    desktop: "É uma pasta no seu computador.",
    evictable:
      "Se faltar espaço, o navegador também pode removê-lo por conta própria.",
    folder: "Fica em uma pasta no seu computador.",
    memory:
      "No momento, este navegador não dá ao Urahn um armazenamento permanente. O projeto só fica até você fechar ou recarregar a aba.",
    persisted: "O navegador se comprometeu a não removê-lo por conta própria.",
  },
} as const;
