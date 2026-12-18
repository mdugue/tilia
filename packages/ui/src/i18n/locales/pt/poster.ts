export default {
  title: "Criar",
  empty: "Ainda não há ninguém na árvore",
  emptyHint:
    "Assim que houver pessoas na árvore, você pode criar pôsteres e cartões aqui.",
  print: "Imprimir",
  moreWays: "Imprimir e outros formatos",
  savePdf: "Salvar como PDF",
  smallest: "menor texto {{points}} pt",
  judged: "{{verdict}} · {{points}} pt",
  sheetSize: "{{width}} × {{height}} cm",
  shortNames: {
    label: "Só nome usual e sobrenome",
    hint: "“Gottlieb Lindner” em vez de “Johann Gottlieb Lindner”, assim os nomes ficam maiores. Sem nome usual, vale o primeiro nome.",
  },
  aroundWhom: "Em torno de",
  previewLabel: "Prévia do pôster “{{title}}”",
  sections: {
    build: "Estrutura",
    who: "Quem aparece",
    about: "Guia",
    colours: "Cores",
    look: "Texto",
    paper: "Tamanho do papel",
    print: "Impressão",
  },
  highlight: "Destacar os antepassados de",
  families: {
    label: "Filhos sob os dois pais",
    hint: "Um casal divide seu anel: o descendente por dentro, o parceiro por fora, e os filhos dos dois logo abaixo.",
  },
  legendShown: "Mostrar a legenda de cores",
  credit: "“urahn.app” pequeno no canto",
  generations: "Gerações",
  generationCount_one: "{{count}} geração",
  generationCount_other: "{{count}} gerações",
  natural_one:
    "{{count}} pessoa, cerca de {{width}} × {{height}} cm em tamanho real.",
  natural_other:
    "{{count}} pessoas, cerca de {{width}} × {{height}} cm em tamanho real.",
  titleField: "Título",
  theme: {
    label: "Fundo",
    parchment: "Pergaminho",
    white: "Branco",
    sage: "Sálvia",
    night: "Azul-noite",
  },
  font: {
    label: "Fonte",
    classic: "Clássica",
    modern: "Moderna",
    grotesque: "Grotesca",
    soft: "Suave",
    elegant: "Elegante",
  },
  subtitle_one: "{{count}} pessoa",
  subtitle_other: "{{count}} pessoas",
  paper: {
    A4: "A4",
    A3: "A3",
    A2: "A2",
    A1: "A1",
    A0: "A0",
    "2A0": "2A0",
    readable: "Tamanho legível",
    "50x70": "50 × 70 cm",
    "70x100": "70 × 100 cm",
  },
  recommended: "Recomendado",
  output: {
    label: "Saída",
    sheet: "Uma folha em tamanho real",
    shop: "Para uma gráfica, com sangria",
    A4: "Dividir em folhas A4",
    A3: "Dividir em folhas A3",
  },
  readableInfo:
    "Nesse tamanho ({{width}} × {{height}} cm), os nomes ficam fáceis de ler. Divida o pôster em folhas A4 ou A3, ou peça a uma gráfica uma impressão em rolo.",
  sheetInfo: "Um PDF em {{paper}}, para imprimir em casa ou numa copiadora.",
  shopInfo:
    "Um PDF de {{width}} × {{height}} cm: {{bleed}} mm a mais em cada lado, por onde a cor do papel continua. Assim não sobra borda branca depois do corte.",
  tilesInfo_one: "{{count}} folha {{paper}}.",
  tilesInfo_other:
    "{{count}} folhas {{paper}} ({{columns}} × {{rows}}), com marcas de corte e 1 cm para colar. A primeira página mostra onde vai cada folha.",
  printHint:
    "Na janela de impressão, escolha “Tamanho real” ou 100 %, senão as medidas não batem.",
  wall: {
    label: "Ver na parede",
    hint: "Emoldurado sobre um aparador de 1,60 m de largura, para ver o tamanho do pôster. Só o pôster é salvo e impresso.",
  },
  printHintShop:
    "Como PDF vetorial com as fontes incorporadas: escolha “Imprimir” no menu, depois “Salvar como PDF” e margens “Nenhuma”.",
  printHintTiles:
    "O PDF traz cada folha com marcas de corte e, na frente, uma página que mostra onde cada uma vai. Ao imprimir, escolha “Tamanho real” ou 100 %.",
  laying: "Um momento, o pôster está sendo montado.",
  layingHint: "Com uma família grande, isso leva um ou dois segundos.",
  previewHint:
    "Arraste para mover o pôster; a roda do mouse ou dois dedos dão zoom.",
  kind: {
    label: "Tipo de pôster",
    tree: "Árvore",
    fan: "Leque",
    stems: "Troncos",
    timeline: "Linha do tempo",
  },
  part: {
    label: "Quem entra no pôster",
    ancestors: "Antepassados",
    descendants: "Descendentes",
    both: "Ambos",
    everyone: "Todos",
  },
  about: {
    tree: "Cada pessoa em uma caixa, geração após geração. Em “Ambos”, os antepassados ficam em cima e os descendentes embaixo, ligados pela pessoa do meio.",
    fan: "Uma pessoa no centro, os antepassados em cima, os descendentes embaixo. Cada anel é uma geração.",
    stems:
      "Cada tronco é um leque próprio: no centro quem o fundou, para fora os descendentes. Os leques ficam bem juntos, e assim a família inteira cabe em uma folha.",
    timeline:
      "Cada vida é uma barra do nascimento à morte. Os filhos ficam perto dos pais, os casais lado a lado, e ao fundo corre a época que viveram. Quando um nascimento ou uma morte é apenas estimado, a barra se apaga aos poucos nessa ponta; quem ainda pode estar vivo segue em cor cheia até hoje.",
  },
  colours: {
    tone: "Tom",
    toneHint:
      "Leques e troncos ficam mais claros para fora, como copas de árvores vistas de cima.",
    showAll: "Mostrar todos os {{count}} grupos",
    palette: "Conjunto de cores",
    palettes: {
      earth: "Tons de terra",
      vivid: "Vivas",
      cool: "Frias",
      warm: "Quentes",
      mono: "Uma só cor",
    },
    of: "Cor de {{name}}",
    presets: "Sugestões",
    hex: "Valor da cor",
    hint: "Clique em um grupo para dar a ele uma cor própria.",
    reset: "Restaurar as cores originais",
  },
  colouring: {
    label: "Cores por",
    origin: "Lugar de origem",
    stem: "Tronco de nascimento",
    lineage: "Linhagem",
    surname: "Sobrenome",
    born: "Época de nascimento",
  },
  period: {
    label: "Períodos",
    auto: "Conforme a família",
    "100": "Séculos",
    "50": "Meios séculos",
    "25": "Quartos de século",
    "10": "Décadas",
  },
  legend: {
    branch: "Descendentes de {{name}}",
    century: "Século {{century}}",
    side: "Antepassados de {{name}}",
    stem: "Tronco {{name}}",
    unknown: "Sem informação",
  },
  childOf: "Filho ou filha de {{name}}",
  childrenApart_one: "{{count}} filho em árvore própria",
  childrenApart_other: "{{count}} filhos em árvores próprias",
  defaultTitle: {
    ancestors: "Os antepassados de {{name}}",
    descendants: "Os descendentes de {{name}}",
    both: "A família de {{name}}",
    timeline: "{{name}} ao longo do tempo",
  },
  file: {
    ancestors: "Antepassados de {{name}}",
    descendants: "Descendentes de {{name}}",
    both: "Família de {{name}}",
    card: "Cartão",
    reach_one: "até o {{count}}º grau",
    reach_other: "até o {{count}}º grau",
    shop: "{{paper}} para a gráfica",
    tiles_one: "{{paper}} em {{count}} folha {{sheet}}",
    tiles_other: "{{paper}} em {{count}} folhas {{sheet}}",
  },
  readability: {
    roomy: "folgado",
    good: "fácil de ler",
    partly: "{{percent}} % com 6 pt ou mais",
    tooSmall: "pequeno demais",
  },
  paperHint:
    "O número em pt é o menor nome da folha. Fácil de ler significa que quase todos os nomes têm pelo menos 6 pt. Quase toda impressora aceita A4 e A3; tamanhos maiores precisam de uma gráfica. Em papel fosco as cores ficam mais serenas.",
  alone: {
    ancestors:
      "Ainda não há antepassados desta pessoa. No painel lateral você pode escolher outra pessoa.",
    both: "Ainda não há parentes desta pessoa. No painel lateral você pode escolher outra pessoa.",
    descendants:
      "Ainda não há descendentes desta pessoa. No painel lateral você pode escolher outra pessoa.",
  },
  register: {
    about:
      "Uma lista de todos os nomes do pôster, em páginas próprias para imprimir. Cada nome vem com o quadrado da grade onde aparece no pôster.",
    grid: "Grade no pôster",
    howTo:
      "Os quadrados estão marcados na borda do pôster: letras em cima e embaixo, números nas laterais.",
    open: "Ver índice de nomes",
    section: "Índice de nomes",
    subtitle_one: "{{count}} nome, por sobrenome",
    subtitle_other: "{{count}} nomes, por sobrenome",
    title: "Índice de nomes",
  },
  undated_one: "Falta {{count}} pessoa porque não se conhece nenhum ano dela.",
  undated_other:
    "Faltam {{count}} pessoas porque não se conhece nenhum ano delas.",
  era: {
    thirtyYears: "Guerra dos Trinta Anos",
    sevenYears: "Guerra dos Sete Anos",
    napoleon: "Guerras Napoleônicas",
    noSummer: "Ano sem verão",
    revolution: "Revoluções de 1848",
    worldWar1: "Primeira Guerra Mundial",
    worldWar2: "Segunda Guerra Mundial",
    wall: "Muro de Berlim",
  },
  export: {
    whole: "PDF em uma peça só",
    wholeHint: "O pôster inteiro em uma página, como uma gráfica precisa",
    label: "Mais formatos",
    svg: "SVG",
    png: "PNG",
    jpg: "JPEG",
    svgHint:
      "Gráfico vetorial para continuar editando, por exemplo no Illustrator, Inkscape ou Affinity",
    pictureHint: "Imagem em tamanho real de {{dpi}} dpi",
    done: "Pôster exportado",
  },
  guide: {
    title: "Como ler os troncos",
    exampleLabel: "Exemplo: o tronco de {{name}}",
    founder:
      "No centro está {{name}}, a pessoa mais antiga conhecida deste tronco. Quem não tem pais na árvore funda um tronco e ganha um leque próprio.",
    width:
      "Cada anel para fora é uma geração. Um campo é tão largo quanto os descendentes que saem dele: {{name}} tem a maioria.",
    rings:
      "Os netos ficam no segundo anel, logo acima dos pais. O leque omite o sobrenome do tronco, que já está no centro.",
    married:
      "Claro: {{name}} entrou na família pelo casamento e fica ao lado do cônjuge.",
    childrenFather:
      "Os filhos pertencem ao tronco do pai e, sem pai, ao da mãe.",
    childrenMother:
      "Os filhos pertencem ao tronco da mãe e, sem mãe, ao do pai.",
    strong: "Em cor forte: os antepassados de {{name}}.",
    colour: {
      stem: "A cor mostra o tronco em que cada pessoa nasceu, seguindo a linha escolhida até o topo. Quem entrou pelo casamento leva a cor do próprio tronco, e assim se vê onde dois troncos se encontram.",
      origin:
        "A cor mostra de onde vem um tronco: o lugar de nascimento da pessoa do centro. Troncos do mesmo lugar ficam próximos.",
      lineage:
        "A cor mostra a linhagem de cada um: a própria ou a de um dos pais, tanto pelos filhos quanto pelas filhas. Assim cada linhagem leva sua cor também a outros leques.",
      surname:
        "A cor mostra o sobrenome. Quem entrou pelo casamento mantém sua cor, e assim se vê quais famílias se uniram.",
      born: "A cor mostra quando cada pessoa nasceu, e os anéis viram uma linha do tempo. A duração de cada período acompanha a amplitude da família e pode ser mudada nas cores.",
    },
  },
  tiles: {
    heading: "{{title}}: como montar o pôster",
    step1:
      "Disponha as folhas pelo nome: letras da esquerda para a direita, números de cima para baixo.",
    step2:
      "Em cada folha, exceto as da coluna da esquerda, corte a margem esquerda nas marcas; em cada folha abaixo da primeira fileira, também a margem de cima.",
    step3:
      "Sobreponha cada folha {{overlap}} cm à vizinha até as marcas tracejadas ficarem na borda, e cole.",
    label:
      "Folha {{name}} · fileira {{row}} de {{rows}}, coluna {{column}} de {{columns}}",
  },
  dock: "Criar o pôster",
  step: {
    label: "Etapa",
    design: "Montar",
    print: "Exportar",
  },
  format: {
    label: "O que criar",
    poster: "Pôster",
    card: "Cartão",
  },
  card: {
    christmas: "Feliz Natal",
    greeting: "Um abraço carinhoso",
    greetingField: "Saudação",
    lineField: "Linha abaixo",
    credit: "“urahn.app” pequeno no verso",
    fold: {
      section: "Cartão",
      title: "Imprimir como cartão dobrado",
      front: "Frente",
      back: "Verso",
      marks: "Marcas de dobra na borda",
      single:
        "Só a frente é impressa, em uma folha A5, por exemplo em papel cartão.",
      across:
        "Uma folha A4 é impressa na vertical. Dobrada uma vez ao meio, vira um cartão A5 com a dobra em cima. A parte de dentro fica livre para suas palavras.",
      upright:
        "Uma folha A4 é impressa na horizontal. Dobrada uma vez ao meio, vira um cartão A5 com a dobra à esquerda. A parte de dentro fica livre para suas palavras.",
      paper:
        "Fica mais bonito em papel natural fosco (de 200 a 250 g/m²), impresso em tamanho real (100%).",
    },
    readability: {
      roomy: "Todos os nomes ficam legíveis; o menor tem {{points}} pt.",
      good: "Todos os nomes ficam legíveis; o menor tem {{points}} pt.",
      partly:
        "{{percent}}% dos nomes têm 6 pt ou mais, o menor {{points}} pt. Com menos gerações, eles ficam maiores.",
      tooSmall:
        "Só {{percent}}% dos nomes têm 6 pt ou mais, o menor {{points}} pt. Com menos gerações ou outro tipo, o cartão fica mais claro.",
    },
    files: {
      picture: "Frente como imagem",
      pictureHint: "Em PNG, para enviar por mensagem ou e-mail.",
    },
  },
  pick: {
    hint: "Clique no pôster para mudá-lo ali mesmo: num nome ou tronco para a cor dele e para seguir dali, na legenda para a cor de um grupo, no título para reescrevê-lo.",
    previewHint:
      "Arraste para mover o pôster; use a roda do mouse ou dois dedos para dar zoom. Clique num nome, na legenda ou no título para mudá-lo.",
    setColour: "Cor do conjunto de cores",
    defaultTitle: "Título sugerido",
    highlight: "Destacar os antepassados de {{name}}",
    descendants: "Destacar os descendentes de {{name}}",
    around: "Pôster em torno de {{name}}",
    asFan: "Mostrar como leque",
    colourOf: "Cor do grupo “{{name}}”",
  },
  highlightLine: "Destacar uma pessoa",
  highlightLineOf: "Antepassados e descendentes de",
  highlightAncestors: "Destacar os antepassados de uma pessoa",
  descent: {
    label: "Os troncos seguem",
    father: "Linha paterna",
    mother: "Linha materna",
    both: "Ambas",
    bothHint:
      "Nenhum dos pais vem primeiro: cada filho fica entre os pais e recebe a cor intermediária entre as deles.",
    timelineHint:
      "Todas as pessoas aparecem. Isso só decide sob qual dos pais cada filho fica e qual tronco ele continua.",
  },
  arrangement: {
    label: "Disposição",
    fill: "Preencher a folha",
    round: "Redonda",
    rows: "Linhas",
    islands: "Ilhas por cor",
    time: "Linha do tempo",
    undated: "sem ano",
    hint: {
      fill: "Os troncos preenchem uma folha em pé.",
      round:
        "Os troncos ficam juntos ao redor do centro, como um monte redondo de pedras.",
      rows: "Os troncos ficam em linhas, os maiores em cima.",
      islands: "Cada cor forma uma ilha com o nome acima.",
      time: "Cada tronco fica no ano em que seu fundador nasceu, da esquerda para a direita.",
    },
  },
  ties: {
    label: "Mostrar círculo social",
    hint: "Linhas pontilhadas ligam padrinhos, testemunhas e outros laços que unem dois troncos.",
  },
  bridges: {
    label: "Mostrar pontes",
    father:
      "Uma linha fina leva de uma filha ao leque do marido, onde estão os filhos dela.",
    mother:
      "Uma linha fina leva de um filho ao leque da esposa, onde estão os filhos dele.",
  },
  treeForm: {
    label: "Posição",
    classic: "Clássica",
    staggered: "Escalonada",
    sideways: "Na horizontal",
    arc: "Em arco",
    hint: {
      classic: "Cada geração em uma linha, os pais logo acima dos filhos.",
      staggered:
        "Onde o espaço aperta, um nome a cada dois desce meia linha. Os nomes ficam mais próximos e a árvore fica mais estreita.",
      sideways:
        "As gerações ficam em colunas lado a lado e se leem como uma linha de texto: antepassados à esquerda, descendentes à direita. Bom para folhas largas.",
      arc: "As gerações ficam em semicírculos ao redor da pessoa, antepassados em cima, descendentes embaixo.",
    },
  },
  boxStyle: {
    label: "Caixas",
    filled: "Preenchidas",
    outlined: "Contorno",
    text: "Só texto",
    hint: {
      filled: "Cada caixa na cor do seu lado, mais clara para fora.",
      outlined:
        "Caixas claras com uma borda na cor do seu lado. Gasta menos tinta e fica mais leve.",
      text: "Só os nomes, com um traço curto na cor do seu lado acima deles. O visual mais calmo.",
    },
  },
  portraits: {
    label: "Mostrar retratos",
    hint: "Quando uma pessoa tem uma imagem principal, ela aparece num círculo acima do nome.",
  },
  bands: {
    label: "Faixas de gerações",
    hint: "Uma geração sim, outra não, fica sobre uma faixa suave, e o olhar acha as linhas com mais facilidade.",
  },
  fanForm: {
    label: "Posição",
    centred: "Centralizado",
    tight: "Ajustado",
    side: "Girado",
    corner: "A partir do canto",
    ancestorsOnly:
      "“Girado” e “A partir do canto” estão disponíveis para os antepassados.",
    hint: {
      centred:
        "A pessoa fica no meio da folha, como se o círculo estivesse completo.",
      tight:
        "A folha abrange só o que está desenhado, então o leque fica maior, mesmo quando um lado vai mais longe.",
      side: "O leque gira para onde fica maior. Linhas longas ganham espaço, os pais ficam com metade cada um e o título vai para o lado livre.",
      corner:
        "Um quarto de círculo a partir do canto inferior, com o título no canto livre em frente.",
    },
  },
  sheet: {
    label: "Folha",
    auto: "A que encaixar melhor",
    upright: "Retrato",
    across: "Paisagem",
  },
  frame: "Moldura fina ao redor da folha",
  umfeld: {
    label: "Círculo social como anel",
    hint: "Padrinhos, testemunhas, amigos e vizinhos da pessoa no centro ficam num anel ao redor do leque, sem cor, porque não são parentes.",
  },
  siblings: {
    label: "Irmãos",
    none: "Nenhum",
    full: "Irmãos inteiros",
    all: "Todos",
    hint: {
      none: "Ninguém da geração da pessoa fica ao lado dela.",
      full: "Irmãos com os mesmos pai e mãe ficam ao lado da pessoa: os mais velhos à esquerda, os mais novos à direita.",
      all: "Também os meios-irmãos, mais para fora, do lado do pai ou da mãe que têm em comum com a pessoa, numa linha tracejada.",
    },
    otherParents: "Mostrar os outros pais deles",
  },
  rows: {
    up1: "Pais",
    up2: "Avós",
    up3: "Bisavós",
    up4: "Trisavós",
    upMore: "Geração {{generation}}",
    down1: "Filhos",
    down2: "Netos",
    down3: "Bisnetos",
    down4: "Trinetos",
    downMore: "Geração {{generation}}",
  },
  include: {
    title: "Quem mais faz parte",
    formerPartners: "Parceiros anteriores sem filhos em comum",
    inLawAncestors: "Antepassados de quem entrou por casamento",
    stepChildren: "Enteados e filhos de criação",
    infants: "Filhos que morreram bebês",
    unnamed: "Pessoas sem nome",
    livingDates: "Mostrar datas de pessoas vivas",
    hint: "O número diz quantas pessoas são afetadas. Sem datas, das pessoas vivas aparece só o nome, porque um pôster costuma ficar à vista de todos.",
  },
  reach: {
    label: "Alcance",
    all: "Todos os parentes",
    d1: "1º grau: pais e filhos",
    d2: "2º grau: mais avós, irmãos, netos",
    d3: "3º grau: mais tios, sobrinhos",
    d4: "4º grau: mais primos de primeiro grau",
    d5: "5º grau: mais os filhos deles",
    d6: "6º grau: mais primos de segundo grau",
    left_one: "{{count}} parente mais distante fica de fora.",
    left_other: "{{count}} parentes mais distantes ficam de fora.",
    hint: "Graus como a lei conta: um passo para cada nascimento entre eles.",
  },
  cut: {
    branch: "Cortar o ramo aqui",
    restore: "Mostrar o ramo de novo",
    notice_one: "{{count}} ramo cortado",
    notice_other: "{{count}} ramos cortados",
    clear: "Mostrar todos os ramos",
    title: "Ramos cortados",
    hint: "Toque em uma pessoa no pôster para cortar o ramo dela.",
  },
  mark: {
    notice: "Descendentes de {{name}} destacados",
    clear: "Tirar o destaque",
  },
};
