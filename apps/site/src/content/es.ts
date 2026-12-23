import { glossaryEs } from "./glossary-es";
import type { SiteText } from "./types";

export const es: SiteText = {
  byline: {
    about:
      "Soy Manuel Dugué. Llevo más de veinte años desarrollando software, hoy como product engineer en Dresde, a menudo para institutos de investigación. Urahn es mi propio proyecto, y lo mantengo lo más sencillo posible. Los datos se quedan con las personas a las que pertenecen. ¿Falta algo aquí o hay algo que ya no es cierto? Escríbeme.",
    by: "Por",
    home: "manuel.fyi",
    mail: "Enviar un correo",
    published: "Publicado el",
    title: "Sobre mí",
  },
  channels: {
    bluesky: "Urahn en Bluesky",
    instagram: "Urahn en Instagram",
    label: "Sigue a Urahn",
    x: "Urahn en X",
    youtube: "Urahn en YouTube",
  },
  support: "Invítanos a un café",
  comparisons: {
    items: {
      compareLocal: {
        choose: {
          items: [
            {
              text: "Urahn funciona en el navegador y no necesita cuenta.",
              title: "Empezar sin instalar nada",
            },
            {
              text: "Gramps en tu propio ordenador, webtrees en tu propio servidor.",
              title: "Software libre",
            },
            {
              text: "Ahnenblatt.",
              title: "En Windows, con gráficos para imprimir",
            },
            {
              text: "MacFamilyTree.",
              title: "Solo dispositivos de Apple, sincronizados por iCloud",
            },
            {
              text: "RootsMagic.",
              title: "Con sugerencias de Ancestry y FamilySearch",
            },
            {
              text: "webtrees.",
              title: "En línea, junto con la familia",
            },
          ],
          title: "Qué programa le va bien a quién",
        },
        columns: ["Funciona en", "Precio", "Dónde se guarda el árbol"],
        description:
          "Seis programas de árbol genealógico sin nube, que guardan tus datos en tu propio ordenador: Urahn, Ahnenblatt, Gramps, MacFamilyTree, RootsMagic y webtrees, con precios y sistemas a diciembre de 2026.",
        hero: {
          alt: "El resumen de un proyecto en Urahn con 34 personas, 14 familias, 11 lugares, 6 fuentes y 73 elementos multimedia, y Sabine Wolf como persona principal.",
          caption:
            "El resumen de la familia de ejemplo en Urahn. Abajo a la izquierda se indica dónde está guardado el proyecto, aquí solo en este navegador.",
          shot: "overview",
        },
        intro:
          "Estos seis programas de árbol genealógico sin nube guardan tu árbol en tu propio ordenador o servidor. Dos de ellos son software libre, uno funciona solo en Windows y otro solo en el Mac.",
        method: {
          paragraphs: [
            "Los precios y los sistemas proceden de las webs de los fabricantes, a diciembre de 2026.",
            "Urahn es mi propio programa, por eso va primero. Los demás siguen por orden alfabético.",
            "Los seis leen y escriben GEDCOM. Así puedes cambiar de programa más adelante y llevarte tus datos.",
          ],
          title: "Cómo se hizo esta comparativa",
        },
        nav: "Programas sin nube",
        overview: "Los seis programas de un vistazo",
        programs: [
          {
            facts: [
              "macOS, Windows, navegador",
              "Gratis durante la beta",
              "Como carpeta en tu disco o en el almacenamiento del navegador",
            ],
            good: "Empezar sin instalación ni cuenta, pasar del Mac a Windows y al navegador, o trabajar con GEDCOM 7.",
            limit:
              "Urahn está en beta. El árbol se imprime como póster, todavía faltan los informes impresos, y Urahn no busca en archivos en línea.",
            name: "Urahn",
            summary:
              "Urahn es el programa al que pertenece esta web. No necesita cuenta y funciona en el Mac, en Windows y en el navegador.",
            url: "https://urahn.app/es/",
          },
          {
            facts: [
              "Windows",
              "Versión 2.99 gratis, versión completa 59 €",
              "Como archivo en tu propio ordenador",
            ],
            good: "Quien use Windows y quiera imprimir gráficos y listas. El fabricante y la interfaz son alemanes.",
            limit:
              "Ahnenblatt funciona solo en Windows. La versión gratuita 2.99 es una edición antigua con menos funciones.",
            name: "Ahnenblatt",
            summary:
              "Ahnenblatt es un programa para Windows hecho en Alemania que usan muchos investigadores de habla alemana.",
            url: "https://www.ahnenblatt.de/",
          },
          {
            facts: [
              "Linux, Windows, macOS",
              "Gratis, código abierto",
              "En una base de datos en tu propio ordenador",
            ],
            good: "Quien investiga a fondo y necesita muchos informes y análisis.",
            limit:
              "Gramps hace muchísimas cosas, así que cuesta un tiempo aprenderlo.",
            name: "Gramps",
            summary:
              "Gramps es un programa de genealogía gratuito hecho por voluntarios.",
            url: "https://gramps-project.org/",
          },
          {
            facts: [
              "macOS",
              "69,99 USD",
              "En el Mac, sincronizado por iCloud si quieres",
            ],
            good: "Quien usa solo dispositivos de Apple, le gusta trabajar con gráficos y quiere sus dispositivos al día a través de iCloud.",
            limit:
              "MacFamilyTree existe solo para dispositivos de Apple, y para sincronizar hace falta una cuenta de iCloud.",
            name: "MacFamilyTree",
            summary:
              "MacFamilyTree es un programa para Mac con muchos gráficos e informes.",
            url: "https://www.syniumsoftware.com/macfamilytree",
          },
          {
            facts: [
              "Windows, macOS",
              "Essentials gratis, versión completa 39,95 USD sin suscripción",
              "Como archivo en tu propio ordenador",
            ],
            good: "Quien trabaja en su propio ordenador y quiere sugerencias de Ancestry y FamilySearch.",
            limit:
              "Para esas sugerencias necesitas una cuenta en Ancestry o FamilySearch.",
            name: "RootsMagic",
            summary:
              "RootsMagic es un programa estadounidense para Windows y Mac que trabaja con Ancestry y FamilySearch.",
            url: "https://rootsmagic.com/",
          },
          {
            facts: [
              "Tu propio servidor web",
              "Gratis, código abierto",
              "En una base de datos en tu propio servidor",
            ],
            good: "Familias y asociaciones que trabajan juntas en un mismo árbol y tienen su propio servidor.",
            limit:
              "webtrees necesita un servidor web con PHP y MySQL, y a alguien que lo mantenga actualizado.",
            name: "webtrees",
            summary:
              "webtrees es software libre que funciona en tu propio servidor web y se usa desde el navegador.",
            url: "https://webtrees.net/",
          },
        ],
        related: {
          link: "Ancestry, MyHeritage y otras webs de árboles genealógicos online, comparadas",
          text: "¿Te preguntas si te iría mejor una web de árboles genealógicos online?",
        },
        title: "Programas de árbol genealógico sin nube, comparados",
      },
      compareOnline: {
        choose: {
          items: [
            {
              text: "Ancestry.",
              title: "Muchos registros alemanes",
            },
            {
              text: "FamilySearch y WikiTree. Las dos llevan un único árbol compartido para todos.",
              title: "Gratis, sin suscripción",
            },
            {
              text: "MyHeritage, gratis hasta 250 personas.",
              title: "Un árbol pequeño para probar",
            },
            {
              text: "Geneanet lo guarda gratis, sea del tamaño que sea.",
              title: "Un árbol propio grande sin coste",
            },
            {
              text: "Ancestry y MyHeritage venden uno cada una.",
              title: "Con test de ADN",
            },
          ],
          title: "Qué web le va bien a quién",
        },
        columns: ["Coste", "De quién es", "Árbol como GEDCOM"],
        description:
          "Comparativa de árboles genealógicos online: Ancestry, MyHeritage, FamilySearch, Geneanet y WikiTree, lo que cuestan, de quién son y si puedes llevarte tu árbol como archivo GEDCOM. A diciembre de 2026.",
        hero: {
          alt: "Lista de personas con fechas, padres y parejas, con filtros como «Sin citas» y «Sin padres» encima.",
          caption:
            "La lista de personas de la familia de ejemplo en Urahn. Un árbol de Ancestry o MyHeritage se abre aquí como archivo GEDCOM.",
          shot: "persons",
        },
        intro:
          "En una web de árboles genealógicos online, tu árbol está en los servidores de la empresa, y buscas directamente en sus registros y en los árboles de otras personas. Las cinco webs de esta comparativa se diferencian en lo que cuestan, en quién es su dueño y en si puedes volver a sacar tu árbol.",
        method: {
          paragraphs: [
            "Los precios y las ofertas proceden de las propias webs, los propietarios de Wikipedia, a diciembre de 2026. Los precios son los que se muestran en Alemania, en euros, y las ofertas de bienvenida cambian a menudo.",
            "Las webs van por orden alfabético. Urahn no es una web en línea, así que no está en la lista. Yo desarrollo Urahn, así que no soy neutral.",
            "Si guardas tu árbol en línea, descárgalo de vez en cuando como archivo GEDCOM. Así tienes una copia en tu propio ordenador.",
          ],
          title: "Cómo se hizo esta comparativa",
        },
        nav: "Webs de árboles genealógicos online",
        overview: "Las cinco webs de un vistazo",
        programs: [
          {
            facts: [
              "Desde 9,99 € al mes (Germany Premium), prueba de 14 días",
              "Ancestry, Lehi (EE. UU.), propiedad del fondo de inversión Blackstone",
              "Sí, sin fotos ni documentos",
            ],
            good: "Buscar en muchísimos registros, también alemanes, y pagar una suscripción por ello.",
            limit:
              "Para buscar en los registros hace falta una suscripción. Una exportación GEDCOM deja fuera las fotos y los documentos.",
            name: "Ancestry",
            summary:
              "Ancestry es una web estadounidense con más de 30 000 millones de registros, más de 700 millones de ellos en alemán según sus propias cifras.",
            url: "https://www.ancestry.com/",
          },
          {
            facts: [
              "Gratis, con cuenta obligatoria",
              "Sin ánimo de lucro, parte de La Iglesia de Jesucristo de los Santos de los Últimos Días, Salt Lake City (EE. UU.)",
              "No directamente, solo a través de programas de otras empresas",
            ],
            good: "Quien quiere buscar gratis y no tiene problema con un árbol compartido.",
            limit:
              "Todo el mundo edita el árbol compartido, también lo que tú introdujiste. Las personas vivas solo las ve quien las añadió.",
            name: "FamilySearch",
            summary:
              "FamilySearch es una web gratuita de La Iglesia de Jesucristo de los Santos de los Últimos Días, con un único árbol para todos.",
            url: "https://www.familysearch.org/",
          },
          {
            facts: [
              "Gratis, Premium desde 4,13 € al mes",
              "Geneanet, París, propiedad de Ancestry desde 2021",
              "Sí, también sin Premium",
            ],
            good: "Un árbol grande que debe estar en línea sin coste, sobre todo con antepasados en Francia.",
            limit:
              "Las fotos y los documentos privados están limitados a 1 GB sin Premium y a 10 GB con Premium.",
            name: "Geneanet",
            summary:
              "Geneanet es una web de París donde la gente publica sus árboles genealógicos. Pertenece a Ancestry desde 2021.",
            url: "https://en.geneanet.org/",
          },
          {
            facts: [
              "Gratis hasta 250 personas, suscripciones desde 99 € al año, desde 59 € el primer año",
              "MyHeritage, Or Yehuda (Israel), propiedad del fondo de inversión Francisco Partners",
              "Sí, con enlaces a las fotos, enviado por correo electrónico",
            ],
            good: "Un árbol pequeño para empezar, quizá junto con un test de ADN.",
            limit:
              "A partir de 250 personas, y para buscar en los registros, necesitas una suscripción. El segundo año cuesta bastante más que el primero.",
            name: "MyHeritage",
            summary:
              "MyHeritage es una web de Israel con más de 43 000 millones de registros y su propio test de ADN. También es dueña de Geni.",
            url: "https://www.myheritage.com/",
          },
          {
            facts: [
              "Gratis, sin suscripción",
              "WikiTree (EE. UU.), financiada con publicidad",
              "Sí",
            ],
            good: "Quien quiere investigar gratis junto con otras personas.",
            limit:
              "Lo que introduces pasa a formar parte del árbol compartido en el que trabaja todo el mundo. Las páginas públicas llevan anuncios.",
            name: "WikiTree",
            summary:
              "WikiTree es un único árbol compartido de todo el mundo, en el que trabajan voluntarios como en una wiki.",
            url: "https://www.wikitree.com/",
          },
        ],
        related: {
          link: "Programas de árbol genealógico sin nube, comparados",
          text: "¿Prefieres guardar tu árbol en tu propio ordenador?",
        },
        title:
          "Ancestry, MyHeritage y otras webs de árboles genealógicos online, comparadas",
      },
    },
    labels: {
      good: "Le va bien a",
      limit: "Conviene saber",
      program: "Nombre",
      site: "Web",
    },
  },
  download: {
    allReleases: "Todas las versiones y cambios",
    browser: {
      link: "Abrir Urahn en el navegador",
      text: "Urahn también funciona en el navegador, en el ordenador y en el móvil. No instalas nada, y tus datos se quedan en este navegador, en tu dispositivo.",
      title: "¿Prefieres probarlo antes?",
    },
    guides: {
      mac: {
        button: "Descargar para macOS",
        requirement: "Para Mac con Apple silicon y con procesadores Intel",
        steps: [
          "Abre el archivo descargado y arrastra Urahn a la carpeta Aplicaciones.",
          "Inicia Urahn. macOS dice que no ha podido verificar la app. Cierra el mensaje.",
          "Abre Ajustes del Sistema, ve a «Privacidad y seguridad» y, más abajo, haz clic en «Abrir igualmente» junto a Urahn.",
          "Hasta macOS 14 hay un camino más corto: haz clic derecho en Urahn y elige «Abrir».",
        ],
        stepsTitle: "Iniciar Urahn por primera vez",
      },
      windows: {
        button: "Descargar en Microsoft Store",
        installer: "O descarga el instalador sin la Store",
        requirement: "Para Windows 10 y 11 (64 bits)",
        steps: [
          "El botón abre Urahn en Microsoft Store. Instala Urahn allí.",
          "Después encontrarás Urahn en el menú Inicio. Windows instala las nuevas versiones a través de la Store.",
          "Con el instalador de fuera de la Store, Windows dice «Windows protegió su PC». Haz clic en «Más información» y luego en «Ejecutar de todas formas».",
        ],
        stepsTitle: "Instalar Urahn",
      },
    },
    intro:
      "Urahn está en beta. Puedes trabajar con él, pero todavía cambian cosas. Por eso, guarda de vez en cuando tu árbol como archivo.",
    title: "Descargar Urahn",
    unsigned:
      "La beta para Mac aún no está firmada con Apple, así que macOS pregunta antes del primer inicio. Los pasos aparecen debajo de la descarga. En Microsoft Store, Microsoft ha revisado y firmado Urahn.",
  },
  explainers: {
    ahnentafel: {
      description:
        "La numeración Ahnentafel ordena los antepasados de una persona con números fijos, el sistema Sosa-Stradonitz o de Kekulé. Cómo funcionan los números, de dónde vienen y qué es el implexo.",
      hero: {
        alt: "La ascendencia de Sabine Wolf en Urahn, desde ella hasta sus tatarabuelos. Cada recuadro tiene un número: Sabine 1, su padre Dieter Wolf 2, su madre Renate Brandt 3, los padres de Renate 6 y 7.",
        caption:
          "La ascendencia de la familia de ejemplo en Urahn. La cifra pequeña a la derecha de cada recuadro es el número Ahnentafel.",
        shot: "pedigree",
      },
      lead: "La numeración Ahnentafel ordena los antepasados de una persona: padres, abuelos, bisabuelos y más atrás. Cada antepasado tiene un número fijo que dice qué lugar ocupa en la lista.",
      related: {
        link: "¿Qué es un primo segundo?",
        page: "kinshipTerms",
        text: "Cómo se llaman las tías abuelas, los primos segundos y los sobrinos segundos lo explico en",
      },
      sections: [
        {
          paragraphs: [
            "La persona cuyos antepasados muestra la lista es el número 1. Si una persona tiene el número n, su padre es el 2n y su madre el 2n + 1.",
            "Así, los padres tienen números pares y las madres impares, salvo el número 1. Los padres del número 6 son el 12 y el 13, y los padres del 13 son el 26 y el 27.",
          ],
          table: {
            caption: "Los números de las seis primeras generaciones",
            head: ["Generación", "Quién", "Números"],
            rows: [
              ["1", "La persona", "1"],
              ["2", "Padres", "2 y 3"],
              ["3", "Abuelos", "4 a 7"],
              ["4", "Bisabuelos", "8 a 15"],
              ["5", "Tatarabuelos", "16 a 31"],
              ["6", "Trastatarabuelos", "32 a 63"],
            ],
          },
          title: "¿Cómo funciona la numeración Ahnentafel?",
        },
        {
          paragraphs: [
            "Cada generación empieza en el doble del número con que empieza la anterior: 1, 2, 4, 8, 16, 32. El número 27 está entre el 16 y el 31, así que pertenece a la quinta generación, la de los tatarabuelos.",
            "Divide un número entre dos y quita el resto, y tienes al hijo o la hija. En la ascendencia de arriba, el número 27 es Ida Marie Hoffmann. La mitad de 27, redondeada hacia abajo, es 13, y el número 13 es su hija Elsa Marie Lindner.",
          ],
          title: "¿Cómo encuentro la generación y el hijo de un número?",
        },
        {
          paragraphs: [
            "Stephan Kekulé von Stradonitz usó la numeración en su «Ahnentafel-Atlas» de 1898 y la dio a conocer. Se basó en trabajos anteriores de Michael Eytzinger y Jerónimo de Sosa, y por eso también se llama sistema Sosa-Stradonitz.",
          ],
          title: "¿De dónde viene la numeración?",
        },
        {
          paragraphs: [
            "Una Ahnentafel va de una persona hacia atrás, a sus antepasados. Un árbol de descendientes va en sentido contrario, de una pareja a todos sus hijos, nietos y bisnietos. En el habla de todos los días, a los dos se les llama árbol genealógico.",
            "En Urahn, el «Árbol» muestra juntos los antepasados y los descendientes de una persona. «Abanico» y «Ascendencia» muestran solo los antepasados.",
          ],
          title: "¿Ahnentafel o árbol genealógico?",
        },
        {
          paragraphs: [
            "El número de puestos se duplica en cada generación. Diez generaciones atrás hay 1024. Hay menos personas que puestos, porque hubo parientes que se casaron entre sí. Entonces la misma persona aparece más de una vez en la lista, y eso se llama implexo.",
            "En la familia de ejemplo de Urahn, Johann Gottlieb Lindner y Maria Rosina Richter se casan en 1785. Los dos son nietos de Johann Christoph y Anna Rosina Lindner, así que estos dos aparecen dos veces en la ascendencia de cada descendiente de la pareja.",
          ],
          title: "¿Qué es el implexo?",
        },
      ],
      title: "¿Qué es la numeración Ahnentafel?",
      tryIt: {
        link: "Abrir Urahn en el navegador",
        text: "Urahn muestra la ascendencia con estos números para cada persona de tu árbol.",
      },
    },
    kinshipTerms: {
      description:
        "Los grados de parentesco explicados: los primos segundos comparten bisabuelos. Qué son un tío segundo y un sobrino segundo, una tabla de hermanos a primos terceros y el grado según el derecho civil.",
      hero: {
        alt: "La calculadora de parentesco de Urahn con Sabine Wolf como persona A y Gertrud Elsa Brandt como persona B. Dice «Gertrud Elsa Brandt es tía abuela de Sabine Wolf», con el camino a través de sus bisabuelos comunes y el grado de parentesco 4.",
        caption:
          "Gertrud Elsa Brandt es hermana del abuelo de Sabine, así que es su tía abuela, pariente en cuarto grado.",
        shot: "kinship",
      },
      lead: "En los grados de parentesco, los primos segundos comparten bisabuelos; sus padres son primos hermanos. El hijo de tu primo hermano es tu sobrino segundo, y el primo hermano de tu padre o de tu madre es tu tío segundo.",
      related: {
        link: "¿Qué es la numeración Ahnentafel?",
        page: "ahnentafel",
        text: "Cómo se numeran los antepasados en una ascendencia lo explico en",
      },
      sections: [
        {
          paragraphs: [
            "Cuenta las generaciones de cada persona hasta el antepasado común más cercano. Si las dos cuentas son iguales, son primos: dos generaciones hasta unos abuelos comunes son primos hermanos, tres hasta unos bisabuelos son primos segundos, cuatro son primos terceros.",
            "Si las cuentas son distintas, quien está más cerca del antepasado común es el tío y quien está más lejos, el sobrino. El ordinal lo da la cuenta menor: con una es tío o sobrino a secas, con dos es segundo, con tres tercero. Si la diferencia es de dos generaciones se añade «abuelo» o «nieto». El nieto de tu primo hermano está cuatro generaciones por debajo de vuestros abuelos comunes y tú estás a dos, así que es tu sobrino nieto segundo.",
          ],
          title:
            "¿Cómo se calcula si es primo segundo, tío segundo o sobrino segundo?",
        },
        {
          paragraphs: [
            "En línea recta, cuando una persona desciende de la otra, el grado es el número de generaciones que hay entre ellas.",
          ],
          table: {
            caption: "Grados de parentesco en línea recta",
            head: ["Pariente", "Grado"],
            rows: [
              ["Padre, madre, hijo, hija", "1"],
              ["Abuelos, nietos", "2"],
              ["Bisabuelos, bisnietos", "3"],
              ["Tatarabuelos, tataranietos", "4"],
            ],
          },
          title: "Línea recta",
        },
        {
          paragraphs: [
            "El grado de parentesco es el número de nacimientos que separan a dos personas, contando hasta el antepasado común y bajando de nuevo. Así cuenta el derecho civil, también el alemán (§ 1589 BGB). Los primos hermanos son parientes en cuarto grado.",
          ],
          table: {
            caption: "Primos y otros parientes, con sus antepasados comunes",
            head: ["Pariente", "Antepasados comunes", "Grado"],
            rows: [
              ["Hermano, hermana", "Padres", "2"],
              ["Tío, tía", "Abuelos", "3"],
              ["Sobrino, sobrina", "Padres", "3"],
              ["Primo hermano", "Abuelos", "4"],
              ["Tío abuelo, tía abuela", "Bisabuelos", "4"],
              ["Sobrino nieto, sobrina nieta", "Padres", "4"],
              ["Sobrino segundo (el hijo de tu primo hermano)", "Abuelos", "5"],
              [
                "Tío segundo (el primo hermano de tu padre o de tu madre)",
                "Bisabuelos",
                "5",
              ],
              ["Primo segundo", "Bisabuelos", "6"],
              [
                "Sobrino tercero (el hijo de tu primo segundo)",
                "Bisabuelos",
                "7",
              ],
              ["Primo tercero", "Tatarabuelos", "8"],
            ],
          },
          title: "Tabla de primos y sobrinos",
        },
        {
          paragraphs: [
            "Un primo segundo es un Cousin 2. Grades, en algunas regiones un Großcousin. Un sobrino segundo es un Neffe 2. Grades, y un tío segundo un Onkel 2. Grades.",
            "El número del nombre alemán no es el grado de parentesco. Los primos segundos son parientes en sexto grado.",
          ],
          title: "¿Cómo se llaman en los documentos alemanes?",
        },
        {
          paragraphs: [
            "El hijo de tu primo hermano es tu sobrino segundo. Tus hijos y los hijos de tu primo hermano son primos segundos.",
          ],
          title: "¿Qué es para mí el hijo de mi primo?",
        },
        {
          paragraphs: [
            "No por sangre. Los parientes de tu cónyuge son tus parientes políticos, por afinidad. El derecho alemán lo llama Schwägerschaft y le da grados propios (§ 1590 BGB), así que el hermano de tu cónyuge es pariente tuyo por afinidad en segundo grado.",
          ],
          title: "¿Mi cuñado es pariente mío?",
        },
        {
          paragraphs: [
            "La calculadora de parentesco de Urahn encuentra el camino entre dos personas de tu árbol. Nombra el parentesco en los dos sentidos, los antepasados comunes y el grado de parentesco. Cuando dos personas están emparentadas de más de una manera, muestra cada camino.",
          ],
          title: "Calcularlo en Urahn",
        },
      ],
      title: "¿Qué es un primo segundo? Los grados de parentesco",
      tryIt: {
        link: "Abrir Urahn en el navegador",
        text: "La calculadora de parentesco forma parte de la aplicación web y no necesita cuenta.",
      },
    },
    viewGedcom: {
      description:
        "Un visor GEDCOM online: Urahn muestra un archivo .ged en tu navegador como árbol, abanico y ascendencia. Sin cuenta, y el archivo no se sube a ningún sitio.",
      hero: {
        alt: "Urahn mostrando el árbol de la familia de ejemplo: cuatro generaciones en forma de árbol y, al lado, la persona seleccionada con sus padres y sus imágenes.",
        caption:
          "Un archivo GEDCOM de la familia Lindner de ejemplo, mostrado como árbol en la aplicación web.",
        shot: "tree",
      },
      lead: "Con el visor GEDCOM online de Urahn ves un archivo GEDCOM en tu navegador, y no se sube nada. Urahn lee el archivo .ged en tu dispositivo y muestra la familia como árbol, como abanico y como ascendencia.",
      related: {
        link: "Cómo abrir un archivo GEDCOM",
        page: "openGedcom",
        text: "Todos los pasos de la importación, con imágenes, están en la guía",
      },
      sections: [
        {
          paragraphs: [
            "Ve a app.urahn.app, haz clic en «Traer tu árbol» cuando Urahn te dé la bienvenida y elige el archivo. Tras la importación, Urahn indica lo que contenía el archivo, como el número de personas, familias y fuentes.",
            "Urahn lee GEDCOM 5.5.1 y 7.0 y archivos GEDZIP (.gdz), que llevan también las imágenes.",
          ],
          title: "¿Cómo abro el archivo?",
        },
        {
          paragraphs: [
            "No. La aplicación web lee el archivo en el navegador y guarda tu árbol en tu dispositivo, en el almacenamiento del navegador. No hay cuenta, y tu árbol no va a ningún servidor.",
            "Ese almacenamiento pertenece a un navegador en un dispositivo. Si borras los datos de sitios del navegador, también se borra el proyecto. Urahn no modifica el archivo .ged.",
          ],
          title: "¿Se sube el archivo?",
        },
        {
          figure: {
            alt: "Abanico con cinco generaciones de antepasados alrededor de una persona.",
            caption:
              "El abanico muestra los antepasados de una persona, una generación por anillo.",
            shot: "fan",
          },
          paragraphs: [
            "El árbol muestra a una persona con sus padres, parejas e hijos. Un clic pone a otra persona en el centro. El abanico deja ver de un vistazo dónde faltan todavía antepasados.",
          ],
          title: "Árbol y abanico",
        },
        {
          figure: {
            alt: "La ascendencia de Sabine Wolf en Urahn, desde ella hasta sus tatarabuelos, cada persona con su número Ahnentafel.",
            caption:
              "La ascendencia numera a los antepasados según el sistema Ahnentafel.",
            shot: "pedigree",
          },
          paragraphs: [
            "La ascendencia enumera los antepasados de una persona generación a generación, cada uno con su número Ahnentafel. Encima eliges cuántas generaciones muestra.",
          ],
          title: "Ascendencia",
        },
        {
          figure: {
            alt: "Perfil de una persona con retrato, imágenes, cronología, padres y lugares.",
            caption:
              "El perfil muestra todo lo que el archivo contiene sobre una persona.",
            shot: "person",
          },
          paragraphs: [
            "Para cada persona, el perfil muestra los eventos de su vida, padres, parejas e hijos, imágenes, lugares y las fuentes que nombra el archivo. La búsqueda encuentra también palabras de las notas y los eventos.",
          ],
          title: "Personas y fuentes",
        },
        {
          paragraphs: [
            "Sí. Urahn es un programa de genealogía completo, y el visor es una parte. Puedes añadir personas, adjuntar fuentes y volver a exportar el árbol como archivo GEDCOM.",
          ],
          title: "¿También puedo editar el árbol?",
        },
      ],
      title: "Visor GEDCOM online que no sube tu archivo",
      tryIt: {
        link: "Abrir Urahn en el navegador",
        text: "La aplicación web funciona sin registrarse.",
      },
    },
  },
  glossary: glossaryEs,
  facts: {
    items: [
      {
        text: "Trae tu árbol desde otro programa y vuelve a exportarlo cuando quieras. Urahn lee y escribe GEDCOM 5.5.1 y 7.0, con imágenes como GEDZIP.",
        title: "Importación y exportación GEDCOM",
      },
      {
        text: "No todas las fuentes dan el día exacto. Escribes «hacia 1740» o «antes de 1788», tal como pone allí, y Urahn lo ordena bien. También conoce el calendario juliano.",
        title: "Con «hacia 1740» basta",
      },
      {
        text: "Anotas la fuente justo en el dato, por ejemplo con la página y la partida del registro parroquial. Un clic muestra lo que aún no tiene cita. Urahn sigue el Genealogical Proof Standard, y nada de ello es obligatorio.",
        title: "¿Y eso cómo lo sabes?",
      },
      {
        text: "Elige a dos personas, y Urahn te dice el nombre de su parentesco, por ejemplo «tía bisabuela». También ves el camino que las une.",
        title: "¿Qué parentesco tienen estas dos personas?",
      },
      {
        text: "La revisión encuentra contradicciones como esta y te lleva directamente al sitio.",
        title: "¿Mayor que su propia madre?",
      },
      {
        text: "Fotos, actas, sonido y película están junto a tu árbol. Recorta un retrato de una foto de grupo y mira en el mapa dónde vivió tu familia.",
        title: "Fotos, actas, lugares",
      },
    ],
    title: "Qué más puede hacer Urahn",
  },
  faq: {
    contact: {
      subject: "Comentarios sobre Urahn",
      text: "Cuéntame qué no funciona, qué falta o qué te estorba. Describe brevemente qué hiciste y qué pasó después. No hace falta que envíes datos reales de tu familia.",
      title: "¿Has encontrado un error? ¿O echas algo en falta?",
    },
    description:
      "Preguntas y respuestas sobre Urahn: dónde está tu árbol genealógico, cómo lo traes y te lo vuelves a llevar, y qué significa la beta.",
    groups: [
      {
        icon: "data",
        id: "data",
        items: [
          {
            parts: [
              {
                browser:
                  "En el almacenamiento de este navegador en este dispositivo.",
                desktop:
                  "Como una carpeta en tu disco que creas tú mismo, con una base de datos SQLite y tus imágenes en su versión original. La copias, la respaldas y la mueves como cualquier otra carpeta.",
                kind: "pair",
              },
            ],
            short: "En tu dispositivo. No se sube a ningún sitio.",
            title: "¿Dónde está mi árbol genealógico?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "En tu próxima visita sigues donde lo dejaste.",
              },
              {
                kind: "important",
                text: "El almacenamiento pertenece al navegador. Si borras sus datos de sitios, también se borra el proyecto, y cuando el espacio escasea mucho, un navegador puede, en raros casos, hacer limpieza por su cuenta. Por eso, guarda tu proyecto de vez en cuando como archivo de proyecto (.urahn).",
              },
              {
                kind: "text",
                text: "Para una investigación de muchos años es mejor la aplicación de escritorio. Allí el proyecto es una carpeta en tu disco.",
              },
            ],
            short: "Sí, aunque cierres la pestaña o reinicies el dispositivo.",
            title: "¿Mi árbol genealógico sigue guardado en el navegador?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn solo descarga dos cosas de la red: las imágenes del mapa, que puedes desactivar en la configuración, y, cuando haces clic para pedirlo, el tipo, la ubicación y otros nombres de un lugar. Para eso, el nombre del lugar, con los lugares en que se encuentra, va al servicio de búsqueda de OpenStreetMap, y nada más. Los enlaces de «Buscar en otros sitios» abren una página de genealogy.net, GEDBAS, FamilySearch, el GOV, Matricula u OpenStreetMap en tu navegador cuando haces clic en ellos.",
              },
              {
                browser:
                  "Tu navegador carga la aplicación web una vez desde el servidor, como cualquier web. Después funciona sin conexión.",
                desktop:
                  "Está instalada en tu ordenador y funciona completamente sin internet.",
                kind: "pair",
              },
              {
                kind: "text",
                text: "Si algo falla en Urahn, envía un informe de errores anónimo para que yo pueda corregir el fallo. Indica el lugar del programa, la versión de Urahn, tu navegador y tu sistema operativo, y nada de tu árbol genealógico. También esto lo puedes desactivar en la configuración.",
              },
            ],
            short: "No. Tu árbol genealógico nunca sale de tu dispositivo.",
            title: "¿Urahn envía mis datos a internet?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn no envía datos de personas a ningún modelo de IA ni a ningún otro servicio.",
              },
            ],
            short: "No.",
            title: "¿Lee una IA mis datos?",
          },
        ],
        title: "Tus datos",
      },
      {
        icon: "exchange",
        id: "moving",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "Exporta tu árbol desde tu programa actual como archivo GEDCOM y ábrelo en Urahn con «Traer tu árbol».",
              },
            ],
            short: "Sí. Urahn lee GEDCOM 5.5.1 y 7.0, y GEDZIP con imágenes.",
            title: "¿Puedo traer mi árbol genealógico desde otro programa?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn escribe GEDCOM 5.5.1 y 7.0 y también GEDZIP con todas las imágenes. O guardas el proyecto entero como archivo de proyecto (.urahn).",
              },
            ],
            short: "Sí, cuando quieras.",
            title: "¿Puedo volver a llevarme mi árbol?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Así llevas un árbol del navegador a la aplicación de escritorio, de un Mac a un PC con Windows o a un móvil.",
              },
              {
                kind: "note",
                text: "No hay sincronización automática entre dispositivos.",
              },
            ],
            short:
              "Con un archivo de proyecto (.urahn) que abres en el otro dispositivo.",
            title: "¿Cómo paso mi proyecto a otro dispositivo?",
          },
        ],
        title: "Importar y exportar",
      },
      {
        icon: "basics",
        id: "gedcom",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "El formato lo mantiene FamilySearch. Las versiones 5.5.1 y 7.0 son las habituales; Urahn lee y escribe las dos.",
              },
              {
                kind: "link",
                page: "openGedcom",
                text: "Guía para abrir un archivo GEDCOM",
              },
            ],
            short:
              "Un archivo de texto terminado en .ged que guarda un árbol genealógico de forma que casi cualquier programa de genealogía puede leerlo.",
            title: "¿Qué es un archivo GEDCOM?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Un GEDZIP (.gdz) empaqueta el archivo GEDCOM y las imágenes en un único archivo comprimido. Urahn lee y escribe GEDZIP, pero no todos los programas lo hacen.",
              },
            ],
            short:
              "No. Solo contiene referencias a las imágenes, no las imágenes en sí.",
            title: "¿Un archivo GEDCOM incluye las imágenes?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "En Ancestry, las fotos y los documentos no van en el archivo. MyHeritage incluye referencias a las fotos.",
              },
              {
                kind: "link",
                page: "ancestry",
                text: "Guía para exportar desde Ancestry",
              },
              {
                kind: "link",
                page: "myHeritage",
                text: "Guía para exportar desde MyHeritage",
              },
            ],
            short:
              "Como archivo GEDCOM, que exportas desde la configuración de tu árbol.",
            title: "¿Cómo saco mi árbol genealógico de Ancestry o MyHeritage?",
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
              "Cualquier programa que instalas y que guarda tu árbol en tu ordenador, por ejemplo Urahn, Ahnenblatt, Gramps, MacFamilyTree y RootsMagic.",
            title: "¿Qué programas de árbol genealógico funcionan sin nube?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Webs como Ancestry y MyHeritage exigen una cuenta y, por lo general, una suscripción para buscar en sus archivos. Para anotar, ordenar y transmitir tu propia investigación no necesitas ninguna de las dos.",
              },
              {
                kind: "link",
                page: "compareOnline",
                text: "Webs de árboles genealógicos online comparadas",
              },
            ],
            short:
              "No. Un programa en tu propio dispositivo guarda un árbol genealógico sin cuenta y sin gastos fijos.",
            title:
              "¿Necesito una cuenta o una suscripción para un árbol genealógico?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Urahn sigue el Genealogical Proof Standard, la vara de medir que el Board for Certification of Genealogists fija para una investigación cuidadosa. Entre otras cosas, pide que cada dato nombre su fuente y que las pruebas contradictorias se conserven hasta que alguien las resuelva con razones.",
              },
              {
                kind: "text",
                text: "En Urahn añades la partida del registro parroquial o el acta justo en el dato que sacaste de ella. El filtro «Sin citas» de la lista de personas muestra lo que todavía falta. Cuando exportas un archivo GEDCOM, las citas van con él.",
              },
              {
                kind: "note",
                text: "Si solo quieres introducir nombres y fechas, no necesitas nada de esto. Urahn no pregunta ni avisa.",
              },
            ],
            short: "Sí, si tú quieres. Nada de ello es obligatorio.",
            title: "¿Me ayuda Urahn a citar bien mis fuentes?",
          },
        ],
        title: "GEDCOM y otros programas",
      },
      {
        icon: "apps",
        id: "apps",
        items: [
          {
            parts: [
              {
                kind: "text",
                text: "No hay nada que instalar. Urahn existe también como aplicación de escritorio para macOS (Apple silicon e Intel) y para Windows 10 y 11. La interfaz está en alemán, inglés, español, francés y portugués.",
              },
            ],
            short:
              "En cualquier dispositivo con un navegador actual: ordenador, tableta y móvil.",
            title: "¿En qué dispositivos funciona Urahn?",
          },
          {
            parts: [
              {
                browser:
                  "El proyecto está en el almacenamiento del navegador. Es la forma más rápida de conocer Urahn, y funciona también en un móvil.",
                desktop:
                  "El proyecto es una carpeta en tu disco. La aplicación se siente como un programa de tu sistema y puede con grandes colecciones de imágenes y vídeos. Para un trabajo duradero es la mejor opción.",
                kind: "pair",
              },
              {
                kind: "note",
                text: "Puedes cambiar cuando quieras. Guarda tu proyecto como archivo de proyecto (.urahn) y ábrelo en la otra aplicación.",
              },
            ],
            short:
              "Las dos hacen lo mismo. Se diferencian en dónde se guarda tu proyecto.",
            title:
              "¿Qué diferencia hay entre la aplicación web y la de escritorio?",
          },
        ],
        title: "Aplicación web y aplicación de escritorio",
      },
      {
        icon: "beta",
        id: "beta",
        items: [
          {
            parts: [
              {
                kind: "important",
                text: "Haz copias de seguridad de tu proyecto con regularidad durante la beta.",
              },
              {
                kind: "text",
                text: "Urahn te avisa cuando hay una versión nueva y la instala con un clic tuyo. Tus proyectos se quedan donde están. Solo la versión 0.1.0 todavía hay que sustituirla a mano por la nueva.",
              },
            ],
            short:
              "Puedes trabajar con Urahn, pero las cosas todavía cambian y puede haber errores.",
            title: "¿Qué significa «beta»?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Por eso macOS pregunta en el primer inicio. Los pasos están en la página de inicio, debajo de la descarga. En Windows solo avisa el instalador de fuera de la Store; Urahn desde Microsoft Store está firmado por Microsoft.",
              },
            ],
            short: "La beta para Mac aún no está firmada con Apple.",
            title: "¿Por qué avisa macOS durante la instalación?",
          },
          {
            parts: [
              {
                kind: "text",
                text: "Siguen siendo gratis las personas, familias, lugares, fuentes y archivos sin límite, todas las vistas del árbol, los archivos GEDCOM y guardar tu proyecto como archivo. También diseñas pósteres y tarjetas gratis y los guardas o imprimes hasta A4.",
              },
              {
                kind: "text",
                text: "Urahn Plus incluiría probablemente los pósteres desde A3, en varias hojas o para una imprenta, los pósteres y tarjetas sin «urahn.app» y el índice de nombres. En la app llevan la marca «Plus». Mientras Urahn esté en beta, también son gratis. Si llegará Urahn Plus, cuándo y cuánto costará aún no está decidido.",
              },
              {
                kind: "note",
                text: "Lo que hoy usas sin la marca «Plus» seguirá siendo gratis, también si llega Urahn Plus. Las novedades pueden ser de Plus, pero nada que sea gratis pasará a costar dinero.",
              },
            ],
            short:
              "Urahn sigue siendo gratis. Probablemente más adelante llegará Urahn Plus, para pósteres grandes y algunos extras.",
            title: "¿Cuánto cuesta Urahn?",
          },
        ],
        title: "Beta y precio",
      },
    ],
    intro: "¿Falta tu pregunta? Escríbeme.",
    labels: {
      browser: "En el navegador",
      desktop: "Aplicación de escritorio",
      important: "Importante:",
      note: "Conviene saber:",
      topics: "Temas",
    },
    title: "Preguntas y respuestas",
  },
  guides: {
    description:
      "Guías de genealogía: programas y webs de árboles genealógicos comparados, cómo abrir un archivo GEDCOM y cómo exportar un árbol de Ancestry o MyHeritage.",
    elsewhere: {
      faq: {
        link: "preguntas y respuestas",
        text: "Dónde guarda Urahn tu árbol genealógico y cómo vuelves a sacarlo está en las",
      },
      glossary: {
        link: "glosario",
        text: "Palabras como probando, implexo y padrino se explican en el",
      },
    },
    intro:
      "¿Empiezas ahora tu árbol genealógico o quieres cambiar de programa? Aquí tienes guías paso a paso y comparativas. Los botones y menús se llaman igual que en tu pantalla.",
    items: {
      ahnenblattMac: {
        description:
          "No hay Ahnenblatt para Mac, porque el programa solo funciona en Windows. Cómo llevar tu árbol genealógico a un Mac como archivo GEDCOM, con fuentes e imágenes, en cinco pasos.",
        hero: {
          alt: "La ascendencia de Sabine Wolf en Urahn, desde ella hasta sus tatarabuelos. Cada recuadro tiene un número: Sabine 1, su padre Dieter Wolf 2, su madre Renate Brandt 3, los padres de Renate 6 y 7.",
          caption:
            "La ascendencia en Urahn, aquí con la familia de ejemplo. Después de la importación verás tu propio árbol de la misma manera.",
          shot: "pedigree",
        },
        lead: "No hay Ahnenblatt para Mac. Según su manual, Ahnenblatt solo funciona en Windows. Guardas tu árbol en Ahnenblatt como archivo GEDCOM y lo abres en el Mac con otro programa, por ejemplo con Urahn.",
        sections: [
          {
            paragraphs: [
              "El manual dice que Ahnenblatt guarda todos los datos en un archivo GEDCOM. Al hacerlo reescribe las fechas en la notación de GEDCOM, y así «ca. 1900» puede convertirse en «um 1900» (hacia 1900).",
              "Lo que solo conoce Ahnenblatt, como la persona de inicio del Navigator, no va en el archivo.",
            ],
            title: "Qué contiene el archivo GEDCOM",
          },
          {
            paragraphs: [
              "Urahn lee GEDCOM 5.5.1 y 7.0 en los juegos de caracteres UTF-8, ANSI y ANSEL. También conoce los añadidos que los programas alemanes escriben según el anexo GEDCOM-L, como el nombre de pila de uso, los padrinos y los lugares con un identificador del GOV.",
              "Lo que Urahn no conoce lo guarda sin cambios y lo vuelve a escribir en el archivo en la siguiente exportación.",
            ],
            title: "Qué lee Urahn del archivo",
          },
          {
            paragraphs: [
              "«Speichern unter …» (Guardar como) crea un archivo nuevo. Tu archivo de Ahnenblatt (.ahn) no cambia, y puedes seguir usando Ahnenblatt en el ordenador con Windows.",
              "Urahn también funciona en Windows, así que puedes probarlo junto a Ahnenblatt antes de mudarte.",
            ],
            title: "¿Puedo seguir usando Ahnenblatt?",
          },
          {
            paragraphs: [
              "Las etiquetas son las alemanas del manual de Ahnenblatt 4. Si algo se llama distinto en tu versión, busca en «Datei» (Archivo) la opción de guardar en otro formato.",
              "Urahn no tiene ninguna relación con Ahnenblatt.",
            ],
            title: "Conviene saber",
          },
        ],
        steps: [
          {
            path: ["Datei", "Speichern unter …", "GEDCOM-Datei (*.ged)"],
            text: "Abre tu archivo de familia en Ahnenblatt y haz clic en «Datei» (Archivo) y luego en «Speichern unter …» (Guardar como). Elige «GEDCOM-Datei (*.ged)» como tipo de archivo y guarda.",
            title: "Guardar como archivo GEDCOM",
          },
          {
            text: "Al guardar, Ahnenblatt puede crear una carpeta de medios nueva y copiar en ella todas las imágenes y archivos. Si has añadido imágenes a las personas, acéptalo. El archivo GEDCOM en sí solo hace referencia a las imágenes.",
            title: "Llevarse las imágenes",
          },
          {
            text: "Copia el archivo .ged y la carpeta de medios al Mac, por ejemplo en una memoria USB.",
            title: "Copiar al Mac",
          },
          {
            text: "Abre app.urahn.app en el navegador o inicia la aplicación de escritorio para Mac. Haz clic en «Traer tu árbol» en la pantalla de bienvenida y elige el archivo .ged. El informe que aparece después indica lo que Urahn ha leído.",
            title: "Abrir en Urahn",
          },
          {
            text: "Las imágenes cuyo archivo todavía falta aparecen marcadas con «Falta el archivo» en Multimedia, en Urahn. Arrastra allí los archivos de la carpeta de medios. Urahn los reconoce por el nombre del archivo.",
            title: "Asignar las imágenes",
          },
        ],
        stepsTitle: "En cinco pasos",
        title: "¿Hay una versión de Ahnenblatt para Mac?",
      },
      ancestry: {
        description:
          "Cómo exportar tu árbol genealógico de Ancestry como archivo GEDCOM: cinco pasos por Tree Settings, con la ruta de clics. Qué deja fuera el archivo.",
        hero: {
          alt: "Las fuentes en Urahn, ordenadas por repositorio: tres registros parroquiales de Lindenthal, un registro de nacimientos de Dresde, una Biblia familiar y listas de pasajeros de Hamburgo.",
          caption:
            "Las citas de fuentes del archivo tienen su propia lista en Urahn, ordenada por repositorio. Estas son las fuentes de la familia de ejemplo.",
          shot: "sources",
        },
        lead: "Ancestry te permite exportar tu árbol genealógico y descargarlo como archivo GEDCOM. La exportación está en Tree Settings; las fotos y los documentos no van en el archivo.",
        sections: [
          {
            paragraphs: [
              "El archivo GEDCOM contiene personas, familias, eventos, lugares y citas de fuentes. Según Ancestry, no incluye fotos, documentos ni otros medios.",
              "Descarga una a una, desde la página de cada persona, las imágenes que te importen.",
            ],
            title: "Qué hay en el archivo y qué falta",
          },
          {
            paragraphs: [
              "Solo quien es dueño de un árbol puede exportarlo. Quien lo ve como invitado, colaborador o editor no encontrará la exportación.",
              "No necesitas una suscripción de pago para ello, así que puedes descargar el archivo también después de darte de baja, mientras tu cuenta exista.",
            ],
            title: "Quién puede exportar",
          },
          {
            paragraphs: [
              "Las etiquetas son las de diciembre de 2026, en la versión inglesa de Ancestry. Si algo se llama distinto en tu caso, busca la exportación en la configuración de tu árbol.",
              "Urahn no tiene ninguna relación con Ancestry.",
            ],
            title: "Conviene saber",
          },
        ],
        steps: [
          {
            path: ["Trees", "Your tree"],
            text: "Inicia sesión en Ancestry, haz clic en la pestaña «Trees» y selecciona el árbol que quieres exportar.",
            title: "Abrir el árbol",
          },
          {
            path: ["More", "Tree Settings"],
            text: "En la barra de herramientas de la izquierda, haz clic en «More» (los tres puntos) y selecciona «Tree Settings».",
            title: "Ir a Tree Settings",
          },
          {
            path: ["Export tree", "Export"],
            text: "En «Manage your tree», haz clic en «Export tree» y luego en «Export».",
            title: "Iniciar la exportación",
          },
          {
            text: "Ancestry prepara el archivo. Con un árbol grande tarda unos minutos. Si a los diez no ha pasado nada, recarga la página y vuelve a hacer clic.",
            title: "Esperar al archivo",
          },
          {
            path: ["Download Your GEDCOM File"],
            text: "Haz clic en «Download Your GEDCOM File». El archivo llega como archivo ZIP; descomprímelo y tendrás un archivo terminado en .ged.",
            title: "Descargar el archivo",
          },
        ],
        stepsTitle: "En cinco pasos",
        title: "¿Cómo exporto mi árbol genealógico de Ancestry?",
      },
      macFamilyTreeWindows: {
        description:
          "No hay MacFamilyTree para Windows, porque solo funciona en dispositivos de Apple. Cómo llevar tu árbol genealógico a un ordenador con Windows como archivo GEDCOM, con fuentes e imágenes, en cinco pasos.",
        hero: {
          alt: "Abanico con cinco generaciones de antepasados alrededor de una persona.",
          caption:
            "El abanico en Urahn, aquí con la familia de ejemplo. Abanico, árbol y ascendencia funcionan en el Mac, en Windows y en el navegador.",
          shot: "fan",
        },
        lead: "No hay MacFamilyTree para Windows. MacFamilyTree solo existe para el Mac, con MobileFamilyTree para iPhone y iPad. Para pasarte a Windows, exportas tu árbol como archivo GEDCOM y lo abres allí con otro programa, por ejemplo con Urahn.",
        sections: [
          {
            paragraphs: [
              "El archivo GEDCOM contiene personas, familias, eventos, lugares, fuentes y notas. No contiene imágenes, solo referencias a ellas. Si te llevas las imágenes, MacFamilyTree las pone en una carpeta propia durante la exportación.",
              "GEDCOM no tiene sitio para los gráficos y libros guardados. Esos se quedan en MacFamilyTree.",
            ],
            title: "Qué se lleva",
          },
          {
            paragraphs: [
              "Urahn lee GEDCOM 5.5.1 y 7.0 en los juegos de caracteres UTF-8, ANSI y ANSEL. Lo que Urahn no conoce lo guarda sin cambios y lo vuelve a escribir en el archivo en la siguiente exportación.",
              "En Windows, Urahn funciona como aplicación de escritorio para Windows 10 y 11 o en el navegador.",
            ],
            title: "Qué lee Urahn del archivo",
          },
          {
            paragraphs: [
              "Urahn funciona en el Mac, en Windows y en el navegador. Llevas un proyecto de un ordenador a otro como archivo de proyecto (.urahn), por ejemplo del Mac de tus padres a tu propio portátil con Windows.",
            ],
            title: "Mac y Windows en una misma familia",
          },
          {
            paragraphs: [
              "Los pasos describen MacFamilyTree 11 en inglés. Si algo se llama distinto en tu caso, busca la exportación en el menú «File» (Archivo).",
              "Urahn no tiene ninguna relación con Synium Software, el fabricante de MacFamilyTree.",
            ],
            title: "Conviene saber",
          },
        ],
        steps: [
          {
            text: "Abre tu árbol en MacFamilyTree y elige «File», «Export» y «GEDCOM».",
            title: "Abrir la exportación",
          },
          {
            text: "En la ventana de exportación, elige todas las personas y UTF-8 como formato. En los medios eliges qué tipos de archivo se llevan. Para una mudanza, llévatelos todos.",
            title: "Elegir los ajustes",
          },
          {
            text: "Haz clic en «Start GEDCOM Export», elige una carpeta y guarda el archivo. Copia el archivo .ged y las imágenes al ordenador con Windows, por ejemplo en una memoria USB.",
            title: "Guardar y copiar",
          },
          {
            text: "Abre app.urahn.app en el navegador o inicia la aplicación de escritorio para Windows. Haz clic en «Traer tu árbol» en la pantalla de bienvenida y elige el archivo .ged. El informe que aparece después indica lo que Urahn ha leído.",
            title: "Abrir en Urahn",
          },
          {
            text: "Las imágenes cuyo archivo todavía falta aparecen marcadas con «Falta el archivo» en Multimedia, en Urahn. Arrastra allí los archivos de la carpeta de exportación. Urahn los reconoce por el nombre del archivo.",
            title: "Asignar las imágenes",
          },
        ],
        stepsTitle: "En cinco pasos",
        title: "¿Existe MacFamilyTree para Windows?",
      },
      myHeritage: {
        description:
          "Cómo exportar tu árbol genealógico de MyHeritage como archivo GEDCOM: cuatro pasos por «Manage Trees», con la ruta de clics. Qué pasa con las fotos.",
        hero: {
          alt: "Los medios en Urahn: dibujos de una iglesia y de ciudades, y retratos pintados del siglo XVIII.",
          caption:
            "Las fotos que guardaste de tu sitio familiar se pueden volver a añadir en Urahn y vincular a las personas que aparecen en ellas. Estos son los medios de la familia de ejemplo.",
          shot: "media",
        },
        lead: "MyHeritage te permite exportar tu árbol genealógico como archivo GEDCOM. Inicias la exportación en «Manage Trees», y el enlace al archivo llega por correo electrónico.",
        sections: [
          {
            paragraphs: [
              "Un archivo GEDCOM es un archivo de texto y no contiene fotos. Si quieres, el archivo de MyHeritage hace referencia a las fotos de tu sitio familiar.",
              "Guarda las imágenes por separado mientras todavía tengas acceso a tu sitio familiar.",
            ],
            title: "Qué pasa con las fotos",
          },
          {
            paragraphs: [
              "Descarga el archivo antes de borrar tu cuenta. Cuando la cuenta desaparece, el árbol desaparece con ella.",
            ],
            title: "Antes de borrar tu cuenta",
          },
          {
            paragraphs: [
              "Si trabajas con Family Tree Builder, el programa de MyHeritage, exporta desde el menú del propio programa, no desde la web.",
            ],
            title: "Family Tree Builder",
          },
          {
            paragraphs: [
              "Las etiquetas son las de diciembre de 2026, en la versión inglesa de MyHeritage. Si algo se llama distinto en tu caso, busca la exportación donde se gestionan tus árboles.",
              "Urahn no tiene ninguna relación con MyHeritage.",
            ],
            title: "Conviene saber",
          },
        ],
        steps: [
          {
            text: "Inicia sesión en tu sitio familiar de MyHeritage.",
            title: "Iniciar sesión",
          },
          {
            path: ["Family tree", "Manage Trees"],
            text: "Pasa el ratón por encima de «Family tree» y haz clic en «Manage Trees».",
            title: "Manage Trees",
          },
          {
            path: ["Export to GEDCOM", "Begin the export"],
            text: "Haz clic en «Export to GEDCOM» junto al nombre del árbol. En la página siguiente, elige si el archivo debe hacer referencia a tus fotos y haz clic en «Begin the export».",
            title: "Iniciar la exportación",
          },
          {
            text: "MyHeritage te envía un correo con un enlace para descargar el archivo terminado en .ged.",
            title: "Descargar el archivo",
          },
        ],
        stepsTitle: "En cuatro pasos",
        title: "¿Cómo exporto mi árbol genealógico de MyHeritage?",
      },
      openGedcom: {
        description:
          "Cómo abrir un archivo GEDCOM (.ged): con un programa de genealogía, por ejemplo Urahn, directamente en el navegador, sin cuenta y sin subir nada.",
        hero: {
          alt: "La bienvenida de Urahn. Una de las tres formas de empezar es «Traer tu árbol», para un archivo GEDCOM de Ancestry, MyHeritage u otro programa.",
          caption:
            "La bienvenida en la aplicación web. La importación empieza con «Traer tu árbol».",
          shot: "import",
        },
        lead: "Un archivo GEDCOM (.ged) se abre con un programa de genealogía. En Urahn funciona directamente en el navegador, sin instalar nada y sin cuenta, y el archivo no sale de tu dispositivo.",
        sections: [
          {
            paragraphs: [
              "Un archivo GEDCOM es un archivo de texto que guarda un árbol genealógico de forma que casi cualquier programa de genealogía puede leerlo. Su nombre termina en .ged.",
              "Las versiones 5.5.1 y 7.0 son las habituales. Urahn lee las dos.",
            ],
            title: "¿Qué es un archivo GEDCOM?",
          },
          {
            paragraphs: [
              "Un archivo GEDCOM no contiene imágenes, solo referencias a ellas. Un GEDZIP (.gdz) empaqueta el archivo GEDCOM y las imágenes en un único archivo comprimido; Urahn lo abre de la misma manera.",
            ],
            title: "¿Y las imágenes?",
          },
          {
            paragraphs: [
              "Sí, porque es un archivo de texto. Verás líneas con códigos como INDI para una persona o BIRT para un nacimiento, pero ningún árbol.",
              "Para leerlo y editarlo necesitas un programa de genealogía.",
            ],
            title: "¿Puedo abrir el archivo en un editor de texto?",
          },
          {
            paragraphs: [
              "Urahn lee el archivo en tu dispositivo y no lo sube a ningún sitio. Vale para la aplicación web y para la de escritorio.",
            ],
            title: "¿El archivo sigue siendo privado?",
          },
        ],
        steps: [
          {
            text: "Abre app.urahn.app en tu navegador o inicia la aplicación de escritorio. No necesitas cuenta.",
            title: "Abrir Urahn",
          },
          {
            text: "Cuando Urahn te dé la bienvenida, haz clic en «Traer tu árbol» y elige el archivo. En un proyecto nuevo y vacío, el resumen ofrece lo mismo en «¿Ya tienes un árbol en otro programa?». Haz clic allí en «Elegir archivo…» o suelta el archivo encima. Cuando ya tienes proyectos, haz clic arriba a la izquierda en el nombre de tu proyecto y luego en «Abrir un archivo…».",
            title: "Elegir el archivo",
          },
          {
            figure: {
              alt: "El informe «Importación completada»: 34 personas, 14 familias, 107 eventos, 11 lugares, 6 fuentes, 11 citas, 2 repositorios, 3 notas, 0 elementos multimedia.",
              caption:
                "El informe tras importar un archivo GEDCOM de la familia Lindner de ejemplo.",
              shot: "import-report",
            },
            text: "Urahn lee el archivo e indica lo que ha encontrado: personas, familias, eventos, lugares, fuentes. Los datos que solo conoce otro programa se guardan sin cambios.",
            title: "Leer el informe",
          },
          {
            text: "Cierra el informe. Verás tu árbol genealógico como árbol, abanico o ascendencia. Urahn no modifica el archivo.",
            title: "Ver el árbol",
          },
        ],
        stepsTitle: "En cuatro pasos",
        title: "¿Cómo abro un archivo GEDCOM?",
      },
      startResearch: {
        description:
          "Cómo investigar antepasados alemanes: qué anotar primero, qué actas expide un Standesamt (registro civil alemán) y dónde están los libros parroquiales anteriores a 1874.",
        hero: {
          alt: "Una partida de bautismo de 1758 del registro parroquial de Lindenthal, como fuente en Urahn con página y número de partida.",
          caption:
            "Cada fuente tiene su propia página en Urahn. Esta es una partida de bautismo de la familia de ejemplo.",
          shot: "source",
        },
        lead: "Investigar antepasados alemanes empieza por lo que ya sabes. Anota a tus padres y abuelos, reúne los documentos de la familia y luego pregunta en los registros civiles alemanes, en los archivos y en los portales de libros parroquiales.",
        sections: [
          {
            paragraphs: [
              "El registro civil te lleva hasta la década de 1870; los libros parroquiales, a menudo hasta el siglo XVII. Muchos libros parroquiales empiezan solo después de la Guerra de los Treinta Años (1618 a 1648), porque los más antiguos se perdieron.",
              "Las partidas de los libros parroquiales están escritas casi siempre en la antigua letra alemana Kurrent, las católicas a menudo en latín.",
            ],
            title: "¿Hasta dónde puedo llegar?",
          },
          {
            paragraphs: [
              "No. Webs como Ancestry y MyHeritage tienen grandes colecciones y tests de ADN, pero cuestan dinero, y tu árbol queda en sus servidores. Para empezar bastan los papeles de la familia, los registros civiles, los archivos y los portales de libros parroquiales.",
            ],
            title: "¿Necesito una cuenta en una web de genealogía?",
          },
        ],
        steps: [
          {
            text: "Anota tu nombre, tu fecha y lugar de nacimiento, y luego lo mismo de tus padres y abuelos. Apunta de dónde viene cada dato. Un recuerdo es una pista; solo un documento es una prueba.",
            title: "Empieza por ti",
          },
          {
            text: "Los parientes mayores conocen nombres, lugares y oficios que no recoge ningún documento. Pregunta por lugares de nacimiento, mudanzas, los hermanos de tus abuelos y fotos. Anota las respuestas con la fecha en que preguntaste.",
            title: "Pregunta a la familia",
          },
          {
            text: "Muchas familias alemanas guardaban un Familienstammbuch, un libro de familia con actas o copias del registro civil. De la época nazi suele haber un Ahnenpass que enumera los antepasados con fechas y lugares. Sus datos se copiaron de otros documentos, así que compruébalos con los originales. También ayudan las cartas, las esquelas y las fotos con nombres en el reverso.",
            title: "Busca papeles en casa",
          },
          {
            text: "Los registros civiles (Standesämter) anotan nacimientos, matrimonios y defunciones en Prusia desde el 1 de octubre de 1874 y en todo el Imperio alemán desde el 1 de enero de 1876. Se pide al registro del distrito donde ocurrió el hecho. Pueden solicitarlo la persona interesada, su cónyuge, sus antepasados y sus descendientes; cualquier otra persona debe acreditar un interés legítimo (§ 62 PStG).",
            title: "Pide actas al Standesamt",
          },
          {
            text: "Un registro civil conserva sus libros solo durante un plazo fijo: nacimientos 110 años, matrimonios 80 años y defunciones 30 años (§ 5 PStG). Después los ofrece al archivo público competente, normalmente el archivo municipal o del distrito (§ 7 PStG). Así que, para un nacimiento de 1910, busca primero en el archivo.",
            title: "Busca los libros más antiguos en los archivos",
          },
          {
            figure: {
              alt: "Las citas de una fuente en Urahn: página y número de partida, fecha, la partida transcrita y los eventos que prueba.",
              caption:
                "Una partida transcrita se convierte en una cita en Urahn, junto con los eventos que prueba.",
              shot: "citations",
            },
            text: "Antes de los registros civiles, los párrocos anotaban bautismos, matrimonios y entierros en los libros parroquiales. Los libros parroquiales católicos de muchas diócesis de Alemania y Austria se consultan gratis en Matricula. Los protestantes están casi todos en Archion, que pide un pase. 30 días cuestan 19,90 € (diciembre de 2026).",
            title: "Lee los libros parroquiales anteriores a 1874",
          },
          {
            figure: {
              alt: "Lista de personas con fechas de vida, padres y parejas, con filtros como «Sin citas» y «Sin padres» encima.",
              caption:
                "Los filtros de la lista de personas muestran a quién le faltan todavía padres o citas.",
              shot: "persons",
            },
            text: "Introduce cada persona con sus fechas en un programa de genealogía y adjunta a cada dato la fuente de la que viene. En Urahn, la lista de personas muestra a quién le faltan todavía padres o citas.",
            title: "Guárdalo todo en un mismo sitio",
          },
        ],
        stepsTitle: "Los primeros pasos",
        title: "Cómo empezar a investigar a tus antepasados alemanes",
      },
    },
    next: {
      figure: {
        alt: "La bienvenida de Urahn. Una de las tres formas de empezar es «Traer tu árbol», para un archivo GEDCOM de Ancestry, MyHeritage u otro programa.",
        caption: "En Urahn, «Traer tu árbol» lee el archivo.",
        shot: "import",
      },
      link: "¿Cómo abro un archivo GEDCOM?",
      text: "El archivo lo abres en cualquier programa de genealogía, por ejemplo en Urahn, directamente en el navegador.",
      title: "¿Y después?",
    },
    path: "Ruta de clics",
    shortWay: "Todos los clics de un vistazo",
    title: "Guías",
  },
  hero: {
    browser: "O prueba Urahn ahora mismo en el navegador.",
    lead: "Con Urahn conviertes nombres, fotos y recuerdos en un árbol genealógico. Empiezas sin más, no hace falta manual. Y tu árbol se queda contigo: sin cuenta, sin nube.",
    note: "La beta es gratis y funciona en macOS y Windows.",
    shotAlt:
      "Urahn mostrando el árbol de la familia de ejemplo: cuatro generaciones en forma de árbol y, al lado, la persona seleccionada con sus padres y sus imágenes.",
    title: "¿Quiénes vinieron antes que tú?",
  },
  imprint: {
    description: "Aviso legal de Urahn: responsable, dirección y contacto.",
    contact: "Contacto",
    credits: {
      paragraphs: [
        "Las capturas de pantalla muestran una familia de ejemplo inventada. Los retratos históricos que aparecen en ellas son obras de dominio público o publicadas bajo CC0, del Rijksmuseum de Ámsterdam, del Metropolitan Museum of Art y de la State Library of New South Wales. No muestran a las personas inventadas a las que están asignados. Todas las demás imágenes de la familia de ejemplo son ilustraciones.",
        "Las tipografías Inter y Bricolage Grotesque tienen licencia SIL Open Font License 1.1. La letra Kurrent del glosario está compuesta en Wiegel Kurrent, de Peter Wiegel (peter-wiegel.de), gratuita también para uso comercial.",
      ],
      title: "Créditos de las imágenes",
    },
    liability: {
      paragraphs: [
        "El contenido de estas páginas se ha redactado con cuidado. No puedo garantizar que sea correcto, completo y actual.",
        "Esta web enlaza a páginas de otros proveedores. De su contenido solo responden sus operadores. Cuando se pusieron los enlaces, no se apreciaba ninguna infracción legal.",
      ],
      title: "Responsabilidad por contenidos y enlaces",
    },
    provider:
      "Información según el § 5 DDG (Ley alemana de servicios digitales)",
    responsible:
      "Responsable del contenido según el § 18, apartado 2, MStV (Tratado Interestatal alemán sobre Medios)",
    title: "Aviso legal",
    vatId:
      "Número de identificación a efectos del IVA según el § 27 a de la Ley alemana del IVA",
  },
  meta: {
    description:
      "Urahn es un programa de árbol genealógico para macOS, Windows y el navegador. Empiezas sin más, y tu árbol se queda contigo: sin cuenta, sin nube. Abre archivos GEDCOM de Ancestry, MyHeritage y otros programas.",
    imageAlt:
      "El icono de Urahn, unos anillos de papel, junto a la pregunta «¿Quiénes vinieron antes que tú?»",
    locale: "es_ES",
    title: "Programa de genealogía sin nube",
  },
  notFound: {
    home: "Ir a la página de inicio",
    text: "En esta dirección no hay nada. Puede que la página se haya movido.",
    title: "Página no encontrada",
  },
  footer: { legal: "Legal", product: "Urahn", read: "Aprender" },
  more: {
    faq: {
      link: "Todas las preguntas",
      text: "Dónde está tu árbol genealógico, cómo lo traes y qué significa la beta.",
      title: "Preguntas y respuestas",
    },
    glossary: {
      link: "Abrir el glosario",
      text: "{count} términos de genealogía de la A a la Z, cada uno explicado en dos o tres frases.",
      title: "Glosario",
    },
    guides: {
      link: "Todas las guías",
      text: "Guías y comparativas para empezar con la genealogía o cambiar de programa.",
      title: "Guías",
    },
    news: {
      link: "Todas las versiones",
      text: "Lo que han añadido las últimas versiones.",
      title: "Novedades de Urahn",
    },
    title: "Para seguir leyendo",
  },
  nav: {
    crumbs: "Ruta de navegación",
    download: "Descargar",
    faq: "Preguntas",
    features: "Funciones",
    glossary: "Glosario",
    guides: "Guías",
    home: "Urahn, a la página de inicio",
    homeCrumb: "Inicio",
    main: "Navegación principal",
    menu: "Menú",
    menuClose: "Cerrar menú",
    news: "Novedades",
    openApp: "Abrir en el navegador",
    language: "Idioma",
    skip: "Saltar al contenido",
  },
  news: {
    all: {
      one: "El cambio de la versión {version}",
      other: "Los {count} cambios de la versión {version}",
    },
    description:
      "Qué ha cambiado en Urahn: funciones nuevas y correcciones en la aplicación web y en la de escritorio, de la versión más nueva a la más antigua.",
    detailDescription:
      "{headline}. Versión {version} de Urahn, del {date}, con cada función nueva y cada corrección.",
    detailTitle: "Urahn {version}: {headline}",
    detailUpcomingDescription:
      "{headline}. Lo que trae la versión {version} de Urahn y ya tiene la aplicación web, con cada cambio.",
    feed: {
      link: "Suscribirse al canal RSS",
      title: "Novedades de Urahn",
    },
    neighbours: {
      label: "Más versiones",
      newer: "Versión más nueva",
      older: "Versión anterior",
    },
    others: "Más",
    showAll: "Los {count} cambios desde la versión {version}",
    since: "Desde la versión {version}",
    upcoming: "Llega con la versión {version}",
    download: {
      link: "Ir a la descarga",
      text: "Puedes descargar la aplicación de escritorio más reciente para macOS y Windows en la página de inicio.",
    },
    intro:
      "La aplicación web recibe cada cambio en cuanto está listo. La aplicación de escritorio lo recibe con la siguiente versión y pregunta al iniciarse si quieres actualizar. Si la tienes de Microsoft Store, Windows la actualiza a través de la Store.",
    kinds: {
      feat: "Nuevo",
      fix: "Corregido",
      perf: "Más rápido",
      revert: "Retirado",
    },
    lead: "Qué ha cambiado en Urahn, de la versión más nueva a la más antigua.",
    more: "También nuevo",
    title: "Novedades de Urahn",
    unreleased: {
      text: "Esto llegó después de la versión {version}. Ya puedes usarlo en la aplicación web; la aplicación de escritorio lo recibe con la siguiente versión.",
      title: "Ya en la aplicación web",
    },
    version: "Versión {version}",
  },
  ownership: {
    items: [
      {
        text: "Descargas Urahn y empiezas. Nadie te pide tu dirección de correo.",
        title: "Sin cuenta",
      },
      {
        text: "Guardas tu árbol como archivo y se lo pasas a quien quieras. El archivo de proyecto (.urahn) lleva dentro todas las imágenes. Un archivo GEDCOM lo leen también otros programas.",
        title: "Un archivo que es tuyo",
      },
      {
        text: "Urahn se conecta para el mapa, para las versiones nuevas y con un informe de errores anónimo si algo falla. Lo demás solo ocurre cuando tú lo pides, por ejemplo al buscar los datos de un lugar. El mapa y los informes de errores se pueden desactivar.",
        title: "Funciona también sin internet",
      },
      {
        text: "Urahn no envía datos de personas a ningún modelo de IA ni a otros servicios.",
        title: "Ninguna IA lee tus datos",
      },
    ],
    lead: "En un árbol genealógico también hay personas que viven. Sus datos no le importan a nadie más. Por eso Urahn no tiene ni cuenta ni nube.",
    title: "Tu árbol se queda contigo",
  },
  press: {
    contact: {
      subject: "Consulta de prensa sobre Urahn",
      text: "Para preguntas, una conversación o una demostración, escríbeme por correo. Suelo responder en dos días laborables.",
      title: "Contacto",
    },
    description:
      "Urahn para prensa, blogs y asociaciones: resumen, datos, capturas de pantalla y contacto.",
    facts: {
      items: [
        { text: "Programa de investigación genealógica", title: "Qué" },
        {
          text: "macOS, Windows y en el navegador, también en el móvil",
          title: "Dónde funciona",
        },
        {
          text: "Alemán, inglés, español, francés, portugués",
          title: "Idiomas",
        },
        {
          text: "GEDCOM 5.5.1 y 7.0, GEDZIP, archivo de proyecto propio (.urahn)",
          title: "Formatos",
        },
        {
          text: "En tu propio dispositivo. Sin cuenta, sin nube, sin transmisión de datos personales.",
          title: "Dónde están los datos",
        },
        {
          text: "Beta pública desde diciembre de 2026, gratuita",
          title: "Estado",
        },
        { text: "Manuel Dugué, Dresde, Alemania", title: "Desarrollador" },
      ],
      title: "Datos",
    },
    images: {
      items: [
        {
          file: "/shots/tree-en-light.webp",
          label: "Árbol genealógico, claro",
        },
        {
          file: "/shots/tree-en-dark.webp",
          label: "Árbol genealógico, oscuro",
        },
        { file: "/shots/fan-en-light.webp", label: "Abanico, claro" },
        { file: "/shots/fan-en-dark.webp", label: "Abanico, oscuro" },
        {
          file: "/shots/person-en-light.webp",
          label: "Perfil de una persona, claro",
        },
        {
          file: "/shots/person-en-dark.webp",
          label: "Perfil de una persona, oscuro",
        },
        {
          file: "/shots/persons-en-light.webp",
          label: "Lista de personas, claro",
        },
        {
          file: "/shots/persons-en-dark.webp",
          label: "Lista de personas, oscuro",
        },
        { file: "/og-en.png", label: "Imagen para enlaces compartidos" },
        { file: "/logo.svg", label: "Logotipo (SVG)" },
        { file: "/app-icon.png", label: "Icono de la app (PNG)" },
      ],
      text: "Las imágenes muestran una familia de ejemplo inventada y se pueden usar en artículos sobre Urahn. Las capturas de pantalla muestran la interfaz en inglés.",
      title: "Imágenes",
    },
    intro:
      "Todo lo que necesitas para escribir sobre Urahn. Puedes probar Urahn en el navegador sin registrarte, con una familia de ejemplo de once generaciones.",
    summary: {
      paragraphs: [
        "Urahn es un programa de árbol genealógico que se empieza a usar sin manual. El árbol se queda en el propio dispositivo, sin cuenta y sin nube.",
        "Personas, familias, lugares, fuentes e imágenes están en un mismo proyecto, guardado como carpeta en el disco o en el almacenamiento del navegador. Urahn muestra el árbol como gráfico, como abanico y como ascendencia, recoge las fechas tal como las dan las fuentes, busca contradicciones y nombra el parentesco entre dos personas. Abre árboles de otros programas como archivos GEDCOM (5.5.1 y 7.0) y los exporta de la misma forma.",
      ],
      title: "Urahn en pocas palabras",
    },
    title: "Prensa",
  },
  privacy: {
    description:
      "Privacidad en Urahn: sin cookies, sin cuentas, sin publicidad. Tu árbol genealógico nunca sale de tu dispositivo.",
    controller: "Responsable del tratamiento",
    intro:
      "Tu árbol genealógico no sale de tu dispositivo. La web y la aplicación no ponen cookies ni tienen cuentas. Solo se cuentan visitas anónimas a las páginas. Si algo falla en la aplicación, envía un informe de errores que no contiene nada de tu árbol genealógico.",
    sections: [
      {
        paragraphs: [
          "Esta web está alojada en Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, EE. UU. Cuando abres una página, Vercel trata los datos de conexión necesarios para ello: tu dirección IP, la fecha y la hora, la dirección solicitada y lo que tu navegador dice de sí mismo.",
          "Esto es necesario para entregar la página y protegerla de ataques (art. 6.1.f RGPD). Vercel actúa como encargado del tratamiento. Para la transferencia a EE. UU., Vercel está certificada en el Marco de Privacidad de Datos UE-EE. UU.",
          "Las fuentes tipográficas y las imágenes las sirve esta misma web. El único contenido de terceros son los vídeos de YouTube de la página de inicio y de algunas guías, y cada uno se carga solo cuando haces clic en él (consulta «Vídeos»).",
        ],
        title: "Visitar la web",
      },
      {
        paragraphs: [
          "Para saber cuántas personas visitan esta web y la aplicación web, uso Vercel Web Analytics. El servicio no pone cookies ni guarda nada en tu dispositivo. Registra la página solicitada, la página de la que vienes, el país y el tipo de dispositivo, navegador y sistema operativo.",
          "Para contar las visitas, Vercel calcula un código corto a partir de la dirección IP y la identificación del navegador y lo descarta a las 24 horas. La dirección IP en sí no se guarda, y el servicio no te reconoce a lo largo de varios días ni entre varias webs. La base es mi interés legítimo en conocer el alcance de la web sin seguir a sus visitantes (art. 6.1.f RGPD).",
          "En la aplicación web solo se cuenta que se ha abierto, no lo que miras en ella. La aplicación de escritorio no cuenta nada.",
        ],
        title: "Recuento de visitas",
      },
      {
        paragraphs: [
          "Los instaladores están alojados en GitHub (GitHub Inc., 88 Colin P Kelly Jr Street, San Francisco, CA 94107, EE. UU.). Cuando haces clic en una descarga, tu navegador obtiene el archivo de allí y GitHub conoce tu dirección IP. Se aplica la declaración de privacidad de GitHub.",
        ],
        title: "Descargas",
      },
      {
        paragraphs: [
          "La página de inicio y algunas guías muestran vídeos alojados en YouTube (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlanda). Hasta que inicias uno, la página solo muestra una imagen de vista previa que sirve ella misma y no establece ninguna conexión con YouTube.",
          "Solo cuando haces clic en «Ver vídeo», tu navegador carga el reproductor desde youtube-nocookie.com, el modo de privacidad mejorada de YouTube. Google conoce entonces tu dirección IP y datos de tu navegador. YouTube puede además guardar datos en tu dispositivo, y Google puede transferir los datos a EE. UU. Al hacer clic das tu consentimiento (art. 6.1.a RGPD, § 25, apartado 1, TDDDG). Se aplica la política de privacidad de Google.",
          "La aplicación muestra los mismos vídeos en el primer inicio y en un proyecto nuevo, también allí solo como imagen de vista previa hasta que haces clic en uno. En la aplicación de escritorio, el reproductor se carga a través de la página urahn.app/play, que no carga nada más y no cuenta nada. Nada de tu árbol genealógico va a YouTube.",
        ],
        title: "Vídeos",
      },
      {
        paragraphs: [
          "La aplicación de escritorio guarda tus proyectos solo en tu dispositivo. No transmite nada sobre las personas de tu árbol genealógico, ni a mí ni a nadie.",
          "La aplicación web de app.urahn.app la entrega Vercel, igual que esta web. Tus proyectos se guardan en el almacenamiento de tu navegador en tu dispositivo y no se suben.",
          "Cuando Urahn muestra un mapa, carga las teselas del mapa de OpenFreeMap (tiles.openfreemap.org). El servicio conoce tu dirección IP y la parte del mapa que se muestra, pero nada de tu árbol genealógico. Puedes desactivar los mapas en la configuración de Urahn.",
          "Cuando haces clic en «Buscar datos del lugar» en un lugar, Urahn envía su nombre, con los lugares en que se encuentra, a Nominatim, el servicio de búsqueda de OpenStreetMap (nominatim.openstreetmap.org). El servicio conoce tu dirección IP y el nombre que has buscado. Antes, Urahn pregunta a urahn.app si este sigue siendo el servicio correcto, sin enviar ningún nombre de lugar. Si el servicio ha cambiado, Urahn te dice cuál es el nuevo antes de enviarle nada. Esto solo ocurre con tu clic, nunca por sí solo.",
          "En el perfil de una persona y en la página de un lugar, «Buscar en otros sitios» tiene enlaces a otras webs: la búsqueda de genealogy.net, GEDBAS, FamilySearch, el GOV y Matricula. Un enlace así lleva el apellido, el nombre de pila, el año de nacimiento o el lugar de nacimiento, para que la búsqueda de allí ya esté rellenada. Solo se abre en tu navegador cuando haces clic en él, y la web conoce lo que va en la dirección, como si lo hubieras escrito tú. Señala el pequeño globo junto a un enlace para ver lo que lleva. Las personas marcadas como privadas no tienen esos enlaces.",
          "Después de iniciarse, la aplicación de escritorio pregunta a GitHub (github.com) si hay una versión nueva y la descarga de allí si estás de acuerdo. GitHub conoce tu dirección IP, pero nada de tu árbol genealógico.",
        ],
        title: "La aplicación",
      },
      {
        paragraphs: [
          "Si en Urahn ocurre algo que apunta a un fallo del programa, la aplicación envía un informe de errores a Sentry (Functional Software, Inc., 45 Fremont Street, San Francisco, CA 94105, EE. UU.). Los informes se guardan en la UE, en Fráncfort del Meno. Así me entero de los fallos y puedo corregirlos (art. 6.1.f RGPD). Sentry actúa como encargado del tratamiento.",
          "Un informe contiene el tipo de error, cómo lo detectó Urahn, el lugar en el código del programa, la versión de Urahn, el idioma de la interfaz, y el navegador y el sistema operativo. No contiene nombres, fechas, lugares, notas ni imágenes de tu árbol genealógico, ni nombres de archivo, ni la dirección de la página que estaba abierta. Urahn deja fuera también el texto del mensaje de error, porque podría citar contenido. Solo se conservan unas pocas frases fijas del navegador, como «Load failed», tomadas de una lista propia de Urahn y no del mensaje.",
          "Cuando se envía un informe, Sentry conoce tu dirección IP, pero no la guarda. Ningún identificador une varios informes entre sí ni contigo. Tu sesión no se graba.",
          "Puedes desactivar los informes de errores en la configuración de Urahn, en «Informes de errores». Urahn deja entonces de conectarse para ellos.",
        ],
        title: "Informes de errores",
      },
      {
        paragraphs: [
          "Si me envías un correo, uso tus datos para responderte (art. 6.1.f RGPD) y los borro cuando el asunto está resuelto.",
        ],
        title: "Contacto por correo electrónico",
      },
      {
        paragraphs: [
          "Tienes derecho a acceder a los datos que se tratan sobre ti, a que se rectifiquen, se supriman o se limite su tratamiento, a la portabilidad de los datos y a oponerte al tratamiento. Escríbeme a la dirección indicada arriba.",
          "También puedes presentar una reclamación ante una autoridad de control de protección de datos, por ejemplo la del lugar donde vives.",
        ],
        title: "Tus derechos",
      },
    ],
    title: "Privacidad",
    updated: "Última actualización: diciembre de 2026",
  },
  showcases: [
    {
      alt: "Abanico con cinco generaciones de antepasados alrededor de una persona.",
      shot: "fan",
      text: "Mira a tu familia como árbol, como abanico o como ascendencia. Haz clic en alguien, y todo se ordena a su alrededor. Padres, parejas e hijos los añades directamente en el árbol.",
      title: "Un clic, y la abuela está en el centro",
    },
    {
      alt: "Perfil de una persona con retrato, imágenes, cronología, padres y lugares.",
      shot: "person",
      text: "Anotas el nacimiento, la boda, el oficio y las mudanzas, y Urahn forma con ello la cronología de una vida. Al lado están la familia, las fotos y los lugares. Y en cada dato puedes anotar de dónde lo sabes.",
      title: "Toda una vida en una página",
    },
    {
      alt: "Lista de personas con fechas de vida, padres y parejas, con filtros como «Sin citas» y «Sin padres» encima.",
      shot: "persons",
      text: "¿A quién le faltan los padres, a quién la fecha de nacimiento, qué dato no tiene fuente? Las listas te muestran por dónde seguir buscando. Y la búsqueda encuentra también lo que un día escribiste en una nota.",
      title: "¿Quién falta todavía?",
    },
  ],
  videos: {
    items: {
      addRelatives: {
        alt: "Imagen de portada del vídeo: «Add relatives, right in the tree» junto a un árbol genealógico con Sabine Wolf.",
        caption:
          "Pon el árbol en modo de edición, haz clic en un hueco libre y añade un padre, una madre, una pareja o un hijo.",
        title: "Añadir familiares",
      },
      backup: {
        alt: "Imagen de portada del vídeo: «Copia de tu árbol» junto al archivo «wolf-family.urahn».",
        caption:
          "Guarda todo tu proyecto en un solo archivo. Para otros programas exportas un archivo GEDCOM con las fotos.",
        title: "Hacer una copia de tu árbol",
      },
      kinship: {
        alt: "Imagen de portada del vídeo: «¿Qué parentesco tenemos?» junto al camino de Richard Wolf a Otto Wolf, con la palabra «Tío abuelo».",
        caption:
          "Elige a dos personas, y Urahn te dice qué parentesco tienen. También ves el camino de una a otra.",
        title: "¿Qué parentesco tenemos?",
      },
      openGedcom: {
        alt: "Imagen de portada del vídeo: «Abrir un archivo GEDCOM» junto al comienzo de un archivo GEDCOM.",
        caption:
          "Cómo abrir en Urahn un archivo GEDCOM de Ancestry, MyHeritage u otro programa, sin cuenta y directamente en el navegador.",
        title: "Abrir un archivo GEDCOM",
      },
      views: {
        alt: "Imagen de portada del vídeo: «Tres formas de ver a tu familia» junto a un abanico.",
        caption:
          "La misma familia, una vez como árbol, otra como abanico y otra como ascendencia.",
        title: "Árbol, abanico o ascendencia",
      },
    },
    lead: "En menos de un minuto, el vídeo muestra cómo abrir en Urahn un archivo GEDCOM de Ancestry, MyHeritage u otro programa, directamente en el navegador y sin cuenta.",
    more: "Más vídeos cortos",
    note: "Con subtítulos. La página no carga nada de YouTube hasta que haces clic en «Ver vídeo».",
    play: "Ver vídeo",
    title: "¿Ya tienes un árbol genealógico? Tráelo.",
  },
};
