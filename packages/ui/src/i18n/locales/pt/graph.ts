export default {
  canvas: {
    home: "Ir para a pessoa de partida",
    keyboardHint:
      "Tab entra na árvore e as setas levam à pessoa ou união mais próxima. Enter torna uma pessoa a pessoa de partida e Home volta para ela.",
    label: "Árvore genealógica de {{name}}",
  },
  card: {
    born: "Nascimento",
    children: "Filhos",
    collapseChildren: "Ocultar filhos",
    collapseParents: "Ocultar pais",
    died: "Falecimento",
    editFamily: "Editar família",
    married: "Casamento",
    openFamily: "Ver família",
    partners: "Cônjuges",
  },
  edge: {
    relation: "Relação com os pais: {{relation}}",
    relationFor: "Relação com {{name}}: {{relation}}",
  },
  legend: {
    title: "Legenda",
  },
  node: {
    collapseChildren: "Ocultar os filhos de {{name}}",
    collapseParents: "Ocultar os pais de {{name}}",
    expandChildren: "Mostrar os filhos de {{name}}",
    expandParents: "Mostrar os pais de {{name}}",
    focusSuffix: "pessoa de partida",
    showChildren_one: "Mostrar {{count}} filho",
    showChildren_other: "Mostrar {{count}} filhos",
    showParents_one: "Mostrar o pai ou a mãe",
    showParents_other: "Mostrar {{count}} pais",
    unionLabel: "{{type}}: {{partners}}",
    unionLabelYear: "{{type}} {{year}}: {{partners}}",
    unknownPartner: "cônjuge desconhecido",
  },
  panel: {
    editProfile: "Editar perfil",
    title: "Detalhes",
  },
  slot: {
    child: "Filho",
    childOf: "Adicionar filho de {{name}}",
    parent: "Pai ou mãe",
    parentOf: "Adicionar pai ou mãe de {{name}}",
    partner: "Cônjuge",
    partnerOf: "Adicionar cônjuge de {{name}}",
    sibling: "Irmão",
    siblingOf: "Adicionar irmão de {{name}}",
  },
  status: {
    computing: "Montando a árvore…",
    failed: "Não é possível montar a árvore no momento",
    failedHint:
      "O cálculo em segundo plano não responde. Tente de novo. As outras visualizações continuam funcionando.",
    retry: "Tentar de novo",
  },
  toolbar: {
    options: "Visualização",
    partners: "Todos os cônjuges",
    reset: "Redefinir visualização",
    siblings: "Irmãos",
  },
} as const;
