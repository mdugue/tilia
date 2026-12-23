import { glossaryPt } from "./glossary-pt";
import type { SiteText } from "./types";

export const pt: SiteText = {
  byline: {
    about:
      "Sou Manuel Dugué. Desenvolvo software há mais de vinte anos, hoje como engenheiro de produto em Dresden, muitas vezes para institutos de pesquisa. O Urahn é um projeto meu, e eu o construo com o menor número de peças possível. Os dados ficam com as pessoas a quem pertencem. Se algo aqui estiver faltando ou desatualizado, me escreva.",
    by: "Por",
    home: "manuel.fyi",
    mail: "Enviar um e-mail",
    published: "Publicado em",
    title: "Sobre mim",
  },
  channels: {
    bluesky: "Urahn no Bluesky",
    instagram: "Urahn no Instagram",
    label: "Siga o Urahn",
    x: "Urahn no X",
    youtube: "Urahn no YouTube",
  },
  support: "Pague um café para a gente",
  comparisons: {
    items: {
      compareLocal: {
        choose: {
          items: [
            {
              text: "O Urahn roda no navegador e não precisa de conta.",
              title: "Começar sem instalar nada",
            },
            {
              text: "Gramps no seu próprio computador, webtrees no seu próprio servidor.",
              title: "Software livre",
            },
            {
              text: "Ahnenblatt.",
              title: "No Windows, com gráficos para imprimir",
            },
            {
              text: "MacFamilyTree.",
              title: "Só em aparelhos Apple, sincronizado pelo iCloud",
            },
            {
              text: "RootsMagic.",
              title: "Com dicas do Ancestry e do FamilySearch",
            },
            {
              text: "webtrees.",
              title: "On-line, junto com a família",
            },
          ],
          title: "Qual programa serve para quem",
        },
        columns: ["Roda em", "Preço", "Onde a árvore fica guardada"],
        description:
          "Seis programas de árvore genealógica que guardam seus dados no seu próprio computador: Urahn, Ahnenblatt, Gramps, MacFamilyTree, RootsMagic e webtrees, com preços e sistemas de dezembro de 2026.",
        hero: {
          alt: "A visão geral de um projeto no Urahn com 34 pessoas, 14 famílias, 11 lugares, 6 fontes e 73 mídias, e Sabine Wolf como pessoa principal.",
          caption:
            "A visão geral da família de exemplo no Urahn. No canto inferior esquerdo aparece onde o projeto está guardado, aqui só neste navegador.",
          shot: "overview",
        },
        intro:
          "Estes seis programas de árvore genealógica guardam sua árvore no seu próprio computador ou servidor. Dois deles são software livre, um roda só no Windows e outro só no Mac.",
        method: {
          paragraphs: [
            "Preços e sistemas vêm dos sites dos fabricantes, em dezembro de 2026.",
            "O Urahn é o meu próprio programa, por isso ele vem primeiro. Os outros seguem em ordem alfabética.",
            "Os seis leem e gravam GEDCOM. Assim você pode trocar de programa mais tarde e levar seus dados junto.",
          ],
          title: "Como este comparativo foi feito",
        },
        nav: "Programas sem nuvem",
        overview: "Os seis programas lado a lado",
        programs: [
          {
            facts: [
              "macOS, Windows, navegador",
              "Grátis durante o beta",
              "Como uma pasta no seu disco ou no armazenamento do navegador",
            ],
            good: "Começar sem instalação e sem conta, alternar entre Mac, Windows e navegador ou trabalhar com GEDCOM 7.",
            limit:
              "O Urahn está em beta. Impressão e relatórios ainda não existem, e o Urahn não pesquisa em arquivos on-line.",
            name: "Urahn",
            summary:
              "O Urahn é o programa a que este site pertence. Ele não precisa de conta e roda no Mac, no Windows e no navegador.",
            url: "https://urahn.app/pt/",
          },
          {
            facts: [
              "Windows",
              "Versão 2.99 grátis, versão completa € 59",
              "Como um arquivo no seu próprio computador",
            ],
            good: "Quem usa Windows e quer imprimir gráficos e listas. O fabricante e a interface são alemães.",
            limit:
              "O Ahnenblatt roda só no Windows. A versão gratuita 2.99 é uma versão mais antiga, com menos recursos.",
            name: "Ahnenblatt",
            summary:
              "O Ahnenblatt é um programa alemão para Windows, usado por muitos pesquisadores de língua alemã.",
            url: "https://www.ahnenblatt.de/",
          },
          {
            facts: [
              "Linux, Windows, macOS",
              "Grátis, código aberto",
              "Em um banco de dados no seu próprio computador",
            ],
            good: "Quem pesquisa a fundo e precisa de muitos relatórios e análises.",
            limit:
              "O Gramps faz muita coisa, por isso leva um tempo para aprender.",
            name: "Gramps",
            summary:
              "O Gramps é um software de genealogia gratuito, feito por voluntários.",
            url: "https://gramps-project.org/",
          },
          {
            facts: [
              "macOS",
              "US$ 69,99",
              "No Mac, sincronizado pelo iCloud se você quiser",
            ],
            good: "Quem usa só aparelhos Apple, gosta de trabalhar com gráficos e quer os aparelhos sincronizados pelo iCloud.",
            limit:
              "O MacFamilyTree existe só para aparelhos Apple, e a sincronização exige uma conta do iCloud.",
            name: "MacFamilyTree",
            summary:
              "O MacFamilyTree é um programa para Mac com muitos gráficos e relatórios.",
            url: "https://www.syniumsoftware.com/macfamilytree",
          },
          {
            facts: [
              "Windows, macOS",
              "Essentials grátis, versão completa US$ 39,95 sem assinatura",
              "Como um arquivo no seu próprio computador",
            ],
            good: "Quem trabalha no próprio computador e quer dicas do Ancestry e do FamilySearch.",
            limit:
              "Para essas dicas você precisa de uma conta no Ancestry ou no FamilySearch.",
            name: "RootsMagic",
            summary:
              "O RootsMagic é um programa americano para Windows e Mac que funciona com o Ancestry e o FamilySearch.",
            url: "https://rootsmagic.com/",
          },
          {
            facts: [
              "Seu próprio servidor web",
              "Grátis, código aberto",
              "Em um banco de dados no seu próprio servidor",
            ],
            good: "Famílias e associações que trabalham juntas em uma árvore e mantêm um servidor próprio.",
            limit:
              "O webtrees precisa de um servidor web com PHP e MySQL, e de alguém que o mantenha atualizado.",
            name: "webtrees",
            summary:
              "O webtrees é um software livre que roda no seu próprio servidor web e é usado pelo navegador.",
            url: "https://webtrees.net/",
          },
        ],
        related: {
          link: "Ancestry, MyHeritage e outros sites de árvore genealógica on-line comparados",
          text: "Quer saber se um site de árvore genealógica on-line combinaria mais com você?",
        },
        title: "Programas de árvore genealógica sem nuvem, comparados",
      },
      compareOnline: {
        choose: {
          items: [
            {
              text: "Ancestry.",
              title: "Muitos registros alemães",
            },
            {
              text: "FamilySearch e WikiTree. Os dois mantêm uma única árvore compartilhada por todos.",
              title: "Grátis, sem assinatura",
            },
            {
              text: "MyHeritage, grátis até 250 pessoas.",
              title: "Uma árvore pequena para experimentar",
            },
            {
              text: "O Geneanet guarda de graça, de qualquer tamanho.",
              title: "Uma árvore própria grande sem custo",
            },
            {
              text: "Ancestry e MyHeritage vendem um.",
              title: "Com teste de DNA",
            },
          ],
          title: "Qual site serve para quem",
        },
        columns: ["Custo", "A quem pertence", "Árvore como GEDCOM"],
        description:
          "Ancestry, MyHeritage, FamilySearch, Geneanet e WikiTree comparados: quanto custam, a quem pertencem e se você pode levar sua árvore como arquivo GEDCOM. Dados de dezembro de 2026.",
        hero: {
          alt: "Lista de pessoas com datas, pais e parceiros, com filtros como “Sem citações” e “Sem pais” em cima.",
          caption:
            "A lista de pessoas da família de exemplo no Urahn. Uma árvore do Ancestry ou do MyHeritage abre ali como arquivo GEDCOM.",
          shot: "persons",
        },
        intro:
          "Em um site de árvore genealógica on-line, sua árvore fica nos servidores da empresa, e você pesquisa os registros dela e as árvores de outras pessoas diretamente. Os cinco sites aqui se diferenciam no preço, no dono e na possibilidade de tirar sua árvore de lá de novo.",
        method: {
          paragraphs: [
            "Preços e ofertas vêm dos próprios sites, os donos da Wikipédia, em dezembro de 2026. Os preços são os mostrados na Alemanha, em euros, e as ofertas de entrada mudam com frequência.",
            "Os sites estão em ordem alfabética. O Urahn não é um site on-line, por isso não está na lista. Eu desenvolvo o Urahn, então não sou neutro.",
            "Se você mantém sua árvore on-line, baixe-a de vez em quando como arquivo GEDCOM. Assim você tem uma cópia no seu próprio computador.",
          ],
          title: "Como este comparativo foi feito",
        },
        nav: "Sites de árvore genealógica on-line",
        overview: "Os cinco sites lado a lado",
        programs: [
          {
            facts: [
              "A partir de € 9,99 por mês (Germany Premium), 14 dias de teste",
              "Ancestry, Lehi (EUA), pertence ao fundo de investimentos Blackstone",
              "Sim, sem fotos e documentos",
            ],
            good: "Pesquisar muitos registros, inclusive alemães, e pagar uma assinatura por isso.",
            limit:
              "Pesquisar os registros exige assinatura. Uma exportação GEDCOM deixa fotos e documentos de fora.",
            name: "Ancestry",
            summary:
              "O Ancestry é um site americano com mais de 30 bilhões de registros, mais de 700 milhões deles em alemão, segundo a própria empresa.",
            url: "https://www.ancestry.com/",
          },
          {
            facts: [
              "Grátis, exige conta",
              "Sem fins lucrativos, parte de A Igreja de Jesus Cristo dos Santos dos Últimos Dias, Salt Lake City (EUA)",
              "Não diretamente, só por programas de outras empresas",
            ],
            good: "Quem quer pesquisar de graça e aceita uma árvore compartilhada.",
            limit:
              "Todos editam a árvore compartilhada, inclusive o que você inseriu. Pessoas vivas ficam visíveis só para quem as adicionou.",
            name: "FamilySearch",
            summary:
              "O FamilySearch é um site gratuito mantido por A Igreja de Jesus Cristo dos Santos dos Últimos Dias, com uma única árvore para todos.",
            url: "https://www.familysearch.org/",
          },
          {
            facts: [
              "Grátis, Premium a partir de € 4,13 por mês",
              "Geneanet, Paris, pertence ao Ancestry desde 2021",
              "Sim, também sem Premium",
            ],
            good: "Uma árvore grande que deve ficar on-line sem custo, principalmente com antepassados na França.",
            limit:
              "Fotos e documentos particulares têm limite de 1 GB sem Premium e de 10 GB com Premium.",
            name: "Geneanet",
            summary:
              "O Geneanet é um site de Paris onde as pessoas publicam suas árvores genealógicas. Pertence ao Ancestry desde 2021.",
            url: "https://en.geneanet.org/",
          },
          {
            facts: [
              "Grátis até 250 pessoas, assinaturas a partir de € 99 por ano, a partir de € 59 no primeiro ano",
              "MyHeritage, Or Yehuda (Israel), pertence ao fundo de investimentos Francisco Partners",
              "Sim, com links para as fotos, enviado por e-mail",
            ],
            good: "Uma árvore pequena para começar, talvez junto com um teste de DNA.",
            limit:
              "Acima de 250 pessoas, e para pesquisar os registros, você precisa de uma assinatura. No segundo ano ela custa bem mais do que no primeiro.",
            name: "MyHeritage",
            summary:
              "O MyHeritage é um site de Israel com mais de 43 bilhões de registros e um teste de DNA próprio. A empresa também é dona do Geni.",
            url: "https://www.myheritage.com/",
          },
          {
            facts: [
              "Grátis, sem assinatura",
              "WikiTree (EUA), pago com anúncios",
              "Sim",
            ],
            good: "Quem quer pesquisar de graça junto com outras pessoas.",
            limit:
              "O que você insere passa a fazer parte da árvore compartilhada em que todos trabalham. As páginas públicas têm anúncios.",
            name: "WikiTree",
            summary:
              "O WikiTree é uma única árvore compartilhada do mundo inteiro, mantida por voluntários como um wiki.",
            url: "https://www.wikitree.com/",
          },
        ],
        related: {
          link: "Programas de árvore genealógica sem nuvem, comparados",
          text: "Prefere guardar sua árvore no seu próprio computador?",
        },
        title:
          "Ancestry, MyHeritage e outros sites de árvore genealógica on-line comparados",
      },
    },
    labels: {
      good: "Serve para",
      limit: "Bom saber",
      program: "Nome",
      site: "Site",
    },
  },
  download: {
    allReleases: "Todas as versões e mudanças",
    browser: {
      link: "Abrir o Urahn no navegador",
      text: "O Urahn também roda no navegador sem instalar nada, no computador ou no celular. Seus dados ficam então neste navegador, neste aparelho.",
      title: "Prefere experimentar primeiro?",
    },
    guides: {
      mac: {
        button: "Baixar para macOS",
        requirement: "Para Macs com Apple silicon e com processadores Intel",
        steps: [
          "Abra o arquivo baixado e arraste o Urahn para a pasta Aplicativos.",
          "Inicie o Urahn. O macOS diz que não conseguiu verificar o app. Feche a mensagem com “OK”.",
          "Abra os Ajustes do Sistema, vá em “Privacidade e Segurança” e clique em “Abrir Mesmo Assim” ao lado do Urahn, mais abaixo.",
          "Até o macOS 14 há um caminho mais curto: clique com o botão direito no Urahn e escolha “Abrir”.",
        ],
        stepsTitle: "Iniciar o Urahn pela primeira vez",
      },
      windows: {
        button: "Baixar na Microsoft Store",
        installer: "Ou baixe o instalador sem a Store",
        requirement: "Para Windows 10 e 11 (64 bits)",
        steps: [
          "O botão abre o Urahn na Microsoft Store. Instale o Urahn por lá.",
          "Depois você encontra o Urahn no menu Iniciar. O Windows instala as novas versões pela Store.",
          "Com o instalador de fora da Store, o Windows diz “O Windows protegeu o computador”. Clique em “Mais informações” e depois em “Executar assim mesmo”.",
        ],
        stepsTitle: "Instalar o Urahn",
      },
    },
    intro:
      "O Urahn está em beta. Você já pode trabalhar com ele, mas as coisas ainda mudam. Por isso, exporte sua árvore genealógica de vez em quando como backup.",
    title: "Baixar o Urahn",
    unsigned:
      "O beta para Mac ainda não é assinado junto à Apple, por isso o macOS pergunta antes da primeira inicialização. Os passos estão embaixo do download. Na Microsoft Store, a Microsoft verificou e assinou o Urahn.",
  },
  explainers: {
    ahnentafel: {
      description:
        "Uma Ahnentafel lista os antepassados de uma pessoa com números fixos, a numeração de Sosa-Stradonitz ou de Kekulé. Como os números funcionam, de onde vêm e o que é implexo.",
      hero: {
        alt: "A ascendência de Sabine Wolf no Urahn, dela até os trisavós. Cada caixa tem um número: Sabine 1, o pai Dieter Wolf 2, a mãe Renate Brandt 3, os pais de Renate 6 e 7.",
        caption:
          "A ascendência da família de exemplo no Urahn. O pequeno número à direita de cada caixa é o número da Ahnentafel.",
        shot: "pedigree",
      },
      lead: "A numeração Ahnentafel lista os antepassados de uma pessoa: pais, avós, bisavós e assim por diante. Cada antepassado tem um número fixo que diz onde ele fica na lista.",
      related: {
        link: "Como contar os graus de parentesco?",
        page: "kinshipTerms",
        text: "Como se chamam tios-avôs, primos de segundo grau e sobrinhos de segundo grau está explicado em",
      },
      sections: [
        {
          paragraphs: [
            "A pessoa cujos antepassados a lista mostra é o número 1. Se uma pessoa tem o número n, o pai dela é 2n e a mãe 2n + 1.",
            "Por isso os pais têm números pares e as mães ímpares, com exceção do número 1. Os pais do número 6 são 12 e 13, e os pais do número 13 são 26 e 27.",
          ],
          table: {
            caption: "Os números das seis primeiras gerações",
            head: ["Geração", "Quem", "Números"],
            rows: [
              ["1", "A pessoa", "1"],
              ["2", "Pais", "2 e 3"],
              ["3", "Avós", "4 a 7"],
              ["4", "Bisavós", "8 a 15"],
              ["5", "Trisavós", "16 a 31"],
              ["6", "Tetravós", "32 a 63"],
            ],
          },
          title: "Como funciona a numeração Ahnentafel?",
        },
        {
          paragraphs: [
            "Cada geração começa em uma potência de dois: 1, 2, 4, 8, 16, 32. O número 27 fica entre 16 e 31, portanto pertence à quinta geração, a dos trisavós.",
            "Divida um número por dois e descarte o resto, e você tem o filho ou a filha. Na ascendência acima, o número 27 é Ida Marie Hoffmann. A metade de 27, arredondada para baixo, é 13, e o número 13 é a filha dela, Elsa Marie Lindner.",
          ],
          title: "Como encontro a geração e o filho de um número?",
        },
        {
          paragraphs: [
            "Stephan Kekulé von Stradonitz usou a numeração no seu “Ahnentafel-Atlas” de 1898 e a tornou conhecida. Ele se baseou em trabalhos anteriores de Michael Eytzinger e Jerónimo de Sosa, e por isso ela também se chama sistema de Sosa-Stradonitz.",
          ],
          title: "De onde vem a numeração?",
        },
        {
          paragraphs: [
            "Uma Ahnentafel vai de uma pessoa até os antepassados dela. Uma árvore de descendentes vai no sentido contrário, de um casal até todos os filhos, netos e bisnetos. No dia a dia, as duas se chamam árvore genealógica.",
            "No Urahn, a “Árvore” mostra os antepassados e os descendentes de uma pessoa juntos. “Leque” e “Ascendência” mostram só os antepassados.",
          ],
          title: "Ahnentafel ou árvore genealógica?",
        },
        {
          paragraphs: [
            "O número de lugares dobra a cada geração. Dez gerações atrás são 1.024. Há menos pessoas do que lugares, porque parentes se casaram entre si. Então a mesma pessoa aparece mais de uma vez na lista, e isso se chama implexo.",
            "Na família de exemplo do Urahn, Johann Gottlieb Lindner e Maria Rosina Richter se casam em 1785. Os dois são netos de Johann Christoph e Anna Rosina Lindner, por isso esses dois aparecem duas vezes na ascendência de cada descendente do casal.",
          ],
          title: "O que é implexo?",
        },
      ],
      title: "O que é a numeração Ahnentafel?",
      tryIt: {
        link: "Abrir o Urahn no navegador",
        text: "O Urahn mostra a ascendência com esses números para cada pessoa da sua árvore.",
      },
    },
    kinshipTerms: {
      description:
        "Graus de parentesco: conte os nascimentos entre duas pessoas. Com tabela dos pais aos primos de terceiro grau, e o que significa primo de segundo grau.",
      hero: {
        alt: "A calculadora de parentesco do Urahn com Sabine Wolf como pessoa A e Gertrud Elsa Brandt como pessoa B. Ela diz que Gertrud Elsa Brandt é tia-avó de Sabine Wolf, com o caminho pelos bisavós em comum e o grau de parentesco 4.",
        caption:
          "Gertrud Elsa Brandt é irmã do avô de Sabine, portanto tia-avó dela, parente em quarto grau.",
        shot: "kinship",
      },
      lead: "Os graus de parentesco entre duas pessoas se contam pelos nascimentos que há entre elas, subindo até o antepassado em comum e descendo de novo. Pais e filhos são parentes em primeiro grau, irmãos em segundo e primos-irmãos em quarto.",
      related: {
        link: "O que é a numeração Ahnentafel?",
        page: "ahnentafel",
        text: "Como os antepassados são numerados em uma ascendência está explicado em",
      },
      sections: [
        {
          paragraphs: [
            "Suba de uma pessoa até o antepassado em comum mais próximo e de lá desça até a outra. Cada passo é um nascimento. De você até seu primo-irmão são dois passos até os avós e dois para baixo, quatro no total.",
            "A diferença entre as duas contagens diz quantas gerações separam as duas pessoas. O filho do seu primo-irmão está três gerações abaixo dos avós em comum e você duas, por isso ele é seu sobrinho de 2.º grau, e você é tio ou tia de 2.º grau dele.",
          ],
          title: "Como conto o grau?",
        },
        {
          paragraphs: [
            "Em linha reta, quando uma pessoa descende da outra, o grau é o número de gerações entre elas.",
          ],
          table: {
            caption: "Graus de parentesco em linha reta",
            head: ["Parente", "Grau"],
            rows: [
              ["Pai, mãe, filho, filha", "1"],
              ["Avós, netos", "2"],
              ["Bisavós, bisnetos", "3"],
              ["Trisavós, trinetos", "4"],
            ],
          },
          title: "Linha reta",
        },
        {
          paragraphs: [
            "Na linha colateral, o grau de parentesco é o número de nascimentos entre duas pessoas, contados até o antepassado em comum e de volta para baixo. É assim que o direito civil conta, o alemão também (§ 1589 BGB). Primos-irmãos são parentes em quarto grau.",
          ],
          table: {
            caption: "Primos e outros parentes, com os antepassados em comum",
            head: ["Parente", "Antepassados em comum", "Grau"],
            rows: [
              ["Irmão, irmã", "Pais", "2"],
              ["Tio, tia", "Avós", "3"],
              ["Sobrinho, sobrinha", "Pais", "3"],
              ["Primo-irmão, prima-irmã", "Avós", "4"],
              ["Tio-avô, tia-avó", "Bisavós", "4"],
              ["Sobrinho-neto, sobrinha-neta", "Pais", "4"],
              [
                "Sobrinho, sobrinha de 2.º grau (filho do seu primo)",
                "Avós",
                "5",
              ],
              ["Tio, tia de 2.º grau (primo dos seus pais)", "Bisavós", "5"],
              ["Primo, prima de 2.º grau", "Bisavós", "6"],
              [
                "Sobrinho, sobrinha de 3.º grau (filho do seu primo de 2.º grau)",
                "Bisavós",
                "7",
              ],
              ["Primo, prima de 3.º grau", "Trisavós", "8"],
            ],
          },
          title: "Linha colateral",
        },
        {
          paragraphs: [
            "Primos de segundo grau têm os mesmos bisavós; os pais deles são primos-irmãos. Nos registros alemães, eles aparecem como Cousin 2. Grades, em algumas regiões como Großcousin.",
            "Pela lei, eles são parentes em sexto grau. O número no nome não é, portanto, o grau de parentesco do direito civil.",
          ],
          title: "O que é um primo de segundo grau?",
        },
        {
          paragraphs: [
            "O filho do seu primo-irmão é seu sobrinho de 2.º grau, parente seu em quinto grau. Para ele, você é tio ou tia de 2.º grau. Seus filhos e os filhos do seu primo são primos de segundo grau entre si.",
          ],
          title: "O que é o filho do meu primo para mim?",
        },
        {
          paragraphs: [
            "Não por sangue. Os parentes do seu cônjuge são seus parentes por afinidade. A lei alemã chama isso de Schwägerschaft e dá a ela graus próprios (§ 1590 BGB), por isso o irmão do seu cônjuge é seu parente por afinidade em segundo grau.",
          ],
          title: "Meu cunhado é meu parente?",
        },
        {
          paragraphs: [
            "A calculadora de parentesco do Urahn encontra o caminho entre duas pessoas da sua árvore. Ela nomeia o parentesco nas duas direções, os antepassados em comum e o grau de parentesco. Quando duas pessoas são parentes por mais de um caminho, ela mostra cada um deles.",
          ],
          title: "Calcular o parentesco no Urahn",
        },
      ],
      title: "Graus de parentesco: como contar, com tabela",
      tryIt: {
        link: "Abrir o Urahn no navegador",
        text: "A calculadora de parentesco faz parte do app web e não precisa de conta.",
      },
    },
    viewGedcom: {
      description:
        "Visualizador GEDCOM on-line: o Urahn mostra um arquivo .ged no navegador como árvore, leque e ascendência. Sem conta, e o arquivo não é enviado.",
      hero: {
        alt: "O Urahn mostrando a árvore genealógica da família de exemplo: quatro gerações como árvore, ao lado a pessoa selecionada com pais e imagens.",
        caption:
          "Um arquivo GEDCOM da família de exemplo Lindner, mostrado como árvore no app web.",
        shot: "tree",
      },
      lead: "O app web do Urahn é um visualizador GEDCOM que roda no seu navegador sem enviar o arquivo. Ele lê o arquivo .ged no seu aparelho e mostra a família como árvore, leque e ascendência.",
      related: {
        link: "Como abrir um arquivo GEDCOM",
        page: "openGedcom",
        text: "Cada passo da importação, com imagens, está no guia",
      },
      sections: [
        {
          paragraphs: [
            "Acesse app.urahn.app, clique em “Trazer sua árvore” quando o Urahn der as boas-vindas e escolha o arquivo. Depois da importação, o Urahn lista o que havia no arquivo, como o número de pessoas, famílias e fontes.",
            "O Urahn lê GEDCOM 5.5.1 e 7.0 e arquivos GEDZIP (.gdz), que trazem as imagens também.",
          ],
          title: "Como abro o arquivo?",
        },
        {
          paragraphs: [
            "Não. O app web lê o arquivo no navegador e guarda o que leu no armazenamento do navegador, no seu aparelho. Não há conta, e sua árvore genealógica não vai para nenhum servidor.",
            "Esse armazenamento pertence a um navegador em um aparelho. Se você apagar os dados do site no navegador, o projeto também é apagado. O Urahn não altera o próprio arquivo .ged.",
          ],
          title: "O arquivo é enviado?",
        },
        {
          figure: {
            alt: "Leque com cinco gerações de antepassados em volta de uma pessoa.",
            caption:
              "O leque mostra os antepassados de uma pessoa, uma geração por anel.",
            shot: "fan",
          },
          paragraphs: [
            "A árvore mostra uma pessoa com pais, parceiros e filhos. Um clique coloca outra pessoa no centro. O leque mostra de relance onde ainda faltam antepassados.",
          ],
          title: "Árvore e leque",
        },
        {
          figure: {
            alt: "A ascendência de Sabine Wolf no Urahn, dela até os trisavós, cada pessoa com seu número da Ahnentafel.",
            caption:
              "A ascendência numera os antepassados no sistema Ahnentafel.",
            shot: "pedigree",
          },
          paragraphs: [
            "A ascendência lista os antepassados de uma pessoa geração por geração, cada um com seu número da Ahnentafel. Acima dela você escolhe quantas gerações ela mostra.",
          ],
          title: "Ascendência",
        },
        {
          figure: {
            alt: "Perfil de uma pessoa com retrato, imagens, linha do tempo, pais e lugares.",
            caption:
              "O perfil mostra tudo o que o arquivo traz sobre uma pessoa.",
            shot: "person",
          },
          paragraphs: [
            "Para cada pessoa, o perfil mostra os eventos da vida, pais, parceiros e filhos, imagens, lugares e as fontes que o arquivo cita. A busca também encontra palavras em notas e eventos.",
          ],
          title: "Pessoas e fontes",
        },
        {
          paragraphs: [
            "Sim. O Urahn é um programa de genealogia, e o visualizador é só uma parte dele. Você pode adicionar pessoas, anexar fontes e exportar a árvore de novo como arquivo GEDCOM.",
          ],
          title: "Também posso editar a árvore?",
        },
      ],
      title: "Visualizador GEDCOM on-line, sem enviar o arquivo",
      tryIt: {
        link: "Abrir o Urahn no navegador",
        text: "O app web funciona sem cadastro.",
      },
    },
  },
  glossary: glossaryPt,
  facts: {
    items: [
      {
        text: "O Urahn lê e grava GEDCOM 5.5.1 e 7.0, com imagens como GEDZIP. Você traz sua árvore de outro programa e pode exportá-la de novo a qualquer momento.",
        title: "Importação e exportação GEDCOM",
      },
      {
        text: "O Urahn registra uma data do jeito que a fonte a dá, como “por volta de 1740”, “antes de 1788” ou um dia no calendário juliano, e a ordena corretamente.",
        title: "Datas como as fontes as trazem",
      },
      {
        text: "Você registra como sabe algo bem onde a informação está: nos pais, no casamento, em cada evento, com a página e o assento do registro paroquial, por exemplo. Um clique mostra o que ainda não tem citação. O Urahn segue o Genealogical Proof Standard, e nada disso é obrigatório.",
        title: "Fontes e citações",
      },
      {
        text: "Escolha duas pessoas. O Urahn diz qual é o parentesco entre elas e mostra o caminho que as liga.",
        title: "Qual é o parentesco entre estas duas?",
      },
      {
        text: "As verificações encontram contradições, como um filho que teria nascido antes da mãe, e levam você direto ao ponto.",
        title: "Verificação de contradições",
      },
      {
        text: "Fotos, certidões, áudio e vídeo fazem parte do projeto. Recorte o retrato de uma pessoa de uma foto de grupo e veja os lugares no mapa.",
        title: "Imagens, documentos, lugares",
      },
    ],
    title: "O que mais tem dentro",
  },
  faq: {
    contact: {
      subject: "Comentários sobre o Urahn",
      text: "Conte o que não funciona, o que está faltando ou o que atrapalha você. Descreva rapidamente o que você fez e o que aconteceu em seguida. Não é preciso enviar dados reais da família.",
      title: "Encontrou um erro ou tem um pedido?",
    },
    description:
      "Perguntas e respostas sobre o Urahn: onde fica sua árvore genealógica, como ela entra e sai de novo e o que significa o beta.",
    groups: [
      {
        icon: "data",
        id: "data",
        items: [
          {
            parts: [
              {
                browser: "No armazenamento deste navegador, neste aparelho.",
                desktop:
                  "Como uma pasta no seu disco que você mesmo cria: um banco de dados SQLite e suas imagens como originais. Você faz backup, copia e move essa pasta como qualquer outra.",
                kind: "pair",
              },
            ],
            short: "No seu aparelho. Ela não é enviada para lugar nenhum.",
            title: "Onde fica minha árvore genealógica?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Na próxima visita você continua de onde parou.",
              },
              {
                kind: "important",
                text: "O armazenamento pertence ao navegador. Apagar os dados do site apaga o projeto também, e quando o espaço fica muito apertado um navegador pode, em casos raros, fazer uma limpeza por conta própria. Por isso, salve seu projeto de vez em quando como arquivo de projeto (.urahn).",
              },
              {
                kind: "text",
                text: "Para pesquisas ao longo de muitos anos, o app para desktop é a melhor escolha. Nele, o projeto é uma pasta no seu disco.",
              },
            ],
            short: "Sim, mesmo quando você fecha a aba ou reinicia o aparelho.",
            title: "Minha árvore genealógica fica salva no navegador?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "O Urahn busca só duas coisas na rede: as imagens do mapa, que você pode desligar nas configurações, e, quando você pede com um clique, o tipo, a localização e outros nomes de um lugar. Para isso, o nome do lugar, com os lugares em que ele fica, vai para o serviço de busca do OpenStreetMap, e nada mais. Os links em “Procurar em outros sites” abrem uma página do genealogy.net, GEDBAS, FamilySearch, GOV, Matricula ou OpenStreetMap no seu navegador quando você clica neles.",
              },
              {
                browser:
                  "Seu navegador carrega o app web uma vez do servidor, como qualquer site. Depois disso ele funciona off-line.",
                desktop:
                  "Ele fica instalado no seu computador e funciona totalmente sem internet.",
                kind: "pair",
              },
              {
                kind: "text",
                text: "Se algo der errado no Urahn, ele envia um relatório de erro anônimo para que eu possa corrigir a falha. O relatório informa o ponto no programa, a versão do Urahn, seu navegador e sistema operacional, e nada da sua árvore genealógica. Você também pode desligar isso nas configurações.",
              },
            ],
            short: "Não. Sua árvore genealógica nunca sai do seu aparelho.",
            title: "O Urahn envia meus dados para a internet?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "O Urahn não envia dados de pessoas a nenhum modelo de IA nem a nenhum outro serviço.",
              },
            ],
            short: "Não.",
            title: "Uma IA lê meus dados?",
          },
        ],
        title: "Seus dados",
      },
      {
        icon: "exchange",
        id: "moving",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Exporte sua árvore do programa atual como arquivo GEDCOM e abra-a no Urahn com “Trazer sua árvore”.",
              },
            ],
            short: "Sim. O Urahn lê GEDCOM 5.5.1 e 7.0, e GEDZIP com imagens.",
            title: "Posso trazer minha árvore genealógica de outro programa?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "O Urahn grava GEDCOM 5.5.1 e 7.0 e também GEDZIP com todas as imagens. Há ainda o arquivo de projeto (.urahn), que guarda um projeto por completo.",
              },
            ],
            short: "A qualquer momento.",
            title: "E posso sair de novo?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "É assim que uma árvore passa do navegador para o app para desktop, de um Mac para um PC com Windows ou para um celular.",
              },
              {
                kind: "note",
                text: "Não há sincronização automática entre aparelhos.",
              },
            ],
            short:
              "Com um arquivo de projeto (.urahn), que você abre no outro aparelho.",
            title: "Como levo meu projeto para outro aparelho?",
          },
        ],
        title: "Importação e exportação",
      },
      {
        icon: "basics",
        id: "gedcom",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "O formato é mantido pelo FamilySearch. As versões 5.5.1 e 7.0 são as mais comuns; o Urahn lê e grava as duas.",
              },
              {
                kind: "link",
                page: "openGedcom",
                text: "Guia para abrir um arquivo GEDCOM",
              },
            ],
            short:
              "Um arquivo de texto terminado em .ged que guarda uma árvore genealógica de um jeito que quase todo programa de genealogia consegue ler.",
            title: "O que é um arquivo GEDCOM?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Um GEDZIP (.gdz) junta o arquivo GEDCOM e as imagens em um único pacote. O Urahn lê e grava GEDZIP, mas nem todo programa faz isso.",
              },
            ],
            short:
              "Não. Ele só tem referências às imagens, não as imagens em si.",
            title: "Um arquivo GEDCOM inclui as imagens?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "No Ancestry, fotos e documentos não vão no arquivo. O MyHeritage inclui referências às fotos.",
              },
              {
                kind: "link",
                page: "ancestry",
                text: "Guia para exportar do Ancestry",
              },
              {
                kind: "link",
                page: "myHeritage",
                text: "Guia para exportar do MyHeritage",
              },
            ],
            short:
              "Como arquivo GEDCOM, que você exporta nas configurações da sua árvore.",
            title:
              "Como tiro minha árvore genealógica do Ancestry ou do MyHeritage?",
          },
          {
            parts: [
              {
                kind: "link",
                page: "compareLocal",
                text: "Seis programas comparados",
              },
            ],
            short:
              "Qualquer programa que você instala e que guarda sua árvore no seu computador, por exemplo Urahn, Ahnenblatt, Gramps, MacFamilyTree e RootsMagic.",
            title: "Qual programa de árvore genealógica funciona sem nuvem?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Sites como Ancestry e MyHeritage exigem uma conta e, em geral, uma assinatura para pesquisar nos seus acervos. Para registrar, organizar e passar adiante a sua própria pesquisa, você não precisa de nenhuma das duas.",
              },
              {
                kind: "link",
                page: "compareOnline",
                text: "Sites de árvore genealógica on-line comparados",
              },
            ],
            short:
              "Não. Um programa no seu próprio aparelho guarda uma árvore genealógica sem conta e sem custo mensal.",
            title:
              "Preciso de conta ou assinatura para ter uma árvore genealógica?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "O Urahn segue o Genealogical Proof Standard, o padrão que o Board for Certification of Genealogists define para uma pesquisa cuidadosa. Entre outras coisas, ele pede que cada fato cite sua fonte e que provas contraditórias sejam mantidas até que alguém as resolva com argumentos.",
              },
              {
                kind: "text",
                text: "No Urahn você adiciona o assento do registro paroquial ou a certidão bem no fato que tirou dali. O filtro “Sem citações” na lista de pessoas mostra o que ainda falta. Quando você exporta um arquivo GEDCOM, as citações vão junto.",
              },
              {
                kind: "note",
                text: "Se você só quer inserir nomes e datas, não precisa de nada disso. O Urahn não pergunta e não avisa.",
              },
            ],
            short: "Sim, se você quiser. Nada disso é obrigatório.",
            title: "O Urahn me ajuda a citar minhas fontes direito?",
          },
        ],
        title: "GEDCOM e outros programas",
      },
      {
        icon: "apps",
        id: "apps",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Não há nada para instalar. O Urahn também existe como app para desktop para macOS (Apple silicon e Intel) e para Windows 10 e 11. A interface está em alemão, inglês, espanhol, francês e português.",
              },
            ],
            short:
              "Em qualquer aparelho com um navegador atual: computador, tablet e celular.",
            title: "Em quais aparelhos o Urahn roda?",
          },
          {
            parts: [
              {
                browser:
                  "O projeto fica no armazenamento do navegador. É o jeito mais rápido de conhecer o Urahn, e funciona também no celular.",
                desktop:
                  "O projeto é uma pasta no seu disco. O app se comporta como um programa do seu sistema e lida bem com grandes coleções de fotos e vídeos. Para um trabalho duradouro, é a melhor escolha.",
                kind: "pair",
              },
              {
                kind: "note",
                text: "Você pode trocar a qualquer momento. Salve seu projeto como arquivo de projeto (.urahn) e abra-o no outro app.",
              },
            ],
            short:
              "Os dois fazem o mesmo. A diferença é onde seu projeto fica guardado.",
            title: "Qual é a diferença entre o app web e o app para desktop?",
          },
        ],
        title: "App web e app para desktop",
      },
      {
        icon: "beta",
        id: "beta",
        items: [
          {
            parts: [
              {
                kind: "important",
                text: "Faça backup do seu projeto com regularidade durante o beta.",
              },
              {
                kind: "text",
                text: "O Urahn avisa quando há uma versão nova e a instala com um clique seu. Seus projetos ficam onde estão. Só a versão 0.1.0 ainda precisa ser substituída à mão pela nova.",
              },
            ],
            short:
              "Você já pode trabalhar com o Urahn, mas as coisas ainda estão mudando, e pode haver erros.",
            title: "O que significa “beta”?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Por isso o macOS pergunta na primeira inicialização. Os passos estão na página inicial, embaixo do download. No Windows, só o instalador de fora da Store dá aviso; o Urahn da Microsoft Store é assinado pela Microsoft.",
              },
            ],
            short: "O beta para Mac ainda não é assinado junto à Apple.",
            title: "Por que o macOS dá um aviso na instalação?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Continuam grátis pessoas, famílias, lugares, fontes e mídias sem limite, todas as visualizações da árvore, os arquivos GEDCOM e salvar o projeto como arquivo. Você também cria pôsteres e cartões de graça e salva ou imprime até A4.",
              },
              {
                kind: "text",
                text: "O Urahn Plus provavelmente vai incluir pôsteres a partir de A3, em várias folhas ou para uma gráfica, pôsteres e cartões sem “urahn.app” e o índice de nomes. No app eles têm a marca “Plus”. Enquanto o Urahn estiver em beta, eles também são grátis. Se e quando o Urahn Plus vem, e quanto vai custar, ainda não foi decidido.",
              },
              {
                kind: "note",
                text: "O que você usa hoje sem a marca “Plus” continua grátis, mesmo se o Urahn Plus vier. Novidades podem fazer parte do Plus, mas nada que é grátis vai passar a custar dinheiro.",
              },
            ],
            short:
              "O Urahn continua grátis. Provavelmente mais tarde vem o Urahn Plus, para pôsteres grandes e alguns extras.",
            title: "Quanto custa o Urahn?",
          },
        ],
        title: "Beta e preço",
      },
    ],
    intro:
      "O essencial sobre o Urahn, em respostas curtas. Se a sua pergunta não estiver aqui, me escreva.",
    labels: {
      browser: "No navegador",
      desktop: "App para desktop",
      important: "Importante:",
      note: "Bom saber:",
      topics: "Temas",
    },
    title: "Perguntas e respostas",
  },
  guides: {
    description:
      "Guias de genealogia: programas e sites de árvore genealógica comparados, como abrir um arquivo GEDCOM e como exportar uma árvore do Ancestry ou do MyHeritage.",
    elsewhere: {
      faq: {
        link: "perguntas e respostas",
        text: "Onde o Urahn guarda sua árvore genealógica e como você a tira de lá de novo está nas",
      },
      glossary: {
        link: "glossário",
        text: "Palavras como probando, implexo e padrinho estão explicadas no",
      },
    },
    intro:
      "Comparativos e guias passo a passo para quem está começando uma árvore genealógica ou levando uma para outro programa. Os passos usam as palavras que você vê na tela.",
    items: {
      ahnenblattMac: {
        description:
          "O Ahnenblatt roda só no Windows. Como levar sua árvore genealógica para um Mac como arquivo GEDCOM, com fontes e imagens, em cinco passos.",
        hero: {
          alt: "A ascendência de Sabine Wolf no Urahn, dela até os trisavós. Cada caixa tem um número: Sabine 1, o pai Dieter Wolf 2, a mãe Renate Brandt 3, os pais de Renate 6 e 7.",
          caption:
            "A ascendência no Urahn, aqui com a família de exemplo. Depois da importação, você vê sua própria árvore do mesmo jeito.",
          shot: "pedigree",
        },
        lead: "Não. Segundo o manual, não existe Ahnenblatt para Mac, porque o programa roda só no Windows. Você salva sua árvore no Ahnenblatt como arquivo GEDCOM e a abre no Mac em outro programa, por exemplo no Urahn.",
        sections: [
          {
            paragraphs: [
              "O manual diz que o Ahnenblatt salva todos os dados em um arquivo GEDCOM. Ao fazer isso, ele reescreve as datas na notação do GEDCOM, o que pode transformar “ca. 1900” em “um 1900” (por volta de 1900).",
              "O que só o Ahnenblatt conhece, como a pessoa inicial no navegador de pessoas, não vai para o arquivo.",
            ],
            title: "O que o arquivo GEDCOM traz",
          },
          {
            paragraphs: [
              "O Urahn lê GEDCOM 5.5.1 e 7.0 nos conjuntos de caracteres UTF-8, ANSI e ANSEL. Ele também conhece os acréscimos que programas alemães gravam segundo o adendo GEDCOM-L, como nomes de chamada, padrinhos e lugares com um código GOV.",
              "O que o Urahn não conhece ele guarda sem alterar e grava de volta no arquivo na próxima exportação.",
            ],
            title: "O que o Urahn lê do arquivo",
          },
          {
            paragraphs: [
              "“Speichern unter …” (Salvar como) cria um arquivo novo. Seu arquivo do Ahnenblatt (.ahn) fica como estava, e você pode continuar usando o Ahnenblatt no computador com Windows.",
              "O Urahn também roda no Windows, então você pode experimentá-lo ao lado do Ahnenblatt antes de mudar.",
            ],
            title: "Posso continuar usando o Ahnenblatt?",
          },
          {
            paragraphs: [
              "Os nomes são os alemães do manual do Ahnenblatt 4. Se algo tiver outro nome para você, procure em “Datei” (Arquivo) a opção de salvar em outro formato.",
              "O Urahn não tem nenhuma ligação com o Ahnenblatt.",
            ],
            title: "Bom saber",
          },
        ],
        steps: [
          {
            path: ["Datei", "Speichern unter …", "GEDCOM-Datei (*.ged)"],
            text: "Abra seu arquivo de família no Ahnenblatt e clique em “Datei” (Arquivo) e depois em “Speichern unter …” (Salvar como). Escolha “GEDCOM-Datei (*.ged)” como tipo de arquivo e salve.",
            title: "Salvar como arquivo GEDCOM",
          },
          {
            text: "Ao salvar, o Ahnenblatt pode criar uma pasta de mídias nova e copiar para ela todas as imagens e arquivos. Se você adicionou imagens às pessoas, aceite. O arquivo GEDCOM em si só faz referência às imagens.",
            title: "Levar as imagens junto",
          },
          {
            text: "Copie o arquivo .ged e a pasta de mídias para o Mac, por exemplo em um pendrive.",
            title: "Copiar para o Mac",
          },
          {
            text: "Abra app.urahn.app no navegador ou inicie o app para desktop no Mac. Clique em “Trazer sua árvore” na tela de boas-vindas e escolha o arquivo .ged. O relatório que aparece em seguida lista o que o Urahn leu.",
            title: "Abrir no Urahn",
          },
          {
            text: "Imagens cujo arquivo ainda falta aparecem marcadas com “Arquivo ausente” em Mídias no Urahn. Arraste os arquivos da pasta de mídias para lá. O Urahn os reconhece pelo nome do arquivo.",
            title: "Associar as imagens",
          },
        ],
        stepsTitle: "Em cinco passos",
        title: "Existe Ahnenblatt para Mac?",
      },
      ancestry: {
        description:
          "Como exportar sua árvore genealógica do Ancestry como arquivo GEDCOM: cinco passos pelas Tree Settings, com o caminho de cliques. O que fica fora do arquivo.",
        hero: {
          alt: "As fontes no Urahn, ordenadas por acervo: três registros paroquiais de Lindenthal, um registro de nascimentos de Dresden, uma Bíblia da família e listas de passageiros de Hamburgo.",
          caption:
            "As citações de fontes do arquivo ganham uma lista própria no Urahn, ordenada por acervo. Estas são as fontes da família de exemplo.",
          shot: "sources",
        },
        lead: "O Ancestry permite baixar sua árvore genealógica como arquivo GEDCOM. Para exportar a árvore do Ancestry, vá às Tree Settings; fotos e documentos não vão no arquivo.",
        sections: [
          {
            paragraphs: [
              "O arquivo GEDCOM traz pessoas, famílias, eventos, lugares e citações de fontes. Segundo o Ancestry, fotos, documentos e outras mídias não estão incluídos.",
              "Baixe as imagens que importam para você uma por uma, na página de cada pessoa.",
            ],
            title: "O que está no arquivo e o que falta",
          },
          {
            paragraphs: [
              "Só o dono de uma árvore pode exportá-la. Quem a vê como convidado, colaborador ou editor não encontra a exportação.",
              "Você não precisa de uma assinatura paga para isso, então pode baixar o arquivo mesmo depois de cancelar, enquanto sua conta existir.",
            ],
            title: "Quem pode exportar",
          },
          {
            paragraphs: [
              "Os nomes são os de dezembro de 2026, na versão em inglês do site. Se algo tiver outro nome para você, procure a exportação nas configurações da sua árvore.",
              "O Urahn não tem nenhuma ligação com o Ancestry.",
            ],
            title: "Bom saber",
          },
        ],
        steps: [
          {
            path: ["Trees", "Sua árvore"],
            text: "Entre no Ancestry, clique na aba “Trees” e selecione a árvore que você quer exportar.",
            title: "Abrir a árvore",
          },
          {
            path: ["More", "Tree Settings"],
            text: "Na barra de ferramentas à esquerda, clique em “More” (os três pontos) e selecione “Tree Settings”.",
            title: "Ir às Tree Settings",
          },
          {
            path: ["Export tree", "Export"],
            text: "Em “Manage your tree”, clique em “Export tree” e depois em “Export”.",
            title: "Iniciar a exportação",
          },
          {
            text: "O Ancestry monta o arquivo. Para uma árvore grande, isso leva alguns minutos. Se nada tiver acontecido depois de dez, recarregue a página e clique de novo.",
            title: "Esperar pelo arquivo",
          },
          {
            path: ["Download Your GEDCOM File"],
            text: "Clique em “Download Your GEDCOM File”. O arquivo vem como pacote ZIP; descompacte-o e você terá um arquivo terminado em .ged.",
            title: "Baixar o arquivo",
          },
        ],
        stepsTitle: "Em cinco passos",
        title: "Como exporto minha árvore genealógica do Ancestry?",
      },
      macFamilyTreeWindows: {
        description:
          "O MacFamilyTree roda só em aparelhos Apple. Como levar sua árvore genealógica para um computador com Windows como arquivo GEDCOM, com fontes e imagens, em cinco passos.",
        hero: {
          alt: "Leque com cinco gerações de antepassados em volta de uma pessoa.",
          caption:
            "O leque no Urahn, aqui com a família de exemplo. Leque, árvore e ascendência funcionam no Mac, no Windows e no navegador.",
          shot: "fan",
        },
        lead: "Não. O MacFamilyTree para Windows não existe; há só a versão para Mac, com o MobileFamilyTree para iPhone e iPad. Para mudar para o Windows, você exporta sua árvore como arquivo GEDCOM e a abre lá em outro programa, por exemplo no Urahn.",
        sections: [
          {
            paragraphs: [
              "O arquivo GEDCOM traz pessoas, famílias, eventos, lugares, fontes e notas. Ele não traz imagens, só referências a elas. Se você levar as imagens junto, o MacFamilyTree as coloca em uma pasta própria durante a exportação.",
              "O GEDCOM não tem lugar para gráficos e livros salvos. Eles ficam no MacFamilyTree.",
            ],
            title: "O que vai junto",
          },
          {
            paragraphs: [
              "O Urahn lê GEDCOM 5.5.1 e 7.0 nos conjuntos de caracteres UTF-8, ANSI e ANSEL. O que o Urahn não conhece ele guarda sem alterar e grava de volta no arquivo na próxima exportação.",
              "No Windows, o Urahn roda como app para desktop para Windows 10 e 11 ou no navegador.",
            ],
            title: "O que o Urahn lê do arquivo",
          },
          {
            paragraphs: [
              "O Urahn roda no Mac, no Windows e no navegador. Você leva um projeto de um computador para outro como arquivo de projeto (.urahn), por exemplo do Mac dos seus pais para o seu notebook com Windows.",
            ],
            title: "Mac e Windows na mesma família",
          },
          {
            paragraphs: [
              "Os passos descrevem o MacFamilyTree 11 em inglês. Se algo tiver outro nome para você, procure a exportação no menu “File” (Arquivo).",
              "O Urahn não tem nenhuma ligação com a Synium Software, fabricante do MacFamilyTree.",
            ],
            title: "Bom saber",
          },
        ],
        steps: [
          {
            text: "Abra sua árvore no MacFamilyTree e escolha “File”, “Export” e “GEDCOM”.",
            title: "Abrir a exportação",
          },
          {
            text: "Na janela de exportação, escolha todas as pessoas e UTF-8 como formato. Em mídias, você escolhe quais tipos de arquivo vão junto. Para uma mudança, leve todos.",
            title: "Escolher as opções",
          },
          {
            text: "Clique em “Start GEDCOM Export”, escolha uma pasta e salve o arquivo. Copie o arquivo .ged e as imagens para o computador com Windows, por exemplo em um pendrive.",
            title: "Salvar e copiar",
          },
          {
            text: "Abra app.urahn.app no navegador ou inicie o app para desktop no Windows. Clique em “Trazer sua árvore” na tela de boas-vindas e escolha o arquivo .ged. O relatório que aparece em seguida lista o que o Urahn leu.",
            title: "Abrir no Urahn",
          },
          {
            text: "Imagens cujo arquivo ainda falta aparecem marcadas com “Arquivo ausente” em Mídias no Urahn. Arraste os arquivos da pasta de exportação para lá. O Urahn os reconhece pelo nome do arquivo.",
            title: "Associar as imagens",
          },
        ],
        stepsTitle: "Em cinco passos",
        title: "Existe MacFamilyTree para Windows?",
      },
      myHeritage: {
        description:
          "Como exportar sua árvore genealógica do MyHeritage como arquivo GEDCOM: quatro passos por “Manage Trees”, com o caminho de cliques. O que acontece com as fotos.",
        hero: {
          alt: "As mídias no Urahn: desenhos de uma igreja e de cidades e retratos pintados do século XVIII.",
          caption:
            "Fotos que você salvou do seu site de família podem ser adicionadas de novo no Urahn e ligadas às pessoas que aparecem nelas. Estas são as mídias da família de exemplo.",
          shot: "media",
        },
        lead: "O MyHeritage permite exportar sua árvore genealógica como arquivo GEDCOM. Você inicia a exportação em “Manage Trees”, e o link para o arquivo chega por e-mail.",
        sections: [
          {
            paragraphs: [
              "Um arquivo GEDCOM é um arquivo de texto e não traz fotos. Se você quiser, o arquivo do MyHeritage faz referência às fotos no seu site de família.",
              "Salve as imagens em si separadamente enquanto você ainda tem acesso ao seu site de família.",
            ],
            title: "O que acontece com as fotos",
          },
          {
            paragraphs: [
              "Baixe o arquivo antes de excluir sua conta. Quando a conta some, a árvore some junto.",
            ],
            title: "Antes de excluir sua conta",
          },
          {
            paragraphs: [
              "Se você trabalha com o programa Family Tree Builder, do MyHeritage, exporte pelo menu do próprio programa, e não pelo site.",
            ],
            title: "Family Tree Builder",
          },
          {
            paragraphs: [
              "Os nomes são os de dezembro de 2026, na versão em inglês do site. Se algo tiver outro nome para você, procure a exportação onde suas árvores são gerenciadas.",
              "O Urahn não tem nenhuma ligação com o MyHeritage.",
            ],
            title: "Bom saber",
          },
        ],
        steps: [
          {
            text: "Entre no seu site de família no MyHeritage.",
            title: "Entrar",
          },
          {
            path: ["Family tree", "Manage Trees"],
            text: "Passe o mouse sobre “Family tree” e clique em “Manage Trees”.",
            title: "Manage Trees",
          },
          {
            path: ["Export to GEDCOM", "Begin the export"],
            text: "Clique em “Export to GEDCOM” ao lado do nome da árvore. Na página seguinte, escolha se o arquivo deve fazer referência às suas fotos e clique em “Begin the export”.",
            title: "Iniciar a exportação",
          },
          {
            text: "O MyHeritage envia um e-mail com um link para baixar o arquivo terminado em .ged.",
            title: "Baixar o arquivo",
          },
        ],
        stepsTitle: "Em quatro passos",
        title: "Como exporto minha árvore genealógica do MyHeritage?",
      },
      openGedcom: {
        description:
          "Como abrir um arquivo GEDCOM (.ged): com um programa de genealogia, por exemplo o Urahn, direto no navegador, sem conta e sem enviar nada.",
        hero: {
          alt: "As boas-vindas do Urahn. Uma das três formas de começar é “Trazer sua árvore”, para um arquivo GEDCOM do Ancestry, do MyHeritage ou de outro programa.",
          caption:
            "As boas-vindas no app web. A importação começa com “Trazer sua árvore”.",
          shot: "import",
        },
        lead: "Você abre um arquivo GEDCOM (.ged) com um programa de genealogia. No Urahn, isso funciona direto no navegador, sem instalar nada e sem conta, e o arquivo não sai do seu aparelho.",
        sections: [
          {
            paragraphs: [
              "Um arquivo GEDCOM é um arquivo de texto que guarda uma árvore genealógica de um jeito que quase todo programa de genealogia consegue ler. O nome dele termina em .ged.",
              "As versões 5.5.1 e 7.0 são as mais comuns. O Urahn lê as duas.",
            ],
            title: "O que é um arquivo GEDCOM?",
          },
          {
            paragraphs: [
              "Um arquivo GEDCOM não traz imagens, só referências a elas. Um GEDZIP (.gdz) junta o arquivo GEDCOM e as imagens em um único pacote; o Urahn o abre do mesmo jeito.",
            ],
            title: "E as imagens?",
          },
          {
            paragraphs: [
              "Sim, porque é um arquivo de texto. Você vai ver linhas com códigos como INDI para uma pessoa ou BIRT para um nascimento, mas nenhuma árvore genealógica.",
              "Para ler e editar o arquivo, você precisa de um programa de genealogia.",
            ],
            title: "Posso abrir o arquivo em um editor de texto?",
          },
          {
            paragraphs: [
              "O Urahn lê o arquivo no seu aparelho e não o envia para lugar nenhum. Isso vale para o app web e para o app para desktop.",
            ],
            title: "O arquivo continua privado?",
          },
        ],
        steps: [
          {
            text: "Abra app.urahn.app no navegador ou inicie o app para desktop. Você não precisa de conta.",
            title: "Abrir o Urahn",
          },
          {
            text: "Quando o Urahn der as boas-vindas, clique em “Trazer sua árvore” e escolha o arquivo. Em um projeto novo e vazio, a visão geral tem o mesmo em “Já tem uma árvore em outro programa?”. Clique ali em “Escolher arquivo…” ou solte o arquivo em cima. Quando você já tem projetos, clique no nome do seu projeto no canto superior esquerdo e depois em “Abrir um arquivo…”.",
            title: "Escolher o arquivo",
          },
          {
            figure: {
              alt: "O relatório “Importação concluída”: 34 pessoas, 14 famílias, 107 eventos, 11 lugares, 6 fontes, 11 citações, 2 acervos, 3 notas, 0 mídias.",
              caption:
                "O relatório depois de importar um arquivo GEDCOM da família de exemplo Lindner.",
              shot: "import-report",
            },
            text: "O Urahn lê o arquivo e lista o que encontrou: pessoas, famílias, eventos, lugares, fontes. Dados que só outro programa conhece são mantidos sem alteração.",
            title: "Ler o relatório",
          },
          {
            text: "Feche o relatório. Você verá então sua árvore genealógica como árvore, leque ou ascendência. O Urahn não altera o próprio arquivo.",
            title: "Ver a árvore",
          },
        ],
        stepsTitle: "Em quatro passos",
        title: "Como abro um arquivo GEDCOM?",
      },
      startResearch: {
        description:
          "Como pesquisar antepassados alemães: o que anotar primeiro, quais certidões um Standesamt alemão emite e onde estão os registros paroquiais de antes de 1874.",
        hero: {
          alt: "Um assento de batismo de 1758 no registro paroquial de Lindenthal, como fonte no Urahn, com página e número do assento.",
          caption:
            "Cada fonte tem uma página própria no Urahn. Este é um assento de batismo da família de exemplo.",
          shot: "source",
        },
        lead: "Pesquisar antepassados alemães começa pelo que você já sabe. Anote seus pais e avós, junte os documentos da família e depois consulte os cartórios de registro civil, arquivos e portais de registros paroquiais da Alemanha.",
        sections: [
          {
            paragraphs: [
              "O registro civil leva você de volta até a década de 1870, os registros paroquiais muitas vezes até o século XVII. Muitos registros paroquiais só começam depois da Guerra dos Trinta Anos (1618 a 1648), porque os mais antigos se perderam.",
              "Os assentos dos registros paroquiais estão quase sempre na antiga escrita alemã Kurrent, os católicos muitas vezes em latim.",
            ],
            title: "Até quando consigo voltar?",
          },
          {
            paragraphs: [
              "Não. Sites como Ancestry e MyHeritage têm grandes acervos e testes de DNA, mas custam dinheiro, e sua árvore passa a ficar nos servidores deles. Para começar, bastam os papéis da família, os cartórios de registro civil, os arquivos e os portais de registros paroquiais.",
            ],
            title: "Preciso de conta em um site de genealogia?",
          },
        ],
        steps: [
          {
            text: "Anote seu nome, data e local de nascimento, depois o mesmo dos seus pais e avós. Registre de onde vem cada dado. Uma lembrança é uma pista; só um documento é prova.",
            title: "Comece por você",
          },
          {
            text: "Parentes mais velhos sabem nomes, lugares e profissões que nenhum documento traz. Pergunte por locais de nascimento, mudanças, os irmãos e irmãs dos seus avós e fotos. Anote as respostas com a data em que perguntou.",
            title: "Pergunte à família",
          },
          {
            text: "Muitas famílias alemãs guardavam um Familienstammbuch, um livro de família com certidões ou cópias do cartório de registro civil. Da época nazista, muitas vezes há um Ahnenpass com os antepassados, datas e lugares. Os assentos dele foram copiados, por isso confira-os nos registros. Cartas, santinhos de falecimento e fotos com nomes no verso também ajudam.",
            title: "Procure papéis em casa",
          },
          {
            text: "Os cartórios de registro civil (Standesämter) registram nascimentos, casamentos e óbitos na Prússia desde 1.º de outubro de 1874 e em todo o Império Alemão desde 1.º de janeiro de 1876. Você faz o pedido ao cartório do distrito onde o evento aconteceu. Podem pedir a própria pessoa, o cônjuge, os antepassados e os descendentes; qualquer outra pessoa precisa demonstrar um interesse legítimo (§ 62 PStG).",
            title: "Peça certidões ao Standesamt",
          },
          {
            text: "Um cartório de registro civil guarda seus livros só por um prazo fixo: nascimentos 110 anos, casamentos 80 anos e óbitos 30 anos (§ 5 PStG). Depois disso, ele os oferece ao arquivo público responsável, em geral o arquivo municipal ou distrital (§ 7 PStG). Para um nascimento de 1910, procure primeiro no arquivo.",
            title: "Encontre os livros antigos nos arquivos",
          },
          {
            figure: {
              alt: "As citações de uma fonte no Urahn: página e número do assento, data, o assento transcrito e os eventos que ele comprova.",
              caption:
                "Um assento transcrito vira uma citação no Urahn, junto com os eventos que ele comprova.",
              shot: "citations",
            },
            text: "Antes dos cartórios de registro civil, os párocos anotavam batismos, casamentos e sepultamentos nos registros paroquiais (Kirchenbücher). Os registros católicos de muitas dioceses da Alemanha e da Áustria podem ser vistos de graça no Matricula. Os protestantes estão em sua maioria no Archion, que exige um passe. 30 dias custam € 19,90 (dezembro de 2026).",
            title: "Leia os registros paroquiais de antes de 1874",
          },
          {
            figure: {
              alt: "Lista de pessoas com datas de vida, pais e parceiros, com filtros como “Sem citações” e “Sem pais” em cima.",
              caption:
                "Os filtros da lista de pessoas mostram quem ainda não tem pais ou citações.",
              shot: "persons",
            },
            text: "Insira cada pessoa com suas datas em um programa de genealogia e anexe a cada fato a fonte de onde ele vem. No Urahn, a lista de pessoas mostra quem ainda não tem pais ou citações.",
            title: "Mantenha tudo em um só lugar",
          },
        ],
        stepsTitle: "Os primeiros passos",
        title: "Como começar a pesquisar seus antepassados alemães",
      },
    },
    next: {
      figure: {
        alt: "As boas-vindas do Urahn. Uma das três formas de começar é “Trazer sua árvore”, para um arquivo GEDCOM do Ancestry, do MyHeritage ou de outro programa.",
        caption: "No Urahn, “Trazer sua árvore” lê o arquivo.",
        shot: "import",
      },
      link: "Como abro um arquivo GEDCOM?",
      text: "Com o arquivo, você pode abrir sua árvore genealógica em qualquer programa de genealogia, por exemplo no Urahn, direto no navegador.",
      title: "E depois?",
    },
    path: "Caminho de cliques",
    shortWay: "Todos os cliques de uma vez",
    title: "Guias",
  },
  hero: {
    browser: "Ou experimente agora mesmo no navegador.",
    lead: "No Urahn você guarda o que sabe sobre a sua família. Você simplesmente começa, sem precisar de manual. E a sua árvore fica com você: sem conta, sem nuvem.",
    note: "O Urahn está em beta e roda no macOS e no Windows.",
    shotAlt:
      "O Urahn mostrando a árvore genealógica da família de exemplo: quatro gerações como árvore, ao lado a pessoa selecionada com pais e imagens.",
    title: "Genealogia que se explica sozinha.",
  },
  imprint: {
    description: "Aviso legal do Urahn: responsável, endereço e contato.",
    contact: "Contato",
    credits: {
      paragraphs: [
        "As capturas de tela mostram uma família de exemplo inventada. Os retratos históricos nelas são obras em domínio público ou liberadas sob CC0, do Rijksmuseum Amsterdam, do Metropolitan Museum of Art e da State Library of New South Wales. Eles não mostram as pessoas inventadas a que estão atribuídos. Todas as outras imagens da família de exemplo são ilustrações.",
        "As fontes tipográficas Inter e Bricolage Grotesque estão licenciadas sob a SIL Open Font License 1.1. A Kurrent do glossário é composta em Wiegel Kurrent, de Peter Wiegel (peter-wiegel.de), gratuita também para uso comercial.",
      ],
      title: "Créditos das imagens",
    },
    liability: {
      paragraphs: [
        "O conteúdo destas páginas foi escrito com cuidado. Não posso garantir que esteja correto, completo e atualizado.",
        "Este site tem links para páginas de outros provedores. Só os responsáveis por elas respondem pelo conteúdo de lá. Quando os links foram colocados, nenhuma violação da lei era aparente.",
      ],
      title: "Responsabilidade por conteúdo e links",
    },
    provider: "Informações conforme o § 5 DDG (lei alemã de serviços digitais)",
    responsible:
      "Responsável pelo conteúdo conforme o § 18 (2) MStV (tratado interestadual alemão sobre mídia)",
    title: "Aviso legal",
    vatId:
      "Número de identificação para o IVA conforme o § 27 a da lei alemã do IVA",
  },
  meta: {
    description:
      "O Urahn é um programa de árvore genealógica para macOS, Windows e navegador em que você simplesmente começa. A sua árvore fica com você: sem conta, sem nuvem. Lê GEDCOM do Ancestry, do MyHeritage e de outros programas.",
    imageAlt:
      "O ícone do Urahn, anéis de papel, ao lado da frase “Genealogia que se explica sozinha.”",
    locale: "pt_BR",
    title: "Programa de genealogia sem nuvem",
  },
  notFound: {
    home: "Para a página inicial",
    text: "Não há nada neste endereço. Talvez a página tenha mudado de lugar.",
    title: "Página não encontrada",
  },
  footer: { legal: "Legal", product: "Urahn", read: "Saiba mais" },
  more: {
    faq: {
      link: "Todas as perguntas",
      text: "Onde sua árvore genealógica fica guardada, como ela entra no Urahn e o que significa o beta.",
      title: "Perguntas e respostas",
    },
    glossary: {
      link: "Abrir o glossário",
      text: "{count} termos de genealogia de A a Z, cada um explicado em duas ou três frases.",
      title: "Glossário",
    },
    guides: {
      link: "Todos os guias",
      text: "Tutoriais e comparativos para começar sua pesquisa e para mudar de outro programa.",
      title: "Guias",
    },
    news: {
      link: "Todas as versões",
      text: "O que as últimas versões trouxeram, da mais nova para a mais antiga.",
      title: "Novidades no Urahn",
    },
    title: "Para ler mais",
  },
  nav: {
    crumbs: "Trilha de navegação",
    download: "Download",
    faq: "Perguntas",
    features: "Recursos",
    glossary: "Glossário",
    guides: "Guias",
    home: "Urahn, para a página inicial",
    homeCrumb: "Início",
    main: "Navegação principal",
    menu: "Menu",
    menuClose: "Fechar menu",
    news: "Novidades",
    openApp: "Abrir no navegador",
    language: "Idioma",
    skip: "Pular para o conteúdo",
  },
  news: {
    all: {
      one: "A mudança da versão {version}",
      other: "Todas as {count} mudanças da versão {version}",
    },
    description:
      "O que mudou no Urahn: recursos novos e correções no app web e no app para desktop, da versão mais nova para a mais antiga.",
    detailDescription:
      "{headline}: versão {version} do Urahn, de {date}, com cada recurso novo e cada correção.",
    detailTitle: "Urahn {version}: {headline}",
    detailUpcomingDescription:
      "{headline}: o que a versão {version} do Urahn traz e o app web já tem, com cada mudança.",
    feed: {
      link: "Assinar o feed RSS",
      title: "Novidades no Urahn",
    },
    neighbours: {
      label: "Mais versões",
      newer: "Versão mais nova",
      older: "Versão mais antiga",
    },
    others: "Mais",
    showAll: "As {count} mudanças desde a versão {version}",
    since: "Desde a versão {version}",
    upcoming: "Vem com a versão {version}",
    download: {
      link: "Ir para o download",
      text: "Você pode baixar o app para desktop mais recente para macOS e Windows na página inicial.",
    },
    intro:
      "O app web recebe cada mudança assim que ela fica pronta. O app para desktop a recebe com a próxima versão e pergunta ao iniciar se deve atualizar. Se você o instalou pela Microsoft Store, o Windows o atualiza pela Store.",
    kinds: {
      feat: "Novo",
      fix: "Corrigido",
      perf: "Mais rápido",
      revert: "Desfeito",
    },
    lead: "O que mudou no Urahn, da versão mais nova para a mais antiga.",
    more: "Também novo",
    title: "Novidades no Urahn",
    unreleased: {
      text: "Isto veio depois da versão {version}. Você já pode usar no app web; o app para desktop recebe com a próxima versão.",
      title: "Já no app web",
    },
    version: "Versão {version}",
  },
  ownership: {
    items: [
      {
        text: "Você baixa o Urahn e começa. Ninguém pede seu endereço de e-mail.",
        title: "Sem conta",
      },
      {
        text: "Você faz o backup da sua árvore como arquivo e repassa para quem quiser: como arquivo de projeto (.urahn) com todas as imagens ou como GEDCOM.",
        title: "Arquivos que pertencem a você",
      },
      {
        text: "O Urahn funciona sem internet. Ele só se conecta para o mapa, quando você busca os dados de um lugar, quando você clica em um link de “Procurar em outros sites” e para um relatório de erro anônimo se algo der errado. Mapa e relatórios de erro podem ser desligados.",
        title: "Funciona off-line",
      },
      {
        text: "Dados de pessoas não são enviados a nenhum modelo de IA nem a nenhum outro serviço.",
        title: "Sem IA, sem criação de perfis",
      },
    ],
    lead: "Uma árvore genealógica traz os dados da sua família, inclusive os dos vivos. Por isso ela fica com você: sem conta, sem nuvem.",
    title: "A sua árvore fica com você",
  },
  press: {
    contact: {
      subject: "Pedido de imprensa sobre o Urahn",
      text: "Para perguntas, uma conversa ou uma demonstração, fale comigo por e-mail. Costumo responder em até dois dias úteis.",
      title: "Contato",
    },
    description:
      "O Urahn para imprensa, blogs e associações: resumo, fatos, capturas de tela e contato.",
    facts: {
      items: [
        { text: "Programa de pesquisa genealógica", title: "O quê" },
        {
          text: "macOS, Windows e no navegador, também no celular",
          title: "Onde roda",
        },
        {
          text: "Alemão, inglês, espanhol, francês, português",
          title: "Idiomas",
        },
        {
          text: "GEDCOM 5.5.1 e 7.0, GEDZIP, arquivo de projeto próprio (.urahn)",
          title: "Formatos",
        },
        {
          text: "No seu próprio aparelho. Sem conta, sem nuvem, sem envio de dados pessoais.",
          title: "Onde ficam os dados",
        },
        {
          text: "Beta público desde dezembro de 2026, grátis",
          title: "Situação",
        },
        { text: "Manuel Dugué, Dresden, Alemanha", title: "Desenvolvedor" },
      ],
      title: "Fatos",
    },
    images: {
      items: [
        {
          file: "/shots/tree-en-light.webp",
          label: "Árvore genealógica, claro",
        },
        {
          file: "/shots/tree-en-dark.webp",
          label: "Árvore genealógica, escuro",
        },
        { file: "/shots/fan-en-light.webp", label: "Leque, claro" },
        { file: "/shots/fan-en-dark.webp", label: "Leque, escuro" },
        {
          file: "/shots/person-en-light.webp",
          label: "Perfil de uma pessoa, claro",
        },
        {
          file: "/shots/person-en-dark.webp",
          label: "Perfil de uma pessoa, escuro",
        },
        {
          file: "/shots/persons-en-light.webp",
          label: "Lista de pessoas, claro",
        },
        {
          file: "/shots/persons-en-dark.webp",
          label: "Lista de pessoas, escuro",
        },
        { file: "/og-en.png", label: "Imagem para links compartilhados" },
        { file: "/logo.svg", label: "Marca (SVG)" },
        { file: "/app-icon.png", label: "Ícone do app (PNG)" },
      ],
      text: "As imagens mostram uma família de exemplo inventada e podem ser usadas em reportagens sobre o Urahn. As capturas de tela mostram a interface em inglês.",
      title: "Imagens",
    },
    intro:
      "Tudo o que você precisa para escrever sobre o Urahn. Você pode experimentar o Urahn no navegador sem cadastro, com uma família de exemplo de onze gerações.",
    summary: {
      paragraphs: [
        "O Urahn é um programa de pesquisa genealógica que guarda a árvore genealógica no seu próprio aparelho: sem conta e sem nuvem.",
        "Pessoas, famílias, lugares, fontes e imagens ficam em um único projeto, guardado como pasta no disco ou no armazenamento do navegador. O Urahn mostra a árvore como gráfico, leque e ascendência, aceita as datas do jeito que as fontes as trazem, verifica contradições e diz qual é o parentesco entre duas pessoas. Com GEDCOM 5.5.1 e 7.0, uma árvore vem de outros programas e sai de novo a qualquer momento.",
      ],
      title: "O Urahn em poucas palavras",
    },
    title: "Imprensa",
  },
  privacy: {
    description:
      "Privacidade no Urahn: sem cookies, sem contas, sem publicidade. Sua árvore genealógica nunca sai do seu aparelho.",
    controller: "Controlador",
    intro:
      "Sua árvore genealógica não sai do seu aparelho. Site e app não usam cookies e não têm contas. Só visualizações de página anônimas são contadas. Se algo der errado no app, ele envia um relatório de erro que não traz nada da sua árvore genealógica.",
    sections: [
      {
        paragraphs: [
          "Este site é hospedado pela Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, EUA. Quando você abre uma página, a Vercel processa os dados de conexão necessários para isso: seu endereço IP, data e hora, o endereço solicitado e o que seu navegador informa sobre si mesmo.",
          "Isso é necessário para entregar a página e protegê-la contra ataques (art. 6 (1) (f) do RGPD). A Vercel atua como operadora. Para a transferência aos EUA, a Vercel é certificada pelo EU-U.S. Data Privacy Framework.",
          "Fontes tipográficas e imagens são servidas pelo próprio site. O único conteúdo de terceiros são os vídeos do YouTube na página inicial e em alguns guias, e cada um só carrega quando você clica nele (veja “Vídeos”).",
        ],
        title: "Visita ao site",
      },
      {
        paragraphs: [
          "Para saber quantas pessoas visitam este site e o app web, uso o Vercel Web Analytics. O serviço não usa cookies e não guarda nada no seu aparelho. Ele registra a página solicitada, a página de onde você veio, o país e o tipo de aparelho, navegador e sistema operacional.",
          "Para contar as visitas, a Vercel calcula um código curto a partir do endereço IP e da identificação do navegador e o descarta depois de 24 horas. O endereço IP em si não é guardado, e o serviço não reconhece você ao longo de vários dias nem em vários sites. A base é meu interesse legítimo em conhecer o alcance do site sem seguir seus visitantes (art. 6 (1) (f) do RGPD).",
          "No app web, só se conta o fato de ele ter sido aberto, não o que você vê nele. O app para desktop não conta nada.",
        ],
        title: "Contagem de visitas",
      },
      {
        paragraphs: [
          "Os instaladores ficam hospedados no GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, EUA). Quando você clica em um download, seu navegador busca o arquivo lá e o GitHub fica sabendo do seu endereço IP. Vale a declaração de privacidade do GitHub.",
        ],
        title: "Downloads",
      },
      {
        paragraphs: [
          "A página inicial e alguns guias mostram vídeos hospedados no YouTube (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlanda). Até você iniciar um deles, a página mostra só uma imagem de prévia servida por ela mesma e não faz nenhuma conexão com o YouTube.",
          "Só quando você clica em “Reproduzir vídeo” seu navegador carrega o player de youtube-nocookie.com, o modo de privacidade aprimorada do YouTube. O Google fica então sabendo do seu endereço IP e de dados do seu navegador. O YouTube também pode guardar dados no seu aparelho, e o Google pode transferir os dados para os EUA. Ao clicar, você consente com isso (art. 6(1)(a) do RGPD, § 25(1) TDDDG). Vale a política de privacidade do Google.",
          "O app mostra os mesmos vídeos na primeira inicialização e em um projeto novo, lá também só como imagem de prévia até você clicar em um. No app para desktop, o player carrega pela página urahn.app/play, que não carrega mais nada e não conta nada. Nada da sua árvore genealógica vai para o YouTube.",
        ],
        title: "Vídeos",
      },
      {
        paragraphs: [
          "O app para desktop guarda seus projetos só no seu aparelho. Ele não transmite nada sobre as pessoas da sua árvore genealógica, nem para mim nem para ninguém.",
          "O app web em app.urahn.app é entregue pela Vercel, como este site. Seus projetos ficam no armazenamento do navegador, no seu aparelho, e não são enviados.",
          "Quando o Urahn mostra um mapa, ele carrega os blocos do mapa do OpenFreeMap (tiles.openfreemap.org). O serviço fica sabendo do seu endereço IP e do trecho do mapa mostrado, mas nada sobre sua árvore genealógica. Você pode desligar os mapas nas configurações do Urahn.",
          "Quando você clica em “Buscar dados do lugar” em um lugar, o Urahn envia o nome dele, com os lugares em que ele fica, ao Nominatim, o serviço de busca do OpenStreetMap (nominatim.openstreetmap.org). O serviço fica sabendo do seu endereço IP e do nome que você buscou. Antes disso, o Urahn pergunta ao urahn.app se esse ainda é o serviço certo, sem enviar nenhum nome de lugar. Se o serviço mudou, o Urahn informa qual é o novo antes de enviar algo a ele. Isso só acontece com o seu clique, nunca sozinho.",
          "No perfil de uma pessoa e na página de um lugar, “Procurar em outros sites” tem links para outros sites: a busca do genealogy.net, GEDBAS, FamilySearch, GOV e Matricula. Um link desses leva o sobrenome, o prenome, o ano de nascimento ou o local de nascimento, para que a busca de lá já venha preenchida. Ele só abre no seu navegador quando você clica, e o site fica sabendo do que está no endereço, como se você mesmo tivesse digitado. Aponte para o pequeno globo ao lado de um link para ver o que ele leva. Pessoas marcadas como privadas não ganham esses links.",
          "Depois de iniciar, o app para desktop pergunta ao GitHub (github.com) se há uma versão nova e a baixa de lá se você concordar. O GitHub fica sabendo do seu endereço IP, mas nada sobre sua árvore genealógica.",
        ],
        title: "O app",
      },
      {
        paragraphs: [
          "Se algo der errado no Urahn que indique uma falha no programa, o app envia um relatório de erro à Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, EUA). Os relatórios ficam guardados na UE, em Frankfurt am Main. É assim que fico sabendo das falhas e posso corrigi-las (art. 6 (1) (f) do RGPD). A Sentry atua como operadora.",
          "Um relatório traz o tipo de erro, como o Urahn o percebeu, o ponto no código do programa, a versão do Urahn, o idioma da interface e o navegador e o sistema operacional. Ele não traz nomes, datas, lugares, notas nem imagens da sua árvore genealógica, nenhum nome de arquivo e nem o endereço da página que estava aberta. O Urahn também deixa de fora o texto da mensagem de erro, porque ele poderia citar conteúdo. Só algumas frases fixas do navegador, como “Load failed”, são mantidas, tiradas de uma lista do próprio Urahn, e não da mensagem.",
          "Quando um relatório é enviado, a Sentry fica sabendo do seu endereço IP, mas não o guarda. Nenhum identificador liga vários relatórios entre si ou a você. Sua sessão não é gravada.",
          "Você pode desligar os relatórios de erro nas configurações do Urahn, em “Relatórios de erro”. O Urahn então não faz nenhuma conexão para eles.",
        ],
        title: "Relatórios de erro",
      },
      {
        paragraphs: [
          "Se você me enviar um e-mail, uso seus dados para responder (art. 6 (1) (f) do RGPD) e os apago quando o assunto estiver resolvido.",
        ],
        title: "Contato por e-mail",
      },
      {
        paragraphs: [
          "Você tem direito de acesso aos dados tratados sobre você, de corrigi-los, apagá-los ou restringir seu tratamento, à portabilidade dos dados e de se opor ao tratamento. Escreva para mim no endereço acima.",
          "Você também pode apresentar uma reclamação a uma autoridade de proteção de dados, por exemplo a do lugar onde você mora.",
        ],
        title: "Seus direitos",
      },
    ],
    title: "Privacidade",
    updated: "Última atualização: dezembro de 2026",
  },
  showcases: [
    {
      alt: "Leque com cinco gerações de antepassados em volta de uma pessoa.",
      shot: "fan",
      text: "Alterne entre árvore, leque e ascendência. Um clique coloca outra pessoa no centro, e no modo de edição você adiciona pais, parceiros e filhos direto na árvore.",
      title: "Uma árvore genealógica, três vistas",
    },
    {
      alt: "Perfil de uma pessoa com retrato, imagens, linha do tempo, pais e lugares.",
      shot: "person",
      text: "Nascimento, casamento, profissão, uma mudança: os eventos formam uma linha do tempo. Ao lado estão a família, as imagens e os lugares, e para cada dado a fonte de onde ele vem.",
      title: "Cada pessoa com sua história",
    },
    {
      alt: "Lista de pessoas com datas de vida, pais e parceiros, com filtros como “Sem citações” e “Sem pais” em cima.",
      shot: "persons",
      text: "Quem ainda não tem pais, de quem falta a data de nascimento, o que não está apoiado em uma fonte? As listas mostram onde continuar, e a busca também encontra o que está escrito em notas e eventos.",
      title: "Veja o que ainda falta",
    },
  ],
  videos: {
    items: {
      addRelatives: {
        alt: "Capa do vídeo, em inglês: “Add relatives, right in the tree” ao lado de uma árvore genealógica com Sabine Wolf.",
        caption:
          "Coloque a árvore em modo de edição e clique no lugar vazio onde entra um pai ou mãe, um parceiro ou um filho.",
        title: "Adicionar parentes",
      },
      backup: {
        alt: "Capa do vídeo: “Backup da sua árvore” ao lado do arquivo “wolf-family.urahn”.",
        caption:
          "Salve o projeto inteiro como um único arquivo e exporte um arquivo GEDCOM com as fotos para outros programas.",
        title: "Fazer backup da sua árvore",
      },
      kinship: {
        alt: "Capa do vídeo: “Qual é o nosso parentesco?” ao lado do caminho de Richard Wolf a Otto Wolf, com a palavra “Tio-avô”.",
        caption:
          "Escolha duas pessoas. O Urahn diz qual é o parentesco e mostra o caminho de uma até a outra.",
        title: "Qual é o nosso parentesco?",
      },
      openGedcom: {
        alt: "Capa do vídeo: “Abrir um arquivo GEDCOM” ao lado do começo de um arquivo GEDCOM.",
        caption:
          "Como abrir no Urahn um arquivo GEDCOM do Ancestry, do MyHeritage ou de outro programa, sem conta e direto no navegador.",
        title: "Abrir um arquivo GEDCOM",
      },
      views: {
        alt: "Capa do vídeo: “Três jeitos de ver sua família” ao lado de um leque.",
        caption: "A mesma família como árvore, leque e ascendência.",
        title: "Árvore, leque ou ascendência",
      },
    },
    lead: "Em menos de um minuto: abrir no Urahn um arquivo GEDCOM do Ancestry, do MyHeritage ou de outro programa, sem conta e direto no navegador.",
    more: "Mais vídeos curtos",
    note: "Com legendas. Nada carrega do YouTube até você clicar em “Reproduzir vídeo”.",
    play: "Reproduzir vídeo",
    title: "Traga sua árvore genealógica",
  },
};
