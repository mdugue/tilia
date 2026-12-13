import type { TermPage, TermPageId } from "./types";

/**
 * The terms with a page of their own, in Spanish, for people researching
 * German ancestors. Same facts and the same shape as `term-pages-en.ts`.
 */
export const termPagesEs: Readonly<Record<TermPageId, TermPage>> = {
  ahnenpass: {
    description:
      "Qué es un Ahnenpass, quién lo necesitaba en la Alemania nazi y cómo usar hoy los datos del Ahnenpass de tu familia para la investigación genealógica.",
    lead: "Un Ahnenpass es un cuadernillo de la época nazi. Servía para demostrar la «ascendencia aria», y quien no podía era excluido y perseguido; muchos fueron asesinados. Si hoy encuentras uno en tu familia, tienes en las manos algo más que una lista de antepasados. Para la investigación sigue siendo un buen punto de partida, porque los registros civiles y las parroquias certificaban sus datos y dice dónde están los documentos.",
    sections: [
      {
        paragraphs: [
          "Según la ley del funcionariado del 7 de abril de 1933, los funcionarios tenían que demostrar su «ascendencia aria». Pronto les siguieron médicos, abogados y muchas otras profesiones, y tras las Leyes de Núremberg de 1935, casi todo el mundo en el Reich alemán.",
          "La prueba solía llegar hasta los abuelos; para los miembros del partido nazi, hasta 1800. Podía hacerse con las actas sueltas, con un árbol de ascendencia certificado o con un Ahnenpass, que varias editoriales imprimían como cuadernillo con formularios.",
          "Quien no podía demostrar una ascendencia «aria» perdía su trabajo y era excluido y perseguido; muchos fueron asesinados. Cada Ahnenpass recuerda también a esas personas.",
        ],
        title: "¿Para qué servía un Ahnenpass?",
      },
      {
        paragraphs: [
          "Un Ahnenpass da de cada antepasado el nacimiento o bautismo, el matrimonio y la defunción con el lugar, a menudo con la parroquia o el registro civil y el número de la partida. Así sabes dónde pedir el acta y en qué libro parroquial buscar.",
          "Los datos se copiaron a mano, y al copiar se cometían errores. Comprueba cada dato con el documento original antes de pasarlo a tu árbol, y cita el Ahnenpass como fuente.",
          "Si un libro parroquial se ha perdido desde entonces, la partida certificada en el Ahnenpass sigue siendo una prueba de lo que decía.",
        ],
        title: "¿Cómo se usa un Ahnenpass en genealogía?",
      },
      {
        paragraphs: [
          "Un Ahnenpass en tu propia familia plantea preguntas, y está bien hacérselas. En principio solo muestra que alguien tuvo que presentar la prueba, como millones de personas. Dice poco de lo que pensaba. Lo que hizo en esos años lo cuentan otras fuentes, como cartas, expedientes de personal, el fichero de afiliados del partido nazi en el Archivo Federal alemán o los expedientes de desnazificación de los archivos de los estados federados.",
          "A veces la investigación lleva a antepasados que no pudieron presentar la prueba. Sus huellas están en los Arolsen Archives, en el libro conmemorativo del Archivo Federal y en la base de datos de nombres de Yad Vashem, las tres consultables gratis en línea. Un árbol genealógico es un buen lugar para recordarlos.",
        ],
        title: "¿Y si el Ahnenpass plantea preguntas?",
      },
      {
        paragraphs: [
          "Escanea todas las páginas, también las selladas y los reversos en blanco con anotaciones. El papel de los años treinta suele estar quebradizo; una funda de papel sin ácido lo protege mejor que una funda de plástico.",
        ],
        title: "¿Cómo se guarda un Ahnenpass?",
      },
    ],
    title: "Ahnenpass",
  },
  dnaTest: {
    description:
      "Qué test de ADN sirve para la genealogía: ADN autosómico, ADN-Y y ADNmt explicados, cuántos centimorgans comparten los parientes y qué pensar antes de hacerte el test.",
    lead: "Para la genealogía, lo adecuado suele ser un test de ADN autosómico, porque encuentra parientes por los dos lados hasta unas cinco generaciones. El ADN-Y y el ADNmt siguen solo la línea directa paterna o materna, pero mucho más atrás.",
    sections: [
      {
        paragraphs: [
          "Solo los hombres tienen ADN-Y. Una mujer que quiera estudiar su línea paterna pide a su padre, a un hermano o a un primo varón de la misma línea que se haga el test.",
        ],
        table: {
          caption: "Los tres tipos de test de ADN",
          head: ["Test", "Se hereda", "Llega a unas", "Sirve para"],
          rows: [
            [
              "ADN autosómico",
              "de los dos progenitores, mezclado de nuevo cada vez",
              "cinco a seis generaciones",
              "encontrar primos, confirmar padres y abuelos",
            ],
            [
              "ADN-Y",
              "de padre a hijo",
              "muchos siglos",
              "la línea masculina directa, familias con el mismo apellido",
            ],
            [
              "ADNmt",
              "de la madre a todos sus hijos",
              "muchos siglos",
              "la línea materna directa",
            ],
          ],
        },
        title: "¿Qué tipos de test de ADN hay?",
      },
      {
        paragraphs: [
          "Un test mide cuánto ADN compartes con una coincidencia, en centimorgans (cM). Las cifras vienen del Shared cM Project de Blaine Bettinger, en el que miles de personas reunieron sus resultados con parientes conocidos (edición de 2020).",
          "Los rangos muestran por qué una sola cifra rara vez prueba un parentesco. 250 cM encaja con un primo segundo, y lo mismo con un medio primo hermano o con un sobrino nieto segundo. Solo el árbol de la coincidencia muestra qué camino es el correcto.",
        ],
        table: {
          caption: "ADN compartido según el Shared cM Project",
          head: ["Parentesco", "Media", "Rango"],
          rows: [
            ["Padre o madre e hijo", "3485 cM", "2376 a 3720 cM"],
            ["Hermanos de padre y madre", "2613 cM", "1613 a 3488 cM"],
            ["Primos hermanos", "866 cM", "396 a 1397 cM"],
            ["Primos segundos", "229 cM", "41 a 592 cM"],
            ["Primos terceros", "73 cM", "0 a 234 cM"],
            ["Primos cuartos", "35 cM", "0 a 139 cM"],
          ],
        },
        title: "¿Cuánto ADN comparten los parientes?",
      },
      {
        paragraphs: [
          "Las grandes empresas son AncestryDNA, MyHeritage DNA y FamilyTreeDNA. La base de datos importa más que el test, porque solo encuentras a parientes que se hicieron el test con la misma empresa.",
          "La mayoría de las empresas te dejan descargar tus datos en bruto. Algunas aceptan datos en bruto de otras, así apareces en varias bases de datos sin un segundo test.",
        ],
        title: "¿Con qué empresa hacerse el test?",
      },
      {
        paragraphs: [
          "Un test de ADN puede mostrar que alguien no es el padre que todos creían, o descubrir medios hermanos de los que nadie sabía. Decide antes si quieres saberlo.",
          "Tu ADN dice algo también de parientes a los que nadie preguntó. Antes de hacerte el test, lee qué hace la empresa con los datos y cómo se borran.",
          "Urahn no guarda ADN. Lo que un test te dice sobre un parentesco va como fuente en las personas afectadas.",
        ],
        title: "¿Qué pensar antes de hacerte el test?",
      },
    ],
    title: "Test de ADN para la genealogía",
  },
  familienstammbuch: {
    description:
      "Qué es un Familienstammbuch alemán (libro de familia), qué contiene, cómo conseguirlo o reponerlo y en qué se diferencia del Familienbuch del registro civil.",
    lead: "Un Familienstammbuch es una carpeta en la que una familia alemana guarda sus actas: el matrimonio, los nacimientos de los hijos, las defunciones. Es voluntario y privado; el registro civil lo ofrece en la boda.",
    sections: [
      {
        paragraphs: [
          "Contiene las actas de la familia: el acta de matrimonio, las actas de nacimiento de los hijos y, más tarde, las de defunción. Muchas carpetas tienen además páginas para el bautismo, la confirmación o la comunión y un pequeño árbol de ascendencia.",
          "Los libros más antiguos, como los de los años treinta, suelen contener anotaciones de la parroquia y datos de los padres de la pareja. Para la investigación suelen ser el primer hallazgo en tu propia casa, con fechas, lugares y los nombres de los registros civiles.",
        ],
        title: "¿Qué hay en un Familienstammbuch?",
      },
      {
        paragraphs: [
          "La mayoría de las parejas lo reciben del registro civil al solicitar el matrimonio o al casarse. Según la encuadernación cuestan unos 20 a 50 euros, y también se venden en tiendas.",
          "Un Familienstammbuch no es obligatorio. Las autoridades quieren ver las actas, no la carpeta.",
        ],
        title: "¿Cómo se consigue un Familienstammbuch?",
      },
      {
        paragraphs: [
          "Compra una carpeta nueva y pide las actas a los registros civiles que las expidieron: el acta de matrimonio, al registro donde se celebró la boda; un acta de nacimiento, al registro del lugar de nacimiento. En Berlín un acta cuesta 12 euros, y cada una más pedida a la vez, 6 euros (diciembre de 2026).",
        ],
        title: "¿Y si se pierde el Familienstammbuch?",
      },
      {
        paragraphs: [
          "El Familienbuch era un libro que el registro civil llevaba de cada matrimonio hasta finales de 2008. Desde el 1 de enero de 2009 los registros civiles no abren ninguno nuevo, y los libros se llevan en formato electrónico.",
          "El Familienstammbuch es la carpeta que guarda la propia familia. Existía junto al libro del registro y sigue existiendo.",
        ],
        title:
          "¿Qué diferencia hay entre el Familienstammbuch y el Familienbuch?",
      },
    ],
    title: "Familienstammbuch",
  },
  kalender: {
    description:
      "Convertir una fecha del calendario juliano al gregoriano: cuándo cambiaron de calendario los estados alemanes, cuántos días los separan y qué significa «3/13 de febrero» en un libro parroquial.",
    lead: "El calendario gregoriano sustituyó al juliano en los países católicos en 1582 y en las zonas protestantes de Alemania en 1700. Para convertir una fecha de esa época, suma de 10 a 13 días, según el siglo.",
    sections: [
      {
        paragraphs: [
          "El papa Gregorio XIII introdujo el nuevo calendario en 1582. En Roma, al jueves 4 de octubre le siguió el viernes 15 de octubre. Los territorios católicos del Sacro Imperio Romano Germánico lo siguieron hasta 1585.",
          "Los estados protestantes mantuvieron el calendario juliano hasta 1700. Allí, al 18 de febrero de 1700 le siguió el 1 de marzo. Gran Bretaña cambió en 1752, Rusia no hasta 1918.",
        ],
        title: "¿Cuándo cambió Alemania de calendario?",
      },
      {
        paragraphs: [
          "La diferencia crece porque el calendario juliano tiene un día bisiesto cada cuatro años, mientras que el gregoriano se lo salta en los años de siglo que no son divisibles por 400. Así, 1700, 1800 y 1900 no fueron bisiestos en el calendario gregoriano, pero 2000 sí.",
        ],
        table: {
          caption: "Diferencia entre fechas julianas y gregorianas",
          head: ["Fecha juliana", "La fecha gregoriana va por delante"],
          rows: [
            ["5 de octubre de 1582 a 28 de febrero de 1700", "10 días"],
            ["29 de febrero de 1700 a 28 de febrero de 1800", "11 días"],
            ["29 de febrero de 1800 a 28 de febrero de 1900", "12 días"],
            ["29 de febrero de 1900 a 28 de febrero de 2100", "13 días"],
          ],
        },
        title: "¿Cuántos días separan los dos calendarios?",
      },
      {
        paragraphs: [
          "Donde se usaban los dos calendarios a la vez, algunos párrocos escribían las dos fechas, primero la juliana y luego la gregoriana. «3/13 de febrero de 1690» es un solo día, el 3 en el estilo antiguo y el 13 en el nuevo.",
          "Los documentos ingleses y estadounidenses anteriores a 1752 muestran a menudo años dobles como «1731/32». Allí el año empezaba el 25 de marzo hasta 1752, así que un día de enero pertenecía todavía al año anterior.",
        ],
        title: "¿Qué significa «3/13 de febrero» en un libro parroquial?",
      },
      {
        paragraphs: [
          "Copia la fecha tal como la da la fuente y anota el calendario. Nadie podrá detectar más tarde una conversión hecha en silencio.",
          "GEDCOM pone @#DJULIAN@ (versión 5.5.1) o JULIAN (versión 7) delante de una fecha así. Urahn lee estas fechas y las coloca correctamente en el tiempo.",
        ],
        title: "¿Qué fecha va en tu árbol?",
      },
    ],
    title: "Calendario juliano y gregoriano",
  },
  kirchenbuch: {
    description:
      "Registros parroquiales alemanes online: Matricula para las parroquias católicas y Archion para las protestantes, FamilySearch, precios (diciembre de 2026) y las palabras latinas que leerás allí.",
    lead: "Muchos registros parroquiales alemanes están online: los católicos, gratis en Matricula; los protestantes, en Archion, que cuesta desde 19,90 euros por 30 días. Lo que falta allí lo guarda el archivo diocesano o el de la iglesia regional.",
    sections: [
      {
        paragraphs: [
          "Matricula (data.matricula-online.eu) muestra libros parroquiales de diócesis católicas de Alemania, Austria, Polonia y otros países. Consultarlos es gratis.",
          "Archion (archion.de) es el portal de los archivos eclesiásticos protestantes de Alemania. Las páginas se ven con un pase: 19,90 euros por 30 días, 52,20 euros por 90 días o 178,80 euros por un año (diciembre de 2026).",
          "FamilySearch ha microfilmado muchos libros parroquiales desde los años cincuenta. Algunos se pueden ver gratis en línea, otros solo en un centro de FamilySearch; para las dos cosas necesitas una cuenta gratuita.",
        ],
        title:
          "¿Dónde se encuentran los registros parroquiales alemanes online?",
      },
      {
        paragraphs: [
          "Entonces pregunta en el archivo de la diócesis (católica) o de la iglesia regional (protestante). Allí suelen guardarse los libros más antiguos; los más recientes, a menudo todavía en la oficina parroquial.",
          "Desde 1874 en Prusia y desde 1876 en el resto del Reich, el registro civil suele ser el camino más fácil. Está escrito en alemán y, cuando terminan sus plazos de reserva, se guarda en los archivos municipales y de distrito.",
        ],
        title: "¿Y si el libro parroquial no está en línea?",
      },
      {
        paragraphs: [
          "Los libros católicos se llevan a menudo en latín, con las mismas palabras una y otra vez. Con estas te las arreglas en la mayoría de las partidas.",
        ],
        table: {
          caption: "Palabras latinas frecuentes en los libros parroquiales",
          head: ["Latín", "Español"],
          rows: [
            ["natus, nata", "nacido, nacida"],
            ["baptizatus, baptizata", "bautizado, bautizada"],
            ["copulati", "casados"],
            ["obiit, denatus", "falleció, fallecido"],
            ["sepultus, sepulta", "enterrado, enterrada"],
            ["filius, filia", "hijo, hija"],
            ["legitimus, illegitimus", "legítimo, ilegítimo"],
            ["viduus, vidua", "viudo, viuda"],
            ["patrini", "padrinos"],
            ["testes", "testigos"],
            [
              "7bris, 8bris, 9bris, Xbris",
              "septiembre, octubre, noviembre, diciembre",
            ],
          ],
        },
        title: "¿Qué palabras latinas aparecen en los libros parroquiales?",
      },
      {
        paragraphs: [
          "Para las parroquias católicas, el Concilio de Trento exigió en 1563 libros de bautismos y matrimonios. Las ordenanzas eclesiásticas protestantes también los exigían desde el siglo XVI.",
          "Aun así, muchos libros empiezan solo después de la Guerra de los Treinta Años (1618 a 1648), porque los más antiguos se quemaron o se perdieron.",
        ],
        title: "¿Hasta cuándo se remontan los libros parroquiales?",
      },
    ],
    title: "Registros parroquiales alemanes online",
  },
  kurrent: {
    description:
      "Aprende a leer la escritura Kurrent, la antigua letra alemana: el alfabeto, las letras que se confunden con facilidad, en qué se diferencia de la Sütterlin y tu nombre escrito en Kurrent.",
    lead: "La escritura Kurrent es la letra manuscrita alemana en la que se escribieron libros parroquiales, actas y cartas hasta 1941. Se aprende a leer más deprisa con el alfabeto y con nombres que ya conoces.",
    sections: [
      {
        paragraphs: [
          "Empieza por un nombre que conozcas. Escríbelo en Kurrent arriba y luego busca sus letras en una partida cuyo contenido puedas adivinar, como el bautismo de un abuelo.",
          "Copia las letras de las que no estés seguro en lugar de adivinar, y compáralas con otros sitios de la misma página. Cada párroco tenía su propia letra, y después de una o dos páginas se lee mucho mejor.",
          "Las partidas siguen fórmulas fijas. Si sabes que a la fecha suele seguirle el padre, luego la madre y luego los padrinos, puedes leer una palabra mal escrita por el contexto.",
        ],
        title: "¿Cómo se aprende a leer Kurrent?",
      },
      {
        paragraphs: [
          "La mayoría de los errores de lectura vienen de unas pocas letras. La e son dos trazos cortos y parece una n moderna. La n, a su vez, se parece a la u, y por eso la u lleva un signo curvo encima.",
          "La h y la s larga bajan mucho por debajo de la línea. La s larga va al principio y en medio de una sílaba; la s redonda, al final.",
        ],
        title: "¿Qué letras se confunden con facilidad?",
      },
      {
        paragraphs: [
          "La Sütterlin es una letra escolar que el artista gráfico berlinés Ludwig Sütterlin diseñó en 1911 para el ministerio de educación prusiano. Es una Kurrent simplificada, vertical en lugar de inclinada y con curvas redondas en lugar de ángulos agudos. Las escuelas prusianas la introdujeron en 1915, y desde 1935 fue la letra alemana que se enseñaba en las escuelas.",
          "En el habla corriente, cualquier letra alemana antigua se llama a menudo Sütterlin. Pero los libros parroquiales anteriores a 1915 están en Kurrent, e incluso después la mayoría de los adultos siguió escribiendo como había aprendido.",
        ],
        title: "¿Qué diferencia hay entre Kurrent y Sütterlin?",
      },
      {
        paragraphs: [
          "En 1941 los nazis prohibieron las letras alemanas. Desde el curso 1941/42 los niños solo aprendieron la «Normalschrift» latina.",
          "Muchas personas mayores siguieron escribiendo en Kurrent o Sütterlin durante décadas. Por eso también las cartas de los años cincuenta están a menudo escritas así.",
        ],
        title: "¿Cuándo se abolió la letra alemana?",
      },
    ],
    title: "Cómo leer la escritura Kurrent",
  },
  ortsfamilienbuch: {
    description:
      "Qué es un Ortsfamilienbuch alemán (libro de familias del pueblo), cómo se lee, dónde encontrarlo en línea e impreso y por qué conviene comprobarlo con el libro parroquial.",
    lead: "Un Ortsfamilienbuch ordena por familias los libros parroquiales de un pueblo o una ciudad alemana, a menudo también el registro civil. Muchos están gratis en línea en CompGen, la sociedad alemana de genealogía, y muchos más existen impresos.",
    sections: [
      {
        paragraphs: [
          "Cada familia tiene un número. Bajo él figuran el marido y la mujer con nacimiento, matrimonio y defunción, y debajo los hijos. Cuando un hijo se casa en el mismo lugar, un número remite a la familia que funda, y desde allí de vuelta a los padres.",
          "Así puedes seguir una línea a lo largo de generaciones sin hojear el libro parroquial año por año. Los símbolos son los genealógicos habituales: * nacido, ~ bautizado, ⚭ casado, † fallecido.",
        ],
        title: "¿Cómo está organizado un Ortsfamilienbuch?",
      },
      {
        paragraphs: [
          "El Verein für Computergenealogie (CompGen) publica muchos libros de familias gratis en online-ofb.de, con una búsqueda que abarca todos.",
          "Los impresos los tienen las sociedades genealógicas, la Biblioteca Nacional Alemana y a menudo las bibliotecas de distrito. El GenWiki indica para muchos lugares si existe un Ortsfamilienbuch.",
        ],
        title: "¿Dónde se encuentra un Ortsfamilienbuch?",
      },
      {
        paragraphs: [
          "Un Ortsfamilienbuch es una fuente derivada. Alguien leyó los libros parroquiales, los copió y asignó las partidas a familias, y eso puede traer errores de lectura y asignaciones equivocadas, por ejemplo cuando en el pueblo vivían dos hombres con el mismo nombre.",
          "Úsalo como indicador de camino, comprueba cada dato con el libro parroquial y cita los dos. Los libros más antiguos se llaman Ortssippenbuch, un nombre de los años treinta.",
        ],
        title: "¿Es un Ortsfamilienbuch una fuente fiable?",
      },
    ],
    title: "Ortsfamilienbuch",
  },
  passagierliste: {
    description:
      "Dónde encontrar las listas de pasajeros de emigrantes alemanes: las listas de Hamburgo de 1850 a 1934, lo que se conserva de las de Bremen y las listas de llegada de Nueva York.",
    lead: "Las listas de pasajeros de emigrantes alemanes que salieron de Hamburgo se conservan de 1850 a 1934, mientras que la mayoría de las de Bremen se perdieron. Quien salió de Bremen aparece a menudo en las listas de llegada de Estados Unidos, que FamilySearch muestra gratis.",
    sections: [
      {
        paragraphs: [
          "El Archivo Estatal de Hamburgo guarda las listas de los barcos de emigrantes de 1850 a 1934. Dan el nombre, la edad, el oficio, el lugar de origen y el destino. Se pueden consultar en Ancestry (de pago) y en FamilySearch.",
        ],
        title: "¿Dónde están las listas de pasajeros de Hamburgo?",
      },
      {
        paragraphs: [
          "Bremen exigió listas de pasajeros desde 1832. Las anteriores a 1907 se destruyeron al cabo de pocos años por falta de espacio, y las de 1898 a 1919 ardieron en un bombardeo de la Segunda Guerra Mundial. Solo se conservan completas las de 1907/08, 1913/14 y de 1920 a 1939.",
          "Todas las listas conservadas se pueden consultar en passagierlisten.de. Los originales de 1920 a 1939 los guarda el archivo de la Cámara de Comercio de Bremen.",
        ],
        title: "¿Qué se conserva de las listas de Bremen?",
      },
      {
        paragraphs: [
          "Los barcos que llegaban a Nueva York tenían que entregar una lista de sus pasajeros. FamilySearch las muestra gratis, de 1820 a 1891 (Castle Garden), de 1892 a 1924 (Ellis Island) y de 1925 a 1957.",
          "La lista de llegada sustituye a menudo a una lista de Bremen perdida. Desde 1907 nombra también a un pariente cercano en el lugar de origen, a menudo con su localidad.",
        ],
        title:
          "¿Dónde aparecen los emigrantes en las listas de llegada de Estados Unidos?",
      },
      {
        paragraphs: [
          "Emilie Auguste Lindner, de la familia de ejemplo de Urahn, emigró por Hamburgo en 1848, dos años antes de que empiecen las listas de Hamburgo. Aparece en el censo de Estados Unidos de 1850.",
          "Si falta una lista, prueba con los expedientes de emigración del archivo del lugar de origen, los anuncios de periódico y los censos del nuevo país.",
        ],
        title: "¿Y si falta la lista de pasajeros?",
      },
    ],
    title: "Listas de pasajeros de emigrantes alemanes",
  },
  personenstandsregister: {
    description:
      "Cómo conseguir del registro civil alemán las actas de nacimiento, matrimonio y defunción de tus antepasados: los plazos de reserva, quién puede pedir actas, cuánto cuestan y dónde están los libros más antiguos.",
    lead: "En el registro civil alemán, los libros de nacimientos, matrimonios y defunciones se quedan 110, 80 y 30 años y después pasan a un archivo. Las actas del registro civil se expiden a la persona interesada, a su cónyuge, a sus antepasados y a sus descendientes.",
    sections: [
      {
        paragraphs: [
          "En Prusia, los registros civiles anotan nacimientos, matrimonios y defunciones desde el 1 de octubre de 1874; en el resto del Reich alemán, desde el 1 de enero de 1876. Al oeste del Rin hubo registros civiles desde la época francesa, hacia 1800.",
        ],
        title: "¿Cuándo empezó el registro civil en Alemania?",
      },
      {
        paragraphs: [
          "Mientras una partida está en el registro civil, se aplica el artículo 62 de la Ley del Estado Civil (PStG). Las actas se expiden a la persona interesada, a su cónyuge o pareja registrada, a sus antepasados y a sus descendientes. Cualquier otra persona debe acreditar un interés legítimo.",
          "La solicitud se dirige al registro civil que anotó el hecho, en el lugar de nacimiento, matrimonio o defunción. En Berlín un acta cuesta 12 euros, y cada una más pedida a la vez, 6 euros (diciembre de 2026); los demás estados federados fijan sus propias tasas.",
        ],
        title: "¿Quién puede obtener un acta de un registro civil alemán?",
      },
      {
        paragraphs: [
          "Según el artículo 5 de la Ley del Estado Civil, el registro civil conserva los libros durante un plazo fijo y después los ofrece al archivo competente, normalmente el archivo municipal o de distrito. Allí se aplica la ley de archivos, y por regla general cualquiera puede consultarlos para investigar.",
        ],
        table: {
          caption: "Cuánto tiempo se quedan los libros en el registro civil",
          head: ["Libro", "Plazo", "En el archivo (2026)"],
          rows: [
            ["Nacimientos", "110 años", "nacimientos hasta 1916"],
            ["Matrimonios", "80 años", "matrimonios hasta 1946"],
            ["Defunciones", "30 años", "defunciones hasta 1996"],
          ],
        },
        title: "¿Cuándo pasan los libros a un archivo?",
      },
      {
        paragraphs: [
          "Los libros de Silesia, Pomerania y Prusia Oriental y Occidental están hoy en su mayoría en archivos polacos o rusos. Lo que llegó al oeste en 1945 lo guarda el Standesamt I de Berlín.",
          "El acta de nacimiento de Kurt Wolf, de la familia de ejemplo, expedida en 1907 por el registro civil Breslau III, llegó en 2009 como copia del Archivo Estatal de Breslavia (Wrocław).",
        ],
        title: "¿Dónde están los libros de los antiguos territorios del este?",
      },
    ],
    title: "Registro civil alemán",
  },
  stammbaum: {
    description:
      "Qué es un árbol genealógico y en qué se diferencia de una tabla de ascendientes, un árbol de descendientes y una Stammtafel, con un dibujo de las formas y los primeros pasos hacia tu propio árbol.",
    lead: "En sentido estricto, un árbol genealógico muestra los descendientes de una pareja y una tabla de ascendientes, los antepasados de una persona. En el habla corriente, cualquier imagen de una familia se llama árbol genealógico.",
    sections: [
      {
        paragraphs: [
          "Para ser exactos, las formas se diferencian en la dirección. Una tabla de ascendientes sube desde una persona hacia sus padres, abuelos y más allá; el árbol de descendientes y la Stammtafel bajan desde una pareja.",
        ],
        table: {
          caption: "Formas de dibujar una familia",
          head: ["Forma", "Parte de", "Muestra"],
          rows: [
            [
              "Árbol genealógico (sentido corriente)",
              "una persona o una pareja",
              "antepasados y descendientes juntos",
            ],
            [
              "Tabla de ascendientes (Ahnentafel)",
              "una persona",
              "todos los antepasados",
            ],
            [
              "Árbol de descendientes",
              "una pareja",
              "todos los descendientes, también a través de las hijas",
            ],
            [
              "Tabla de la línea masculina (Stammtafel)",
              "una pareja",
              "los descendientes a través de los hijos varones, una línea de apellido",
            ],
          ],
        },
        title:
          "¿Qué diferencia hay entre un árbol genealógico y una tabla de ascendientes?",
      },
      {
        paragraphs: [
          "La imagen se remonta al árbol de Jesé, una representación medieval. Del cuerpo dormido de Jesé crece un árbol que lleva a los antepasados de Jesús.",
          "Las familias nobles adoptaron la imagen para sus árboles, con la pareja más antigua en el tronco y los descendientes en las ramas.",
        ],
        title: "¿De dónde viene la imagen del árbol?",
      },
      {
        paragraphs: [
          "Empieza por ti y retrocede de generación en generación, a padres, abuelos y bisabuelos. Anota de dónde viene cada dato, ya sea un acta, el libro de familia o un relato.",
          "Después de cuatro generaciones el papel se queda corto. Un programa dibuja la misma familia como árbol, como ascendencia o como abanico y guarda las fuentes con las personas. En Urahn, el «Árbol» muestra a una persona con sus antepasados, parejas y descendientes, mientras que «Abanico» y «Ascendencia» muestran solo antepasados.",
        ],
        title: "¿Cómo se empieza un árbol genealógico?",
      },
      {
        paragraphs: [
          "Cada generación duplica el número: 2 padres, 4 abuelos, 8 bisabuelos, 1024 antepasados en la décima generación. Como hubo parientes que se casaron entre sí, algunos antepasados aparecen más de una vez, y eso se llama implexo.",
        ],
        title: "¿Cuántos antepasados tienes?",
      },
    ],
    title: "Árbol genealógico, tabla de ascendientes y árbol de descendientes",
  },
  toterPunkt: {
    description:
      "Qué hacer cuando tu investigación genealógica llega a un callejón sin salida: variantes del nombre, parroquias vecinas, padrinos y testigos, libros de familias del pueblo, emigración y ADN.",
    lead: "En genealogía, un callejón sin salida es un antepasado cuyos padres no nombra ninguna fuente. A menudo ayuda buscar más ampliamente a su alrededor, con otras grafías, en los pueblos vecinos, entre padrinos y testigos o con un test de ADN.",
    sections: [
      {
        paragraphs: [
          "A menudo el libro parroquial se quemó, el nombre se escribía de otra manera o la familia llegó de fuera y bautizó a sus hijos en otro sitio. A las mujeres les falta a menudo el apellido de soltera; a los hijos nacidos fuera del matrimonio, el padre.",
        ],
        title: "¿Por qué termina una línea?",
      },
      {
        paragraphs: [
          "En Estados Unidos, buscar a través de amigos, socios y vecinos se llama «FAN club», por la genealogista Elizabeth Shown Mills. Quien fue padrino junto con un antepasado, se mudó con él o vivía al lado venía a menudo del mismo lugar.",
        ],
        table: {
          caption: "Caminos para salir de un callejón sin salida",
          head: ["Camino", "Qué buscas"],
          rows: [
            [
              "Variantes del nombre",
              "grafías de oído, formas latinas, Lindner y Lintner",
            ],
            [
              "Matrimonio y defunción",
              "la partida de matrimonio suele nombrar a los padres y el lugar de origen; la de entierro, la edad",
            ],
            [
              "Pueblos vecinos",
              "libros parroquiales de las parroquias de alrededor",
            ],
            [
              "Padrinos y testigos",
              "parientes que llevan al origen de la familia",
            ],
            [
              "Ortsfamilienbuch",
              "familias del mismo apellido en todo el pueblo",
            ],
            ["Emigración", "listas de pasajeros y censos en el nuevo país"],
            ["Test de ADN", "descendientes de los padres desconocidos"],
          ],
        },
        title: "¿Qué ayuda en un callejón sin salida?",
      },
      {
        paragraphs: [
          "La línea Lindner de la familia de ejemplo de Urahn termina con Johann Christoph Lindner, nacido hacia 1702. Sus padres son desconocidos. Los siguientes pasos serían los libros parroquiales de los pueblos vecinos y los padrinos de sus hijos.",
        ],
        title: "¿Cómo es un callejón sin salida?",
      },
      {
        paragraphs: [
          "Anota dónde has buscado ya y qué has encontrado, aunque no fuera nada. Una nota como «bautismos de 1695 a 1710 revisados, ningún Johann Christoph» os ahorra a ti y a otros la misma búsqueda años después.",
        ],
        title: "¿Cómo se documenta un callejón sin salida?",
      },
    ],
    title: "Callejones sin salida en genealogía",
  },
  volkszaehlung: {
    description:
      "Qué registró el censo alemán del 17 de mayo de 1939, qué se conserva, dónde se guardan las fichas complementarias y cómo buscar en ellas antepasados judíos.",
    lead: "En el censo alemán de 1939, del 17 de mayo, cada hogar rellenó una ficha complementaria sobre su ascendencia. El régimen nazi la usó para registrar a las personas judías, y para muchas de ellas la ficha es hoy una de las últimas huellas antes de la deportación y el asesinato. Las fichas de las personas judías se conservan en el Archivo Federal alemán, en el fondo R 1509.",
    sections: [
      {
        paragraphs: [
          "Cada persona indicaba si alguno de sus cuatro abuelos era judío, además de su escolarización y formación. De ahí el nombre de la ficha, «ficha complementaria para datos sobre ascendencia y formación».",
        ],
        title: "¿Qué preguntaba la ficha complementaria?",
      },
      {
        paragraphs: [
          "El Archivo Federal guarda fichas de unos 130 000 hogares con 277 531 personas judías, alrededor del 87 por ciento de las 318 320 registradas entonces. Faltan Turingia, la provincia del Rin, los distritos de Erfurt y Minden y algunos distritos bávaros.",
        ],
        title: "¿Qué se conserva del censo de 1939?",
      },
      {
        paragraphs: [
          "Desde 2001 los datos se pueden consultar, previa solicitud, en la sala de lectura del Archivo Federal en Berlín-Lichterfelde; las fichas originales ya no se muestran.",
          "En línea, la base de datos Mapping the Lives (mappingthelives.org) muestra más de 406 000 personas de este censo y de otras fuentes, con sus direcciones en 1939. Las personas asesinadas aparecen a menudo también en el libro conmemorativo del Archivo Federal, que se puede consultar gratis en línea.",
          "Detrás de cada ficha hay una persona con una dirección, un oficio y una familia. Si encuentras aquí a un antepasado, puedes devolverle su lugar en el árbol genealógico, con nombre, fechas y la ficha como fuente.",
        ],
        title: "¿Cómo se busca en el censo de 1939?",
      },
      {
        paragraphs: [
          "En Alemania, las listas nominales de los censos se destruyeron en su mayoría. Se conservan algunas, como las de Mecklemburgo-Schwerin de 1819, 1867, 1890 y 1900.",
          "Los censos de Estados Unidos desde 1790 se conservan casi completos, salvo el de 1890, que ardió casi por completo en 1921. Se hacen públicos a los 72 años; el último es el de 1950.",
        ],
        title: "¿Hay listas nominales de otros censos?",
      },
    ],
    title: "El censo alemán de 1939",
  },
};
