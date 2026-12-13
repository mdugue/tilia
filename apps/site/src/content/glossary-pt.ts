import { companionsPt } from "./companions-pt";
import { termPagesPt } from "./term-pages-pt";
import type { Glossary } from "./types";

export const glossaryPt: Glossary = {
  ...companionsPt,
  calculators: {
    calendar: {
      before:
        "Antes de 15 de outubro de 1582, todos os países ainda usavam o calendário juliano.",
      day: "Dia",
      fromGregorian: "{date} no calendário gregoriano é {other} no juliano.",
      fromJulian: "{date} no calendário juliano é {other} no gregoriano.",
      gap: "As duas datas ficam {days} dias distantes uma da outra, e o dia da semana é {weekday} nas duas.",
      given: "A data é",
      gregorian: "Gregoriano",
      invalid:
        "Este dia não existe nesse calendário. O ano precisa estar entre 1000 e 2500.",
      julian: "Juliano",
      month: "Mês",
      title: "Converter uma data",
      year: "Ano",
    },
    kekule: {
      facts:
        "Geração {generation}. O filho ou a filha tem o número {child}, os pais têm {father} e {mother}.",
      invalid: "Digite um número inteiro a partir de 1.",
      label: "Número da Ahnentafel",
      one: "O número 1 é a pessoa de quem a Ahnentafel parte.",
      order: "inward",
      result: "O número {n} é {path} da pessoa número 1.",
      title: "Consultar um número",
      words: {
        father: "o pai",
        fatherOf: "do pai",
        mother: "a mãe",
        motherOf: "da mãe",
      },
    },
    kurrent: {
      alphabet: "O alfabeto Kurrent",
      credit: "A fonte {font} é de Peter Wiegel.",
      label: "Nome ou palavra",
      longS: "s longo",
      note: "Um s redondo fecha uma sílaba, um s longo fica em todos os outros lugares. Em palavras compostas como “Haustür”, o resultado aqui pode sair errado.",
      roundS: "s redondo",
      title: "Seu nome em Kurrent",
    },
  },
  description:
    "O que é um probando, um número da Ahnentafel ou implexo? Termos de genealogia de A a Z, cada um explicado em duas ou três frases, com as palavras alemãs que você encontra em documentos antigos.",
  figures: {
    ahnenschwund: {
      alt: "Uma Ahnentafel de quatro gerações. Os lugares 8 e 12, e 9 e 13, estão destacados.",
      caption:
        "Se os pais são primos-irmãos, os mesmos bisavós aparecem duas vezes, como 8 e 12 e como 9 e 13.",
      labels: [],
    },
    centimorgan: {
      alt: "Barras com a quantidade média de DNA compartilhado: pai ou mãe e filho 3.485 cM, irmãos 2.613, avós 1.754, primos-irmãos 866, primos de segundo grau 229, primos de terceiro grau 73.",
      caption:
        "Médias do Shared cM Project. Quanto mais distante o parentesco, maior a variação.",
      labels: [
        "Pai ou mãe, filho",
        "Irmão",
        "Avô ou avó",
        "Primo-irmão",
        "Primo de 2.º grau",
        "Primo de 3.º grau",
      ],
    },
    cousin2: {
      alt: "Duas linhas descem dos bisavós, por avós e pais até você, e por um tio-avô ou tia-avó e um primo do seu pai ou da sua mãe até um primo de segundo grau.",
      caption: "Primos de segundo grau têm os mesmos bisavós.",
      labels: [
        "Bisavós",
        "Avô ou avó",
        "Pai ou mãe",
        "Você",
        "Tio-avô ou tia-avó",
        "Primo dos pais",
        "Primo de 2.º grau",
      ],
    },
    faecher: {
      alt: "Um leque com a pessoa no meio e três anéis para pais, avós e bisavós. Três lugares no anel de fora estão vazios.",
      caption: "Os lugares vazios mostram na hora onde faltam antepassados.",
      labels: [],
    },
    forms: {
      alt: "Três diagramas lado a lado. A Ahnentafel se ramifica para cima a partir de uma pessoa, a árvore de descendentes para baixo a partir de um casal até todos os netos, a Stammtafel só pelos filhos homens.",
      caption:
        "A Ahnentafel vai para cima, a árvore de descendentes e a Stammtafel vão para baixo.",
      labels: ["Ahnentafel", "Descendentes", "Stammtafel"],
    },
    kekule: {
      alt: "Uma Ahnentafel de três gerações, com o 1 embaixo, os pais 2 e 3 acima, os avós 4 a 7 no alto.",
      caption:
        "Um pai tem o dobro do número do filho, uma mãe um a mais do que isso.",
      labels: [],
    },
  },
  labels: {
    also: "Também:",
    explained: "Explicado no glossário:",
    example: "Exemplo:",
    fact: "Bom saber:",
    featured: "Seis termos em imagens",
    inUrahn: "No Urahn:",
    letters: "Termos pela letra inicial",
    more: "Em detalhe:",
    see: "Veja também:",
    pages: "Explicados com calma",
    entry: "No glossário, em poucas palavras:",
  },
  lead: "A genealogia tem palavras próprias, tiradas dos registros paroquiais, do registro civil e do direito de família, e algumas delas são latinas ou alemãs. Cada termo é explicado em duas ou três frases, muitos com um exemplo da família Lindner, a família inventada que vem com o Urahn.",
  nav: "Glossário",
  pages: termPagesPt,
  terms: {
    adoption: {
      also: "Annahme an Kindes statt",
      definition:
        "Ninguém precisa aprender aqui o que é adoção. Ela está no glossário porque passa despercebida com facilidade em documentos antigos. Os documentos alemães a chamam de „Annahme an Kindes statt“, e a criança em geral passa a usar o novo nome, de modo que os registros posteriores não dizem nada sobre sua origem. Para a história da família contam os pais adotivos, para a ascendência e qualquer teste de DNA os pais biológicos. Uma árvore genealógica deve guardar os dois.",
      example:
        "Anna Martha Krause, nascida por volta de 1860 em Dresden, foi adotada em 1861 por Carl August e Clara Lindner. O processo de adoção cita sua mãe biológica, a criada Wilhelmine Krause.",
      inUrahn:
        "No Urahn, uma criança pode pertencer a duas famílias, e cada uma diz se ela é filha biológica, adotiva, de criação ou enteada.",
      term: "Adoção",
    },
    adressbuch: {
      also: "Adressbuch",
      definition:
        'Registros paroquiais e civis anotam nascimento, casamento e morte. O que aconteceu nas décadas entre um e outro muitas vezes só está no catálogo de endereços da cidade. Ele lista os chefes de família de uma cidade com profissão e endereço, em muitas cidades uma vez por ano, as viúvas em geral como "viúva de" sob o nome do marido. Postos lado a lado, vários anos mostram mudanças de endereço, trocas de ofício e o ano em que alguém some. Muitas vezes essa é a primeira pista de uma morte ou de uma mudança, e portanto de onde procurar em seguida.',
      fact: "Paris já tinha um catálogo de endereços em 1691; Nova York ganhou o primeiro em 1786. Muitos catálogos históricos hoje estão digitalizados e podem ser pesquisados.",
      term: "Catálogo de endereços",
    },
    ahnenforschung: {
      also: "história da família, Ahnenforschung, Genealogie",
      definition:
        "Genealogia é a pesquisa dos seus antepassados e dos fatos da vida deles. História da família muitas vezes quer dizer o mesmo, mas inclui irmãos, descendentes e o modo como as pessoas viviam.",
      term: "Genealogia",
    },
    ahnenliste: {
      also: "Ahnenliste",
      definition:
        "Uma lista de antepassados traz as mesmas pessoas que uma Ahnentafel, só que como lista em vez de gráfico. Ela é ordenada pelo número da Ahnentafel, geração por geração. Ao longo de muitas gerações, é mais fácil de ler do que um gráfico que dobra de largura a cada uma.",
      term: "Lista de antepassados",
    },
    ahnenpass: {
      also: "passaporte de antepassados",
      definition:
        "O Ahnenpass é um caderno da época nazista e pertence às suas páginas mais sombrias. As pessoas o usavam para comprovar a „ascendência ariana“. Quem não conseguia perdia o trabalho e os direitos e era perseguido; muitos foram assassinados. Muitas famílias alemãs ainda guardam um na gaveta, e para a pesquisa ele é valioso, porque cartórios e paróquias certificaram nele os antepassados com datas e lugares. Mas os assentos foram copiados e devem ser conferidos nos registros.",
      term: "Ahnenpass",
    },
    ahnenschwund: {
      also: "perda de antepassados, Ahnenschwund",
      definition:
        "Implexo quer dizer que a mesma pessoa aparece mais de uma vez entre os seus antepassados, porque parentes se casaram entre si. No papel, você teria 1.024 antepassados dez gerações atrás; na realidade, tem menos.",
      example:
        "Em 1785, Johann Gottlieb Lindner se casou com Maria Rosina Richter, os dois netos de Johann Christoph Lindner. Por isso ele aparece duas vezes na Ahnentafel dos descendentes deles.",
      inUrahn:
        "Leque e ascendência mostram quantas vezes uma pessoa aparece e com quais números, e o implexo em porcentagem.",
      fact: "Trinta gerações atrás, por volta do ano 1100, você teria no papel mais de um bilhão de antepassados, mais gente do que vivia na época.",
      term: "Implexo",
    },
    ahnentafel: {
      also: "quadro de costados",
      definition:
        "Uma Ahnentafel mostra os antepassados de uma única pessoa: pais, avós, bisavós e assim por diante. Cada lugar tem um número fixo. Irmãos, tias e tios não aparecem nela.",
      example:
        "Na Ahnentafel de Sabine Wolf, ela é o número 1, o pai Dieter Wolf o número 2 e a mãe Renate Brandt o número 3.",
      inUrahn:
        "“Ascendência” é uma das vistas da árvore genealógica, para qualquer pessoa.",
      term: "Ahnentafel",
    },
    aufgebot: {
      also: "banhos de casamento, Aufgebot",
      definition:
        "Os proclamas são o anúncio público de um casamento próximo, para que qualquer impedimento seja conhecido antes. As igrejas os liam em três domingos antes do casamento, muitas vezes nas paróquias da noiva e do noivo. Os cartórios alemães os afixaram até 1998.",
      term: "Proclamas",
    },
    beleg: {
      also: "citação, Beleg",
      definition:
        "Uma citação de fonte diz exatamente de onde vem um fato: qual fonte, qual página, qual assento. Sem ela, ninguém consegue conferir o fato, inclusive você mesmo alguns anos depois.",
      example:
        "O batismo de Johann Gottlieb Lindner está citado com página e número do assento no registro paroquial de Lindenthal.",
      inUrahn:
        "Você cita um fato bem onde ele está: no nome, nos pais, no casamento ou no evento. Cada citação pertence a uma fonte, com a transcrição do assento se você quiser.",
      term: "Citação de fonte",
    },
    centimorgan: {
      also: "cM",
      definition:
        "O centimorgan (cM) é a unidade que os testes de DNA usam para dizer quanto DNA duas pessoas compartilham. Quanto mais centimorgans, mais próximo o parentesco. Pai ou mãe e filho compartilham cerca de 3.500 cM, primos-irmãos cerca de 870 cM em média, com grande variação.",
      fact: "A unidade leva o nome do geneticista americano Thomas Hunt Morgan, que ganhou o Prêmio Nobel em 1933.",
      term: "Centimorgan",
    },
    cousin2: {
      also: "Cousin 2. Grades",
      definition:
        "Primos de segundo grau têm os mesmos bisavós; os pais deles são primos-irmãos. Pela lei alemã, eles são parentes em sexto grau.",
      fact: "Se cada família tem dois filhos, você tem no papel 4 primos-irmãos e 16 primos de segundo grau.",
      term: "Primo de segundo grau",
    },
    cousinOnceRemoved: {
      also: "tio de 2.º grau, Neffe 2. Grades, Onkel 2. Grades",
      definition:
        "O filho do seu primo-irmão é seu sobrinho de segundo grau, e você é tio ou tia de segundo grau dele. Do mesmo jeito, os primos dos seus pais são seus tios de segundo grau. Em inglês, os dois casos se chamam first cousin once removed; o alemão diz Neffe 2. Grades e Onkel 2. Grades.",
      term: "Sobrinho de segundo grau",
    },
    dnaTest: {
      also: "DNA autossômico, Y-DNA, mtDNA",
      definition:
        "Um teste de DNA compara o seu DNA com o de outras pessoas testadas e sugere parentes. O DNA autossômico vem dos dois pais e encontra parentes até cerca de cinco gerações. O Y-DNA passa de pai para filho pela linha masculina; o DNA mitocondrial (mtDNA) passa de uma mãe para todos os filhos dela.",
      term: "Teste de DNA",
    },
    faecher: {
      also: "gráfico em leque",
      definition:
        "Um leque mostra os antepassados de uma pessoa em meio círculo, com a pessoa no meio e as gerações mais antigas mais para fora. De relance você vê quais linhas vão longe e onde estão as lacunas.",
      inUrahn: "“Leque” é uma das vistas da árvore genealógica.",
      term: "Leque",
    },
    familienstammbuch: {
      also: "Stammbuch, livro de família",
      definition:
        "O Familienstammbuch é uma pasta em que um casal alemão guarda as certidões da sua família: casamento, nascimentos e batismos dos filhos, óbitos. Muitos casais recebiam um do cartório no casamento. Muitas vezes é a primeira coisa a procurar em casa.",
      term: "Familienstammbuch",
    },
    fanClub: {
      also: "princípio FAN, pesquisa de grupo",
      definition:
        "FAN vem do inglês friends, associates and neighbours: amigos, conhecidos e vizinhos. O método vem da genealogista americana Elizabeth Shown Mills. Quando um antepassado não leva a lugar nenhum, pesquise as pessoas em volta dele, que muitas vezes se mudaram com ele, foram padrinhos ou testemunharam seus registros.",
      example:
        "No batismo de Johann Gottlieb Lindner, em 1758, o moleiro Georg Heinrich Richter foi testemunha; o moinho dele ficava em frente à ferraria. Em 1785, Johann Gottlieb se casou com a filha dele. E onde Walter Lindner caiu em Verdun, em 1916, a família só sabe por uma carta do amigo dele, Alfred Kunze.",
      inUrahn:
        "O “Círculo social” de uma pessoa mostra amigos, vizinhos, colegas, padrinhos e testemunhas.",
      term: "Clube FAN",
    },
    gedcom: {
      also: "arquivo .ged, arquivo GEDCOM",
      definition:
        "GEDCOM é o formato de arquivo que os programas de árvore genealógica usam para trocar árvores. Os arquivos terminam em .ged e são texto simples. As versões em uso são a 5.5.1, de 1999, e a 7.0, de 2021.",
      inUrahn: "O Urahn lê GEDCOM 5.5.1 e 7.0 e grava as duas versões.",
      fact: "A primeira versão saiu em 1984, de A Igreja de Jesus Cristo dos Santos dos Últimos Dias, que mantém o FamilySearch até hoje.",
      term: "GEDCOM",
    },
    gedzip: {
      also: ".gdz",
      definition:
        "GEDZIP é um pacote ZIP com um arquivo GEDCOM 7 e as imagens e documentos a que ele faz referência. A extensão é .gdz. Uma árvore e suas fotos ficam juntas em um único arquivo.",
      inUrahn: "O Urahn lê e grava arquivos GEDZIP.",
      term: "GEDZIP",
    },
    geburtsname: {
      also: "nome de nascimento, nascida, geb.",
      definition:
        "O nome de solteira é o sobrenome com que uma mulher nasceu. Os documentos alemães o escrevem depois de „geb.“, abreviação de „geboren“ (nascida). Procure as mulheres em documentos antigos pelo nome de solteira, porque os registros paroquiais muitas vezes as listam assim.",
      example:
        "Depois do casamento, a mãe de Sabine é Renate Wolf, nascida Brandt.",
      inUrahn:
        "Uma pessoa pode ter vários nomes, cada um com seu tipo, como nome de nascimento ou nome de casada.",
      term: "Nome de solteira",
    },
    genanntName: {
      also: "nome genannt, Hofname, Vulgoname",
      definition:
        "Um nome de sítio é um segundo nome, em geral o de uma propriedade rural. Na Vestfália e na Baixa Saxônia, um homem que se casava com a herdeira de um sítio muitas vezes adotava o nome dele, como em „Schulte genannt Brinkmann“. Na Baviera e na Áustria, ele se chama Vulgoname ou nome da casa.",
      term: "Nome de sítio",
    },
    grossonkel: {
      also: "tia-avó, Großonkel",
      definition:
        "Seu tio-avô é irmão de um dos seus avós, sua tia-avó uma irmã. Vocês têm os mesmos bisavós e são parentes em quarto grau. Para a pesquisa, eles muitas vezes são uma sorte: tias-avós e tios-avôs guardaram fotos, cartas e lembranças dos bisavós que se perderam há muito tempo na sua própria linha. E os descendentes deles são os parentes que aparecem como primos de segundo grau em um teste de DNA.",
      example:
        "Gertrud Elsa Brandt é irmã do avô de Sabine, portanto tia-avó dela, e também sua madrinha.",
      term: "Tio-avô",
    },
    halbgeschwister: {
      also: "meio-irmão, meia-irmã",
      definition:
        "Meios-irmãos têm um dos pais em comum. Antigamente eles apareciam em quase toda família, porque muitas mães morriam no parto e o viúvo logo se casava de novo, muitas vezes em poucos meses. Para a pesquisa, isso significa conferir, para cada filho, qual esposa era a mãe. Junte dois casamentos em um e você pendura filhos na mãe errada, e junto toda a ascendência dela. Um teste de DNA pode ajudar: meios-irmãos compartilham cerca de um quarto do DNA, irmãos de pai e mãe cerca da metade.",
      example:
        "A primeira esposa de Carl August Lindner, Louise Bertha, morreu de febre puerperal em 1851. O filho dela, Hermann Otto, e Paul Richard, do segundo casamento com Clara Therese Neumann, são meios-irmãos. Um caso mais recente: Sabine Wolf e Stefan Peschel têm a mesma mãe e pais diferentes.",
      inUrahn:
        "O parentesco chama os meios-irmãos por esse nome e os distingue dos irmãos postiços.",
      term: "Meio-irmão",
    },
    kalender: {
      also: "calendário juliano, estilo antigo, estilo novo",
      definition:
        "O calendário gregoriano substituiu o juliano nos países católicos em 1582, nas regiões protestantes da Alemanha em 1700 e na Grã-Bretanha e suas colônias em 1752. Nesse período, os dois calendários ficam de 10 a 11 dias distantes. Alguns escrivães escreviam as duas datas, como em “3/13 de fevereiro”.",
      inUrahn:
        "O Urahn aceita datas julianas de arquivos GEDCOM e as coloca no lugar certo no tempo.",
      fact: "Em Roma, a quinta-feira, 4 de outubro de 1582, foi seguida pela sexta-feira, 15 de outubro. Dez dias simplesmente não aconteceram.",
      term: "Calendário gregoriano",
    },
    kekule: {
      also: "número de Kekulé, número de Sosa-Stradonitz",
      definition:
        "Um número da Ahnentafel dá a cada antepassado um lugar fixo. A pessoa de partida é o 1; se uma pessoa tem o número n, o pai dela tem 2n e a mãe 2n + 1. Por isso os pais têm números pares e as mães ímpares.",
      example:
        "Ida Marie Hoffmann é o número 27 na Ahnentafel de Sabine. 27 dividido por 2 dá 13, e o número 13 é a filha dela, Elsa Marie Lindner.",
      inUrahn:
        "Ascendência e leque mostram o número de cada pessoa. Quem aparece mais de uma vez é mostrado com todos os seus números.",
      fact: "Stephan Kekulé von Stradonitz era filho do químico August Kekulé, que descreveu o anel de benzeno.",
      term: "Número da Ahnentafel",
    },
    kirchenbuch: {
      also: "registro paroquial, Kirchenbuch, Matrikel",
      definition:
        "No registro paroquial, o pároco ou pastor anotava os batismos, casamentos e sepultamentos da paróquia. Antes do registro civil, que começou na Alemanha entre 1874 e 1876, os registros paroquiais são a principal fonte da genealogia alemã. Muitos só começam depois da Guerra dos Trinta Anos, porque os mais antigos queimaram ou se perderam.",
      fact: "O Concílio de Trento tornou obrigatórios os livros de batismo e de casamento nas paróquias católicas em 1563. Na Inglaterra, Thomas Cromwell já havia exigido um livro em cada paróquia em 1538.",
      term: "Registro paroquial",
    },
    kurrent: {
      also: "escrita alemã, Kurrentschrift",
      definition:
        "Kurrent é a letra manuscrita alemã em que a maioria dos registros paroquiais, certidões e cartas foi escrita do século XVI até 1941. Muitas letras são diferentes das de hoje; o e, por exemplo, parece um n. O mais fácil é aprender com uma tabela do alfabeto e nomes que você já conhece.",
      fact: "O nome vem do latim “currere”, correr, porque a pena quase não sai do papel.",
      term: "Kurrent",
    },
    latein: {
      also: "natus, baptizatus, copulati, obiit",
      definition:
        "Os registros paroquiais católicos muitas vezes são escritos em latim, com as mesmas palavras sempre de novo. natus ou nata quer dizer nascido ou nascida, baptizatus batizado, copulati casados, obiit ou denatus morreu, sepultus sepultado. patrini são os padrinhos, testes as testemunhas.",
      fact: "Os meses muitas vezes aparecem como número com uma terminação: 7bris é setembro, 8bris outubro, 9bris novembro e Xbris dezembro, segundo os números latinos.",
      term: "Latim nos registros paroquiais",
    },
    mannesstamm: {
      also: "linha paterna, linha agnática, Mannesstamm",
      definition:
        "A linha masculina vai do filho ao pai e ao pai dele, pelos homens que passaram adiante o sobrenome. Agnados são os parentes nessa linha. O Y-DNA segue o mesmo caminho. Em muitas árvores genealógicas, ela é a linha mais longa, porque o nome está preso a ela. Isso não a torna mais importante do que a linha das mães, só mais fácil de encontrar.",
      term: "Linha masculina",
    },
    mutterlinie: {
      also: "linha feminina, linha matrilinear, Mutterlinie",
      definition:
        'A linha materna vai da filha à mãe e à mãe dela, e assim por diante. Ela é tão antiga quanto a linha masculina, mas na maioria das árvores genealógicas é bem mais curta: as mulheres trocavam de sobrenome no casamento, e os documentos muitas vezes as citam só como "esposa de …". Por isso, durante muito tempo a genealogia seguiu sobretudo os pais. As mães passaram adiante o mesmo tanto, e o DNA mitocondrial elas passam sozinhas.',
      example:
        "A linha materna de Sabine Wolf passa por Renate Brandt e Ilse Winkler até Hedwig Lorenz, nascida em 1886. Quem foi a mãe de Hedwig ainda está em aberto. A linha masculina dos Lindner, na mesma família de demonstração, volta sete gerações, até 1702.",
      fact: "O antigo direito alemão nomeava os dois lados: Schwertmagen eram os parentes pelos homens, Spindelmagen ou Spillmagen os parentes pelas mulheres, literalmente os parentes da espada e os parentes do fuso. O inglês ainda fala em spear side e distaff side.",
      inUrahn:
        "Na Ahnentafel, cada mãe tem seu próprio lugar ao lado do pai, e cada mulher pode levar o nome de nascimento. Ela continua fácil de achar com qualquer nome com que tenha sido registrada depois.",
      term: "Linha materna",
    },
    nachfahrentafel: {
      also: "quadro de descendentes, Nachfahrentafel",
      definition:
        "Uma árvore de descendentes começa com um casal e mostra todos os seus filhos, netos e bisnetos, inclusive os filhos das filhas. É a direção oposta à de uma Ahnentafel.",
      term: "Árvore de descendentes",
    },
    nachkommen: {
      also: "descendência",
      definition:
        "Seus descendentes são todos os que descendem de você: filhos, netos, bisnetos e assim por diante.",
      inUrahn:
        "A “Árvore” mostra os antepassados e os descendentes de uma pessoa juntos.",
      term: "Descendente",
    },
    namensvariante: {
      also: "variante de grafia",
      definition:
        "Até o século XIX, cada escrivão escrevia um nome do jeito que o ouvia. O mesmo homem é Meyer, Meier, Mayr ou Mair em documentos diferentes. Procure sempre todas as grafias que soam parecido.",
      example:
        "Johann Christoph Lindner aparece em um assento como „Hans Christoff Lindtner“.",
      inUrahn:
        "A busca encontra nomes pelo som, então “Meier” encontra “Mayr”.",
      term: "Variante de nome",
    },
    ortsfamilienbuch: {
      also: "livro de famílias da aldeia, Ortssippenbuch",
      definition:
        "Um Ortsfamilienbuch organiza os registros paroquiais de uma paróquia por família: cada casal com seus filhos, datas e remissões aos pais e aos filhos. Os mais antigos se chamam Ortssippenbuch, um nome dos anos 1930, quando esses livros também deviam servir à pesquisa racial nazista. Hoje se chamam Ortsfamilienbuch. Muitos estão impressos, e muitos estão gratuitamente on-line na associação alemã de genealogia CompGen.",
      term: "Ortsfamilienbuch",
    },
    passagierliste: {
      also: "manifesto de bordo, lista de emigrantes",
      definition:
        "Listas de passageiros citam as pessoas a bordo de um navio, muitas vezes com idade, profissão e cidade de origem. As listas de Hamburgo de 1850 a 1934 se conservaram; a maior parte das listas de Bremen se perdeu. Emigrantes que partiram de Bremen muitas vezes podem ser encontrados nas listas de chegada dos Estados Unidos.",
      term: "Lista de passageiros",
    },
    pate: {
      also: "padrinho, madrinha",
      definition:
        "Os padrinhos representam a criança no batismo, e o registro paroquial cita seus nomes. Muitas vezes eram parentes, vizinhos ou amigos dos pais, e a criança muitas vezes recebia o prenome de um padrinho. Por isso vale a pena seguir os padrinhos como se fossem parentes.",
      example:
        "No batismo de Johann Gottlieb Lindner, em 1758, Carl Friedrich e Anna Dorothea Lindner foram os padrinhos.",
      inUrahn:
        "Os padrinhos aparecem no batismo e no “Círculo social” da pessoa.",
      fact: "A antiga palavra alemã „Gevatter“ significa compadre, do latim “compater”.",
      term: "Padrinho",
    },
    patronym: {
      also: "patronímico",
      definition:
        "Um patronímico é um nome formado a partir do prenome do pai, como Jansen para o filho de Jan. Na Escandinávia, na Frísia Oriental e em Schleswig, o sobrenome mudava assim a cada geração até bem avançado o século XIX, quando sobrenomes fixos passaram a ser lei.",
      fact: "Na Islândia o costume continua vivo, e a filha de Jón é Jónsdóttir, o filho Jónsson.",
      term: "Patronímico",
    },
    personenstandsregister: {
      also: "registro civil, Standesamt",
      definition:
        "Os cartórios de registro civil alemães registram nascimentos, casamentos e óbitos desde 1874 na Prússia e desde 1876 em todo o Império Alemão. Depois de 110 anos (nascimentos), 80 anos (casamentos) e 30 anos (óbitos), os livros vão para um arquivo. As certidões são emitidas para a própria pessoa, seus antepassados e seus descendentes.",
      example:
        "A certidão de nascimento de Kurt Wolf, do cartório Breslau III, de 1907, chegou como cópia do Arquivo Estatal de Wrocław em 2009.",
      fact: "A França introduziu o registro civil já em 1792, a Inglaterra e o País de Gales em 1837. A oeste do Reno, sob domínio francês, os registros alemães começam por isso em 1798.",
      term: "Registro civil",
    },
    primaerquelle: {
      also: "fonte original, fonte secundária",
      definition:
        "Uma fonte primária foi feita na época de um evento, por alguém que estava lá ou o registrou oficialmente, como um assento de batismo. Uma fonte secundária repete outra fonte, como um livro de famílias da aldeia ou uma árvore on-line. A rigor, são duas perguntas: você tem o original ou uma cópia? E quem deu a informação a sabia em primeira mão? Um assento de sepultamento é um original, mas a idade nele muitas vezes é de ouvir dizer.",
      inUrahn:
        "O Urahn faz as duas perguntas separadamente, e você pode deixar qualquer uma em aberto: “O que você tem?” e “Quem sabia?”.",
      term: "Fonte primária",
    },
    proband: {
      also: "pessoa principal, pessoa de referência",
      definition:
        "O probando é a pessoa de quem uma Ahnentafel parte, o número 1. Em geral é quem pesquisa ou um filho da família.",
      example: "Sabine Wolf é a pessoa principal da família de exemplo.",
      inUrahn:
        "A árvore genealógica abre com a pessoa principal, e o parentesco é calculado a partir dela. Qualquer pessoa pode virar a pessoa principal.",
      fact: "“Probando” vem do latim “probandus”, aquele que deve ser examinado.",
      term: "Probando",
    },
    proofStandard: {
      also: "GPS",
      definition:
        "O Genealogical Proof Standard é o padrão que o Board for Certification of Genealogists define para uma genealogia cuidadosa. Ele tem cinco partes: uma busca razoavelmente exaustiva, citações completas e exatas, análise e correlação das provas, resolução das provas contraditórias e uma conclusão escrita e bem fundamentada. Uma conclusão que cumpre as cinco conta como provada.",
      example:
        "O assento de batismo de Johann Gottlieb Lindner cita seu nascimento, seu batismo e seus pais. Pelo padrão, ele fica citado nos três.",
      fact: "O Board for Certification of Genealogists certifica pessoas que trabalham segundo o padrão. Ele não certifica programas.",
      inUrahn:
        "O Urahn segue o padrão e nunca o exige. O filtro “Sem citações” na lista de pessoas mostra o que ainda não tem fonte, e duas datas de nascimento diferentes de um arquivo GEDCOM ficam guardadas as duas.",
      term: "Genealogical Proof Standard",
    },
    quelle: {
      also: "Quelle",
      definition:
        "Uma fonte é qualquer coisa de onde vem um fato: um registro paroquial, uma certidão, uma carta, uma lápide, uma conversa com a sua avó. Anote onde cada fonte está guardada, para que você ou outras pessoas possam encontrá-la de novo.",
      inUrahn:
        "As fontes têm uma lista própria. Cada uma cita seu acervo e suas citações.",
      term: "Fonte",
    },
    rufname: {
      also: "Rufname",
      definition:
        "O nome de chamada é o prenome pelo qual uma pessoa era de fato chamada. Com vários prenomes, muitas vezes não era o primeiro; Johann Gottlob era chamado de Gottlob. As certidões alemãs do século XX muitas vezes o sublinham.",
      inUrahn:
        "Quando um nome de chamada está preenchido, a árvore genealógica o usa como nome curto.",
      term: "Nome de chamada",
    },
    schwaegerschaft: {
      also: "afinidade, parente por casamento",
      definition:
        "Você é parente por afinidade dos parentes do seu cônjuge e dos cônjuges dos seus parentes. Cunhados, sogros e enteados são parentes por afinidade, e não de sangue. Pela lei alemã, o vínculo continua depois de um divórcio.",
      term: "Afinidade",
    },
    seitenlinie: {
      also: "linha reta",
      definition:
        "Parentes em linha reta descendem uns dos outros, como avô e neto. Parentes em linha colateral descendem dos mesmos antepassados sem descender uns dos outros: irmãos, tios, primos.",
      example:
        "Gertrud Elsa Brandt, irmã do avô de Sabine, pertence à linha colateral de Sabine.",
      term: "Linha colateral",
    },
    stammbaum: {
      also: "Stammbaum",
      definition:
        "Qualquer desenho de uma família se chama árvore genealógica. A rigor, uma árvore genealógica mostra os descendentes e cresce para baixo, com o casal mais antigo como tronco. O gráfico dos antepassados é uma Ahnentafel ou árvore de costados.",
      inUrahn:
        "A “Árvore” mostra uma pessoa com antepassados, parceiros e descendentes; “Leque” e “Ascendência” mostram só os antepassados.",
      fact: "A imagem remonta à Árvore de Jessé medieval, que mostra os antepassados de Jesus como uma árvore.",
      term: "Árvore genealógica",
    },
    stammtafel: {
      also: "quadro da linha masculina",
      definition:
        "Uma Stammtafel mostra os descendentes de um homem que levam o sobrenome dele, só pelos filhos homens. Os filhos das filhas ficam de fora; eles estão na árvore de descendentes. As filhas saem por causa do nome, e não por serem menos parentes. Elas são tão próximas dos seus filhos quanto os filhos homens dos deles.",
      term: "Stammtafel",
    },
    stiefeltern: {
      also: "padrasto, madrasta, irmão postiço",
      definition:
        "Padrastos são os cônjuges dos seus pais que não são eles mesmos seus pais. Irmãos postiços não têm nenhum dos pais em comum; os pais deles são casados entre si. Eles aparecem o tempo todo na pesquisa, porque as pessoas se casavam de novo com muita frequência. Uma criança crescia então com o padrasto, às vezes usava o nome dele e aparece na casa dele em censos e catálogos de endereços. Tome a casa pela família e você vai procurar o pai biológico no lugar errado.",
      example:
        "Jürgen Peschel se casou com Renate, a mãe de Sabine, em 1975 e é padrasto de Sabine.",
      inUrahn:
        "O parentesco conhece padrastos, enteados e irmãos postiços sem que eles precisem ser inseridos à parte.",
      term: "Padrasto",
    },
    suetterlin: {
      also: "Sütterlinschrift",
      definition:
        "Sütterlin é uma letra escolar que Ludwig Sütterlin criou para a Prússia em 1911, uma forma mais simples da Kurrent. As escolas prussianas a ensinaram a partir de 1915, e o regime nazista a aboliu por decreto em 1941. No dia a dia, qualquer letra manuscrita alemã antiga muitas vezes é chamada de Sütterlin.",
      fact: "Ludwig Sütterlin era artista gráfico em Berlim. Ele também desenhou o cartaz da Exposição Industrial de Berlim de 1896.",
      term: "Sütterlin",
    },
    taufe: {
      also: "batizado",
      definition:
        "Até o século XIX, as crianças em geral eram batizadas poucos dias depois de nascer, e o registro paroquial muitas vezes só dá a data do batismo. Nascimento e batismo são dois eventos com datas próprias. Se só o batismo é conhecido, o nascimento foi pouco antes.",
      example:
        "Johann Gottlieb Lindner nasceu em 12 de março de 1758 e foi batizado dois dias depois.",
      term: "Batismo",
    },
    toterPunkt: {
      also: "ponto morto, brick wall",
      definition:
        "Um beco sem saída é um antepassado além do qual você não consegue ir, porque nenhuma fonte cita os pais dele. Variantes de nome, as paróquias vizinhas, os padrinhos e testemunhas ou um teste de DNA muitas vezes ajudam.",
      example:
        "A linha Lindner termina em Johann Christoph Lindner, nascido por volta de 1702. Os pais dele são desconhecidos.",
      term: "Beco sem saída",
    },
    transkription: {
      also: "Abschrift",
      definition:
        "Uma transcrição é uma cópia letra por letra de um texto antigo em escrita moderna. Ela mantém as grafias e as abreviações; uma tradução ou um resumo vêm à parte.",
      example:
        "A transcrição da carta de Alfred Kunze começa com „Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben …“.",
      inUrahn: "Uma citação pode guardar a transcrição do seu assento.",
      term: "Transcrição",
    },
    trauzeuge: {
      also: "Trauzeuge",
      definition:
        "As testemunhas de casamento confirmam um casamento e são citadas no registro paroquial ou na certidão de casamento. Muitas vezes eram parentes ou vizinhos, às vezes com profissão e residência.",
      example:
        "No casamento de Johann Gottlieb Lindner, em 1785, Carl Friedrich Lindner foi testemunha do noivo, junto com o vizinho Johann Samuel Krause, de quem só se conhece o nome.",
      inUrahn:
        "As testemunhas aparecem no casamento, mesmo quando só se conhece o nome delas.",
      term: "Testemunha de casamento",
    },
    unehelich: {
      also: "nascido fora do casamento, legitimação, unehelich",
      definition:
        "Um filho ilegítimo nasceu de pais que não eram casados. Os registros paroquiais alemães o marcam como „unehelich“, „illeg.“ ou „spurius“, muitas vezes sem citar o pai. Se os pais se casavam depois, o filho era legitimado e muitas vezes passava a usar o nome do pai.",
      term: "Nascimento ilegítimo",
    },
    unsicheresDatum: {
      also: "abt., bef., aft., circa",
      definition:
        "Muitas vezes uma data só é conhecida de forma aproximada: por volta de 1702, antes de 1768, entre 1740 e 1742. Uma data aproximada é melhor do que nenhuma, desde que dê para ver que é aproximada. O GEDCOM escreve ABT, BEF, AFT e BET … AND.",
      example:
        "Johann Christoph Lindner nasceu por volta de 1702 e morreu antes de 3 de maio de 1768.",
      inUrahn:
        "Qualquer data pode ser por volta de, antes de, depois de, entre ou estimada, e mesmo assim fica ordenada no lugar certo.",
      term: "Data aproximada",
    },
    urahn: {
      also: "Urahne",
      definition:
        "Urahn é a palavra alemã para um antepassado de muito tempo atrás, em algumas regiões um bisavô. O prefixo Ur- quer dizer origem, como em Urgroßvater, bisavô.",
      fact: "O programa Urahn tem o nome dessa palavra.",
      term: "Urahn",
    },
    verwandtschaftsgrad: {
      also: "grau de consanguinidade",
      definition:
        "Pela lei alemã, o grau de parentesco é o número de nascimentos que ligam duas pessoas. Pais e filhos são parentes em primeiro grau, irmãos em segundo, primos-irmãos em quarto.",
      inUrahn:
        "O “Parentesco” dá o nome, o caminho e o grau para quaisquer duas pessoas.",
      fact: "Pela lei alemã, parentes em linha reta e irmãos não podem se casar entre si; primos-irmãos podem.",
      term: "Grau de parentesco",
    },
    volkszaehlung: {
      also: "Volkszählung",
      definition:
        "Um censo registrava todos os moradores de uma casa com idade, profissão e local de nascimento. Na Alemanha, a maioria das listas nominais foi destruída; as de Mecklemburgo-Schwerin de 1819, 1867, 1890 e 1900 se conservaram. Os censos dos Estados Unidos desde 1790 se conservaram quase por completo e são uma fonte importante para emigrantes.",
      example:
        "Emilie Auguste Lindner emigrou para Nova York via Hamburgo em 1848 e aparece no censo dos Estados Unidos de 1850.",
      fact: "O censo dos Estados Unidos de 1890 se perdeu quase inteiro em um incêndio em 1921.",
      term: "Censo",
    },
    vorfahren: {
      also: "ascendente, Ahnen",
      definition:
        "Seus antepassados são as pessoas de quem você descende: pais, avós, bisavós e assim por diante. O número deles dobra a cada geração, até que o implexo o freia. Dez gerações atrás já são até 1.024 pessoas, mulheres e homens em número igual. Nenhuma árvore genealógica encontra todos, por isso boa parte da genealogia é escolher qual pista seguir.",
      inUrahn: "“Leque” e “Ascendência” mostram os antepassados de uma pessoa.",
      term: "Antepassado",
    },
  },
  title: "Termos de genealogia de A a Z",
  tryIt: {
    link: "Abrir o Urahn no navegador",
    text: "A família Lindner, com todos os exemplos desta página, carrega no Urahn com um clique.",
  },
};
