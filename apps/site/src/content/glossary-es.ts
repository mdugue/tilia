import { companionsEs } from "./companions-es";
import { termPagesEs } from "./term-pages-es";
import type { Glossary } from "./types";

export const glossaryEs: Glossary = {
  ...companionsEs,
  calculators: {
    calendar: {
      before:
        "Antes del 15 de octubre de 1582 todos los países usaban todavía el calendario juliano.",
      day: "Día",
      fromGregorian:
        "El {date} del calendario gregoriano es el {other} del juliano.",
      fromJulian:
        "El {date} del calendario juliano es el {other} del gregoriano.",
      gap: "Entre las dos fechas hay {days} días de diferencia, y en las dos el día de la semana es {weekday}.",
      given: "La fecha es",
      gregorian: "gregoriana",
      invalid:
        "Ese día no existe en ese calendario. El año tiene que estar entre 1000 y 2500.",
      julian: "juliana",
      month: "Mes",
      title: "Convertir una fecha",
      year: "Año",
    },
    kekule: {
      facts:
        "Generación {generation}. El hijo tiene el número {child}, los padres el {father} y el {mother}.",
      invalid: "Escribe un número entero a partir de 1.",
      label: "Número Ahnentafel",
      one: "El número 1 es la persona desde la que parte la Ahnentafel.",
      order: "inward",
      result: "El número {n} es {path} del número 1.",
      title: "Buscar un número",
      words: {
        father: "el padre",
        fatherOf: "del padre",
        mother: "la madre",
        motherOf: "de la madre",
      },
    },
    kurrent: {
      alphabet: "El alfabeto Kurrent",
      credit: "La tipografía {font} es de Peter Wiegel.",
      label: "Nombre o palabra",
      longS: "s larga",
      note: "La s redonda cierra una sílaba; la s larga va en todos los demás sitios. En palabras compuestas como «Haustür» puede salir mal aquí.",
      roundS: "s redonda",
      title: "Tu nombre en Kurrent",
    },
  },
  description:
    "¿Qué es un probando, un número Ahnentafel o el implexo? Términos de genealogía de la A a la Z, cada uno explicado en dos o tres frases, con las palabras alemanas que encontrarás en los documentos antiguos.",
  figures: {
    ahnenschwund: {
      alt: "Una Ahnentafel de cuatro generaciones. Los puestos 8 y 12, y 9 y 13, están resaltados.",
      caption:
        "Si los padres son primos hermanos, los mismos bisabuelos aparecen dos veces, como 8 y 12 y como 9 y 13.",
      labels: [],
    },
    centimorgan: {
      alt: "Barras con la cantidad media de ADN compartido: padre o madre e hijo 3485 cM, hermanos 2613, abuelos 1754, primos hermanos 866, primos segundos 229, primos terceros 73.",
      caption:
        "Medias del Shared cM Project. Cuanto más lejano es el parentesco, mayor es la dispersión.",
      labels: [
        "Padre o madre, hijo",
        "Hermano",
        "Abuelo",
        "Primo hermano",
        "Primo segundo",
        "Primo tercero",
      ],
    },
    cousin2: {
      alt: "Desde los bisabuelos bajan dos líneas, una por los abuelos y los padres hasta ti, y otra por un tío abuelo o una tía abuela y un tío segundo hasta un primo segundo.",
      caption: "Los primos segundos comparten bisabuelos.",
      labels: [
        "Bisabuelos",
        "Abuelo",
        "Padre o madre",
        "Tú",
        "Tío abuelo o tía abuela",
        "Tío segundo",
        "Primo segundo",
      ],
    },
    faecher: {
      alt: "Un abanico con la persona en el centro y tres anillos para padres, abuelos y bisabuelos. Tres puestos del anillo exterior están vacíos.",
      caption:
        "Los puestos vacíos muestran enseguida dónde faltan antepasados.",
      labels: [],
    },
    forms: {
      alt: "Tres diagramas uno al lado del otro. La Ahnentafel se ramifica hacia arriba desde una persona, el árbol de descendientes hacia abajo desde una pareja hasta todos los nietos, la Stammtafel solo a través de los hijos varones.",
      caption:
        "La Ahnentafel sube; el árbol de descendientes y la Stammtafel bajan.",
      labels: ["Ahnentafel", "Descendientes", "Stammtafel"],
    },
    kekule: {
      alt: "Una Ahnentafel de tres generaciones, con el 1 abajo, los padres 2 y 3 encima y los abuelos 4 a 7 arriba del todo.",
      caption:
        "Un padre tiene el doble del número de su hijo; una madre, uno más.",
      labels: [],
    },
  },
  labels: {
    also: "También:",
    explained: "Explicado en el glosario:",
    example: "Ejemplo:",
    fact: "Conviene saber:",
    featured: "Seis términos en imágenes",
    inUrahn: "En Urahn:",
    letters: "Términos por letra inicial",
    more: "A fondo:",
    see: "Ver también:",
    pages: "Explicado con detalle",
    entry: "En breve en el glosario:",
  },
  lead: "La genealogía tiene sus propias palabras, sacadas de los libros parroquiales, del registro civil y del derecho de familia, y algunas son latinas o alemanas. Cada término se explica en dos o tres frases, muchos con un ejemplo de la familia Lindner, la familia inventada que viene con Urahn.",
  nav: "Glosario",
  pages: termPagesEs,
  terms: {
    adoption: {
      also: "Annahme an Kindes statt",
      definition:
        "Nadie tiene que aprender aquí qué es una adopción. Está en el glosario porque en los documentos antiguos es fácil pasarla por alto. Los documentos alemanes la llaman «Annahme an Kindes statt», y después el niño suele llevar el apellido nuevo, así que los documentos posteriores no dicen nada de su origen. Para la historia de la familia cuentan los padres adoptivos; para la ascendencia y un posible test de ADN, los biológicos. Un árbol genealógico debería guardar los dos.",
      example:
        "Anna Martha Krause, nacida hacia 1860 en Dresde, fue adoptada en 1861 por Carl August y Clara Lindner. El expediente de adopción nombra a su madre biológica, la criada Wilhelmine Krause.",
      inUrahn:
        "En Urahn un hijo puede pertenecer a dos familias, y cada una indica si es biológico, adoptivo, en acogida o hijastro.",
      term: "Adopción",
    },
    adressbuch: {
      also: "Adressbuch",
      definition:
        "Los libros parroquiales y el registro civil anotan nacimiento, matrimonio y defunción. Lo que pasó en las décadas intermedias a menudo solo está en la guía de direcciones. Enumera a los cabezas de familia de una ciudad con su oficio y su dirección, en muchas ciudades una vez al año, y a las viudas casi siempre como «viuda de» bajo el nombre del marido. Puestos uno al lado del otro, varios años muestran mudanzas, cambios de oficio y el año en que alguien falta. Eso suele ser la primera pista de una defunción o una mudanza, y por tanto de dónde buscar después.",
      fact: "París tuvo una guía ya en 1691; Nueva York tuvo la primera en 1786. Muchas guías históricas están hoy digitalizadas y se pueden consultar con buscador.",
      term: "Guía de direcciones",
    },
    ahnenforschung: {
      also: "historia familiar, Ahnenforschung, Genealogie",
      definition:
        "La genealogía es la búsqueda de tus antepasados y de los datos de su vida. La historia familiar suele significar lo mismo, pero abarca también a hermanos, descendientes y cómo vivía la gente.",
      term: "Genealogía",
    },
    ahnenliste: {
      also: "Ahnenliste",
      definition:
        "Una lista de antepasados contiene las mismas personas que una Ahnentafel, como lista en lugar de gráfico. Está ordenada por número Ahnentafel, generación a generación. A lo largo de muchas generaciones se lee mejor que un gráfico que dobla su anchura en cada una.",
      term: "Lista de antepasados",
    },
    ahnenpass: {
      also: "pasaporte de ascendencia",
      definition:
        "El Ahnenpass es un cuadernillo de la época nazi y pertenece a sus páginas más oscuras. Servía para demostrar la «ascendencia aria». Quien no podía perdía su trabajo y sus derechos y era perseguido; muchos fueron asesinados. Muchas familias alemanas todavía guardan uno en un cajón, y para la investigación es valioso, porque los registros civiles y las parroquias certificaban en él a los antepasados con fechas y lugares. Sus datos, eso sí, se copiaron de otros documentos y conviene comprobarlos con los originales.",
      term: "Ahnenpass",
    },
    ahnenschwund: {
      also: "pérdida de antepasados, Ahnenschwund",
      definition:
        "Hay implexo cuando la misma persona aparece más de una vez entre tus antepasados, porque hubo parientes que se casaron entre sí. Sobre el papel tendrías 1024 antepasados diez generaciones atrás; en realidad tienes menos.",
      example:
        "En 1785 Johann Gottlieb Lindner se casó con Maria Rosina Richter, ambos nietos de Johann Christoph Lindner. Por eso este aparece dos veces en la Ahnentafel de sus descendientes.",
      inUrahn:
        "Abanico y Ascendencia muestran cuántas veces aparece una persona y con qué números, y el implexo como porcentaje.",
      fact: "Treinta generaciones atrás, hacia el año 1100, tendrías sobre el papel más de mil millones de antepasados, más personas de las que vivían entonces.",
      term: "Implexo",
    },
    ahnentafel: {
      also: "tabla de antepasados, árbol de costados",
      definition:
        "Una Ahnentafel muestra los antepasados de una sola persona: padres, abuelos, bisabuelos y más atrás. Cada puesto tiene un número fijo. Los hermanos y los tíos no aparecen.",
      example:
        "En la Ahnentafel de Sabine Wolf, ella es el número 1, su padre Dieter Wolf el número 2 y su madre Renate Brandt el número 3.",
      inUrahn:
        "«Ascendencia» es una de las vistas del árbol, para cualquier persona.",
      term: "Ahnentafel",
    },
    aufgebot: {
      also: "proclamas, Aufgebot",
      definition:
        "Las amonestaciones son el anuncio público de un matrimonio próximo, para que cualquier impedimento se conozca antes. Las iglesias las leían tres domingos antes de la boda, a menudo en las parroquias de los dos novios. Los registros civiles alemanes las publicaron hasta 1998.",
      term: "Amonestaciones",
    },
    beleg: {
      also: "cita, Beleg",
      definition:
        "Una cita de fuente dice exactamente de dónde viene un dato: qué fuente, qué página, qué partida. Sin ella nadie puede comprobar el dato, y eso te incluye a ti dentro de unos años.",
      example:
        "El bautismo de Johann Gottlieb Lindner está citado con página y número de partida en el libro parroquial de Lindenthal.",
      inUrahn:
        "Citas un dato justo donde está: en el nombre, en los padres, en el matrimonio o en el evento. Cada cita pertenece a una fuente, con la transcripción de la partida si quieres.",
      term: "Cita de fuente",
    },
    centimorgan: {
      also: "cM",
      definition:
        "El centimorgan (cM) es la unidad que usan los tests de ADN para medir cuánto ADN comparten dos personas. Cuantos más centimorgans, más cercano es el parentesco. Un padre o una madre y su hijo comparten unos 3500 cM; los primos hermanos, unos 870 cM de media, con una gran dispersión.",
      fact: "La unidad lleva el nombre del genetista estadounidense Thomas Hunt Morgan, que ganó el Premio Nobel en 1933.",
      term: "Centimorgan",
    },
    cousin2: {
      also: "Cousin 2. Grades",
      definition:
        "Los primos segundos comparten bisabuelos; sus padres son primos hermanos. Según el derecho alemán son parientes en sexto grado.",
      fact: "Si cada familia tiene dos hijos, tienes sobre el papel 4 primos hermanos y 16 primos segundos.",
      term: "Primo segundo",
    },
    cousinOnceRemoved: {
      also: "tío segundo, Neffe 2. Grades, Onkel 2. Grades",
      definition:
        "El hijo de tu primo hermano es tu sobrino segundo, y el primo hermano de tu padre o de tu madre es tu tío segundo. El inglés llama a los dos «first cousin once removed». El alemán llama al hijo sobrino de segundo grado, Neffe 2. Grades.",
      term: "Sobrino segundo",
    },
    dnaTest: {
      also: "ADN autosómico, ADN-Y, ADNmt",
      definition:
        "Un test de ADN compara tu ADN con el de otras personas que se han hecho el test y sugiere parientes. El ADN autosómico viene de los dos progenitores y encuentra parientes hasta unas cinco generaciones. El ADN-Y pasa de padre a hijo por la línea masculina; el ADN mitocondrial (ADNmt) pasa de una madre a todos sus hijos.",
      term: "Test de ADN",
    },
    faecher: {
      also: "gráfico en abanico",
      definition:
        "Un abanico muestra los antepasados de una persona en forma de semicírculo, con la persona en el centro y las generaciones más antiguas más hacia fuera. De un vistazo ves qué líneas llegan lejos y dónde están los huecos.",
      inUrahn: "«Abanico» es una de las vistas del árbol.",
      term: "Abanico",
    },
    familienstammbuch: {
      also: "Stammbuch, libro de familia",
      definition:
        "El Familienstammbuch es una carpeta en la que una pareja alemana guarda las actas de su familia: matrimonio, nacimientos y bautismos de los hijos, defunciones. Muchas parejas lo recibían del registro civil al casarse. Suele ser lo primero que conviene buscar en casa.",
      term: "Familienstammbuch",
    },
    fanClub: {
      also: "principio FAN, investigación en racimo",
      definition:
        "FAN son las siglas inglesas de amigos, socios y vecinos (friends, associates, neighbours). El método se remonta a la genealogista estadounidense Elizabeth Shown Mills. Cuando un antepasado no lleva a ninguna parte, investiga a las personas de su alrededor, que a menudo se mudaban con él, eran padrinos o firmaban como testigos en sus documentos.",
      example:
        "En el bautismo de Johann Gottlieb Lindner en 1758 fue testigo el molinero Georg Heinrich Richter, cuyo molino estaba enfrente de la herrería. En 1785 Johann Gottlieb se casó con su hija. Y dónde cayó Walter Lindner en Verdún en 1916, la familia solo lo sabe por una carta de su amigo Alfred Kunze.",
      inUrahn:
        "El «Entorno» de una persona muestra amigos, vecinos, compañeros, padrinos y testigos.",
      term: "Método FAN",
    },
    gedcom: {
      also: "archivo .ged, archivo GEDCOM",
      definition:
        "GEDCOM es el formato de archivo que usan los programas de genealogía para intercambiar árboles. Los archivos terminan en .ged y son texto plano. Las versiones en uso son la 5.5.1, de 1999, y la 7.0, de 2021.",
      inUrahn: "Urahn lee GEDCOM 5.5.1 y 7.0 y escribe las dos versiones.",
      fact: "La primera versión salió en 1984 de La Iglesia de Jesucristo de los Santos de los Últimos Días, que sigue gestionando FamilySearch.",
      term: "GEDCOM",
    },
    gedzip: {
      also: ".gdz",
      definition:
        "GEDZIP es un archivo ZIP que contiene un archivo GEDCOM 7 con las imágenes y los documentos a los que hace referencia. La extensión es .gdz. Un árbol y sus fotos van juntos en un solo archivo.",
      inUrahn: "Urahn lee y escribe archivos GEDZIP.",
      term: "GEDZIP",
    },
    geburtsname: {
      also: "nombre de nacimiento, nacida, geb.",
      definition:
        "El apellido de soltera es el apellido con el que nació una mujer. Los documentos alemanes lo escriben después de «geb.», abreviatura de «geboren» (nacida). Busca a las mujeres en los documentos antiguos por su apellido de soltera, porque los libros parroquiales a menudo las anotan así.",
      example:
        "Después de casarse, la madre de Sabine es Renate Wolf, nacida Brandt.",
      inUrahn:
        "Una persona puede tener varios nombres, cada uno con su tipo, como nombre de nacimiento o apellido de casada.",
      term: "Apellido de soltera",
    },
    genanntName: {
      also: "genannt, Hofname, Vulgoname",
      definition:
        "El nombre de la granja es un segundo nombre, normalmente el de una granja. En Westfalia y Baja Sajonia, un hombre que se casaba y entraba en una granja solía tomar su nombre, como en «Schulte genannt Brinkmann». En Baviera y Austria se llama Vulgoname o nombre de la casa.",
      term: "Nombre de la granja",
    },
    grossonkel: {
      also: "tía abuela, Großonkel",
      definition:
        "Tu tío abuelo es un hermano de uno de tus abuelos; tu tía abuela, una hermana. Compartís bisabuelos y sois parientes en cuarto grado. Para la investigación suelen ser un golpe de suerte, porque los tíos abuelos guardaban fotos, cartas y recuerdos de los bisabuelos que en tu propia línea se perdieron hace tiempo. Y sus descendientes son los parientes que aparecen como primos segundos en un test de ADN.",
      example:
        "Gertrud Elsa Brandt es hermana del abuelo de Sabine, así que es su tía abuela, y además su madrina.",
      term: "Tío abuelo",
    },
    halbgeschwister: {
      also: "medio hermano, media hermana",
      definition:
        "Los medios hermanos comparten un progenitor. Antes aparecían en casi todas las familias, porque muchas madres morían de parto y el viudo volvía a casarse pronto, a menudo en cuestión de meses. Para la investigación eso significa comprobar en cada hijo qué esposa era su madre. Si juntas dos matrimonios en uno, cuelgas hijos de la madre equivocada, y con ellos toda su ascendencia. Un test de ADN puede ayudar, porque los medios hermanos comparten alrededor de una cuarta parte de su ADN y los hermanos de padre y madre, alrededor de la mitad.",
      example:
        "La primera esposa de Carl August Lindner, Louise Bertha, murió de fiebre puerperal en 1851. Su hijo Hermann Otto y Paul Richard, del segundo matrimonio con Clara Therese Neumann, son medios hermanos. Un caso más reciente es el de Sabine Wolf y Stefan Peschel, que tienen la misma madre y padres distintos.",
      inUrahn:
        "Parentesco llama a los medios hermanos por ese nombre y los distingue de los hermanastros.",
      term: "Medio hermano",
    },
    kalender: {
      also: "calendario juliano, estilo antiguo, estilo nuevo",
      definition:
        "El calendario gregoriano sustituyó al juliano en los países católicos en 1582, en las zonas protestantes de Alemania en 1700 y en Gran Bretaña y sus colonias en 1752. En ese tiempo los dos calendarios se separan de 10 a 11 días. Algunos escribanos anotaban las dos fechas, como en «3/13 de febrero».",
      inUrahn:
        "Urahn toma las fechas julianas de los archivos GEDCOM y las coloca en el lugar correcto en el tiempo.",
      fact: "En Roma, al jueves 4 de octubre de 1582 le siguió el viernes 15 de octubre. Diez días no existieron.",
      term: "Calendario gregoriano",
    },
    kekule: {
      also: "número de Kekulé, número Sosa-Stradonitz",
      definition:
        "Un número Ahnentafel da a cada antepasado un puesto fijo. La persona de partida es el 1; si una persona tiene el número n, su padre tiene el 2n y su madre el 2n + 1. Por eso los padres tienen números pares y las madres impares.",
      example:
        "Ida Marie Hoffmann es el número 27 en la Ahnentafel de Sabine. 27 entre 2 da 13, y el número 13 es su hija Elsa Marie Lindner.",
      inUrahn:
        "Ascendencia y Abanico muestran el número de cada persona. Quien aparece más de una vez se muestra con todos sus números.",
      fact: "Stephan Kekulé von Stradonitz era hijo del químico August Kekulé, que describió el anillo de benceno.",
      term: "Número Ahnentafel",
    },
    kirchenbuch: {
      also: "registro parroquial, Kirchenbuch, Matrikel",
      definition:
        "En el libro parroquial, el párroco anotaba los bautismos, matrimonios y entierros de la parroquia. Antes del registro civil, que en Alemania empezó entre 1874 y 1876, los libros parroquiales son la fuente principal de la genealogía alemana. Muchos empiezan solo después de la Guerra de los Treinta Años, porque los más antiguos se quemaron o se perdieron.",
      fact: "El Concilio de Trento hizo obligatorios en 1563 los libros de bautismos y matrimonios en las parroquias católicas. En Inglaterra, Thomas Cromwell ya había exigido un registro en cada parroquia en 1538.",
      term: "Libro parroquial",
    },
    kurrent: {
      also: "letra alemana, Kurrentschrift",
      definition:
        "La Kurrent es la letra manuscrita alemana en la que se escribieron la mayoría de los libros parroquiales, actas y cartas desde el siglo XVI hasta 1941. Muchas letras no se parecen a las de hoy; la e, por ejemplo, parece una n. Se aprende mejor con una tabla del alfabeto y nombres que ya conoces.",
      fact: "El nombre viene del latín «currere», correr, porque la pluma apenas se levanta del papel.",
      term: "Kurrent",
    },
    latein: {
      also: "natus, baptizatus, copulati, obiit",
      definition:
        "Los libros parroquiales católicos se llevan a menudo en latín, con las mismas palabras una y otra vez. natus o nata significa nacido o nacida, baptizatus bautizado, copulati casados, obiit o denatus fallecido, sepultus enterrado. patrini son los padrinos, testes los testigos.",
      fact: "Los meses se escriben a menudo como número con terminación, según los numerales latinos: 7bris es septiembre, 8bris octubre, 9bris noviembre y Xbris diciembre.",
      term: "Latín en los libros parroquiales",
    },
    mannesstamm: {
      also: "línea paterna, línea agnaticia, Mannesstamm",
      definition:
        "La línea masculina va de hijo a padre y al padre de este, a través de los hombres que transmitieron el apellido. Los agnados son los parientes de esta línea. El ADN-Y sigue el mismo camino. En muchos árboles es la línea más larga, porque de ella cuelga el apellido. Eso no la hace más importante que la línea de las madres, solo más fácil de encontrar.",
      term: "Línea masculina",
    },
    mutterlinie: {
      also: "línea matrilineal, Mutterlinie",
      definition:
        "La línea materna va de hija a madre y a la madre de esta, y así sucesivamente. Es tan antigua como la línea masculina, pero en la mayoría de los árboles es mucho más corta. Las mujeres cambiaban de apellido al casarse, y los documentos a menudo solo las nombran como «esposa de …». Por eso la genealogía siguió durante mucho tiempo sobre todo a los padres. Las madres transmitieron lo mismo, y el ADN mitocondrial lo transmiten ellas solas.",
      example:
        "La línea materna de Sabine Wolf pasa por Renate Brandt e Ilse Winkler hasta Hedwig Lorenz, nacida en 1886. Quién fue la madre de Hedwig sigue abierto. La línea masculina de los Lindner, en la misma familia de ejemplo, se remonta siete generaciones, hasta 1702.",
      fact: "El antiguo derecho alemán nombraba los dos lados: Schwertmagen eran los parientes por los hombres, Spindelmagen o Spillmagen los parientes por las mujeres, por la espada y por el huso. El inglés todavía habla de spear side y distaff side.",
      inUrahn:
        "En la Ahnentafel cada madre tiene su propio puesto junto al padre, y cada mujer puede llevar su nombre de nacimiento. Se la sigue encontrando con cualquier nombre con el que se la anotara después.",
      term: "Línea materna",
    },
    nachfahrentafel: {
      also: "árbol de descendencia, Nachfahrentafel",
      definition:
        "Un árbol de descendientes empieza con una pareja y muestra a todos sus hijos, nietos y bisnietos, incluidos los hijos de las hijas. Va en sentido contrario a una Ahnentafel.",
      term: "Árbol de descendientes",
    },
    nachkommen: {
      also: "descendencia",
      definition:
        "Tus descendientes son todos los que descienden de ti: hijos, nietos, bisnietos y más allá.",
      inUrahn:
        "El «Árbol» muestra juntos los antepasados y los descendientes de una persona.",
      term: "Descendiente",
    },
    namensvariante: {
      also: "variante ortográfica",
      definition:
        "Hasta el siglo XIX, cada escribano escribía un nombre tal como lo oía. El mismo hombre es Meyer, Meier, Mayr o Mair en documentos distintos. Busca siempre todas las grafías que suenan igual.",
      example:
        "Johann Christoph Lindner aparece en una partida como «Hans Christoff Lindtner».",
      inUrahn:
        "La búsqueda encuentra los nombres por cómo suenan, así que «Meier» encuentra «Mayr».",
      term: "Variante del nombre",
    },
    ortsfamilienbuch: {
      also: "libro de familias del pueblo, Ortssippenbuch",
      definition:
        "Un Ortsfamilienbuch ordena por familias los libros parroquiales de una parroquia: cada pareja con sus hijos, fechas y referencias a padres e hijos. Los más antiguos se llaman Ortssippenbuch, un nombre de los años treinta, cuando estos libros debían servir también a la investigación racial nazi. Hoy se llaman Ortsfamilienbuch. Muchos están impresos, y muchos se consultan gratis en línea en CompGen, la sociedad alemana de genealogía.",
      term: "Ortsfamilienbuch",
    },
    passagierliste: {
      also: "manifiesto del barco, lista de emigrantes",
      definition:
        "Las listas de pasajeros nombran a las personas que iban en un barco, a menudo con edad, oficio y lugar de origen. Las listas de Hamburgo de 1850 a 1934 se conservan; la mayoría de las de Bremen se perdieron. A los emigrantes que salieron de Bremen se los encuentra a menudo en las listas de llegada de Estados Unidos.",
      term: "Lista de pasajeros",
    },
    pate: {
      also: "madrina, padrino",
      definition:
        "Los padrinos representan al niño en el bautismo, y el libro parroquial los nombra. A menudo eran parientes, vecinos o amigos de los padres, y el niño solía recibir el nombre de pila de un padrino. Por eso compensa seguir a los padrinos como si fueran parientes.",
      example:
        "En el bautismo de Johann Gottlieb Lindner en 1758, Carl Friedrich y Anna Dorothea Lindner fueron los padrinos.",
      inUrahn:
        "Los padrinos aparecen bajo el bautismo y en el «Entorno» de la persona.",
      fact: "La antigua palabra alemana «Gevatter» significa compadre, del latín «compater».",
      term: "Padrino",
    },
    patronym: {
      also: "patronímico",
      definition:
        "Un patronímico es un nombre formado a partir del nombre de pila del padre, como Jansen para el hijo de Jan. En Escandinavia, Frisia Oriental y Schleswig, el apellido cambiaba así en cada generación hasta bien entrado el siglo XIX, cuando la ley impuso apellidos fijos.",
      fact: "En Islandia la costumbre sigue viva: la hija de Jón es Jónsdóttir, su hijo Jónsson.",
      term: "Patronímico",
    },
    personenstandsregister: {
      also: "registro civil, actas de estado civil, Standesamt",
      definition:
        "Los registros civiles alemanes anotan nacimientos, matrimonios y defunciones desde 1874 en Prusia y desde 1876 en todo el Imperio alemán. Pasados 110 años (nacimientos), 80 años (matrimonios) y 30 años (defunciones), los libros van a un archivo. Las actas se expiden a la persona interesada, a sus antepasados y a sus descendientes.",
      example:
        "El acta de nacimiento de Kurt Wolf del registro civil Breslau III, de 1907, llegó en 2009 como copia del Archivo Estatal de Breslavia (Wrocław).",
      fact: "Francia introdujo el registro civil ya en 1792; Inglaterra y Gales, en 1837. Por eso, al oeste del Rin, bajo dominio francés, los registros alemanes empiezan en 1798.",
      term: "Registro civil",
    },
    primaerquelle: {
      also: "fuente original, fuente secundaria",
      definition:
        "Una fuente primaria se hizo en el momento de un hecho, por alguien que estuvo allí o lo anotó oficialmente, como una partida de bautismo. Una fuente secundaria repite otra fuente, como un libro de familias del pueblo o un árbol en internet. En rigor son dos preguntas. ¿Tienes el original o una copia? ¿Y quien dio el dato lo sabía de primera mano? Una partida de entierro es un original, pero la edad que figura en ella a menudo es de oídas.",
      inUrahn:
        "Urahn hace las dos preguntas por separado, y puedes dejar cualquiera de ellas abierta: «¿Qué tienes?» y «¿Quién lo sabía?».",
      term: "Fuente primaria",
    },
    proband: {
      also: "persona principal, persona raíz",
      definition:
        "El probando es la persona desde la que parte una Ahnentafel, el número 1. Normalmente es quien investiga o un hijo de la familia.",
      example: "Sabine Wolf es la persona principal de la familia de ejemplo.",
      inUrahn:
        "El árbol se abre con la persona principal, y el parentesco se calcula desde ella. Cualquiera puede ser la persona principal.",
      fact: "«Probando» viene del latín «probandus», el que ha de ser examinado.",
      term: "Probando",
    },
    proofStandard: {
      also: "GPS",
      definition:
        "El Genealogical Proof Standard es la vara de medir que el Board for Certification of Genealogists fija para una genealogía cuidadosa. Tiene cinco partes: una búsqueda razonablemente exhaustiva, citas completas y exactas, análisis y correlación de las pruebas, resolución de las pruebas contradictorias y una conclusión escrita y bien razonada. Una conclusión que cumple las cinco se considera probada.",
      example:
        "La partida de bautismo de Johann Gottlieb Lindner nombra su nacimiento, su bautismo y sus padres. Según el estándar, se cita para los tres.",
      fact: "El Board for Certification of Genealogists certifica a personas que trabajan según el estándar. No certifica programas.",
      inUrahn:
        "Urahn sigue el estándar y nunca lo exige. El filtro «Sin citas» de la lista de personas muestra lo que aún no tiene fuente, y dos fechas de nacimiento distintas de un archivo GEDCOM se guardan las dos.",
      term: "Genealogical Proof Standard",
    },
    quelle: {
      also: "Quelle",
      definition:
        "Una fuente es cualquier cosa de la que procede un dato: un libro parroquial, un acta, una carta, una lápida, una conversación con tu abuela. Anota dónde se guarda cada fuente, para que tú u otras personas podáis volver a encontrarla.",
      inUrahn:
        "Las fuentes tienen su propia lista. Cada una nombra su repositorio y sus citas.",
      term: "Fuente",
    },
    rufname: {
      also: "Rufname",
      definition:
        "El nombre de uso es el nombre de pila con el que se llamaba de verdad a una persona. Con varios nombres de pila, a menudo no era el primero; a Johann Gottlob lo llamaban Gottlob. Las actas alemanas del siglo XX lo subrayan con frecuencia.",
      inUrahn:
        "Cuando se introduce un nombre de uso, el árbol lo usa como nombre corto.",
      term: "Nombre de uso",
    },
    schwaegerschaft: {
      also: "afinidad, parentesco político",
      definition:
        "Eres pariente por afinidad de los parientes de tu cónyuge y de los cónyuges de tus parientes. Cuñados, suegros e hijastros son parientes políticos, no de sangre. Según el derecho alemán, el vínculo se mantiene tras un divorcio.",
      term: "Parentesco por afinidad",
    },
    seitenlinie: {
      also: "línea recta, línea directa",
      definition:
        "Los parientes en línea recta descienden unos de otros, como el abuelo y el nieto. Los parientes en línea colateral descienden de los mismos antepasados sin descender unos de otros: hermanos, tíos, primos.",
      example:
        "Gertrud Elsa Brandt, la hermana del abuelo de Sabine, pertenece a la línea colateral de Sabine.",
      term: "Línea colateral",
    },
    stammbaum: {
      also: "Stammbaum",
      definition:
        "Cualquier dibujo de una familia se llama árbol genealógico. En sentido estricto, un árbol genealógico muestra descendientes y crece hacia abajo, con la pareja más antigua como tronco. El gráfico de los antepasados es una Ahnentafel o árbol de ascendencia.",
      inUrahn:
        "El «Árbol» muestra a una persona con sus antepasados, parejas y descendientes; «Abanico» y «Ascendencia» muestran solo antepasados.",
      fact: "La imagen se remonta al árbol de Jesé medieval, que muestra los antepasados de Jesús como un árbol.",
      term: "Árbol genealógico",
    },
    stammtafel: {
      also: "tabla de la línea masculina",
      definition:
        "Una Stammtafel muestra los descendientes de un hombre que llevan su apellido, solo a través de los hijos varones. Los hijos de las hijas quedan fuera; están en el árbol de descendientes. Las hijas quedan fuera por el apellido, no porque sean menos parientes. Están tan cerca de sus hijos como los hijos varones de los suyos.",
      term: "Stammtafel",
    },
    stiefeltern: {
      also: "padrastro, madrastra, hermanastro",
      definition:
        "Los padrastros son los cónyuges de tus padres que no son tus padres. Los hermanastros no comparten ningún progenitor; sus padres están casados entre sí. Aparecen continuamente en la investigación, porque la gente se volvía a casar muy a menudo. Un niño crecía entonces con el padrastro, a veces tomaba su apellido y aparece en su hogar en los censos y las guías de direcciones. Si tomas el hogar por la familia, buscas al padre biológico en el sitio equivocado.",
      example:
        "Jürgen Peschel se casó en 1975 con Renate, la madre de Sabine, y es el padrastro de Sabine.",
      inUrahn:
        "Parentesco conoce a padrastros, hijastros y hermanastros sin que haya que introducirlos aparte.",
      term: "Padrastro",
    },
    suetterlin: {
      also: "Sütterlinschrift",
      definition:
        "La Sütterlin es una letra escolar que Ludwig Sütterlin diseñó para Prusia en 1911, una forma más sencilla de la Kurrent. Las escuelas prusianas la enseñaron desde 1915, y el régimen nazi la abolió por decreto en 1941. En el habla corriente, cualquier letra alemana antigua se llama a menudo Sütterlin.",
      fact: "Ludwig Sütterlin era artista gráfico en Berlín. También dibujó el cartel de la Exposición Industrial de Berlín de 1896.",
      term: "Sütterlin",
    },
    taufe: {
      also: "bautizo",
      definition:
        "Hasta el siglo XIX los niños se bautizaban por lo general pocos días después de nacer, y el libro parroquial a menudo solo da la fecha del bautismo. Nacimiento y bautismo son dos eventos con fechas propias. Si solo se conoce el bautismo, el nacimiento fue poco antes.",
      example:
        "Johann Gottlieb Lindner nació el 12 de marzo de 1758 y fue bautizado dos días después.",
      term: "Bautismo",
    },
    toterPunkt: {
      also: "punto muerto, brick wall",
      definition:
        "Un callejón sin salida es un antepasado del que no consigues pasar, porque ninguna fuente nombra a sus padres. A menudo ayudan las variantes del nombre, las parroquias vecinas, los padrinos y testigos o un test de ADN.",
      example:
        "La línea Lindner termina con Johann Christoph Lindner, nacido hacia 1702. Sus padres son desconocidos.",
      term: "Callejón sin salida",
    },
    transkription: {
      also: "Abschrift",
      definition:
        "Una transcripción es una copia letra por letra de un texto antiguo en escritura actual. Conserva las grafías y las abreviaturas; una traducción o un resumen van aparte.",
      example:
        "La transcripción de la carta de Alfred Kunze empieza «Liebe Frau Lindner, schweren Herzens muss ich Ihnen schreiben …» (Querida señora Lindner, con el corazón apesadumbrado debo escribirle …).",
      inUrahn: "Una cita puede contener la transcripción de su partida.",
      term: "Transcripción",
    },
    trauzeuge: {
      also: "Trauzeuge",
      definition:
        "Los testigos de boda confirman un matrimonio y figuran en el libro parroquial o en el acta de matrimonio. A menudo eran parientes o vecinos, a veces con oficio y lugar de residencia.",
      example:
        "En la boda de Johann Gottlieb Lindner en 1785, Carl Friedrich Lindner fue testigo del novio, junto con el vecino Johann Samuel Krause, del que solo se conoce el nombre.",
      inUrahn:
        "Los testigos aparecen bajo el matrimonio, aunque solo se conozca su nombre.",
      term: "Testigo de boda",
    },
    unehelich: {
      also: "nacido fuera del matrimonio, legitimación, unehelich",
      definition:
        "Un hijo ilegítimo nacía de padres que no estaban casados. Los libros parroquiales alemanes lo marcan como «unehelich», «illeg.» o «spurius», a menudo sin nombrar al padre. Si los padres se casaban después, el hijo quedaba legitimado y solía tomar el apellido del padre.",
      term: "Nacimiento ilegítimo",
    },
    unsicheresDatum: {
      also: "abt., bef., aft., circa",
      definition:
        "A menudo una fecha solo se conoce de forma aproximada: hacia 1702, antes de 1768, entre 1740 y 1742. Una fecha aproximada es mejor que ninguna, siempre que se reconozca como aproximada. GEDCOM escribe ABT, BEF, AFT y BET … AND.",
      example:
        "Johann Christoph Lindner nació hacia 1702 y murió antes del 3 de mayo de 1768.",
      inUrahn:
        "Cualquier fecha puede ser aproximada, anterior, posterior, entre dos fechas o estimada, y aun así se ordena en su sitio.",
      term: "Fecha aproximada",
    },
    urahn: {
      also: "Urahne",
      definition:
        "Urahn es la palabra alemana para un antepasado de hace mucho tiempo, en algunas regiones un bisabuelo. El prefijo Ur- significa origen, como en Urgroßvater, bisabuelo.",
      fact: "El programa Urahn se llama así por esta palabra.",
      term: "Urahn",
    },
    verwandtschaftsgrad: {
      also: "grado de consanguinidad",
      definition:
        "Según el derecho alemán, el grado de parentesco es el número de nacimientos que unen a dos personas. Padres e hijos son parientes en primer grado, los hermanos en segundo, los primos hermanos en cuarto.",
      inUrahn:
        "«Parentesco» da el nombre, el camino y el grado para dos personas cualesquiera.",
      fact: "Según el derecho alemán, los parientes en línea recta y los hermanos no pueden casarse entre sí; los primos hermanos, sí.",
      term: "Grado de parentesco",
    },
    volkszaehlung: {
      also: "Volkszählung",
      definition:
        "Un censo anotaba a todas las personas de un hogar con edad, oficio y lugar de nacimiento. En Alemania se destruyeron la mayoría de las listas nominales; se conservan las de Mecklemburgo-Schwerin de 1819, 1867, 1890 y 1900. Los censos de Estados Unidos desde 1790 se conservan casi completos y son una fuente clave para los emigrantes.",
      example:
        "Emilie Auguste Lindner emigró a Nueva York por Hamburgo en 1848 y aparece en el censo de Estados Unidos de 1850.",
      fact: "El censo de Estados Unidos de 1890 se perdió casi por completo en un incendio en 1921.",
      term: "Censo",
    },
    vorfahren: {
      also: "ancestros, Ahnen",
      definition:
        "Tus antepasados son las personas de las que desciendes: padres, abuelos, bisabuelos y más atrás. Su número se duplica en cada generación hasta que el implexo lo frena. Diez generaciones atrás ya son hasta 1024 personas, mujeres y hombres a partes iguales. Ningún árbol las encuentra todas, así que buena parte de la genealogía consiste en elegir qué pista seguir.",
      inUrahn:
        "«Abanico» y «Ascendencia» muestran los antepasados de una persona.",
      term: "Antepasado",
    },
  },
  title: "Términos de genealogía de la A a la Z",
  tryIt: {
    link: "Abrir Urahn en el navegador",
    text: "La familia Lindner, con todos los ejemplos de esta página, se carga en Urahn con un clic.",
  },
};
