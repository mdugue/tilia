/**
 * GEDCOM 7.0: SCHMA, structured names with TRAN, EXID, SNOTE, event-level
 * ASSO + ROLE with `@VOID@`, `NO`, DATE.PHRASE, JULIAN and FRENCH_R
 * dates, AGE.PHRASE, CROP and a multi-FILE media object.
 */
export const GEDCOM_SEVEN_GED = `0 HEAD
1 GEDC
2 VERS 7.0
1 SCHMA
2 TAG _GOV https://genealogy.net/GEDCOM/ext/_GOV
2 TAG _RUFNAME https://genealogy.net/GEDCOM/ext/_RUFNAME
2 TAG _WAPPEN https://example.org/gedcom/ext/_WAPPEN
1 SOUR STAMMBAUM
2 VERS 3.1
2 NAME Stammbaum-App
1 DATE 1 FEB 2025
2 TIME 08:30:00
1 LANG de
1 PLAC
2 FORM Ort, Kreis, Land, Staat
0 @I1@ INDI
1 NAME Dr. Friedrich Wilhelm /von Brandt/ d. Ä.
2 NPFX Dr.
2 GIVN Friedrich Wilhelm
2 SPFX von
2 SURN Brandt
2 NSFX d. Ä.
2 _RUFNAME Wilhelm
2 TRAN Frederick William /of Brandt/
3 LANG en
1 NAME Frédéric /Brandt/
2 GIVN Frédéric
2 SURN Brandt
2 TYPE IMMIGRANT
1 NAME Bruder Anselm
2 GIVN Bruder Anselm
2 TYPE OTHER
3 PHRASE Ordensname
1 SEX M
1 UID 5a1b3c5d-7e9f-4a1b-8c3d-5e7f9a1b3c5d
1 EXID 9XYZ-123
2 TYPE https://www.familysearch.org/ark:/61903/4:1
1 _WAPPEN Drei Lindenblätter auf silbernem Grund
1 BIRT
2 DATE JULIAN 4 MAR 1700
3 PHRASE 4. März 1699/1700 alten Stils
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
3 MAP
4 LATI N51.05
4 LONG E12.8
3 _GOV LINTHAJO61KB
3 LANG de
2 SOUR @S1@
3 PAGE Taufbuch 1700, Bl. 12
3 DATA
4 DATE 6 MAR 1700
4 TEXT Friedrich Wilhelm, des Herrn Georg von Brandt Söhnlein
3 QUAY 3
1 BAPM
2 DATE 6 MAR 1700
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
2 ASSO @I4@
3 ROLE GODP
2 ASSO @VOID@
3 PHRASE Hans Müller, Schmied
3 ROLE WITN
2 ASSO @I5@
3 ROLE CLERGY
2 ASSO @VOID@
3 PHRASE die alte Müllerin
3 ROLE OTHER
4 PHRASE Midwife
2 ASSO @I2@
3 ROLE FRIEND
4 PHRASE Nachbarin der Familie
2 SOUR @S1@
3 PAGE Taufbuch 1700, Bl. 12
3 DATA
4 DATE 6 MAR 1700
4 TEXT Friedrich Wilhelm, des Herrn Georg von Brandt Söhnlein
3 QUAY 3
1 NO NATU
2 DATE FROM 1730 TO 1760
2 NOTE Im Bürgerbuch nicht verzeichnet.
1 OCCU Pfarrer
2 DATE FROM 1730 TO 1760
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
1 TITL Magister
1 DEAT
2 DATE FRENCH_R 3 VEND 3
3 PHRASE am dritten Tage des Weinmonats
2 PLAC Straßburg, Elsass, Frankreich
2 AGE 94y
3 PHRASE im 95. Lebensjahr
1 FAMS @F1@
1 FAMS @F2@
1 ASSO @I5@
2 ROLE FRIEND
1 OBJE @O1@
2 CROP
3 TOP 50
3 LEFT 40
3 HEIGHT 250
3 WIDTH 200
2 TITL Porträt um 1750
1 SNOTE @N1@
1 NOTE Persönliche Notiz mit @ Zeichen.
2 LANG de
0 @I2@ INDI
1 NAME Sophie /Winkler/
2 GIVN Sophie
2 SURN Winkler
1 SEX F
1 BIRT
2 DATE ABT 1705
1 DEAT
2 DATE BEF 1740
1 FAMS @F1@
0 @I3@ INDI
1 NAME Georg /von Brandt/
2 GIVN Georg
2 SPFX von
2 SURN Brandt
1 SEX M
1 BIRT
2 DATE CAL 1726
1 FAMC @F1@
2 PEDI BIRTH
1 SNOTE @N1@
0 @I4@ INDI
1 NAME Johann /Winkler/
2 GIVN Johann
2 SURN Winkler
1 SEX M
0 @I5@ INDI
1 NAME Christian /Lehmann/
2 GIVN Christian
2 SURN Lehmann
1 SEX X
1 OCCU Diakon
0 @I6@ INDI
1 NAME Luise /Brandt/
2 GIVN Luise
2 SURN Brandt
1 SEX F
1 BIRT
2 DATE 1742
1 ADOP
2 DATE 1748
2 FAMC @F2@
3 ADOP HUSB
1 FAMC @F2@
2 PEDI ADOPTED
1 FAMC @F3@
2 PEDI BIRTH
0 @F1@ FAM
1 HUSB @I1@
2 PHRASE der Bräutigam
1 WIFE @I2@
1 CHIL @I3@
1 MARR
2 DATE 12 MAY 1725
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
2 ASSO @I5@
3 ROLE OFFICIATOR
2 ASSO @I4@
3 ROLE WITN
4 PHRASE Brautführer
1 NO DIV
0 @F2@ FAM
1 HUSB @I1@
1 WIFE @VOID@
2 PHRASE Name der zweiten Frau unbekannt
1 CHIL @I6@
0 @F3@ FAM
1 WIFE @I2@
1 CHIL @I6@
0 @S1@ SOUR
1 TITL Kirchenbuch Lindenthal 1690–1720
1 AUTH Ev.-luth. Pfarramt Lindenthal
1 REPO @R1@
2 CALN KB Lindenthal 3
1 SNOTE @N1@
0 @R1@ REPO
1 NAME Sächsisches Staatsarchiv Leipzig
1 ADDR Schongauerstraße 1
2 CONT 04328 Leipzig
2 CITY Leipzig
2 POST 04328
1 EMAIL poststelle-l@sta.smwk.sachsen.de
1 WWW https://www.staatsarchiv.sachsen.de
0 @O1@ OBJE
1 FILE media/portraet.jpg
2 FORM image/jpeg
3 MEDI PHOTO
2 TITL Porträt Friedrich Wilhelm von Brandt
1 FILE media/portraet%20rueckseite.png
2 FORM image/png
1 NOTE Öl auf Leinwand, Privatbesitz.
0 @N1@ SNOTE Die Familie von Brandt stammt aus dem Amt Rochlitz.
1 CONT Wappen: drei Lindenblätter.
1 MIME text/plain
1 LANG de
0 TRLR
`;
