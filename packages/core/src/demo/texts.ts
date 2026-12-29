import type { Locale } from "../locale";
import type { DemoBuilder } from "./kit/builder";

/*
 * The small demo family is written in German, the source language. For the
 * other languages its free texts (occupations, roles, causes, notes, the
 * titles and descriptions of the generated pictures) are translated here, so
 * that someone who opens the demo in English does not meet German words in
 * every other row.
 *
 * What stays German on purpose: names of persons and places, addresses,
 * the titles of sources and repositories, citation pages and the
 * transcriptions of the records. They are what a German church book or
 * registry office says, and a researcher keeps them as written.
 */

type Foreign = Exclude<Locale, "de">;
type Texts = Record<Foreign, string>;

const t = (en: string, es: string, fr: string, pt: string): Texts => ({
  en,
  es,
  fr,
  pt,
});

/** Exact German texts and their translations. */
const EXACT: Record<string, Texts> = {
  // Project name.
  "Familie Lindner (Demo)": t(
    "The Lindner family (demo)",
    "Familia Lindner (demo)",
    "Famille Lindner (démo)",
    "Família Lindner (demo)"
  ),

  // Roles at events and ties to other persons.
  "Trauzeuge des Bräutigams": t(
    "Groom's witness",
    "Testigo del novio",
    "Témoin du marié",
    "Testemunha do noivo"
  ),
  Brautvater: t(
    "Father of the bride",
    "Padre de la novia",
    "Père de la mariée",
    "Pai da noiva"
  ),
  "Vater des Bräutigams": t(
    "Father of the groom",
    "Padre del novio",
    "Père du marié",
    "Pai do noivo"
  ),
  "Nachbar des Bräutigams": t(
    "Groom's neighbour",
    "Vecino del novio",
    "Voisin du marié",
    "Vizinho do noivo"
  ),
  "Freundin der Mutter": t(
    "Friend of the mother",
    "Amiga de la madre",
    "Amie de la mère",
    "Amiga da mãe"
  ),
  "Kollege aus der Setzerei, mit ihm im Regiment": t(
    "Colleague from the composing room, in the same regiment",
    "Compañero de la sala de composición, en el mismo regimiento",
    "Collègue de l'atelier de composition, dans le même régiment",
    "Colega da oficina de composição, no mesmo regimento"
  ),
  "Kollege im Sachsenwerk": t(
    "Colleague at the Sachsenwerk",
    "Compañero en el Sachsenwerk",
    "Collègue au Sachsenwerk",
    "Colega no Sachsenwerk"
  ),
  "Müller, die Mühle gegenüber der Schmiede": t(
    "Miller, the mill across from the smithy",
    "Molinero, el molino frente a la herrería",
    "Meunier, le moulin en face de la forge",
    "Moleiro, o moinho em frente à ferraria"
  ),
  "Taufpatin, Schwester ihres Großvaters": t(
    "Godmother, her grandfather's sister",
    "Madrina, hermana de su abuelo",
    "Marraine, sœur de son grand-père",
    "Madrinha, irmã do avô dela"
  ),
  "Stellmacher, die Werkstatt neben der Schmiede": t(
    "Wheelwright, the workshop next to the smithy",
    "Carretero, el taller junto a la herrería",
    "Charron, l'atelier à côté de la forge",
    "Carpinteiro de carroças, a oficina ao lado da ferraria"
  ),
  "Freundin der Familie": t(
    "Friend of the family",
    "Amiga de la familia",
    "Amie de la famille",
    "Amiga da família"
  ),
  Lehrmeister: t(
    "Master craftsman",
    "Maestro",
    "Maître d'apprentissage",
    "Mestre"
  ),
  "Schulfreund, später Schulmeister im Ort": t(
    "School friend, later the village schoolmaster",
    "Amigo de la escuela, más tarde maestro del pueblo",
    "Ami d'école, plus tard maître d'école du village",
    "Amigo de escola, mais tarde mestre-escola da aldeia"
  ),
  Nachbarin: t("Neighbour", "Vecina", "Voisine", "Vizinha"),

  // Labels of events of their own kind.
  Flucht: t("Flight", "Huida", "Fuite", "Fuga"),
  Familienforschung: t(
    "Family history research",
    "Investigación familiar",
    "Recherche familiale",
    "Pesquisa familiar"
  ),

  // Occupations, titles, religion and service.
  "Huf- und Waffenschmied": t(
    "Farrier and armourer",
    "Herrador y armero",
    "Maréchal-ferrant et armurier",
    "Ferrador e armeiro"
  ),
  "Schmiede am Mühlgraben": t(
    "Smithy by the mill race",
    "Herrería junto al canal del molino",
    "Forge au bord du bief",
    "Ferraria junto ao canal do moinho"
  ),
  Schmiedemeister: t(
    "Master smith",
    "Maestro herrero",
    "Maître forgeron",
    "Mestre ferreiro"
  ),
  Gerichtsschöppe: t(
    "Lay assessor at the village court",
    "Escabino del tribunal local",
    "Échevin du tribunal local",
    "Escabino do tribunal local"
  ),
  Schulmeister: t(
    "Schoolmaster",
    "Maestro de escuela",
    "Maître d'école",
    "Mestre-escola"
  ),
  Müller: t("Miller", "Molinero", "Meunier", "Moleiro"),
  "Schmied und Kirchvater": t(
    "Smith and churchwarden",
    "Herrero y mayordomo de la iglesia",
    "Forgeron et marguillier",
    "Ferreiro e fabriqueiro da igreja"
  ),
  Gutsbesitzer: t(
    "Landowner",
    "Terrateniente",
    "Propriétaire terrien",
    "Proprietário rural"
  ),
  "Königlich Sächsische Armee, Leichte Infanterie": t(
    "Royal Saxon Army, light infantry",
    "Ejército Real de Sajonia, infantería ligera",
    "Armée royale saxonne, infanterie légère",
    "Exército Real da Saxônia, infantaria ligeira"
  ),
  Kaufmann: t("Merchant", "Comerciante", "Négociant", "Comerciante"),
  "evangelisch-lutherisch": t(
    "Lutheran",
    "Luterana",
    "Luthérienne",
    "Luterana"
  ),
  Buchdrucker: t("Printer", "Impresor", "Imprimeur", "Tipógrafo"),
  "Lehre bei B. G. Teubner": t(
    "Apprenticeship at B. G. Teubner",
    "Aprendizaje en B. G. Teubner",
    "Apprentissage chez B. G. Teubner",
    "Aprendizagem na B. G. Teubner"
  ),
  "Infanterie-Regiment 102": t(
    "Infantry Regiment 102",
    "Regimiento de Infantería 102",
    "Régiment d'infanterie 102",
    "Regimento de Infantaria 102"
  ),
  Schriftsetzer: t(
    "Typesetter",
    "Cajista",
    "Typographe",
    "Compositor tipográfico"
  ),
  Lokomotivführer: t(
    "Engine driver",
    "Maquinista",
    "Conducteur de locomotive",
    "Maquinista"
  ),
  Ingenieur: t("Engineer", "Ingeniero", "Ingénieur", "Engenheiro"),
  Archivarin: t("Archivist", "Archivera", "Archiviste", "Arquivista"),
  "Zugschaffner bei der Reichsbahn": t(
    "Train guard with the Reichsbahn",
    "Revisor de tren en la Reichsbahn",
    "Contrôleur de train à la Reichsbahn",
    "Condutor de trem na Reichsbahn"
  ),
  "Werkzeugmacher, später Meister": t(
    "Toolmaker, later master",
    "Matricero, más tarde maestro",
    "Outilleur, plus tard maître",
    "Ferramenteiro, mais tarde mestre"
  ),
  "Niedersedlitz, nahe dem Sachsenwerk": t(
    "Niedersedlitz, near the Sachsenwerk",
    "Niedersedlitz, cerca del Sachsenwerk",
    "Niedersedlitz, près du Sachsenwerk",
    "Niedersedlitz, perto do Sachsenwerk"
  ),
  Schneiderin: t("Seamstress", "Costurera", "Couturière", "Costureira"),
  Tischlermeister: t(
    "Master joiner",
    "Maestro carpintero",
    "Maître menuisier",
    "Mestre marceneiro"
  ),
  Volksschullehrer: t(
    "Primary school teacher",
    "Maestro de escuela primaria",
    "Instituteur",
    "Professor primário"
  ),
  Elektromeister: t(
    "Master electrician",
    "Maestro electricista",
    "Maître électricien",
    "Mestre eletricista"
  ),
  Koch: t("Cook", "Cocinero", "Cuisinier", "Cozinheiro"),
  Toningenieur: t(
    "Sound engineer",
    "Ingeniero de sonido",
    "Ingénieur du son",
    "Engenheiro de som"
  ),
  Ärztin: t("Doctor", "Médica", "Médecin", "Médica"),
  Bauingenieur: t(
    "Civil engineer",
    "Ingeniero civil",
    "Ingénieur civil",
    "Engenheiro civil"
  ),
  "Archivarin im Stadtarchiv Dresden": t(
    "Archivist at the Dresden city archive",
    "Archivera en el archivo municipal de Dresde",
    "Archiviste aux archives municipales de Dresde",
    "Arquivista no arquivo municipal de Dresden"
  ),
  "Ingenieur im Sachsenwerk Niedersedlitz": t(
    "Engineer at the Sachsenwerk in Niedersedlitz",
    "Ingeniero en el Sachsenwerk de Niedersedlitz",
    "Ingénieur au Sachsenwerk de Niedersedlitz",
    "Engenheiro no Sachsenwerk de Niedersedlitz"
  ),
  "Werkstatt in der Johannstadt": t(
    "Workshop in the Johannstadt",
    "Taller en la Johannstadt",
    "Atelier dans la Johannstadt",
    "Oficina na Johannstadt"
  ),
  Stellmacher: t(
    "Wheelwright",
    "Carretero",
    "Charron",
    "Carpinteiro de carroças"
  ),

  // Descriptions of events.
  "Mit dem Segelschiff »Elbe« ab Hamburg": t(
    "On the sailing ship “Elbe” from Hamburg",
    "En el velero «Elbe» desde Hamburgo",
    "Sur le voilier « Elbe » au départ de Hambourg",
    "No veleiro “Elbe”, saindo de Hamburgo"
  ),
  "Gefallen vor Verdun. Sein Freund Alfred Kunze schrieb der Familie, er sei beim Sturm auf das Dorf Vaux getroffen worden.":
    t(
      "Killed at Verdun. His friend Alfred Kunze wrote to the family that he was hit in the assault on the village of Vaux.",
      "Caído en Verdún. Su amigo Alfred Kunze escribió a la familia que lo alcanzaron en el asalto al pueblo de Vaux.",
      "Tombé devant Verdun. Son ami Alfred Kunze écrivit à la famille qu'il avait été touché lors de l'assaut du village de Vaux.",
      "Morto em Verdun. O amigo Alfred Kunze escreveu à família que ele foi atingido no ataque à aldeia de Vaux."
    ),
  "Annahme an Kindes statt durch Carl August und Clara Lindner": t(
    "Adopted by Carl August and Clara Lindner",
    "Adoptado por Carl August y Clara Lindner",
    "Adopté par Carl August et Clara Lindner",
    "Adotado por Carl August e Clara Lindner"
  ),
  "Auf der Flucht aus Breslau, in einer Notunterkunft.": t(
    "On the flight from Breslau, in an emergency shelter.",
    "Durante la huida de Breslau, en un refugio provisional.",
    "Pendant la fuite de Breslau, dans un abri de fortune.",
    "Na fuga de Breslau, num abrigo provisório."
  ),
  "Mit seiner Frau, dem Sohn Dieter und der Schwiegermutter über Görlitz nach Dresden.":
    t(
      "With his wife, his son Dieter and his mother-in-law, by way of Görlitz to Dresden.",
      "Con su mujer, su hijo Dieter y su suegra, por Görlitz hasta Dresde.",
      "Avec sa femme, son fils Dieter et sa belle-mère, par Görlitz jusqu'à Dresde.",
      "Com a esposa, o filho Dieter e a sogra, passando por Görlitz até Dresden."
    ),
  "Erbt die Familienbibel und beginnt, die Geschichte der Familie aufzuschreiben.":
    t(
      "Inherits the family bible and starts writing down the family's history.",
      "Hereda la biblia familiar y empieza a escribir la historia de la familia.",
      "Hérite de la bible familiale et commence à écrire l'histoire de la famille.",
      "Herda a bíblia da família e começa a escrever a história da família."
    ),
  "Eröffnet mit zwei Pressen eine eigene Druckerei.": t(
    "Opens his own printing shop with two presses.",
    "Abre su propia imprenta con dos prensas.",
    "Ouvre sa propre imprimerie avec deux presses.",
    "Abre a própria gráfica com duas prensas."
  ),

  // Causes of death.
  Blattern: t("Smallpox", "Viruela", "Variole", "Varíola"),
  Kindbettfieber: t(
    "Childbed fever",
    "Fiebre puerperal",
    "Fièvre puerpérale",
    "Febre puerperal"
  ),
  "Luftangriff auf Dresden": t(
    "Air raid on Dresden",
    "Bombardeo de Dresde",
    "Bombardement de Dresde",
    "Bombardeio de Dresden"
  ),
  Entkräftung: t("Exhaustion", "Agotamiento", "Épuisement", "Esgotamento"),
  "Luftangriff auf Leipzig": t(
    "Air raid on Leipzig",
    "Bombardeo de Leipzig",
    "Bombardement de Leipzig",
    "Bombardeio de Leipzig"
  ),

  // Notes of the researcher, the repository and the sources.
  "Einsicht nach Voranmeldung, Di und Do.": t(
    "Viewing by appointment, Tuesdays and Thursdays.",
    "Consulta con cita previa, martes y jueves.",
    "Consultation sur rendez-vous, mardi et jeudi.",
    "Consulta com agendamento, terças e quintas."
  ),
  "Im Besitz von Sabine Wolf. Einträge ab 1785 von verschiedenen Händen.": t(
    "Kept by Sabine Wolf. Entries from 1785 on, in several hands.",
    "En posesión de Sabine Wolf. Anotaciones desde 1785, de distintas manos.",
    "Conservée par Sabine Wolf. Inscriptions à partir de 1785, de plusieurs mains.",
    "Em posse de Sabine Wolf. Anotações a partir de 1785, de várias mãos."
  ),
  "Lag mit dem Umschlag der Feldpost in der Familienbibel.": t(
    "Kept in the family bible together with the envelope.",
    "Estaba en la biblia familiar junto con el sobre.",
    "Rangée dans la bible familiale avec son enveloppe.",
    "Estava na bíblia da família junto com o envelope."
  ),
  "Geburtsjahr aus der Altersangabe im Bestattungseintrag errechnet (66 Jahre, 1768). Herkunft unklar – der Name Lindner kommt im Taufbuch vor 1720 nicht vor.":
    t(
      "Year of birth worked out from the age in the burial entry (66 years, 1768). Origin unclear: the name Lindner does not appear in the baptism register before 1720.",
      "Año de nacimiento calculado a partir de la edad en el asiento de entierro (66 años, 1768). Origen incierto: el apellido Lindner no aparece en el libro de bautismos antes de 1720.",
      "Année de naissance déduite de l'âge indiqué dans l'acte de sépulture (66 ans, 1768). Origine incertaine : le nom Lindner n'apparaît pas dans le registre des baptêmes avant 1720.",
      "Ano de nascimento calculado pela idade no registro de sepultamento (66 anos, 1768). Origem incerta: o sobrenome Lindner não aparece no livro de batismos antes de 1720."
    ),
  "Leibliche Mutter laut Adoptionsakte Wilhelmine Krause, Dienstmagd. Vater nicht genannt.":
    t(
      "Birth mother according to the adoption file: Wilhelmine Krause, maidservant. Father not named.",
      "Madre biológica según el expediente de adopción: Wilhelmine Krause, criada. Padre no consta.",
      "Mère biologique selon le dossier d'adoption : Wilhelmine Krause, servante. Père non nommé.",
      "Mãe biológica segundo o processo de adoção: Wilhelmine Krause, criada. Pai não mencionado."
    ),
  "Ehe zwischen Cousin und Cousine: Beide sind Enkel von Johann Christoph Lindner. Dadurch Ahnenschwund ab der 4. Generation.":
    t(
      "Marriage between first cousins: both are grandchildren of Johann Christoph Lindner. This causes pedigree collapse from the 4th generation.",
      "Matrimonio entre primos hermanos: ambos son nietos de Johann Christoph Lindner. De ahí el implexo a partir de la 4.ª generación.",
      "Mariage entre cousins germains : tous deux sont petits-enfants de Johann Christoph Lindner. D'où l'implexe à partir de la 4e génération.",
      "Casamento entre primos de primeiro grau: ambos são netos de Johann Christoph Lindner. Daí a perda de ancestrais a partir da 4.ª geração."
    ),
  "Die Papiere aus Breslau gingen auf der Flucht verloren. Daten nach Gerdas Vertriebenenausweis und ihren Erzählungen; die Geburtsurkunde von Kurt kam 2009 als Abschrift aus dem Staatsarchiv Wrocław.":
    t(
      "The papers from Breslau were lost during the flight. Dates from Gerda's expellee pass and her stories; Kurt's birth certificate came in 2009 as a copy from the State Archives in Wrocław.",
      "Los papeles de Breslau se perdieron durante la huida. Fechas según el carné de expulsada de Gerda y sus relatos; la partida de nacimiento de Kurt llegó en 2009 como copia del Archivo Estatal de Wrocław.",
      "Les papiers de Breslau ont été perdus pendant la fuite. Dates d'après la carte d'expulsée de Gerda et ses récits ; l'acte de naissance de Kurt est arrivé en 2009 en copie des Archives d'État de Wrocław.",
      "Os papéis de Breslau se perderam na fuga. Datas segundo a carteira de expulsa de Gerda e os relatos dela; a certidão de nascimento de Kurt chegou em 2009 como cópia do Arquivo Estadual de Wrocław."
    ),
  "Geschieden 1972. Sabine wuchs bei ihrer Mutter auf; Jürgen Peschel, den Renate 1975 heiratete, nennt sie bis heute ihren Vater.":
    t(
      "Divorced in 1972. Sabine grew up with her mother; to this day she calls Jürgen Peschel, whom Renate married in 1975, her father.",
      "Divorciados en 1972. Sabine creció con su madre; a Jürgen Peschel, con quien Renate se casó en 1975, lo llama todavía hoy su padre.",
      "Divorcés en 1972. Sabine a grandi chez sa mère ; aujourd'hui encore, elle appelle Jürgen Peschel, que Renate a épousé en 1975, son père.",
      "Divorciados em 1972. Sabine cresceu com a mãe; até hoje chama de pai Jürgen Peschel, com quem Renate se casou em 1975."
    ),
  "Lebenspartnerschaft, eingetragen beim Standesamt Dresden, nachdem es das Gesetz seit 2001 erlaubte. Klaus und Michael lebten schon seit 1975 zusammen.":
    t(
      "Civil partnership, registered at the Dresden registry office once the law allowed it from 2001. Klaus and Michael had lived together since 1975.",
      "Unión civil, inscrita en el registro civil de Dresde cuando la ley lo permitió a partir de 2001. Klaus y Michael vivían juntos desde 1975.",
      "Partenariat enregistré à l'état civil de Dresde, une fois que la loi l'a permis à partir de 2001. Klaus et Michael vivaient ensemble depuis 1975.",
      "União civil, registrada no cartório de Dresden quando a lei passou a permitir, a partir de 2001. Klaus e Michael viviam juntos desde 1975."
    ),
  "Offen: Woher kam Martha Seidel? Laut Gerda aus einem Dorf bei Oels, Kirchenbücher dort noch nicht gesucht.":
    t(
      "Open question: where did Martha Seidel come from? According to Gerda, from a village near Oels; the church books there have not been searched yet.",
      "Pendiente: ¿de dónde venía Martha Seidel? Según Gerda, de un pueblo cerca de Oels; allí aún no se han buscado los libros parroquiales.",
      "À éclaircir : d'où venait Martha Seidel ? D'après Gerda, d'un village près d'Oels ; les registres paroissiaux n'y ont pas encore été consultés.",
      "Em aberto: de onde vinha Martha Seidel? Segundo Gerda, de uma aldeia perto de Oels; os livros paroquiais de lá ainda não foram pesquisados."
    ),

  // Descriptions of the generated pictures.
  "Ansicht der Kirche, Illustration, Beispielbild": t(
    "View of the church, illustration, sample picture",
    "Vista de la iglesia, ilustración, imagen de ejemplo",
    "Vue de l'église, illustration, image d'exemple",
    "Vista da igreja, ilustração, imagem de exemplo"
  ),
  "Ortsansicht, Illustration, Beispielbild": t(
    "View of the village, illustration, sample picture",
    "Vista del pueblo, ilustración, imagen de ejemplo",
    "Vue du village, illustration, image d'exemple",
    "Vista da aldeia, ilustração, imagem de exemplo"
  ),
  "Stadtansicht, Illustration, Beispielbild": t(
    "View of the town, illustration, sample picture",
    "Vista de la ciudad, ilustración, imagen de ejemplo",
    "Vue de la ville, illustration, image d'exemple",
    "Vista da cidade, ilustração, imagem de exemplo"
  ),
  "Scherenschnitt, Beispielbild": t(
    "Silhouette, sample picture",
    "Silueta recortada, imagen de ejemplo",
    "Silhouette découpée, image d'exemple",
    "Silhueta recortada, imagem de exemplo"
  ),
  "Illustration in Sepia, Beispielbild": t(
    "Illustration in sepia, sample picture",
    "Ilustración en sepia, imagen de ejemplo",
    "Illustration sépia, image d'exemple",
    "Ilustração em sépia, imagem de exemplo"
  ),
  "Illustration in Grautönen, Beispielbild": t(
    "Illustration in greys, sample picture",
    "Ilustración en grises, imagen de ejemplo",
    "Illustration en niveaux de gris, image d'exemple",
    "Ilustração em tons de cinza, imagem de exemplo"
  ),
  "Illustration, Beispielbild": t(
    "Illustration, sample picture",
    "Ilustración, imagen de ejemplo",
    "Illustration, image d'exemple",
    "Ilustração, imagem de exemplo"
  ),
  "Hochzeitsbild, Illustration, Beispielbild": t(
    "Wedding picture, illustration, sample picture",
    "Foto de boda, ilustración, imagen de ejemplo",
    "Photo de mariage, illustration, image d'exemple",
    "Foto de casamento, ilustração, imagem de exemplo"
  ),
  "Grabstein, Illustration, Beispielbild": t(
    "Gravestone, illustration, sample picture",
    "Lápida, ilustración, imagen de ejemplo",
    "Pierre tombale, illustration, image d'exemple",
    "Lápide, ilustração, imagem de exemplo"
  ),
  "Porträt, Beispielbild": t(
    "Portrait, sample picture",
    "Retrato, imagen de ejemplo",
    "Portrait, image d'exemple",
    "Retrato, imagem de exemplo"
  ),
};

