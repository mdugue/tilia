import type { Messages } from "@urahn/ui/extension";

export const pt: Messages = {
  account: {
    as: "Você entrou como {{email}}",
    section: "Conta",
    signOut: "Sair",
  },
  find: {
    adoptLabel: "Adicionar {{name}}",
    adopted: "{{name}}: adição concluída",
    again: "Buscar de novo",
    agrees: "O que coincide",
    clues: {
      hint: "Só uma parte combina. Também pode ser alguém com o mesmo nome.",
      title: "Pistas para verificar",
    },
    complete: "Todos os parentes deste registro já estão na árvore.",
    confidence: {
      likely: "Provavelmente a mesma pessoa no {{site}}",
      possible: "Talvez a mesma pessoa no {{site}}",
    },
    differs: "O que difere",
    doubt: {
      apart: "Os dois não viveram na mesma época.",
      parent_age: "O genitor teria sido jovem demais quando o filho nasceu.",
      parent_dead: "O filho teria nascido depois da morte do genitor.",
    },
    failed: "A busca não é possível agora. Tente mais tarde.",
    intro:
      "Compara a árvore com o WikiTree, com jornais antigos do Deutsches Zeitungsportal e com processos de arquivos alemães na Deutsche Digitale Bibliothek. O nome, as datas e os parentes mais próximos são enviados a um modelo de linguagem; as palavras da busca, também a esses sites.",
    key: {
      hint: "Suas buscas usam a sua própria chave e são cobradas de você lá. Ela fica neste navegador e só vai ao servidor do Atelier durante uma busca; o servidor não a guarda.",
      label: "Sua chave para o Vercel AI Gateway",
      noCredit: "O crédito da sua chave não basta para a busca.",
      refused: "A chave não foi aceita. Remova-a e informe outra.",
      remove: "Remover a chave",
      save: "Lembrar a chave",
      where: "Onde consigo uma?",
    },
    missing: "Parentes que faltam aqui",
    noRelatives: "O registro não cita parentes.",
    nothing: "Nada correspondente encontrado.",
    notice: {
      adopt: "Adicionar como citação",
      adoptLabel: "Adicionar {{issue}} como citação",
      adopted: "Citação adicionada",
      archive: {
        likely: "Provavelmente esta pessoa em um processo de arquivo",
        possible: "Talvez esta pessoa em um processo de arquivo",
        wording:
          "É assim que o arquivo descreve o processo ({{site}}). Só o próprio processo mostra o que há nele.",
      },
      check: "O que esclareceria",
      cited: "Citado nesta pessoa.",
      contradicts: "O que jornais e processos dizem de outro modo",
      newspaper: {
        likely: "Provavelmente esta pessoa no jornal",
        possible: "Talvez esta pessoa no jornal",
        wording:
          "Texto lido por máquina ({{site}}). Confira as palavras na imagem da página.",
      },
      next: "Isto esclareceria: {{check}}",
      page: "p. {{page}}",
      relative: {
        adopt: "Citar em {{name}}",
        cited: "Citado em {{name}}.",
        likely: "Provavelmente {{name}} ({{relation}})",
        possible: "Talvez {{name}} ({{relation}})",
      },
      supports: "O que jornais e processos confirmam",
      unsettled: "Ainda não é certo que seja a mesma pessoa.",
    },
    objections: "Objeções da segunda verificação",
    relation: {
      child: "Filho ou filha",
      child_F: "Filha",
      child_M: "Filho",
      parent: "Genitor",
      parent_F: "Mãe",
      parent_M: "Pai",
      partner: "Parceria",
      partner_F: "Parceira",
      partner_M: "Parceiro",
      sibling: "Irmão ou irmã",
      sibling_F: "Irmã",
      sibling_M: "Irmão",
    },
    searching: "Buscando… Pode levar alguns minutos.",
    start: "Buscar parentes",
    state: {
      contradicts: "Na árvore consta aqui",
      elsewhere: "Talvez já esteja na árvore",
    },
    steps: {
      read: "Lê {{what}} no {{site}}",
      review: "Confere os resultados outra vez",
      search: "Busca {{what}} no {{site}}",
    },
    title: "Encontrar parentes",
    unreachable: "{{site}}: sem resposta. Mesmo assim, pode haver algo lá.",
  },
  leads: {
    columns: {
      clues: "Conhecido",
      missing: "Falta",
      name: "Pessoa",
      search: "Busca",
    },
    empty: {
      description:
        "Aqui aparecem pessoas falecidas sem um dos pais ou ambos e sobre as quais se sabe o suficiente.",
      title: "Nenhuma busca promissora",
    },
    intro:
      "Estimado apenas a partir da sua árvore. Só a busca mostra se o WikiTree conhece a pessoa.",
    missing: {
      both: "Ambos os pais",
      father: "Pai",
      mother: "Mãe",
      one: "Um dos pais",
    },
    relatives_one: "{{count}} parente",
    relatives_other: "{{count}} parentes",
    search: {
      failed: "Não foi possível",
      found_one: "{{count}} achado",
      found_other: "{{count}} achados",
      nothing: "Nada encontrado",
      searching: "Buscando…",
    },
    title: "Buscas promissoras",
  },
};
