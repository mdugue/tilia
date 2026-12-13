import type { TermPage, TermPageId } from "./types";

/**
 * The terms with a page of their own, in Brazilian Portuguese, for people
 * researching German ancestors. Same facts and the same shape as
 * `term-pages-de.ts`.
 */
export const termPagesPt: Readonly<Record<TermPageId, TermPage>> = {
  ahnenpass: {
    description:
      "O que é um Ahnenpass, quem precisava de um na Alemanha nazista e como usar hoje os assentos do Ahnenpass da sua família na pesquisa genealógica.",
    lead: "Um Ahnenpass é um caderno da época nazista. As pessoas o usavam para comprovar a “ascendência ariana”, e quem não conseguia era excluído e perseguido; muitos foram assassinados. Se você encontra um na sua família hoje, tem nas mãos mais do que uma lista de antepassados. Para a pesquisa, ele continua sendo um bom começo, porque cartórios e paróquias certificaram seus assentos e ele diz onde estão os registros.",
    sections: [
      {
        paragraphs: [
          "Pela lei do funcionalismo público de 7 de abril de 1933, os funcionários públicos precisavam comprovar a “ascendência ariana”. Médicos, advogados e muitas outras profissões vieram logo depois, e após as Leis de Nuremberg de 1935 quase todos no Reich alemão.",
          "A prova em geral ia até os avós, para membros do partido nazista até 1800. Ela podia ser feita com as certidões individuais, com uma árvore de costados certificada ou com um Ahnenpass, que várias editoras imprimiam como caderno-formulário.",
          "Quem não conseguia comprovar a ascendência “ariana” perdia o emprego e era excluído e perseguido; muitos foram assassinados. Cada Ahnenpass lembra também essas pessoas.",
        ],
        title: "Para que servia um Ahnenpass?",
      },
      {
        paragraphs: [
          "Um Ahnenpass dá o nascimento ou batismo, o casamento e a morte de cada antepassado com o lugar, muitas vezes com a paróquia ou o cartório e o número do assento. Assim você sabe onde pedir a certidão e em qual registro paroquial procurar.",
          "Os assentos foram copiados à mão, e a cópia gerava erros. Confira cada assento no registro original antes de passá-lo para a sua árvore, e cite o Ahnenpass como fonte.",
          "Se um registro paroquial se perdeu desde então, o assento certificado no Ahnenpass continua sendo prova do que ele dizia.",
        ],
        title: "Como usar um Ahnenpass na genealogia?",
      },
      {
        paragraphs: [
          "Um Ahnenpass na própria família levanta perguntas, e é certo fazê-las. De início, ele mostra só que alguém teve de apresentar a prova, como milhões de outras pessoas. Ele diz pouco sobre o que uma pessoa pensava. O que ela fez naqueles anos está em outras fontes, como cartas, fichas funcionais, o fichário de membros do partido nazista no Arquivo Federal alemão ou os processos de desnazificação nos arquivos estaduais.",
          "Às vezes a pesquisa leva a antepassados que não conseguiram apresentar a prova. Os rastros deles estão nos Arolsen Archives, no livro memorial do Arquivo Federal e no banco de nomes do Yad Vashem, os três pesquisáveis on-line de graça. Uma árvore genealógica é um bom lugar para lembrar deles.",
        ],
        title: "E se o Ahnenpass levantar perguntas?",
      },
      {
        paragraphs: [
          "Digitalize cada página, inclusive as carimbadas e os versos em branco com anotações. O papel dos anos 1930 muitas vezes está quebradiço; um envelope de papel sem ácido o protege melhor do que um saco plástico.",
        ],
        title: "Como guardar um Ahnenpass?",
      },
    ],
    title: "Ahnenpass",
  },
  dnaTest: {
    description:
      "Qual teste de DNA serve para a genealogia: DNA autossômico, Y-DNA e mtDNA explicados, quantos centimorgans os parentes compartilham e o que pensar antes de fazer o teste.",
    lead: "Para a genealogia, um teste de DNA autossômico costuma ser o certo, porque encontra parentes dos dois lados até cerca de cinco gerações. Y-DNA e mtDNA seguem só a linha paterna ou materna direta, mas vão muito mais longe.",
    sections: [
      {
        paragraphs: [
          "Só os homens têm Y-DNA. Uma mulher que quer testar sua linha paterna pede ao pai, a um irmão ou a um primo da mesma linha que faça o teste.",
        ],
        table: {
          caption: "Os três tipos de teste de DNA",
          head: ["Teste", "Herdado", "Alcança cerca de", "Ajuda com"],
          rows: [
            [
              "DNA autossômico",
              "dos dois pais, misturado de novo a cada vez",
              "cinco a seis gerações",
              "encontrar primos, confirmar pais e avós",
            ],
            [
              "Y-DNA",
              "de pai para filho",
              "muitos séculos",
              "a linha masculina direta, famílias com o mesmo sobrenome",
            ],
            [
              "mtDNA",
              "da mãe para todos os filhos",
              "muitos séculos",
              "a linha materna direta",
            ],
          ],
        },
        title: "Que tipos de teste de DNA existem?",
      },
      {
        paragraphs: [
          "Um teste mede quanto DNA você compartilha com uma correspondência, em centimorgans (cM). Os números vêm do Shared cM Project, de Blaine Bettinger, em que milhares de pessoas reuniram seus resultados com parentes conhecidos (edição de 2020).",
          "As faixas mostram por que um número sozinho raramente prova um parentesco. 250 cM combina com um primo de segundo grau, e também com um meio-primo-irmão ou com o neto de um primo-irmão. Só a árvore da correspondência mostra qual caminho é o certo.",
        ],
        table: {
          caption: "DNA compartilhado segundo o Shared cM Project",
          head: ["Parentesco", "Média", "Faixa"],
          rows: [
            ["Pai ou mãe e filho", "3.485 cM", "2.376 a 3.720 cM"],
            ["Irmãos de pai e mãe", "2.613 cM", "1.613 a 3.488 cM"],
            ["Primos-irmãos", "866 cM", "396 a 1.397 cM"],
            ["Primos de segundo grau", "229 cM", "41 a 592 cM"],
            ["Primos de terceiro grau", "73 cM", "0 a 234 cM"],
            ["Primos de quarto grau", "35 cM", "0 a 139 cM"],
          ],
        },
        title: "Quanto DNA os parentes compartilham?",
      },
      {
        paragraphs: [
          "As grandes empresas são AncestryDNA, MyHeritage DNA e FamilyTreeDNA. O banco de dados importa mais do que o teste, porque você só encontra parentes que fizeram o teste com a mesma empresa.",
          "A maioria das empresas deixa você baixar seus dados brutos. Algumas aceitam dados brutos de outras, e assim você aparece em vários bancos de dados sem um segundo teste.",
        ],
        title: "Com qual empresa fazer o teste?",
      },
      {
        paragraphs: [
          "Um teste de DNA pode mostrar que alguém não é o pai que todos achavam, ou revelar meios-irmãos que ninguém conhecia. Decida antes se você quer saber.",
          "Seu DNA também diz algo sobre parentes que não foram consultados. Antes do teste, leia o que a empresa faz com os dados e como você os apaga.",
          "O Urahn não guarda DNA. O que um teste diz sobre um parentesco entra como fonte nas pessoas envolvidas.",
        ],
        title: "O que pensar antes do teste?",
      },
    ],
    title: "Testes de DNA para genealogia",
  },
  familienstammbuch: {
    description:
      "O que é um Familienstammbuch alemão (livro de família), o que tem dentro, como conseguir ou substituir um e como ele se diferencia do Familienbuch do cartório.",
    lead: "Um Familienstammbuch é uma pasta em que uma família alemã guarda suas certidões: o casamento, os nascimentos dos filhos, os óbitos. Ele é voluntário e particular; o cartório de registro civil oferece um no casamento.",
    sections: [
      {
        paragraphs: [
          "Ele guarda as certidões da família: a certidão de casamento, as certidões de nascimento dos filhos e, mais tarde, as certidões de óbito. Muitas pastas também têm páginas para batismo, confirmação ou primeira comunhão e uma pequena árvore de costados.",
          "Livros mais antigos, como os dos anos 1930, muitas vezes trazem anotações da paróquia e dados dos pais do casal. Para a pesquisa, eles costumam ser o primeiro achado dentro da sua própria casa, com datas, lugares e os nomes dos cartórios.",
        ],
        title: "O que há em um Familienstammbuch?",
      },
      {
        paragraphs: [
          "A maioria dos casais recebe um do cartório de registro civil ao dar entrada no casamento ou ao se casar. Dependendo da encadernação, custam cerca de 20 a 50 euros, e lojas também os vendem.",
          "Um Familienstammbuch não é obrigatório. As autoridades querem ver as certidões, não a pasta.",
        ],
        title: "Como conseguir um Familienstammbuch?",
      },
      {
        paragraphs: [
          "Compre uma pasta nova e peça as certidões aos cartórios que as emitiram: a certidão de casamento ao cartório onde foi o casamento, uma certidão de nascimento ao cartório do local de nascimento. Em Berlim, uma certidão custa 12 euros, cada uma a mais pedida ao mesmo tempo 6 euros (dezembro de 2026).",
        ],
        title: "E se o Familienstammbuch se perder?",
      },
      {
        paragraphs: [
          "O Familienbuch era um livro de registro mantido pelo cartório para cada casamento até o fim de 2008. Desde 1.º de janeiro de 2009, os cartórios não abrem mais nenhum, e os registros são mantidos em meio eletrônico.",
          "O Familienstammbuch é a pasta que a própria família guarda. Ele existia ao lado do registro e continua existindo.",
        ],
        title: "Qual é a diferença entre Familienstammbuch e Familienbuch?",
      },
    ],
    title: "Familienstammbuch",
  },
  kalender: {
    description:
      "Converter uma data do calendário juliano para o gregoriano: quando os estados alemães trocaram de calendário, quantos dias separam os dois e o que significa “3/13 de fevereiro” em um registro paroquial.",
    lead: "O calendário gregoriano substituiu o juliano nos países católicos em 1582 e nas regiões protestantes da Alemanha em 1700. Para converter uma data dessa época, some de 10 a 13 dias, dependendo do século.",
    sections: [
      {
        paragraphs: [
          "O papa Gregório XIII introduziu o novo calendário em 1582. Em Roma, a quinta-feira, 4 de outubro, foi seguida pela sexta-feira, 15 de outubro. Os territórios católicos do Sacro Império Romano-Germânico o adotaram até 1585.",
          "Os estados protestantes mantiveram o calendário juliano até 1700. Lá, o dia 18 de fevereiro de 1700 foi seguido pelo 1.º de março. A Grã-Bretanha mudou em 1752, a Rússia só em 1918.",
        ],
        title: "Quando a Alemanha trocou de calendário?",
      },
      {
        paragraphs: [
          "A diferença cresce porque o calendário juliano tem um dia bissexto a cada quatro anos, enquanto o gregoriano o pula nos anos de virada de século não divisíveis por 400. Por isso 1700, 1800 e 1900 não foram anos bissextos no calendário gregoriano, mas 2000 foi.",
        ],
        table: {
          caption: "Diferença entre datas julianas e gregorianas",
          head: ["Data juliana", "A data gregoriana fica à frente em"],
          rows: [
            ["5 de outubro de 1582 a 28 de fevereiro de 1700", "10 dias"],
            ["29 de fevereiro de 1700 a 28 de fevereiro de 1800", "11 dias"],
            ["29 de fevereiro de 1800 a 28 de fevereiro de 1900", "12 dias"],
            ["29 de fevereiro de 1900 a 28 de fevereiro de 2100", "13 dias"],
          ],
        },
        title: "Quantos dias separam os calendários?",
      },
      {
        paragraphs: [
          "Onde os dois calendários eram usados lado a lado, alguns padres escreviam as duas datas, primeiro a juliana, depois a gregoriana. “3/13 de fevereiro de 1690” é um único dia, o 3 no estilo antigo e o 13 no novo.",
          "Documentos ingleses e americanos de antes de 1752 muitas vezes mostram anos duplos como “1731/32”. Lá o ano começava em 25 de março até 1752, então um dia de janeiro ainda pertencia ao ano anterior.",
        ],
        title: "O que significa “3/13 de fevereiro” em um registro paroquial?",
      },
      {
        paragraphs: [
          "Copie a data como a fonte a dá e anote o calendário. Ninguém consegue perceber depois uma conversão feita em silêncio.",
          "O GEDCOM coloca @#DJULIAN@ (versão 5.5.1) ou JULIAN (versão 7) na frente de uma data assim. O Urahn lê essas datas e as coloca corretamente no tempo.",
        ],
        title: "Qual data vai para a sua árvore?",
      },
    ],
    title: "Calendário juliano e gregoriano",
  },
  kirchenbuch: {
    description:
      "Registros paroquiais alemães on-line: Matricula para paróquias católicas e Archion para protestantes, FamilySearch, preços (dezembro de 2026) e as palavras latinas que você vai ler lá.",
    lead: "Muitos registros paroquiais alemães estão on-line: os católicos de graça no Matricula, os protestantes no Archion, que custa a partir de 19,90 euros por 30 dias. O que falta lá está no arquivo da diocese ou da igreja regional.",
    sections: [
      {
        paragraphs: [
          "O Matricula (data.matricula-online.eu) mostra registros paroquiais de dioceses católicas da Alemanha, da Áustria, da Polônia e de outros países. Folhear é grátis.",
          "O Archion (archion.de) é o portal dos arquivos das igrejas protestantes da Alemanha. Você vê as páginas com um passe: 19,90 euros por 30 dias, 52,20 euros por 90 dias ou 178,80 euros por um ano (dezembro de 2026).",
          "O FamilySearch microfilmou muitos registros paroquiais desde os anos 1950. Alguns podem ser vistos on-line de graça, outros só em um centro do FamilySearch; para os dois você precisa de uma conta gratuita.",
        ],
        title: "Onde encontrar registros paroquiais alemães on-line?",
      },
      {
        paragraphs: [
          "Então pergunte ao arquivo da diocese (católica) ou da igreja regional (protestante). Os livros mais antigos em geral ficam lá, os mais recentes muitas vezes ainda na secretaria da paróquia.",
          "A partir de 1874 na Prússia e de 1876 no resto do Reich, os registros civis muitas vezes são o caminho mais fácil. Eles estão escritos em alemão e, depois que os prazos de sigilo terminam, ficam nos arquivos municipais e distritais.",
        ],
        title: "E se o registro paroquial não estiver on-line?",
      },
      {
        paragraphs: [
          "Os livros católicos muitas vezes são escritos em latim, com as mesmas palavras sempre de novo. Sabendo estas, você passa pela maioria dos assentos.",
        ],
        table: {
          caption: "Palavras latinas comuns nos registros paroquiais",
          head: ["Latim", "Português"],
          rows: [
            ["natus, nata", "nascido, nascida"],
            ["baptizatus, baptizata", "batizado, batizada"],
            ["copulati", "casados"],
            ["obiit, denatus", "morreu"],
            ["sepultus, sepulta", "sepultado, sepultada"],
            ["filius, filia", "filho, filha"],
            ["legitimus, illegitimus", "legítimo, ilegítimo"],
            ["viduus, vidua", "viúvo, viúva"],
            ["patrini", "padrinhos"],
            ["testes", "testemunhas"],
            [
              "7bris, 8bris, 9bris, Xbris",
              "setembro, outubro, novembro, dezembro",
            ],
          ],
        },
        title: "Quais palavras latinas aparecem nos registros paroquiais?",
      },
      {
        paragraphs: [
          "Para as paróquias católicas, o Concílio de Trento exigiu livros de batismo e de casamento em 1563. As ordenações das igrejas protestantes também os exigiam a partir do século XVI.",
          "Mesmo assim, muitos livros só começam depois da Guerra dos Trinta Anos (1618 a 1648), porque os mais antigos queimaram ou se perderam.",
        ],
        title: "Até quando voltam os registros paroquiais?",
      },
    ],
    title: "Registros paroquiais alemães on-line",
  },
  kurrent: {
    description:
      "Aprenda a ler a escrita Kurrent, a antiga letra manuscrita alemã: o alfabeto, as letras fáceis de confundir, a diferença para a Sütterlin e o seu nome escrito em Kurrent.",
    lead: "Kurrent é a escrita manuscrita alemã em que registros paroquiais, certidões e cartas foram escritos até 1941. Você aprende a lê-la mais rápido com o alfabeto e com nomes que já conhece.",
    sections: [
      {
        paragraphs: [
          "Comece por um nome que você conhece. Escreva-o em Kurrent acima e depois procure as letras dele em um assento cujo conteúdo você consegue adivinhar, como o batismo de um avô.",
          "Copie as letras de que você não tem certeza em vez de adivinhar, e compare-as com outros pontos da mesma página. Cada padre tinha a sua letra, e depois de uma ou duas páginas a leitura fica bem mais fácil.",
          "Os assentos seguem fórmulas fixas. Se você sabe que depois da data em geral vem o pai, depois a mãe e depois os padrinhos, consegue ler uma palavra mal escrita pelo contexto.",
        ],
        title: "Como aprender a ler Kurrent?",
      },
      {
        paragraphs: [
          "A maioria dos erros de leitura vem de poucas letras. O e são dois traços curtos e parece um n moderno. O n, por sua vez, parece o u, e por isso o u leva um sinal curvo em cima.",
          "O h e o s longo descem bem abaixo da linha. O s longo fica no começo e no meio de uma sílaba, o s redondo no fim.",
        ],
        title: "Quais letras são fáceis de confundir?",
      },
      {
        paragraphs: [
          "Sütterlin é uma letra escolar que o artista gráfico berlinense Ludwig Sütterlin criou em 1911 para o ministério da educação da Prússia. É uma Kurrent simplificada, reta em vez de inclinada e com curvas redondas em vez de ângulos agudos. As escolas prussianas a introduziram em 1915, e a partir de 1935 ela foi a escrita alemã ensinada nas escolas.",
          "No dia a dia, qualquer letra manuscrita alemã antiga muitas vezes é chamada de Sütterlin. Mas os registros paroquiais de antes de 1915 estão em Kurrent, e mesmo depois a maioria dos adultos continuou escrevendo do jeito que tinha aprendido.",
        ],
        title: "Qual é a diferença entre Kurrent e Sütterlin?",
      },
      {
        paragraphs: [
          "Em 1941, os nazistas proibiram as escritas alemãs. A partir do ano letivo de 1941/42, as crianças aprenderam só a “Normalschrift” latina.",
          "Muitas pessoas mais velhas continuaram escrevendo em Kurrent ou Sütterlin por décadas. Por isso cartas dos anos 1950 muitas vezes também estão escritas nela.",
        ],
        title: "Quando a escrita alemã foi abolida?",
      },
    ],
    title: "Como ler a escrita Kurrent",
  },
  ortsfamilienbuch: {
    description:
      "O que é um Ortsfamilienbuch alemão (livro de famílias de uma localidade), como lê-lo, onde encontrá-lo on-line e impresso e por que conferi-lo no registro paroquial.",
    lead: "Um Ortsfamilienbuch organiza por família os registros paroquiais de uma aldeia ou cidade alemã, muitas vezes também os registros civis. Muitos estão gratuitamente on-line na associação alemã de genealogia CompGen, e muitos outros existem impressos.",
    sections: [
      {
        paragraphs: [
          "Cada família tem um número. Sob ele estão marido e mulher com nascimento, casamento e morte, e abaixo deles os filhos. Quando um filho se casa no mesmo lugar, um número aponta para a família que ele forma, e de lá de volta para os pais.",
          "Assim você segue uma linha ao longo de gerações sem folhear o registro paroquial ano por ano. Os símbolos são os habituais da genealogia: * nascido, ~ batizado, ⚭ casado, † falecido.",
        ],
        title: "Como um Ortsfamilienbuch é organizado?",
      },
      {
        paragraphs: [
          "O Verein für Computergenealogie (CompGen) publica muitos livros de famílias de graça em online-ofb.de, com uma busca única em todos eles.",
          "Os impressos ficam com associações de genealogia, com a Biblioteca Nacional Alemã e muitas vezes com bibliotecas distritais. O GenWiki diz para muitos lugares se existe um Ortsfamilienbuch.",
        ],
        title: "Onde encontrar um Ortsfamilienbuch?",
      },
      {
        paragraphs: [
          "Um Ortsfamilienbuch é uma fonte derivada. Alguém leu os registros paroquiais, copiou-os e atribuiu os assentos às famílias, e isso pode trazer erros de leitura e atribuições erradas, por exemplo quando dois homens com o mesmo nome viviam na aldeia.",
          "Use-o como placa indicativa, confira cada assento no registro paroquial e cite os dois. Os livros mais antigos se chamam Ortssippenbuch, um nome dos anos 1930.",
        ],
        title: "Um Ortsfamilienbuch é uma fonte confiável?",
      },
    ],
    title: "Ortsfamilienbuch",
  },
  passagierliste: {
    description:
      "Onde encontrar listas de passageiros de emigrantes alemães: as listas de Hamburgo de 1850 a 1934, o que restou das listas de Bremen e as listas de chegada de Nova York.",
    lead: "As listas de passageiros de emigrantes alemães saídos de Hamburgo de 1850 a 1934 se conservaram, enquanto a maior parte das listas de Bremen se perdeu. Emigrantes que partiram de Bremen muitas vezes aparecem nas listas de chegada dos EUA, que o FamilySearch mostra de graça.",
    sections: [
      {
        paragraphs: [
          "O Arquivo Estadual de Hamburgo guarda as listas dos navios de emigrantes de 1850 a 1934. Elas dão nome, idade, profissão, local de origem e destino. Você pode pesquisá-las no Ancestry (pago) e no FamilySearch.",
        ],
        title: "Onde estão as listas de passageiros de Hamburgo?",
      },
      {
        paragraphs: [
          "Bremen exigiu listas de passageiros a partir de 1832. As listas de antes de 1907 foram destruídas depois de alguns anos por falta de espaço, e as de 1898 a 1919 queimaram em um bombardeio na Segunda Guerra Mundial. Só 1907/08, 1913/14 e 1920 a 1939 se conservaram por completo.",
          "Todas as listas conservadas podem ser pesquisadas em passagierlisten.de. Os originais de 1920 a 1939 ficam no arquivo da Câmara de Comércio de Bremen.",
        ],
        title: "O que restou das listas de Bremen?",
      },
      {
        paragraphs: [
          "Os navios que chegavam a Nova York precisavam entregar uma lista dos passageiros. O FamilySearch as mostra de graça, de 1820 a 1891 (Castle Garden), de 1892 a 1924 (Ellis Island) e de 1925 a 1957.",
          "A lista de chegada muitas vezes substitui uma lista de Bremen perdida. A partir de 1907, ela também cita um parente próximo que ficou na terra natal, muitas vezes com a cidade.",
        ],
        title: "Onde os emigrantes aparecem nas listas de chegada dos EUA?",
      },
      {
        paragraphs: [
          "Emilie Auguste Lindner, da família de exemplo do Urahn, emigrou via Hamburgo em 1848, dois anos antes de começarem as listas de Hamburgo. Ela aparece no censo dos EUA de 1850.",
          "Se uma lista falta, tente os processos de emigração no arquivo da cidade natal, anúncios de jornal e os censos do novo país.",
        ],
        title: "E se a lista de passageiros faltar?",
      },
    ],
    title: "Listas de passageiros de emigrantes alemães",
  },
  personenstandsregister: {
    description:
      "Como conseguir no registro civil alemão as certidões de nascimento, casamento e óbito dos seus antepassados: os prazos, quem pode pedir certidões, quanto custam e onde estão os livros mais antigos.",
    lead: "No registro civil alemão, os livros de nascimentos, casamentos e óbitos ficam no cartório por 110, 80 e 30 anos e depois vão para um arquivo. As certidões do cartório são emitidas para a própria pessoa, o cônjuge, os antepassados e os descendentes.",
    sections: [
      {
        paragraphs: [
          "Na Prússia, os cartórios de registro civil registram nascimentos, casamentos e óbitos desde 1.º de outubro de 1874, no resto do Reich alemão desde 1.º de janeiro de 1876. A oeste do Reno, havia registros civis desde a época francesa, por volta de 1800.",
        ],
        title: "Quando começou o registro civil na Alemanha?",
      },
      {
        paragraphs: [
          "Enquanto um assento está no cartório, vale o § 62 da lei alemã do registro civil (PStG). As certidões vão para a pessoa em questão, o cônjuge ou parceiro registrado, os antepassados e os descendentes. Qualquer outra pessoa precisa demonstrar um interesse legítimo.",
          "Faça o pedido ao cartório que registrou o evento, no local do nascimento, do casamento ou da morte. Em Berlim, uma certidão custa 12 euros, cada uma a mais pedida ao mesmo tempo 6 euros (dezembro de 2026); os outros estados definem suas próprias taxas.",
        ],
        title: "Quem pode pedir uma certidão a um cartório alemão?",
      },
      {
        paragraphs: [
          "Pelo § 5 da lei do registro civil, o cartório guarda os livros por um prazo fixo e depois os oferece ao arquivo responsável, em geral o arquivo municipal ou distrital. Lá vale a lei de arquivos, e em regra qualquer pessoa pode consultá-los para pesquisa.",
        ],
        table: {
          caption: "Quanto tempo os livros ficam no cartório",
          head: ["Livro", "Prazo", "No arquivo (2026)"],
          rows: [
            ["Nascimentos", "110 anos", "nascimentos até 1916"],
            ["Casamentos", "80 anos", "casamentos até 1946"],
            ["Óbitos", "30 anos", "óbitos até 1996"],
          ],
        },
        title: "Quando os livros vão para um arquivo?",
      },
      {
        paragraphs: [
          "Os livros da Silésia, da Pomerânia e da Prússia Oriental e Ocidental hoje estão em sua maioria em arquivos poloneses ou russos. O que veio para o oeste em 1945 fica com o Standesamt I em Berlim.",
          "A certidão de nascimento de Kurt Wolf, da família de exemplo, emitida em 1907 pelo cartório Breslau III, chegou como cópia do Arquivo Estatal de Wrocław em 2009.",
        ],
        title: "Onde estão os livros dos antigos territórios do leste?",
      },
    ],
    title: "Registro civil alemão",
  },
  stammbaum: {
    description:
      "O que é uma árvore genealógica e como ela se diferencia de um quadro de costados, de uma árvore de descendentes e de uma Stammtafel, com um desenho das formas e os primeiros passos para a sua própria árvore.",
    lead: "A rigor, uma árvore genealógica mostra os descendentes de um casal, e um quadro de costados os antepassados de uma pessoa. No dia a dia, qualquer imagem de uma família se chama árvore genealógica.",
    sections: [
      {
        paragraphs: [
          "Para ser exato, as formas se diferenciam pela direção. Um quadro de costados sobe de uma pessoa para os pais, avós e além; a árvore de descendentes e a Stammtafel descem a partir de um casal.",
        ],
        table: {
          caption: "Formas de desenhar uma família",
          head: ["Forma", "Parte de", "Mostra"],
          rows: [
            [
              "Árvore genealógica (sentido comum)",
              "uma pessoa ou um casal",
              "antepassados e descendentes juntos",
            ],
            [
              "Quadro de costados (Ahnentafel)",
              "uma pessoa",
              "todos os antepassados",
            ],
            [
              "Árvore de descendentes",
              "um casal",
              "todos os descendentes, também pelas filhas",
            ],
            [
              "Linha masculina (Stammtafel)",
              "um casal",
              "os descendentes pelos filhos homens, uma linha de sobrenome",
            ],
          ],
        },
        title:
          "Qual é a diferença entre árvore genealógica e quadro de costados?",
      },
      {
        paragraphs: [
          "A imagem remonta à Árvore de Jessé, uma pintura medieval. Uma árvore cresce de Jessé adormecido e leva os antepassados de Jesus.",
          "As famílias nobres adotaram a imagem para as suas árvores, com o casal mais antigo no tronco e os descendentes nos galhos.",
        ],
        title: "De onde vem a imagem da árvore?",
      },
      {
        paragraphs: [
          "Comece por você e volte uma geração de cada vez, até pais, avós e bisavós. Anote de onde vem cada fato, seja uma certidão, o livro de família ou uma história.",
          "Depois de quatro gerações, o papel fica apertado. Um programa desenha a mesma família como árvore, ascendência ou leque e mantém as fontes junto das pessoas. No Urahn, a “Árvore” mostra uma pessoa com antepassados, parceiros e descendentes, enquanto “Leque” e “Ascendência” mostram só os antepassados.",
        ],
        title: "Como começar uma árvore genealógica?",
      },
      {
        paragraphs: [
          "Cada geração dobra o número: 2 pais, 4 avós, 8 bisavós, 1.024 antepassados na décima geração. Como parentes se casaram entre si, alguns antepassados aparecem mais de uma vez, e isso se chama implexo.",
        ],
        title: "Quantos antepassados você tem?",
      },
    ],
    title: "Árvore genealógica, quadro de costados e árvore de descendentes",
  },
  toterPunkt: {
    description:
      "O que fazer quando sua pesquisa genealógica chega a um beco sem saída: variantes de nome, paróquias vizinhas, padrinhos e testemunhas, livros de famílias, emigração e DNA.",
    lead: "Um beco sem saída na genealogia é um antepassado cujos pais nenhuma fonte cita. Muitas vezes ajuda procurar mais amplo em volta dele, em outras grafias, nas aldeias vizinhas, entre padrinhos e testemunhas ou com um teste de DNA.",
    sections: [
      {
        paragraphs: [
          "Muitas vezes o registro paroquial queimou, o nome foi escrito de outro jeito ou a família chegou de fora e batizou os filhos em outro lugar. Às mulheres muitas vezes falta o nome de solteira, aos filhos nascidos fora do casamento o pai.",
        ],
        title: "Por que uma linha termina?",
      },
      {
        paragraphs: [
          "Nos EUA, a pesquisa por amigos, conhecidos e vizinhos se chama “FAN club”, segundo a genealogista Elizabeth Shown Mills. Quem foi padrinho junto com um antepassado, se mudou com ele ou morava ao lado muitas vezes vinha do mesmo lugar.",
        ],
        table: {
          caption: "Caminhos para sair de um beco sem saída",
          head: ["Caminho", "O que você procura"],
          rows: [
            [
              "Variantes de nome",
              "grafias de ouvido, formas latinas, Lindner e Lintner",
            ],
            [
              "Casamento e morte",
              "o assento de casamento muitas vezes cita os pais e a cidade natal, o de sepultamento a idade",
            ],
            ["Aldeias vizinhas", "registros paroquiais das paróquias em volta"],
            [
              "Padrinhos e testemunhas",
              "parentes que levam à origem da família",
            ],
            ["Ortsfamilienbuch", "famílias com o mesmo nome em toda a aldeia"],
            ["Emigração", "listas de passageiros e censos no novo país"],
            ["Teste de DNA", "descendentes dos pais desconhecidos"],
          ],
        },
        title: "O que ajuda em um beco sem saída?",
      },
      {
        paragraphs: [
          "A linha Lindner da família de exemplo do Urahn termina em Johann Christoph Lindner, nascido por volta de 1702. Os pais dele são desconhecidos. Os próximos passos seriam os registros paroquiais das aldeias vizinhas e os padrinhos dos filhos dele.",
        ],
        title: "Como é um beco sem saída?",
      },
      {
        paragraphs: [
          "Anote onde você já procurou e o que encontrou, mesmo quando não foi nada. Uma nota como “batismos de 1695 a 1710 conferidos, nenhum Johann Christoph” poupa você e outras pessoas da mesma busca anos depois.",
        ],
        title: "Como registrar um beco sem saída?",
      },
    ],
    title: "Beco sem saída na genealogia",
  },
  volkszaehlung: {
    description:
      "O que o censo alemão de 17 de maio de 1939 registrou, o que se conservou, onde estão as fichas complementares e como pesquisá-las em busca de antepassados judeus.",
    lead: "No censo alemão de 17 de maio de 1939, cada domicílio preencheu uma ficha complementar sobre ascendência. O regime nazista a usou para registrar as pessoas judias, e para muitas delas a ficha é hoje um dos últimos rastros antes da deportação e do assassinato. As fichas das pessoas judias se conservaram, no Arquivo Federal alemão, no fundo R 1509.",
    sections: [
      {
        paragraphs: [
          "Cada pessoa informava se algum dos seus quatro avós era judeu, junto com a escolaridade e a formação. Daí o nome da ficha, “ficha complementar com dados sobre ascendência e formação”.",
        ],
        title: "O que a ficha complementar perguntava?",
      },
      {
        paragraphs: [
          "O Arquivo Federal guarda fichas de cerca de 130.000 domicílios com 277.531 pessoas judias, cerca de 87 por cento das 318.320 registradas na época. Faltam a Turíngia, a Província do Reno, os distritos de Erfurt e Minden e alguns distritos bávaros.",
        ],
        title: "O que se conservou do censo de 1939?",
      },
      {
        paragraphs: [
          "Desde 2001, os dados podem ser consultados mediante pedido na sala de leitura do Arquivo Federal em Berlim-Lichterfelde; as fichas originais não são mais entregues para consulta.",
          "On-line, o banco de dados Mapping the Lives (mappingthelives.org) mostra mais de 406.000 pessoas deste censo e de outras fontes, com seus endereços em 1939. Quem foi assassinado muitas vezes também aparece no livro memorial do Arquivo Federal, que pode ser pesquisado on-line de graça.",
          "Por trás de cada ficha há uma pessoa com endereço, ofício e família. Se você encontra um antepassado aqui, pode devolver a ele o seu lugar na árvore genealógica, com nome, datas e a ficha como fonte.",
        ],
        title: "Como pesquisar o censo de 1939?",
      },
      {
        paragraphs: [
          "Na Alemanha, as listas nominais dos censos foram em sua maioria destruídas. Algumas se conservaram, como as de Mecklemburgo-Schwerin de 1819, 1867, 1890 e 1900.",
          "Os censos dos EUA desde 1790 se conservaram quase por completo, com exceção do de 1890, que queimou quase inteiro em 1921. Eles são liberados depois de 72 anos, o mais recente sendo o de 1950.",
        ],
        title: "Há listas nominais de outros censos?",
      },
    ],
    title: "Censo alemão de 1939",
  },
};
