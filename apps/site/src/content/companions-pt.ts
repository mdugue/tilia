import type { Glossary } from "./types";

/**
 * The words of the companions of the lexicon, Brazilian Portuguese. Examples
 * come from the demo family Lindner (`packages/core/src/demo/demo.ts`); where
 * an example is made up, its caption says so. Sources quoted from German
 * records stay German, their glosses are Portuguese.
 */
export const companionsPt: Pick<Glossary, "companions" | "kit" | "widgets"> = {
  companions: {
    adoption: {
      alt: "Wilhelmine Krause é a mãe biológica de Anna Martha Krause. Carl August e Clara Therese Lindner são os pais adotivos dela; a linha até eles é tracejada.",
      caption:
        "Anna Martha tem dois pares de pais: a mãe biológica, uma criada segundo o processo de adoção, e os Lindner, que a acolheram em 1861.",
      labels: { birth: "mãe biológica" },
    },
    adressbuch: {
      caption:
        "É assim que Carl August Lindner poderia aparecer no catálogo de endereços de Dresden de 1852 e Paul Wolf no de Breslau de 1912. Ofício e endereço vêm da família de demonstração, as abreviações são as habituais.",
      text: "[[Lindner, Carl Aug.|Primeiro o sobrenome, depois o prenome, muitas vezes abreviado: Carl August Lindner.]], [[Kaufm.|Kaufmann, comerciante]], [[Pirn. Vorst.|Pirnaische Vorstadt, um bairro de Dresden. Em geral vêm depois a rua, o número da casa e o andar.]]\n[[Wolf, Paul|Paul Wolf, de Breslau]], [[Zugschaffn.|Zugschaffner, condutor de trem da ferrovia estatal]], [[Matthiasstr. 41|Matthiasstraße 41, a casa dele]]",
      title: "Lendo dois verbetes",
    },
    ahnenliste: {
      caption:
        "As lacunas nos números são antepassados que ninguém encontrou ainda. 838 e 839 remetem a 832 e 833. São as mesmas pessoas, porque em 1785 dois netos de Johann Christoph Lindner se casaram entre si.",
      labels: { generation: "Geração" },
      title: "A lista de antepassados de Sabine Wolf",
    },
    ahnentafel: {
      alt: "A Ahnentafel de Sabine Wolf em quatro gerações. Sabine à esquerda com o número 1, à direita os pais com 2 e 3, os avós com 4 a 7 e os bisavós com 8 a 15.",
      caption:
        "A Ahnentafel de Sabine Wolf em quatro gerações. Aqui todos os lugares estão preenchidos; a partir da quinta geração, a família só conhece a linha Lindner.",
    },
    aufgebot: {
      caption:
        "Johann Gottlieb Lindner e Maria Rosina Richter se casaram na terça-feira, 17 de maio de 1785. Se os proclamas foram lidos nos três domingos logo antes, foram 1, 8 e 15 de maio.",
      labels: { wedding: "Casamento" },
      title: "Os proclamas antes do casamento de 1785",
    },
    beleg: {
      caption:
        "A citação do batismo de Johann Gottlieb Lindner. Com estes quatro dados, qualquer pessoa encontra o assento de novo.",
      items: [
        "Kirchenbuch Lindenthal, Taufen 1720–1790 | Fonte",
        "Pfarrarchiv Lindenthal | Acervo",
        "KB 3 | Cota",
        "S. 112, Nr. 9 | Onde na fonte",
      ],
      title: "Do que é feita uma citação",
    },
    cousinOnceRemoved: {
      alt: "Duas linhas descem dos avós. À esquerda seu pai ou sua mãe, você e seu filho; à direita um tio ou tia, seu primo e o filho dele. Uma linha tracejada de você até o filho do seu primo diz sobrinho de 2.º grau.",
      caption:
        "Uma geração de distância faz do filho de um primo-irmão um sobrinho de 2.º grau. Para o seu filho, seu primo é tio de 2.º grau: a mesma distância, na outra direção.",
      labels: {
        child: "Seu filho",
        cousin: "Primo-irmão",
        cousinChild: "Filho do primo",
        grandparents: "Avós",
        parent: "Pai ou mãe",
        tie: "Sobrinho de 2.º grau",
        uncle: "Tio, tia",
        you: "Você",
      },
    },
    descendants: {
      alt: "Uma árvore de pontos com os descendentes de Johann Christoph Lindner em onze gerações, dele no alto até Johanna e Felix Engelhardt.",
      caption: "",
      choices: ["Árvore de descendentes", "Stammtafel", "Linha masculina"],
      notes: [
        "Todos os descendentes conhecidos em onze gerações, inclusive os filhos das filhas. Johann Gottlieb e Maria Rosina são primos-irmãos, por isso o filho deles, August Wilhelm, descende duas vezes de Johann Christoph. O ponto tracejado é Anna Martha, a filha adotiva.",
        "Só pelos filhos homens, ou seja, todos que levaram o nome Lindner. O quadro termina em Walter, morto em 1916, na irmã dele, Elsa, e em Paul Richard, de cujos filhos a família não sabe nada. Os filhos e netos de Elsa faltam aqui, embora descendam dos Lindner do mesmo jeito.",
        "De Walter Lindner de volta, de pai em pai, até Johann Christoph, sete homens de 1702 a 1916. O cromossomo Y fez o mesmo caminho. As mães deles não aparecem, embora cada um dos sete tenha recebido da mãe tanto quanto do pai.",
      ],
      title: "Os descendentes de Johann Christoph Lindner",
    },
    dnaTest: {
      alt: "Três gerações de antepassados como pontos. Conforme a escolha, a linha dos pais, a linha das mães ou todos os antepassados ficam destacados.",
      caption: "",
      choices: ["Y-DNA", "mtDNA", "DNA autossômico"],
      labels: {
        eighth: "⅛ cada",
        half: "½ cada",
        quarter: "¼ cada",
        you: "Você",
      },
      notes: [
        "Só um homem tem Y-DNA. Ele o tem do pai, que o tinha do pai dele, sempre pela mesma linha.",
        "Todo filho recebe o DNA mitocondrial da mãe, que o tem da mãe dela. Ele também segue uma única linha.",
        "O DNA autossômico vem de todos os seus antepassados: metade de cada um dos pais, em média um quarto de cada avô e um oitavo de cada bisavô.",
      ],
      title: "Qual DNA vem de quem",
    },
    fanClub: {
      alt: "Johann Gottlieb Lindner, nascido em 1758, no centro. No anel interno os pais, no anel do meio os padrinhos Carl Friedrich e Anna Dorothea Lindner, no anel externo os vizinhos Georg Heinrich Richter e Johann Samuel Krause.",
      caption:
        "O moleiro do outro lado da rua foi testemunha do batismo de Johann Gottlieb em 1758 e era o pai da noiva no casamento dele em 1785, em que o padrinho Carl Friedrich foi testemunha. De Johann Samuel Krause, a outra testemunha, o registro paroquial só dá o nome.",
      labels: {
        family: "Família",
        father: "Pai",
        godfather: "Tio, padrinho",
        godmother: "Tia, madrinha",
        godparents: "Padrinhos",
        krause: "Johann Krause",
        miller: "Moleiro em frente",
        mother: "Mãe",
        neighbor: "Vizinho",
        neighbors: "Vizinhos",
      },
    },
    februar1700: {
      caption:
        "O domingo, 18 de fevereiro, foi seguido pela segunda-feira, 1.º de março. Onze dias foram pulados, porque 1700 era bissexto no calendário juliano e não no gregoriano.",
      labels: { gone: "Pulados:", march: "Março", next: "Dia seguinte" },
      title: "Fevereiro de 1700 nas terras protestantes alemãs",
    },
    gedcom: {
      caption:
        "É assim que um programa escreve o batismo de Johann Gottlieb Lindner em um arquivo GEDCOM. Cada programa escolhe por conta própria identificadores como @I9@.",
      text: "[[0|O nível. 0 começa um registro, 1 pertence a ele, 2 à linha de cima.]] [[@I9@|O identificador da pessoa. Outros registros apontam para a pessoa com ele.]] [[INDI|individual, uma pessoa]]\n1 [[NAME|O nome. O GEDCOM coloca o sobrenome entre barras.]] Johann Gottlieb /Lindner/\n1 [[SEX|Sexo, M para masculino]] M\n1 [[BIRT|birth, nascimento]]\n2 [[DATE|A data, com abreviações dos meses em inglês]] 12 MAR 1758\n2 [[PLAC|place, o lugar, da aldeia ao país]] Lindenthal, Amt Lindenthal, Sachsen, Deutschland\n1 [[BAPM|baptism, batismo]]\n2 DATE 14 MAR 1758\n2 [[SOUR|source, a referência ao registro da fonte]] @S1@\n3 [[PAGE|Onde na fonte]] S. 112, Nr. 9\n1 [[FAMC|family child, a família em que ele é filho]] @F3@\n1 [[FAMS|family spouse, a família em que ele é marido]] @F5@",
      title: "Johann Gottlieb Lindner em um arquivo GEDCOM",
    },
    gedzip: {
      caption:
        "O arquivo GEDCOM sempre se chama gedcom.ged e cita cada imagem pelo seu caminho dentro do pacote. O programa escolhe as pastas e os nomes de arquivo abaixo dele.",
      items: [
        "lindner-family.gdz | o pacote, um único arquivo",
        "  gedcom.ged | a árvore genealógica em GEDCOM 7",
        "  media/",
        "    baptism-1758.jpg",
        "    field-post-letter-1916.jpg",
        "    elsa-lindner.jpg",
      ],
      title: "O que há dentro de um arquivo GEDZIP",
    },
    geburtsname: {
      alt: "Três barras em sequência: Renate Brandt de 1938 a 1962, Renate Wolf até 1975, Renate Peschel desde então.",
      caption:
        "Renate se chamou Brandt, Wolf e Peschel, uma coisa depois da outra. O nome de solteira Brandt aparece em todas as certidões posteriores depois de “geb.”, nascida.",
    },
    grossonkel: {
      alt: "Friedrich Wilhelm Brandt e Elsa Marie Lindner com os filhos Hans e Gertrud. Abaixo de Hans vêm Renate e Sabine. Uma linha tracejada liga Gertrud a Sabine.",
      caption:
        "Gertrud Elsa Brandt é tia-avó de Sabine e também madrinha dela.",
      labels: { ge: "1911–1999", tie: "Madrinha" },
    },
    halbgeschwister: {
      alt: "Carl August Lindner entre as duas esposas, Louise Bertha Franke e Clara Therese Neumann. Abaixo, Hermann Otto do primeiro casamento e Paul Richard do segundo.",
      caption:
        "Louise Bertha morreu de febre puerperal em 1851, quando Hermann Otto tinha quatro anos. Carl August se casou de novo, e Paul Richard nasceu em 1856. Os dois têm o mesmo pai e mães diferentes.",
      labels: { tie: "Meios-irmãos" },
    },
    kirchenbuch: {
      caption:
        "As transcrições vêm da família de demonstração. Estão compostas na fonte Wiegel Kurrent; uma letra do século XVIII é menos regular.",
      items: [
        "Batismos, p. 112, n.º 9, 14 de março de 1758 | d. 14. Martii ist Meister Johann Gottfried Lindners, Schmidts allhier, und Christianen Sophien geb. Bergerin Söhnlein getaufft worden, so den 12. huj. gebohren. Nahmens Johann Gottlieb. Pathen: Carl Friedrich Lindner, des Kindes Vaters Bruder; Anna Dorothea Richterin.",
        "Sepultamentos, p. 58, 3 de maio de 1768 | Mstr. Johann Christoph Lindner, alt 66 Jahr.",
        "Casamentos, p. 201, n.º 3, 17 de maio de 1785 | Der Junggeselle Johann Gottlieb Lindner mit Jungfer Maria Rosina Richterin; sind Geschwisterkinder, mit hoher Dispensation copuliret.",
      ],
      title: "Três assentos do registro paroquial de Lindenthal",
    },
    latein: {
      caption:
        "É assim que um padre católico teria registrado o batismo de Johann Gottlieb Lindner. Em Lindenthal, o pastor escrevia em alemão; o assento dele está em “Batismo”.",
      text: "[[Die 14. Martii 1758|Em 14 de março de 1758. O mês está no genitivo: Martii, Aprilis, Maii.]] [[baptizatus est|foi batizado]] [[Joannes Gottlieb|Johann Gottlieb. Os prenomes eram latinizados quando possível.]], [[filius legitimus|filho legítimo]] [[Joannis Godofredi Lindner|de Johann Gottfried Lindner]], [[fabri ferrarii|o ferreiro]], et [[Christianae Sophiae natae Berger|e de Christiana Sophia, nascida Berger]], [[conjugum|um casal]]. [[Natus est 12. huius|nascido no dia 12 deste mês]]. [[Patrini|os padrinhos]]: [[Carolus Fridericus Lindner|Carl Friedrich Lindner]] et Anna Dorothea Richter.",
      title: "Um batismo em latim",
    },
    lookalikes: {
      caption:
        "Sozinhas, elas são difíceis de distinguir; dentro de uma palavra, o contexto ajuda. Muitos escreviam um arco sobre o u para que ele não parecesse um n. ſ é o s longo.",
      items: ["e n u", "a o", "h ſ f"],
      title: "Letras parecidas",
    },
    mannesstamm: {
      alt: "Sete linhas de vida em uma linha do tempo de 1700 a 1920:",
      caption:
        "Sete Lindner, de pai em pai, do ferreiro da aldeia de Lindenthal ao tipógrafo de Dresden. Walter morreu em 1916; a família não sabe de filhos dele.",
      labels: {
        aw: "Proprietário rural",
        ca: "Comerciante",
        ho: "Impressor",
        jc: "Ferrador e armeiro",
        jg: "Mestre ferreiro",
        jgl: "Ferreiro e fabriqueiro",
        wh: "Tipógrafo",
      },
    },
    mutterlinie: {
      alt: "Quatro linhas de vida em uma linha do tempo de 1700 até hoje, com uma linha tracejada sem nome antes delas:",
      caption:
        "Quatro mulheres, de mãe em mãe. Antes de Hedwig Lorenz a pista se perde, enquanto a linha masculina dos Lindner, na mesma família, chega até 1702. Houve mães antes dela, é claro; só os nomes delas não foram transmitidos.",
      labels: {
        hl: "Bisavó",
        iw: "Avó",
        rb: "Mãe",
        sw: "Pessoa de partida",
      },
    },
    ortsfamilienbuch: {
      caption:
        "Os números são inventados, as datas vêm da família de demonstração. As remissões levam você de família em família, geração por geração.",
      items: [
        "[101] Lindner, Johann Christoph, ferrador e armeiro, * c. 1702, † antes de 3.5.1768, □ 3.5.1768. ⚭ I 20.1.1728 Anna Rosina Vogel, * calc. 1706, † 1740/42. Filhos: Johann Gottfried * 14.2.1730 → [102], Anna Dorothea * 3.9.1733 → [103]. ⚭ II c. 1742 Maria Elisabeth Kühn, * 12.4.1715, † 2.11.1790. Filho: Carl Friedrich * 28.6.1744.",
        "[102] Lindner, Johann Gottfried, mestre ferreiro, * 14.2.1730, ~ 16.2.1730, † 9.1.1801, pais → [101]. ⚭ 8.11.1756 Christiana Sophia Berger, * c. 1735, † 17.10.1795. Filhos: Johann Gottlieb * 12.3.1758 → [104], Johanna Christiana * 5.5.1761, † 19.1.1763 de varíola.",
        "[103] Richter, Georg Heinrich, moleiro, * 1728, † após 1788. ⚭ 1755 Anna Dorothea Lindner, pais → [101]. Filha: Maria Rosina * 22.11.1760, ~ 24.11.1760 → [104].",
        "[104] Lindner, Johann Gottlieb, ferreiro e fabriqueiro, * 12.3.1758, ~ 14.3.1758, † 30.8.1825, pais → [102]. ⚭ 17.5.1785 Maria Rosina Richter, * 22.11.1760, † 4.4.1831, pais → [103]. Filhos: August Wilhelm * 7.7.1788, Friederike Wilhelmine * 2.2.1791.",
      ],
      labels: {
        legend:
          "* nascido, ~ batizado, ⚭ casado, † falecido, □ sepultado. O número entre colchetes é o número da família. As datas são dia, mês, ano.",
      },
      title: "Os Lindner como um Ortsfamilienbuch os listaria",
    },
    passagierliste: {
      alt: "Linha do tempo de 1820 a 1940. As listas de passageiros de Hamburgo conservadas vão de 1850 a 1934; a partida de Emilie em 1848 vem antes delas. As listas de chegada de Nova York voltam até 1820.",
      caption:
        "Emilie Auguste Lindner partiu de Hamburgo em 1848, dois anos antes de começarem as listas de Hamburgo conservadas. Ela reaparece no censo de 1850 em Nova York.",
      labels: {
        emilie: "Emilie, 1848",
        hamburg: "Listas de Hamburgo",
        newYork: "Listas de chegada de Nova York",
      },
    },
    pate: {
      caption:
        "Dos nove padrinhos da família de demonstração, oito são parentes. O nono é uma amiga da mãe.",
      items: [
        "1758 | Johann Gottlieb Lindner | Carl Friedrich Lindner (tio), Anna Dorothea Richter (tia)",
        "1760 | Maria Rosina Richter | Christiana Sophia Lindner (esposa do tio dela)",
        "1788 | August Wilhelm Lindner | Carl Friedrich Lindner (tio-avô), Johann Gottfried Lindner (avô)",
        "1818 | Carl August Lindner | Friederike Wilhelmine Lindner (tia)",
        "1965 | Sabine Wolf | Gertrud Elsa Brandt (tia-avó)",
        "1995 | Felix Engelhardt | Stefan Peschel (tio), Katrin Albrecht (amiga da mãe)",
      ],
      labels: { child: "Criança", godparents: "Padrinhos", year: "Ano" },
      title: "Padrinhos na família de demonstração",
    },
    patronym: {
      caption:
        "Um exemplo inventado: em quatro gerações, cada homem tem um sobrenome diferente do pai, e o bisneto volta a se chamar como o bisavô. As filhas recebiam nomes próprios: a filha de Jan era Jansdatter na Dinamarca, Jansdotter na Suécia.",
      items: [
        "Jan | Hansen | filho de Hans",
        "Peter | Jansen | filho de Jan",
        "Hans | Petersen | filho de Peter",
        "Jan | Hansen | filho de Hans",
      ],
      title: "Um sobrenome para cada geração",
    },
    primaerquelle: {
      alt: "Um campo em quatro partes: original e cópia em cima, de primeira mão e de ouvir dizer na lateral. A fonte escolhida fica como um ponto na sua parte.",
      caption: "",
      choices: [
        "Batismo de 1758",
        "Sepultamento de 1768",
        "Lista de passageiros de 1848",
      ],
      labels: {
        copy: "Cópia",
        firsthand: "de primeira mão",
        heard: "de ouvir dizer",
        original: "Original",
      },
      notes: [
        "O pastor batizou Johann Gottlieb pessoalmente e anotou. O assento é um original, e ele sabia do batismo em primeira mão.",
        "O assento de sepultamento é um original. Mas o pastor ouviu a idade de 66 anos da família, e o ano de nascimento por volta de 1702 é calculado a partir dela.",
        "A família de demonstração tem a lista como cópia. Emilie deu o nome e a idade ela mesma, por isso eles são de primeira mão.",
      ],
      title: "Duas perguntas para três fontes",
    },
    proband: {
      alt: "Quatro gerações das famílias Brandt e Wolf. Conforme a escolha, Sabine, Renate ou Hans tem o número 1, e os números dos antepassados mudam junto.",
      caption: "",
      choices: ["Sabine", "Renate", "Hans"],
      notes: [
        "Sabine tem o número 1. A mãe dela, Renate, tem o 3, o pai de Renate, Hans, o 6, a mãe dele, Elsa, o 13.",
        "Se Renate é a pessoa principal, ela tem o 1 e o pai dela, Hans, o 2. Sabine não tem número, porque não é antepassada de Renate.",
        "Se Hans é a pessoa principal, só os pais dele ficam na Ahnentafel, com 2 e 3.",
      ],
      title: "Quem tem o número 1",
    },
    proofStandard: {
      caption:
        "Isso não prova o ano de nascimento. Mas qualquer pessoa consegue acompanhar de onde ele vem e o quanto é certo.",
      items: [
        "Busca razoavelmente exaustiva | O livro de batismos de Lindenthal não tem nenhum Lindner antes de 1720, então o batismo de Johann Christoph não está lá.",
        "Citações completas | O assento de sepultamento de 3 de maio de 1768 o descreve como “alt 66 Jahr”, com 66 anos, citado com a página 58.",
        "Análise | O assento é um original, mas o pastor só ouviu a idade.",
        "Resolução de contradições | Nenhuma outra fonte dá um ano de nascimento. Se alguma desse, as duas ficariam até que uma delas possa ser explicada.",
        "Conclusão escrita | Uma nota na pessoa diz como o ano é calculado: por volta de 1702, a partir da idade dada no sepultamento.",
      ],
      title:
        "As cinco partes num exemplo: quando nasceu Johann Christoph Lindner?",
    },
    quelle: {
      alt: "Oito barras em uma linha do tempo de 1700 a 1930, uma para cada fonte da família de demonstração, cobrindo os anos dela.",
      caption:
        "Cada fonte cobre só os seus próprios anos. Para o século XVIII, a família de demonstração só tem os registros paroquiais; a partir de 1876 há o registro civil.",
      labels: {
        baptisms: "RP batismos",
        bible: "Bíblia da família",
        breslau: "Registro civil Breslau III",
        burials: "RP sepultamentos",
        dresden: "Registro civil Dresden I",
        letter: "Carta do correio de campanha",
        marriages: "RP casamentos",
        ship: "Lista de passageiros",
      },
      title: "As fontes da família de demonstração",
    },
    rufname: {
      caption:
        "Sublinhado está o nome pelo qual a família os chamava, como as certidões alemãs do século XX muitas vezes mostram.",
      title: "Nomes de chamada na família de demonstração",
    },
    schwaegerschaft: {
      alt: "Hans Brandt e Ilse Winkler com os filhos Renate e Klaus. Klaus vive com Michael Sommer em uma união registrada. Abaixo de Renate está Sabine.",
      caption:
        "Klaus é parente de sangue de Renate e Sabine. O parceiro dele, Michael Sommer, é parente das duas por afinidade; pela lei alemã (§ 11 LPartG), isso vale para parceiros registrados do mesmo jeito que para cônjuges.",
      labels: { inLaw: "por afinidade", related: "parente de sangue" },
    },
    seitenlinie: {
      alt: "Quatro gerações em volta de Sabine Wolf. Conforme a escolha, os antepassados dela ou os parentes colaterais ficam destacados.",
      caption: "",
      choices: ["Linha reta", "Linha colateral"],
      notes: [
        "Na linha reta estão Sabine, a mãe, os avós e os bisavós. Cada um descende do seguinte.",
        "Na linha colateral estão a tia-avó Gertrud, o tio Klaus e o meio-irmão Stefan. Eles têm antepassados em comum com Sabine.",
      ],
      title: "A linha reta e a linha colateral de Sabine",
    },
    stiefeltern: {
      alt: "Renate Brandt entre os dois maridos, Dieter Wolf e Jürgen Peschel. Abaixo, Sabine do primeiro casamento e Stefan do segundo. Uma linha tracejada liga Jürgen a Sabine.",
      caption:
        "Jürgen Peschel se casou com a mãe de Sabine quando Sabine tinha dez anos. As notas da família de demonstração dizem que ela ainda o chama de pai.",
      labels: { tie: "Padrasto" },
    },
    taufe: {
      caption:
        "O assento registra o batismo e, de passagem, o nascimento. As duas datas entram na árvore genealógica como eventos próprios.",
      text: "[[d. 14. Martii|em 14 de março; o pastor escreveu o mês em latim]] ist [[Meister|mestre artesão]] Johann Gottfried Lindners, [[Schmidts allhier|o ferreiro daqui]], und [[Christianen Sophien geb. Bergerin|Christiana Sophia, nascida Berger. Os sobrenomes das mulheres muitas vezes ganhavam a terminação -in.]] [[Söhnlein|filhinho]] [[getaufft worden|foi batizado]], [[so den 12. huj. gebohren|que nasceu no dia 12 deste mês, dois dias antes do batismo. huj. está para o latim huius.]]. [[Nahmens|de nome]] Johann Gottlieb. [[Pathen|Padrinhos]]: Carl Friedrich Lindner, [[des Kindes Vaters Bruder|o irmão do pai da criança]]; Anna Dorothea Richterin.",
      title: "Um assento de batismo de 1758",
    },
    toterPunkt: {
      alt: "Catorze antepassados de Sabine Wolf cujos pais ninguém conhece, por ano de nascimento de 1702 a 1886.",
      caption:
        "Uma das linhas de Sabine termina em cada um desses catorze antepassados. Para Martha Seidel há uma pista: segundo Gerda, ela veio de uma aldeia perto de Oels, e ninguém procurou lá ainda.",
      labels: { open: "Pista: Oels" },
    },
    transkription: {
      caption:
        "A carta como está na família de demonstração, composta na fonte Wiegel Kurrent; a transcrição mantém cada palavra. Em português: “Prezada senhora Lindner, é com o coração pesado que preciso lhe escrever que o seu Walter tombou na manhã de 9 de março diante de Vaux. Ele não sofreu. Nós o enterramos atrás da linha. Envio junto o relógio dele e o retrato de Elsa. Respeitosamente, Alfred Kunze”",
      items: [
        "Carta do correio de campanha para Ida Lindner, folha 1 | Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben, dass Ihr Walter am Morgen des 9. März vor Vaux gefallen ist. Er hat nicht gelitten. Wir haben ihn hinter der Linie begraben. Seine Uhr und das Bild von Elsa schicke ich Ihnen mit. Ihr ergebener Alfred Kunze",
      ],
      title: "A carta de Alfred Kunze, março de 1916",
    },
    trauzeuge: {
      alt: "Johann Gottlieb Lindner e Maria Rosina Richter no alto, abaixo deles as três pessoas no casamento: Carl Friedrich Lindner, Georg Heinrich Richter e Johann Samuel Krause.",
      caption:
        "Do Johann Samuel Krause, só o nome está no registro paroquial. No Urahn ele continua fazendo parte do casamento, sem uma pessoa própria na árvore.",
      labels: {
        bride: "Noiva",
        cf: "Testemunha",
        gh: "Pai da noiva",
        groom: "Noivo",
        krause: "Vizinho, só o nome",
      },
      title: "O casamento de 17 de maio de 1785",
    },
    volkszaehlung: {
      alt: "Os censos dos EUA a cada dez anos de 1790 a 1960. Até 1840 eles citam só o chefe da casa, o censo de 1890 se perdeu, o de 1960 ainda está fechado.",
      caption:
        "Desde 1850, o censo dos EUA cita cada pessoa da casa, e nesse primeiro está Emilie Auguste Lindner. Um censo é liberado depois de 72 anos.",
      labels: {
        closed: "1960 fechado",
        emilie: "Emilie, 1850",
        heads: "só chefes",
        lost: "1890 queimado",
      },
    },
  },
  kit: {
    hint: "Toque em uma palavra sublinhada para ver o que ela quer dizer aqui.",
    kurrent: ["Em Kurrent", "Transcrito"],
    years: {
      about: "c.",
      after: "após",
      before: "antes de",
      calculated: "calc.",
      estimated: "est.",
    },
  },
  widgets: {
    dates: {
      alt: "Linha do tempo com uma barra de {from} a {to}.",
      day: "O Urahn o ordena em {from}.",
      form: {
        chips: [
          { label: "por volta de 1702", values: { date: "por volta de 1702" } },
          {
            label: "antes de 3 de maio de 1768",
            values: { date: "antes de 3 de maio de 1768" },
          },
          {
            label: "entre 1740 e 1742",
            values: { date: "entre 1740 e 1742" },
          },
          { label: "calculada 1706", values: { date: "calculada 1706" } },
          { label: "depois de 1788", values: { date: "depois de 1788" } },
        ],
        chipsLabel: "Datas da família de demonstração",
        fields: { date: "Data como a fonte a traz" },
        title: "Inserir uma data aproximada",
      },
      gedcom: "Em GEDCOM: {gedcom}",
      invalid:
        "Este campo não consegue ler essa data. Tente “por volta de 1702”, “antes de 3 de maio de 1768” ou “entre 1740 e 1742”.",
      kinds: {
        about: "Um ano aproximado. O Urahn o ordena dentro desse ano.",
        after:
          "Depois de uma data. Quanto tempo depois fica em aberto; o Urahn considera até 25 anos.",
        before:
          "Antes de uma data. Quanto tempo antes fica em aberto; o Urahn considera até 25 anos.",
        between: "Em algum momento entre duas datas.",
        calculated: "Uma data calculada, por exemplo a partir de uma idade.",
        estimated: "Uma data estimada, que nenhuma fonte dá.",
        exact: "Uma data exata.",
        period: "Um período, por exemplo para um local de residência.",
      },
      range: "O Urahn o ordena entre {from} e {to}.",
    },
    doubling: {
      alt: "{count} pontos, um para cada antepassado desta geração.",
      form: {
        fields: { generations: "Gerações para trás" },
        title: "Quantos antepassados?",
      },
      more: "São mais pessoas do que vivem hoje. Por isso os mesmos antepassados ocupam muitos lugares, e isso é o implexo.",
      result:
        "{generations} gerações atrás, por volta de {year}, cada pessoa tem no papel {count} antepassados.",
      resultOne:
        "Uma geração atrás, por volta de {year}, cada pessoa tem no papel {count} antepassados.",
      total: "Todas as gerações até lá juntas têm {total} lugares.",
    },
    kekule: {
      demo: "Na Ahnentafel de Sabine, este é {name}.",
      form: {
        chips: [
          { label: "6 · Hans Brandt", values: { number: "6" } },
          { label: "27 · Ida Marie Hoffmann", values: { number: "27" } },
          { label: "104 · August Wilhelm Lindner", values: { number: "104" } },
          {
            label: "838 · Johann Christoph Lindner",
            values: { number: "838" },
          },
        ],
        chipsLabel: "Números da Ahnentafel de Sabine",
        fields: { number: "Número da Ahnentafel" },
        title: "Consultar um número",
      },
      tree: {
        father: "Pai",
        mother: "Mãe",
        person: "Pessoa de partida",
        skipped: "… {count} gerações …",
      },
      treeAlt:
        "Uma árvore do número 1 até o número {n}, geração por geração, com os nomes da Ahnentafel de Sabine onde eles são conhecidos.",
      twice: "A mesma pessoa também tem {numbers}.",
    },
    kinship: {
      alt: "Duas linhas descem dos antepassados em comum. Gerações até você: {up}, até a outra pessoa: {down}. Para você, ela é {term}.",
      collateral:
        "Parente em linha colateral, em grau {degree} pela contagem do direito civil (como no § 1589 do Código Civil alemão).",
      common: "antepassados em comum",
      direct:
        "Parente em linha reta, em grau {degree} pela contagem do direito civil (como no § 1589 do Código Civil alemão).",
      form: {
        chips: [
          { label: "Prima", values: { down: "2", sex: "F", up: "2" } },
          { label: "Tio-avô", values: { down: "1", sex: "M", up: "3" } },
          {
            label: "Sobrinho de 2.º grau",
            values: { down: "3", sex: "M", up: "2" },
          },
          {
            label: "Bisavó",
            values: { down: "0", sex: "F", up: "3" },
          },
        ],
        chipsLabel: "Exemplos",
        fields: {
          down: "De lá para baixo",
          sex: "A outra pessoa é",
          up: "De você para cima",
        },
        intro:
          "Conte as gerações de você até os antepassados que vocês têm em comum, e de lá para baixo até a outra pessoa.",
        options: { F: "uma mulher", M: "um homem" },
        title: "Calcular um parentesco",
      },
      result: "{term}",
      self: "Com 0 e 0, é você.",
      you: "Você",
    },
    names: {
      different:
        "“{a}” e “{b}” têm códigos diferentes. Uma busca pelo som não encontra um pelo outro.",
      form: {
        chips: [
          {
            label: "Lindner, Lindtner",
            values: { a: "Lindner", b: "Lindtner" },
          },
          { label: "Meier, Mayr", values: { a: "Meier", b: "Mayr" } },
          { label: "Krause, Kraus", values: { a: "Krause", b: "Kraus" } },
          {
            label: "Hoffmann, Hofmann",
            values: { a: "Hoffmann", b: "Hofmann" },
          },
          { label: "Brandt, Berndt", values: { a: "Brandt", b: "Berndt" } },
        ],
        chipsLabel: "Exemplos",
        fields: { a: "Um nome", b: "Outro nome" },
        title: "Dois nomes soam parecido?",
      },
      how: "Esta é a fonética de Colônia, feita para nomes alemães. Cada letra recebe um dígito, dígitos repetidos contam uma vez, e o 0 das vogais cai, exceto no começo.",
      same: "“{a}” e “{b}” têm o mesmo código, {code}. Buscar um também encontra o outro.",
    },
    register: {
      archive:
        "O {kind} de {year} tem mais de {years} anos, então pertence ao arquivo.",
      early:
        "Em {year} ainda não havia registro civil, exceto a oeste do Reno, onde os registros civis remontam ao domínio francês, por volta de 1798. Procure no registro paroquial.",
      form: {
        chips: [
          {
            label: "Nascimento 1907, Kurt Wolf",
            values: { kind: "birth", year: "1907" },
          },
          {
            label: "Casamento 1962, Dieter e Renate",
            values: { kind: "marriage", year: "1962" },
          },
          {
            label: "Óbito 1945, Friedrich Wilhelm Brandt",
            values: { kind: "death", year: "1945" },
          },
        ],
        chipsLabel: "Exemplos da família de demonstração",
        fields: { kind: "Assento", year: "Ano" },
        options: { birth: "Nascimento", death: "Óbito", marriage: "Casamento" },
        title: "Onde está o livro do registro civil alemão?",
      },
      invalid: "Digite um ano de 1500 até o ano atual.",
      kinds: {
        birth: "livro de nascimentos",
        death: "livro de óbitos",
        marriage: "livro de casamentos",
      },
      office:
        "O {kind} de {year} fica no cartório de registro civil por {years} anos, até {until}.",
      prussia:
        "Em 1874 e 1875 só havia cartórios de registro civil na Prússia; no resto do Reich, a partir de 1876.",
      where:
        "Pergunte primeiro ao arquivo municipal ou distrital; o cartório sabe para onde mandou seus livros. Para os antigos territórios do leste, em geral são os arquivos estatais poloneses.",
      who: "Até lá, as certidões vão para a própria pessoa, o cônjuge, os antepassados e os descendentes, e para outras pessoas só com um interesse legítimo.",
    },
    school: {
      alt: "Linha do tempo das escritas ensinadas nas escolas alemãs de 1890 a 1960, com uma marca no ano letivo {start}.",
      bands: ["Kurrent", "Sütterlin na Prússia", "Sütterlin", "Escrita latina"],
      form: {
        chips: [
          { label: "Kurt Wolf, 1907", values: { year: "1907" } },
          { label: "Gerda Pietsch, 1910", values: { year: "1910" } },
          { label: "Renate Brandt, 1938", values: { year: "1938" } },
        ],
        chipsLabel: "Da família de demonstração",
        fields: { year: "Ano de nascimento" },
        note: "Kurt Wolf e Gerda Pietsch cresceram os dois em Breslau, que pertencia à Prússia. Ele ainda aprendeu Kurrent, ela já aprendeu Sütterlin.",
        title: "Que escrita alguém aprendeu na escola?",
      },
      invalid: "Digite um ano de nascimento entre 1850 e 2020.",
      kurrent:
        "Na escola, as crianças aprendiam a Kurrent alemã e, em geral, alguns anos depois também a escrita latina.",
      latin:
        "Na escola, as crianças aprendiam a escrita latina, que é a regra em toda parte desde o ano letivo de 1941/42.",
      start: "Nascido em {year}, entrou na escola por volta de {start}.",
      suetterlin:
        "A partir de 1935, todas as crianças do Reich aprendiam Sütterlin.",
      suetterlinPrussia:
        "Na Prússia, as crianças aprendiam Sütterlin a partir de 1915; em outros estados alemães, muitas vezes ainda Kurrent.",
      switched:
        "A partir do ano letivo de 1941/42, todos aprenderam a escrita latina, esta turma no {grade}.º ano escolar.",
    },
    sources: {
      abroad: {
        countries: [
          { from: 1792, name: "França" },
          { from: 1796, name: "Bélgica" },
          { from: 1811, name: "Países Baixos" },
          { from: 1837, name: "Inglaterra e País de Gales" },
          { from: 1855, name: "Escócia" },
          { from: 1864, name: "Irlanda" },
          { from: 1866, name: "Itália" },
          { from: 1876, name: "Suíça" },
        ],
        none: "No resto da Europa, também só as igrejas mantinham registros.",
        some: "Já existiam registros civis do Estado em {list}.",
      },
      ahnenpass:
        "As autoridades exigiam prova de “ascendência ariana”. Quem não conseguia apresentá-la era excluído e perseguido. Os cadernos Ahnenpass que muitas famílias ainda têm são desses anos.",
      census1939:
        "O censo de 17 de maio de 1939 perguntava por avós judeus. As fichas das pessoas judias estão no Arquivo Federal alemão; para muitas, são um dos últimos rastros.",
      calendar: {
        gregorian: "Gregoriano, em toda a Alemanha desde 1700.",
        julian: "Juliano, em toda parte.",
        mixed:
          "Gregoriano nas regiões católicas, ainda juliano nas protestantes.",
      },
      census: {
        closed: "O censo de {census} só será liberado em {open}.",
        heads: "O censo de {census} cita só o chefe da casa.",
        lost: "O censo de 1890 queimou quase inteiro em 1921.",
        names: "O censo de {census} cita todos os moradores da casa.",
      },
      church: {
        before: "Antes de 1563, conservados só em poucas paróquias.",
        most: "Em quase todas as paróquias, com batismos, casamentos e sepultamentos.",
        some: "Em muitas paróquias, embora alguns livros tenham queimado na Guerra dos Trinta Anos.",
      },
      civil: {
        all: "Em todo o Reich desde 1876, com nascimentos, casamentos e óbitos.",
        none: "Ainda não existia.",
        prussia: "Na Prússia desde 1.º de outubro de 1874.",
        rhine: "Só a oeste do Reno, desde o domínio francês.",
      },
      form: {
        chips: [
          { label: "1730, nasce Johann Gottfried", values: { year: "1730" } },
          { label: "1848, Emilie emigra", values: { year: "1848" } },
          { label: "1907, nasce Kurt Wolf", values: { year: "1907" } },
        ],
        chipsLabel: "Anos da família de demonstração",
        fields: { year: "Ano" },
        title: "Que fontes alemãs existem para um ano?",
      },
      invalid: "Digite um ano de 1500 até o ano atual.",
      names: {
        abroad: "Em outros países",
        ahnenpass: "Época nazista",
        census1939: "Censo de 1939",
        calendar: "Calendário",
        census: "Censo dos EUA",
        church: "Registro paroquial",
        civil: "Registro civil",
        script: "Escrita",
        ships: "Emigração",
      },
      script: {
        kurrent:
          "Em alemão, quase sempre em Kurrent; os assentos católicos muitas vezes em latim.",
        latin: "Letra latina, desde o ano letivo de 1941/42.",
      },
      ships: {
        before:
          "As listas de passageiros de Hamburgo só se conservaram a partir de 1850. Procure nas listas de chegada dos EUA.",
        hamburg:
          "As listas de passageiros de Hamburgo de 1850 a 1934 se conservaram.",
      },
    },
    urahn: {
      and: "e",
      count:
        "Nesta geração, cada pessoa tem {count} lugares na sua Ahnentafel.",
      demo: "Para Sabine Wolf, a família de demonstração conhece ali {names}.",
      form: {
        fields: { generations: "Gerações para trás" },
        title: "Como se chama um antepassado tantas gerações atrás?",
      },
      none: "Para Sabine Wolf, a família de demonstração não conhece ninguém ali.",
      short: "De forma mais curta: {short}",
    },
  },
};
