import type { Glossary } from "./types";

/**
 * The words of the companions of the lexicon, Spanish. Examples come from
 * the demo family Lindner (`packages/core/src/demo/demo.ts`); where an
 * example is made up, its caption says so. Sources quoted from German
 * records stay German, their glosses are Spanish.
 */
export const companionsEs: Pick<Glossary, "companions" | "kit" | "widgets"> = {
  companions: {
    adoption: {
      alt: "Wilhelmine Krause es la madre biológica de Anna Martha Krause. Carl August y Clara Therese Lindner son sus padres adoptivos; la línea hacia ellos es discontinua.",
      caption:
        "Anna Martha tiene dos parejas de padres: su madre biológica, criada según el expediente de adopción, y los Lindner, que la acogieron en 1861.",
      labels: { birth: "madre biológica" },
    },
    adressbuch: {
      caption:
        "Así podrían aparecer Carl August Lindner en la guía de Dresde de 1852 y Paul Wolf en la de Breslavia de 1912. El oficio y la dirección vienen de la familia de ejemplo; las abreviaturas son las habituales.",
      text: "[[Lindner, Carl Aug.|Primero el apellido, luego el nombre de pila, a menudo abreviado: Carl August Lindner.]], [[Kaufm.|Kaufmann, comerciante]], [[Pirn. Vorst.|Pirnaische Vorstadt, un barrio de Dresde. Normalmente siguen la calle, el número y el piso.]]\n[[Wolf, Paul|Paul Wolf, de Breslavia]], [[Zugschaffn.|Zugschaffner, revisor de tren en los ferrocarriles del Estado]], [[Matthiasstr. 41|Matthiasstraße 41, su domicilio]]",
      title: "Leer dos entradas",
    },
    ahnenliste: {
      caption:
        "Los huecos en los números son antepasados que nadie ha encontrado todavía. El 838 y el 839 remiten al 832 y el 833. Son las mismas personas, porque en 1785 dos nietos de Johann Christoph Lindner se casaron entre sí.",
      labels: { generation: "Generación" },
      title: "La lista de antepasados de Sabine Wolf",
    },
    ahnentafel: {
      alt: "La Ahnentafel de Sabine Wolf a lo largo de cuatro generaciones. Sabine a la izquierda con el número 1; a la derecha, sus padres con el 2 y el 3, sus abuelos con el 4 al 7 y sus bisabuelos con el 8 al 15.",
      caption:
        "La Ahnentafel de Sabine Wolf a lo largo de cuatro generaciones. Aquí todos los puestos están ocupados; desde la quinta generación, la familia solo conoce la línea Lindner.",
    },
    aufgebot: {
      caption:
        "Johann Gottlieb Lindner y Maria Rosina Richter se casaron el martes 17 de mayo de 1785. Si las amonestaciones se leyeron los tres domingos justo anteriores, fueron el 1, el 8 y el 15 de mayo.",
      labels: { wedding: "Boda" },
      title: "Las amonestaciones antes de la boda de 1785",
    },
    beleg: {
      caption:
        "La cita del bautismo de Johann Gottlieb Lindner. Con estos cuatro datos cualquiera puede volver a encontrar la partida.",
      items: [
        "Kirchenbuch Lindenthal, Taufen 1720–1790 | Fuente",
        "Pfarrarchiv Lindenthal | Repositorio",
        "KB 3 | Signatura",
        "S. 112, Nr. 9 | Dónde en la fuente",
      ],
      title: "De qué se compone una cita",
    },
    cousinOnceRemoved: {
      alt: "Desde los abuelos bajan dos líneas. A la izquierda, tu padre o tu madre, tú y tu hijo; a la derecha, un tío o una tía, tu primo hermano y su hijo. Una línea discontinua de ti al hijo de tu primo dice sobrino segundo.",
      caption:
        "Una generación de diferencia convierte al hijo de tu primo hermano en tu sobrino segundo. Para tu hijo, tu primo es tío segundo: el mismo vínculo, en el otro sentido.",
      labels: {
        child: "Tu hijo",
        cousin: "Primo hermano",
        cousinChild: "Hijo del primo",
        grandparents: "Abuelos",
        parent: "Padre o madre",
        tie: "Sobrino segundo",
        uncle: "Tío, tía",
        you: "Tú",
      },
    },
    descendants: {
      alt: "Un árbol de puntos con los descendientes de Johann Christoph Lindner a lo largo de once generaciones, desde él arriba hasta Johanna y Felix Engelhardt.",
      caption: "",
      choices: ["Árbol de descendientes", "Stammtafel", "Línea masculina"],
      notes: [
        "Todos los descendientes conocidos a lo largo de once generaciones, incluidos los hijos de las hijas. Johann Gottlieb y Maria Rosina son primos hermanos, así que su hijo August Wilhelm desciende dos veces de Johann Christoph. El punto discontinuo es Anna Martha, la hija adoptiva.",
        "Solo a través de los hijos varones, es decir, todos los que llevaron el apellido Lindner. El gráfico termina con Walter, caído en 1916, su hermana Elsa y Paul Richard, de cuyos hijos la familia no sabe nada. Los hijos y nietos de Elsa no aparecen aquí, aunque descienden de los Lindner igual que los demás.",
        "Desde Walter Lindner hacia atrás, de padre en padre, hasta Johann Christoph: siete hombres de 1702 a 1916. El cromosoma Y siguió el mismo camino. Sus madres no aparecen en él, aunque cada uno de los siete recibió de su madre tanto como de su padre.",
      ],
      title: "Los descendientes de Johann Christoph Lindner",
    },
    dnaTest: {
      alt: "Tres generaciones de antepasados como puntos. Según lo que elijas, se resaltan la línea de los padres, la línea de las madres o todos los antepasados.",
      caption: "",
      choices: ["ADN-Y", "ADNmt", "ADN autosómico"],
      labels: {
        eighth: "⅛ cada uno",
        half: "½ cada uno",
        quarter: "¼ cada uno",
        you: "Tú",
      },
      notes: [
        "Solo un hombre tiene ADN-Y. Lo tiene de su padre, que lo tenía del suyo, siempre por la misma línea.",
        "Cada hijo recibe el ADN mitocondrial de su madre, que lo tiene de la suya. También sigue una sola línea.",
        "El ADN autosómico viene de todos tus antepasados: la mitad de cada progenitor, de media una cuarta parte de cada abuelo y una octava parte de cada bisabuelo.",
      ],
      title: "Qué ADN viene de quién",
    },
    fanClub: {
      alt: "Johann Gottlieb Lindner, nacido en 1758, en el centro. En el anillo interior, sus padres; en el anillo central, sus padrinos Carl Friedrich y Anna Dorothea Lindner; en el anillo exterior, los vecinos Georg Heinrich Richter y Johann Samuel Krause.",
      caption:
        "El molinero de enfrente fue testigo del bautismo de Johann Gottlieb en 1758 y era el padre de la novia en su boda de 1785, en la que su padrino Carl Friedrich fue testigo. De Johann Samuel Krause, el otro testigo, el libro parroquial solo da el nombre.",
      labels: {
        family: "Familia",
        father: "Padre",
        godfather: "Tío, padrino",
        godmother: "Tía, madrina",
        godparents: "Padrinos",
        krause: "Johann Krause",
        miller: "Molinero de enfrente",
        mother: "Madre",
        neighbor: "Vecino",
        neighbors: "Vecinos",
      },
    },
    februar1700: {
      caption:
        "Al domingo 18 de febrero le siguió el lunes 1 de marzo. Se suprimieron once días, porque 1700 era bisiesto en el calendario juliano y no en el gregoriano.",
      labels: { gone: "Suprimidos:", march: "Marzo", next: "Día siguiente" },
      title: "Febrero de 1700 en los territorios protestantes alemanes",
    },
    gedcom: {
      caption:
        "Así escribe un programa el bautismo de Johann Gottlieb Lindner en un archivo GEDCOM. Cada programa elige por su cuenta identificadores como @I9@.",
      text: "[[0|El nivel. 0 empieza un registro, 1 pertenece a él, 2 a la línea de encima.]] [[@I9@|El identificador de la persona. Otros registros remiten a la persona con él.]] [[INDI|individual, una persona]]\n1 [[NAME|El nombre. GEDCOM pone el apellido entre barras.]] Johann Gottlieb /Lindner/\n1 [[SEX|Sexo, M de masculino]] M\n1 [[BIRT|nacimiento]]\n2 [[DATE|La fecha, con abreviaturas inglesas de los meses]] 12 MAR 1758\n2 [[PLAC|lugar, del pueblo al país]] Lindenthal, Amt Lindenthal, Sachsen, Deutschland\n1 [[BAPM|bautismo]]\n2 DATE 14 MAR 1758\n2 [[SOUR|fuente, la referencia al registro de la fuente]] @S1@\n3 [[PAGE|Dónde en la fuente]] S. 112, Nr. 9\n1 [[FAMC|familia hijo, la familia en la que es hijo]] @F3@\n1 [[FAMS|familia cónyuge, la familia en la que es marido]] @F5@",
      title: "Johann Gottlieb Lindner en un archivo GEDCOM",
    },
    gedzip: {
      caption:
        "El archivo GEDCOM se llama siempre gedcom.ged y nombra cada imagen por su ruta dentro del archivo comprimido. El programa elige las carpetas y los nombres de archivo que hay debajo.",
      items: [
        "lindner-family.gdz | el archivo comprimido, un único archivo",
        "  gedcom.ged | el árbol genealógico en GEDCOM 7",
        "  media/",
        "    baptism-1758.jpg",
        "    field-post-letter-1916.jpg",
        "    elsa-lindner.jpg",
      ],
      title: "Qué hay dentro de un archivo GEDZIP",
    },
    geburtsname: {
      alt: "Tres barras seguidas: Renate Brandt de 1938 a 1962, Renate Wolf hasta 1975, Renate Peschel desde entonces.",
      caption:
        "Renate se llamó sucesivamente Brandt, Wolf y Peschel. Su apellido de soltera, Brandt, aparece en cada acta posterior tras «geb.», nacida.",
    },
    grossonkel: {
      alt: "Friedrich Wilhelm Brandt y Elsa Marie Lindner con sus hijos Hans y Gertrud. Debajo de Hans vienen Renate y Sabine. Una línea discontinua une a Gertrud con Sabine.",
      caption:
        "Gertrud Elsa Brandt es la tía abuela de Sabine y además su madrina.",
      labels: { ge: "1911–1999", tie: "Madrina" },
    },
    halbgeschwister: {
      alt: "Carl August Lindner entre sus dos esposas, Louise Bertha Franke y Clara Therese Neumann. Debajo, Hermann Otto, del primer matrimonio, y Paul Richard, del segundo.",
      caption:
        "Louise Bertha murió de fiebre puerperal en 1851, cuando Hermann Otto tenía cuatro años. Carl August se volvió a casar, y Paul Richard nació en 1856. Los dos tienen el mismo padre y madres distintas.",
      labels: { tie: "Medios hermanos" },
    },
    kirchenbuch: {
      caption:
        "Las transcripciones vienen de la familia de ejemplo. Están compuestas en la tipografía Wiegel Kurrent; una mano del siglo XVIII es menos regular.",
      items: [
        "Bautismos, p. 112, n.º 9, 14 de marzo de 1758 | d. 14. Martii ist Meister Johann Gottfried Lindners, Schmidts allhier, und Christianen Sophien geb. Bergerin Söhnlein getaufft worden, so den 12. huj. gebohren. Nahmens Johann Gottlieb. Pathen: Carl Friedrich Lindner, des Kindes Vaters Bruder; Anna Dorothea Richterin.",
        "Entierros, p. 58, 3 de mayo de 1768 | Mstr. Johann Christoph Lindner, alt 66 Jahr.",
        "Matrimonios, p. 201, n.º 3, 17 de mayo de 1785 | Der Junggeselle Johann Gottlieb Lindner mit Jungfer Maria Rosina Richterin; sind Geschwisterkinder, mit hoher Dispensation copuliret.",
      ],
      title: "Tres partidas del libro parroquial de Lindenthal",
    },
    latein: {
      caption:
        "Así habría anotado un párroco católico el bautismo de Johann Gottlieb Lindner. En Lindenthal el párroco escribía en alemán; su partida está en «Bautismo».",
      text: "[[Die 14. Martii 1758|El 14 de marzo de 1758. El mes va en genitivo: Martii, Aprilis, Maii.]] [[baptizatus est|fue bautizado]] [[Joannes Gottlieb|Johann Gottlieb. Los nombres de pila se latinizaban cuando era posible.]], [[filius legitimus|hijo legítimo]] [[Joannis Godofredi Lindner|de Johann Gottfried Lindner]], [[fabri ferrarii|el herrero]], et [[Christianae Sophiae natae Berger|y de Christiana Sophia, nacida Berger]], [[conjugum|matrimonio]]. [[Natus est 12. huius|nacido el día 12 de este mes]]. [[Patrini|los padrinos]]: [[Carolus Fridericus Lindner|Carl Friedrich Lindner]] et Anna Dorothea Richter.",
      title: "Un bautismo en latín",
    },
    lookalikes: {
      caption:
        "Sueltas cuesta distinguirlas; dentro de una palabra ayuda el contexto. Muchos ponían un arco sobre la u para que no pareciera una n. ſ es la s larga.",
      items: ["e n u", "a o", "h ſ f"],
      title: "Letras que se parecen",
    },
    mannesstamm: {
      alt: "Siete líneas de vida en una línea de tiempo de 1700 a 1920:",
      caption:
        "Siete Lindner, de padre en padre, desde el herrero del pueblo de Lindenthal hasta el cajista de Dresde. Walter cayó en 1916; la familia no le conoce hijos.",
      labels: {
        aw: "Propietario",
        ca: "Comerciante",
        ho: "Impresor",
        jc: "Herrador y armero",
        jg: "Maestro herrero",
        jgl: "Herrero y mayordomo de la iglesia",
        wh: "Cajista",
      },
    },
    mutterlinie: {
      alt: "Cuatro líneas de vida en una línea de tiempo de 1700 a hoy, con una línea discontinua sin nombre delante:",
      caption:
        "Cuatro mujeres, de madre en madre. Antes de Hedwig Lorenz se pierde el rastro, mientras que la línea masculina de los Lindner en la misma familia llega hasta 1702. Hubo madres antes que ella, claro; sus nombres no se transmitieron.",
      labels: {
        hl: "Bisabuela",
        iw: "Abuela",
        rb: "Madre",
        sw: "Persona de partida",
      },
    },
    ortsfamilienbuch: {
      caption:
        "Los números son inventados; las fechas vienen de la familia de ejemplo. Las remisiones te llevan de familia en familia, generación a generación.",
      items: [
        "[101] Lindner, Johann Christoph, herrador y armero, * ca. 1702, † antes del 3.5.1768, □ 3.5.1768. ⚭ I 20.1.1728 Anna Rosina Vogel, * calc. 1706, † 1740/42. Hijos: Johann Gottfried * 14.2.1730 → [102], Anna Dorothea * 3.9.1733 → [103]. ⚭ II ca. 1742 Maria Elisabeth Kühn, * 12.4.1715, † 2.11.1790. Hijo: Carl Friedrich * 28.6.1744.",
        "[102] Lindner, Johann Gottfried, maestro herrero, * 14.2.1730, ~ 16.2.1730, † 9.1.1801, padres → [101]. ⚭ 8.11.1756 Christiana Sophia Berger, * ca. 1735, † 17.10.1795. Hijos: Johann Gottlieb * 12.3.1758 → [104], Johanna Christiana * 5.5.1761, † 19.1.1763 de viruela.",
        "[103] Richter, Georg Heinrich, molinero, * 1728, † después de 1788. ⚭ 1755 Anna Dorothea Lindner, padres → [101]. Hija: Maria Rosina * 22.11.1760, ~ 24.11.1760 → [104].",
        "[104] Lindner, Johann Gottlieb, herrero y mayordomo de la iglesia, * 12.3.1758, ~ 14.3.1758, † 30.8.1825, padres → [102]. ⚭ 17.5.1785 Maria Rosina Richter, * 22.11.1760, † 4.4.1831, padres → [103]. Hijos: August Wilhelm * 7.7.1788, Friederike Wilhelmine * 2.2.1791.",
      ],
      labels: {
        legend:
          "* nacido, ~ bautizado, ⚭ casado, † fallecido, □ enterrado. El número entre corchetes es el número de la familia. Las fechas van en el orden día, mes, año.",
      },
      title: "Los Lindner como los recogería un Ortsfamilienbuch",
    },
    passagierliste: {
      alt: "Línea de tiempo de 1820 a 1940. Las listas de pasajeros de Hamburgo conservadas van de 1850 a 1934; la partida de Emilie en 1848 es anterior. Las listas de llegada de Nueva York se remontan a 1820.",
      caption:
        "Emilie Auguste Lindner zarpó de Hamburgo en 1848, dos años antes de que empiecen las listas de Hamburgo conservadas. Vuelve a aparecer en el censo de Nueva York de 1850.",
      labels: {
        emilie: "Emilie, 1848",
        hamburg: "Listas de Hamburgo",
        newYork: "Listas de llegada de Nueva York",
      },
    },
    pate: {
      caption:
        "De nueve padrinos de la familia de ejemplo, ocho son parientes. La novena es una amiga de la madre.",
      items: [
        "1758 | Johann Gottlieb Lindner | Carl Friedrich Lindner (tío), Anna Dorothea Richter (tía)",
        "1760 | Maria Rosina Richter | Christiana Sophia Lindner (la mujer de su tío)",
        "1788 | August Wilhelm Lindner | Carl Friedrich Lindner (tío abuelo), Johann Gottfried Lindner (abuelo)",
        "1818 | Carl August Lindner | Friederike Wilhelmine Lindner (tía)",
        "1965 | Sabine Wolf | Gertrud Elsa Brandt (tía abuela)",
        "1995 | Felix Engelhardt | Stefan Peschel (tío), Katrin Albrecht (amiga de la madre)",
      ],
      labels: { child: "Niño", godparents: "Padrinos", year: "Año" },
      title: "Padrinos en la familia de ejemplo",
    },
    patronym: {
      caption:
        "Un ejemplo inventado. A lo largo de cuatro generaciones, cada hombre tiene un apellido distinto del de su padre, y el bisnieto vuelve a llamarse como su bisabuelo. Las hijas recibían nombres propios: la hija de Jan era Jansdatter en Dinamarca y Jansdotter en Suecia.",
      items: [
        "Jan | Hansen | hijo de Hans",
        "Peter | Jansen | hijo de Jan",
        "Hans | Petersen | hijo de Peter",
        "Jan | Hansen | hijo de Hans",
      ],
      title: "Un apellido para cada generación",
    },
    primaerquelle: {
      alt: "Un campo en cuatro partes: original y copia de lado a lado arriba, de primera mano y de oídas de arriba abajo a un lado. La fuente elegida está como un punto en su parte.",
      caption: "",
      choices: ["Bautismo 1758", "Entierro 1768", "Lista de pasajeros 1848"],
      labels: {
        copy: "Copia",
        firsthand: "de primera mano",
        heard: "de oídas",
        original: "Original",
      },
      notes: [
        "El párroco bautizó él mismo a Johann Gottlieb y lo anotó. La partida es un original, y él conocía el bautismo de primera mano.",
        "La partida de entierro es un original. Pero el párroco oyó la edad de 66 años a la familia, y el año de nacimiento, hacia 1702, se calcula a partir de ella.",
        "La familia de ejemplo tiene la lista como copia. Emilie dio ella misma su nombre y su edad, así que son de primera mano.",
      ],
      title: "Dos preguntas para tres fuentes",
    },
    proband: {
      alt: "Cuatro generaciones de las familias Brandt y Wolf. Según lo que elijas, Sabine, Renate o Hans tiene el número 1, y los números de los antepasados cambian con ello.",
      caption: "",
      choices: ["Sabine", "Renate", "Hans"],
      notes: [
        "Sabine tiene el número 1. Su madre Renate tiene el 3, Hans, el padre de Renate, el 6, y la madre de él, Elsa, el 13.",
        "Si Renate es la persona principal, tiene el 1 y su padre Hans el 2. Sabine no tiene número, porque no es antepasada de Renate.",
        "Si Hans es la persona principal, en su Ahnentafel solo quedan sus padres, con el 2 y el 3.",
      ],
      title: "Quién tiene el número 1",
    },
    proofStandard: {
      caption:
        "Eso no prueba el año de nacimiento. Pero cualquiera puede seguir de dónde viene y qué seguridad tiene.",
      items: [
        "Búsqueda razonablemente exhaustiva | El libro de bautismos de Lindenthal no tiene ningún Lindner antes de 1720, así que el bautismo de Johann Christoph no está allí.",
        "Citas completas | La partida de entierro del 3 de mayo de 1768 lo llama «alt 66 Jahr», de 66 años, citada con la página 58.",
        "Análisis | La partida es un original, pero el párroco solo oyó la edad.",
        "Resolución de conflictos | Ninguna otra fuente da un año de nacimiento. Si alguna lo diera, las dos se quedarían hasta que una de ellas pueda explicarse.",
        "Conclusión escrita | Una nota en la persona dice cómo se calcula el año: hacia 1702, a partir de la edad que figura en el entierro.",
      ],
      title:
        "Las cinco partes con un ejemplo. ¿Cuándo nació Johann Christoph Lindner?",
    },
    quelle: {
      alt: "Ocho barras en una línea de tiempo de 1700 a 1930, una por cada fuente de la familia de ejemplo, a lo largo de sus años.",
      caption:
        "Cada fuente abarca solo sus propios años. Para el siglo XVIII la familia de ejemplo solo tiene los libros parroquiales; desde 1876 está el registro civil.",
      labels: {
        baptisms: "LP bautismos",
        bible: "Biblia familiar",
        breslau: "Registro civil Breslau III",
        burials: "LP entierros",
        dresden: "Registro civil Dresden I",
        letter: "Carta del correo de campaña",
        marriages: "LP matrimonios",
        ship: "Lista de pasajeros",
      },
      title: "Las fuentes de la familia de ejemplo",
    },
    rufname: {
      caption:
        "Subrayado está el nombre con el que los llamaba la familia, como suelen mostrarlo las actas alemanas del siglo XX.",
      title: "Nombres de uso en la familia de ejemplo",
    },
    schwaegerschaft: {
      alt: "Hans Brandt e Ilse Winkler con sus hijos Renate y Klaus. Klaus vive con Michael Sommer en una pareja registrada. Debajo de Renate está Sabine.",
      caption:
        "Klaus es pariente de sangre de Renate y de Sabine. Su pareja, Michael Sommer, es pariente de las dos por afinidad; según el derecho alemán (§ 11 LPartG), esto vale para las parejas registradas igual que para los cónyuges.",
      labels: { inLaw: "por afinidad", related: "de sangre" },
    },
    seitenlinie: {
      alt: "Cuatro generaciones alrededor de Sabine Wolf. Según lo que elijas, se resaltan sus antepasados o sus parientes colaterales.",
      caption: "",
      choices: ["Línea recta", "Línea colateral"],
      notes: [
        "En la línea recta están Sabine, su madre, sus abuelos y sus bisabuelos. Cada uno desciende del siguiente.",
        "En la línea colateral están su tía abuela Gertrud, su tío Klaus y su medio hermano Stefan. Comparten antepasados con Sabine.",
      ],
      title: "La línea recta y la colateral de Sabine",
    },
    stiefeltern: {
      alt: "Renate Brandt entre sus dos maridos, Dieter Wolf y Jürgen Peschel. Debajo, Sabine, del primer matrimonio, y Stefan, del segundo. Una línea discontinua une a Jürgen con Sabine.",
      caption:
        "Jürgen Peschel se casó con la madre de Sabine cuando Sabine tenía diez años. Las notas de la familia de ejemplo dicen que ella todavía lo llama padre.",
      labels: { tie: "Padrastro" },
    },
    taufe: {
      caption:
        "La partida recoge el bautismo y, de paso, el nacimiento. Las dos fechas van en el árbol como eventos propios.",
      text: "[[d. 14. Martii|el 14 de marzo; el párroco escribió el mes en latín]] ist [[Meister|maestro artesano]] Johann Gottfried Lindners, [[Schmidts allhier|herrero de este lugar]], und [[Christianen Sophien geb. Bergerin|Christiana Sophia, nacida Berger. Los apellidos de las mujeres tomaban a menudo la terminación -in.]] [[Söhnlein|hijito]] [[getaufft worden|fue bautizado]], [[so den 12. huj. gebohren|que nació el día 12 de este mes, dos días antes del bautismo. huj. es el latín huius.]]. [[Nahmens|de nombre]] Johann Gottlieb. [[Pathen|Padrinos]]: Carl Friedrich Lindner, [[des Kindes Vaters Bruder|el hermano del padre del niño]]; Anna Dorothea Richterin.",
      title: "Una partida de bautismo de 1758",
    },
    toterPunkt: {
      alt: "Catorce antepasados de Sabine Wolf cuyos padres nadie conoce, por año de nacimiento de 1702 a 1886.",
      caption:
        "En cada uno de estos catorce antepasados termina una de las líneas de Sabine. Para Martha Seidel hay una pista: según Gerda venía de un pueblo cerca de Oels, y allí todavía no ha buscado nadie.",
      labels: { open: "Pista: Oels" },
    },
    transkription: {
      caption:
        "La carta tal como está en la familia de ejemplo, compuesta en la tipografía Wiegel Kurrent; la transcripción conserva cada palabra. En español: «Querida señora Lindner, con el corazón apesadumbrado debo escribirle que su Walter cayó en la mañana del 9 de marzo ante Vaux. No sufrió. Lo enterramos detrás de la línea. Le envío su reloj y la foto de Elsa. Atentamente, Alfred Kunze»",
      items: [
        "Carta del correo de campaña a Ida Lindner, hoja 1 | Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben, dass Ihr Walter am Morgen des 9. März vor Vaux gefallen ist. Er hat nicht gelitten. Wir haben ihn hinter der Linie begraben. Seine Uhr und das Bild von Elsa schicke ich Ihnen mit. Ihr ergebener Alfred Kunze",
      ],
      title: "La carta de Alfred Kunze, marzo de 1916",
    },
    trauzeuge: {
      alt: "Johann Gottlieb Lindner y Maria Rosina Richter arriba; debajo, las tres personas de la boda: Carl Friedrich Lindner, Georg Heinrich Richter y Johann Samuel Krause.",
      caption:
        "De Johann Samuel Krause solo figura el nombre en el libro parroquial. En Urahn sigue formando parte del matrimonio, sin una persona propia en el árbol.",
      labels: {
        bride: "Novia",
        cf: "Testigo",
        gh: "Padre de la novia",
        groom: "Novio",
        krause: "Vecino, solo el nombre",
      },
      title: "La boda del 17 de mayo de 1785",
    },
    volkszaehlung: {
      alt: "Los censos de Estados Unidos cada diez años de 1790 a 1960. Hasta 1840 solo nombran al cabeza de familia, el censo de 1890 se perdió y el de 1960 aún no es público.",
      caption:
        "Desde 1850 el censo de Estados Unidos nombra a todas las personas del hogar, y en ese primero está Emilie Auguste Lindner. Un censo se hace público a los 72 años.",
      labels: {
        closed: "1960 no público",
        emilie: "Emilie, 1850",
        heads: "solo cabezas de familia",
        lost: "1890 quemado",
      },
    },
  },
  kit: {
    hint: "Toca una palabra subrayada para ver lo que significa aquí.",
    kurrent: ["En Kurrent", "Transcrito"],
    years: {
      about: "ca.",
      after: "después de",
      before: "antes de",
      calculated: "calc.",
      estimated: "est.",
    },
  },
  widgets: {
    dates: {
      alt: "Línea de tiempo con una barra del {from} al {to}.",
      day: "Urahn la ordena en el {from}.",
      form: {
        chips: [
          { label: "hacia 1702", values: { date: "hacia 1702" } },
          {
            label: "antes del 3 de mayo de 1768",
            values: { date: "antes del 3 de mayo de 1768" },
          },
          {
            label: "entre 1740 y 1742",
            values: { date: "entre 1740 y 1742" },
          },
          { label: "calculada 1706", values: { date: "calculada 1706" } },
          { label: "después de 1788", values: { date: "después de 1788" } },
        ],
        chipsLabel: "Fechas de la familia de ejemplo",
        fields: { date: "Fecha como la da la fuente" },
        title: "Introduce una fecha aproximada",
      },
      gedcom: "En GEDCOM: {gedcom}",
      invalid:
        "Este campo no puede leer esa fecha. Prueba con «hacia 1702», «antes del 3 de mayo de 1768» o «entre 1740 y 1742».",
      kinds: {
        about: "Un año aproximado. Urahn lo ordena en ese año.",
        after:
          "Después de una fecha. Cuánto después queda abierto; Urahn cuenta con hasta 25 años.",
        before:
          "Antes de una fecha. Cuánto antes queda abierto; Urahn cuenta con hasta 25 años.",
        between: "En algún momento entre dos fechas.",
        calculated: "Una fecha calculada, por ejemplo a partir de una edad.",
        estimated: "Una fecha estimada que no da ninguna fuente.",
        exact: "Una fecha exacta.",
        period: "Un periodo, por ejemplo para un lugar de residencia.",
      },
      range: "Urahn la ordena entre el {from} y el {to}.",
    },
    doubling: {
      alt: "{count} puntos, uno por cada antepasado de esta generación.",
      form: {
        fields: { generations: "Generaciones atrás" },
        title: "¿Cuántos antepasados?",
      },
      more: "Son más personas de las que viven hoy. Así que los mismos antepasados ocupan muchos puestos, y eso es el implexo.",
      result:
        "{generations} generaciones atrás, hacia {year}, cada persona tiene sobre el papel {count} antepasados.",
      resultOne:
        "Una generación atrás, hacia {year}, cada persona tiene sobre el papel {count} antepasados.",
      total: "Todas las generaciones hasta ahí suman {total} puestos.",
    },
    kekule: {
      demo: "En la Ahnentafel de Sabine es {name}.",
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
        chipsLabel: "Números de la Ahnentafel de Sabine",
        fields: { number: "Número Ahnentafel" },
        title: "Buscar un número",
      },
      tree: {
        father: "Padre",
        mother: "Madre",
        person: "Persona de partida",
        skipped: "… {count} generaciones …",
      },
      treeAlt:
        "Un árbol del número 1 al número {n}, generación a generación, con los nombres de la Ahnentafel de Sabine donde se conocen.",
      twice: "La misma persona tiene también el {numbers}.",
    },
    kinship: {
      alt: "Desde los antepasados comunes bajan dos líneas. Generaciones hasta ti: {up}, hasta la otra persona: {down}. Para ti es: {term}.",
      collateral:
        "Parientes en línea colateral, de grado {degree} según el cómputo civil (como en el § 1589 del Código Civil alemán).",
      common: "antepasados comunes",
      direct:
        "Parientes en línea recta, de grado {degree} según el cómputo civil (como en el § 1589 del Código Civil alemán).",
      form: {
        chips: [
          { label: "Prima hermana", values: { down: "2", sex: "F", up: "2" } },
          { label: "Tío abuelo", values: { down: "1", sex: "M", up: "3" } },
          {
            label: "Sobrino segundo",
            values: { down: "3", sex: "M", up: "2" },
          },
          {
            label: "Bisabuela",
            values: { down: "0", sex: "F", up: "3" },
          },
        ],
        chipsLabel: "Ejemplos",
        fields: {
          down: "De ahí hacia abajo",
          sex: "La otra persona es",
          up: "De ti hacia arriba",
        },
        intro:
          "Cuenta las generaciones desde ti hasta los antepasados que tenéis en común, y desde ahí hacia abajo hasta la otra persona.",
        options: { F: "una mujer", M: "un hombre" },
        title: "Calcular un parentesco",
      },
      result: "{term}",
      self: "Con 0 y 0 eres tú.",
      you: "Tú",
    },
    names: {
      different:
        "«{a}» y «{b}» tienen códigos distintos. Una búsqueda por sonido no encuentra uno a través del otro.",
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
        chipsLabel: "Ejemplos",
        fields: { a: "Un nombre", b: "Otro" },
        title: "¿Suenan igual dos nombres?",
      },
      how: "Es la fonética de Colonia (Kölner Phonetik), hecha para nombres alemanes. Cada letra recibe una cifra, las cifras repetidas cuentan una vez y el 0 de las vocales se elimina salvo al principio.",
      same: "«{a}» y «{b}» comparten el código {code}. Al buscar uno se encuentra también el otro.",
    },
    register: {
      archive:
        "El {kind} de {year} tiene más de {years} años, así que va al archivo.",
      early:
        "En {year} todavía no había registro civil, salvo al oeste del Rin, donde los registros civiles se remontan al dominio francés, hacia 1798. Busca en el libro parroquial.",
      form: {
        chips: [
          {
            label: "Nacimiento 1907, Kurt Wolf",
            values: { kind: "birth", year: "1907" },
          },
          {
            label: "Matrimonio 1962, Dieter y Renate",
            values: { kind: "marriage", year: "1962" },
          },
          {
            label: "Defunción 1945, Friedrich Wilhelm Brandt",
            values: { kind: "death", year: "1945" },
          },
        ],
        chipsLabel: "Ejemplos de la familia de ejemplo",
        fields: { kind: "Partida", year: "Año" },
        options: {
          birth: "Nacimiento",
          death: "Defunción",
          marriage: "Matrimonio",
        },
        title: "¿Dónde está el libro del registro civil alemán?",
      },
      invalid: "Escribe un año entre 1500 y el año actual.",
      kinds: {
        birth: "libro de nacimientos",
        death: "libro de defunciones",
        marriage: "libro de matrimonios",
      },
      office:
        "El {kind} de {year} se queda {years} años en el registro civil, hasta {until}.",
      prussia:
        "En 1874 y 1875 solo había registros civiles en Prusia; en el resto del Reich, desde 1876.",
      where:
        "Pregunta primero en el archivo municipal o de distrito; el registro civil sabe adónde envió sus libros. Para los antiguos territorios del este suelen ser los archivos estatales polacos.",
      who: "Hasta entonces, las actas se expiden a la persona interesada, a su cónyuge, a sus antepasados y descendientes, y a otras personas solo con un interés legítimo.",
    },
    school: {
      alt: "Línea de tiempo de las letras enseñadas en las escuelas alemanas de 1890 a 1960, con una marca en el curso {start}.",
      bands: ["Kurrent", "Sütterlin en Prusia", "Sütterlin", "Letra latina"],
      form: {
        chips: [
          { label: "Kurt Wolf, 1907", values: { year: "1907" } },
          { label: "Gerda Pietsch, 1910", values: { year: "1910" } },
          { label: "Renate Brandt, 1938", values: { year: "1938" } },
        ],
        chipsLabel: "De la familia de ejemplo",
        fields: { year: "Año de nacimiento" },
        note: "Kurt Wolf y Gerda Pietsch crecieron los dos en Breslavia, que pertenecía a Prusia. Él todavía aprendió Kurrent; ella ya aprendió Sütterlin.",
        title: "¿Qué letra aprendió alguien en la escuela?",
      },
      invalid: "Escribe un año de nacimiento entre 1850 y 2020.",
      kurrent:
        "En la escuela los niños aprendían la Kurrent alemana y, normalmente, unos años después también la letra latina.",
      latin:
        "En la escuela los niños aprendían la letra latina, que es la norma en todas partes desde el curso 1941/42.",
      start: "Nacido en {year}, empezó la escuela hacia {start}.",
      suetterlin: "Desde 1935 todos los niños del Reich aprendían Sütterlin.",
      suetterlinPrussia:
        "En Prusia los niños aprendían Sütterlin desde 1915; en otros estados alemanes, a menudo todavía Kurrent.",
      switched:
        "Desde el curso 1941/42 todos aprendían la letra latina; esta generación, en su {grade}.º año de escuela.",
    },
    sources: {
      abroad: {
        countries: [
          { from: 1792, name: "Francia" },
          { from: 1796, name: "Bélgica" },
          { from: 1811, name: "los Países Bajos" },
          { from: 1837, name: "Inglaterra y Gales" },
          { from: 1855, name: "Escocia" },
          { from: 1864, name: "Irlanda" },
          { from: 1866, name: "Italia" },
          { from: 1876, name: "Suiza" },
        ],
        none: "También en el resto de Europa solo llevaban registros las iglesias.",
        some: "Ya existían registros estatales en {list}.",
      },
      ahnenpass:
        "Las autoridades exigían demostrar la «ascendencia aria». Quien no podía era excluido y perseguido. Los Ahnenpass que muchas familias todavía guardan son de estos años.",
      census1939:
        "El censo del 17 de mayo de 1939 preguntaba por abuelos judíos. Las fichas de las personas judías están en el Archivo Federal alemán; para muchas son una de las últimas huellas.",
      calendar: {
        gregorian: "Gregoriano, en toda Alemania desde 1700.",
        julian: "Juliano, en todas partes.",
        mixed:
          "Gregoriano en las zonas católicas, todavía juliano en las protestantes.",
      },
      census: {
        closed: "El censo de {census} no se hará público hasta {open}.",
        heads: "El censo de {census} solo nombra al cabeza de familia.",
        lost: "El censo de 1890 ardió casi por completo en 1921.",
        names: "El censo de {census} nombra a todas las personas del hogar.",
      },
      church: {
        before: "Antes de 1563 solo se conservan en unas pocas parroquias.",
        most: "En casi todas las parroquias, con bautismos, matrimonios y entierros.",
        some: "En muchas parroquias, aunque algunos libros ardieron en la Guerra de los Treinta Años.",
      },
      civil: {
        all: "En todo el Reich desde 1876, con nacimientos, matrimonios y defunciones.",
        none: "Todavía no existía.",
        prussia: "En Prusia desde el 1 de octubre de 1874.",
        rhine: "Solo al oeste del Rin, desde el dominio francés.",
      },
      form: {
        chips: [
          { label: "1730, nace Johann Gottfried", values: { year: "1730" } },
          { label: "1848, Emilie emigra", values: { year: "1848" } },
          { label: "1907, nace Kurt Wolf", values: { year: "1907" } },
        ],
        chipsLabel: "Años de la familia de ejemplo",
        fields: { year: "Año" },
        title: "¿Qué fuentes alemanas existen para un año?",
      },
      invalid: "Escribe un año entre 1500 y el año actual.",
      names: {
        abroad: "En otros países",
        ahnenpass: "Época nazi",
        census1939: "Censo de 1939",
        calendar: "Calendario",
        census: "Censo de EE. UU.",
        church: "Libro parroquial",
        civil: "Registro civil",
        script: "Letra",
        ships: "Emigración",
      },
      script: {
        kurrent:
          "Alemán, casi siempre en Kurrent; las partidas católicas, a menudo en latín.",
        latin: "Letra latina, desde el curso 1941/42.",
      },
      ships: {
        before:
          "Las listas de pasajeros de Hamburgo solo se conservan desde 1850. Busca en las listas de llegada de Estados Unidos.",
        hamburg:
          "Se conservan las listas de pasajeros de Hamburgo de 1850 a 1934.",
      },
    },
    urahn: {
      and: "y",
      count:
        "En esta generación, cada persona tiene {count} puestos en su Ahnentafel.",
      demo: "De Sabine Wolf, la familia de ejemplo conoce ahí a {names}.",
      form: {
        fields: { generations: "Generaciones atrás" },
        title: "¿Cómo se llama un antepasado de tantas generaciones atrás?",
      },
      none: "De Sabine Wolf, la familia de ejemplo no conoce a nadie ahí.",
      short: "Escrito más corto: {short}",
    },
  },
};