type Rule = [RegExp, Texts];

/** Texts built from parts; `$1`, `$2` … stand for the captured parts. */
const PATTERNS: Rule[] = [
  [
    /^Hochzeit (?<g1>.+) und (?<g2>.+), (?<g3>\d{4})$/u,
    t(
      "Wedding of $<g1> and $<g2>, $<g3>",
      "Boda de $<g1> y $<g2>, $<g3>",
      "Mariage de $<g1> et $<g2>, $<g3>",
      "Casamento de $<g1> e $<g2>, $<g3>"
    ),
  ],
  [
    /^Familie (?<g1>\S+), (?<g2>\d{4})$/u,
    t(
      "The $<g1> family, $<g2>",
      "Familia $<g1>, $<g2>",
      "Famille $<g1>, $<g2>",
      "Família $<g1>, $<g2>"
    ),
  ],
  [
    /^Grabstein (?<g1>.+)$/u,
    t(
      "Gravestone of $<g1>",
      "Lápida de $<g1>",
      "Pierre tombale de $<g1>",
      "Lápide de $<g1>"
    ),
  ],
  [
    /^Brief von (?<g1>.+) an die Familie, (?<g2>\d{4})$/u,
    t(
      "Letter from $<g1> to the family, $<g2>",
      "Carta de $<g1> a la familia, $<g2>",
      "Lettre de $<g1> à la famille, $<g2>",
      "Carta de $<g1> para a família, $<g2>"
    ),
  ],
  [
    /^(?<g1>.+), um (?<g2>\d{4})$/u,
    t(
      "$<g1>, c. $<g2>",
      "$<g1>, hacia $<g2>",
      "$<g1>, vers $<g2>",
      "$<g1>, por volta de $<g2>"
    ),
  ],
  [
    /^Familienbild mit (?<g1>\d+) Personen, Illustration, Beispielbild$/u,
    t(
      "Family picture with $<g1> people, illustration, sample picture",
      "Foto de familia con $<g1> personas, ilustración, imagen de ejemplo",
      "Photo de famille avec $<g1> personnes, illustration, image d'exemple",
      "Foto de família com $<g1> pessoas, ilustração, imagem de exemplo"
    ),
  ],
  [
    /^Porträt, Beispielbild\. (?<g1>.+)$/su,
    t(
      "Portrait, sample picture. $<g1>",
      "Retrato, imagen de ejemplo. $<g1>",
      "Portrait, image d'exemple. $<g1>",
      "Retrato, imagem de exemplo. $<g1>"
    ),
  ],
  [
    /^Karteikarte der Verkartung: (?<g1>.+)$/u,
    t(
      "Index card of the register: $<g1>",
      "Ficha del fichero del registro: $<g1>",
      "Fiche du fichier du registre : $<g1>",
      "Ficha do fichário do registro: $<g1>"
    ),
  ],
  [
    /^Maschinenschriftliche Abschrift: (?<g1>.+)$/u,
    t(
      "Typed transcript: $<g1>",
      "Transcripción mecanografiada: $<g1>",
      "Transcription dactylographiée : $<g1>",
      "Transcrição datilografada: $<g1>"
    ),
  ],
];

/** The demo text in the given language; German and unknown texts stay. */
export const demoText = (locale: Locale, german: string): string => {
  if (locale === "de") {
    return german;
  }
  const exact = EXACT[german];
  if (exact) {
    return exact[locale];
  }
  for (const [pattern, texts] of PATTERNS) {
    if (pattern.test(german)) {
      return german.replace(pattern, texts[locale]);
    }
  }
  return german;
};

/** The German texts this module translates, for its test. */
export const translatedDemoTexts = (): string[] => Object.keys(EXACT);

const localize = (
  rows: Record<string, unknown>[],
  locale: Locale,
  keys: readonly string[]
): void => {
  for (const row of rows) {
    for (const key of keys) {
      const value = row[key];
      if (typeof value === "string") {
        row[key] = demoText(locale, value);
      }
    }
  }
};

/** Translates the free texts of a built demo before it is written. */
export const localizeDemo = (builder: DemoBuilder, locale: Locale): void => {
  if (locale === "de") {
    return;
  }
  localize(builder.events, locale, [
    "value",
    "description",
    "cause",
    "customLabel",
  ]);
  localize(builder.participants, locale, ["roleDetail"]);
  localize(builder.associations, locale, ["roleDetail"]);
  localize(builder.repositories, locale, ["note"]);
  localize(builder.sources, locale, ["note"]);
  localize(builder.notes, locale, ["body"]);
  localize(builder.media, locale, ["title", "description"]);
};
