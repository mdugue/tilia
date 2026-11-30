/**
 * GEDCOM 5.5.1 in the dialect of Family Historian 7: one NAME string per
 * name, `_USED`, shared facts (`_SHAR` / `_SHAN` + ROLE), custom attributes
 * (`_ATTR`), `_UID`, `_PLAC` place records, `_FLGS`, note records and media
 * links with `_AREA`. Covers two marriages, an adopted child with known
 * birth parents, godparents and uncertain dates.
 */
export const FAMILY_HISTORIAN_GED = `0 HEAD
1 SOUR FAMILY_HISTORIAN
2 VERS 7.0.20
2 NAME Family Historian
2 CORP Calico Pie Limited
1 FILE Lindner.ged
1 DATE 12 MAR 2024
2 TIME 10:15:00
1 SUBM @SUBM1@
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 LANG German
1 PLAC
2 FORM Ort, Kreis, Land, Staat
1 _ROOT @I4@
0 @SUBM1@ SUBM
1 NAME Manfred Beispiel
1 ADDR Lindenstraße 1
2 CITY Leipzig
0 @I1@ INDI
1 NAME Johann Georg Friedrich /Lindner/
2 _USED Georg
2 SOUR @S1@
3 PAGE Taufbuch 1802, S. 14, Nr. 7
3 QUAY 3
1 NAME Hans /Lindtner/
2 TYPE aka
2 NOTE Schreibweise im Steuerregister 1840
1 SEX M
1 _UID 3F2504E0-4F89-11D3-9A0C-0305E82C3301
1 _FLGS
2 __NOTABLE Notable
1 BIRT
2 DATE 14 MAR 1802
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
3 MAP
4 LATI N51.05
4 LONG E12.8
3 _GOV LINTHAJO61KB
2 SOUR @S1@
3 PAGE Taufbuch 1802, S. 14, Nr. 7
3 QUAY 3
1 CHR
2 DATE 16 MAR 1802
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
2 _SHAR @I5@
3 ROLE Godparent
2 _SHAN Maria Elisabeth Vogel
3 ROLE Godparent
2 _SHAR @I6@
3 ROLE Officiant
3 NOTE Pfarrer zu Lindenthal
2 SOUR @S1@
3 PAGE Taufbuch 1802, S. 14, Nr. 7
3 QUAY 3
1 OCCU Müllermeister
2 DATE FROM 1825 TO 1860
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
1 _ATTR blau
2 TYPE Augenfarbe
1 RESI
2 DATE ABT 1830
2 ADDR Mühlgasse 3
3 CITY Lindenthal
3 POST 09306
1 EVEN
2 TYPE Militärdienst
2 DATE BET 1821 AND 1823
2 PLAC Dresden, Sachsen, Deutschland
2 AGNC Königlich Sächsische Armee
1 DEAT
2 DATE BET 1 JAN 1871 AND 31 MAR 1871
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
2 CAUS Altersschwäche
2 AGE 68y
2 NOTE @N2@
1 BURI
2 DATE (Ostern 1871)
2 PLAC Friedhof, Lindenthal, Amt Rochlitz, Sachsen, Deutschland
1 FAMS @F1@
1 FAMS @F2@
1 OBJE @O1@
2 _AREA {120,80,420,560}
1 NOTE @N1@
1 NOTE Laut Familienüberlieferung war er Linkshänder.
0 @I2@ INDI
1 NAME Anna Maria /Schäfer/
1 SEX F
1 _UID 6BA7B810-9DAD-11D1-80B4-00C04FD430C8
1 BIRT
2 DATE EST 1805
1 DEAT
2 DATE BEF 1835
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
1 FAMS @F1@
0 @I3@ INDI
1 NAME Christiane Wilhelmine /Brandt/
1 SEX F
1 BIRT
2 DATE @#DJULIAN@ 4 MAR 1699/00
2 NOTE Datum absichtlich im alten Stil erfasst (Testfall).
1 CHR
2 DATE INT 1700 (laut Grabstein)
1 DEAT
2 DATE AFT 1871
1 FAMS @F2@
0 @I4@ INDI
1 NAME Karl* August /Lindner/
1 SEX M
1 BIRT
2 DATE CAL 1828
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
1 FAMC @F1@
2 PEDI birth
1 NOTE @N1@
0 @I5@ INDI
1 NAME Heinrich /Vogel/
1 SEX M
1 OCCU Schmied
0 @I6@ INDI
1 NAME Ernst Gottlob /Richter/
1 SEX M
1 OCCU Pfarrer
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
0 @I7@ INDI
1 NAME Wilhelmine /Lindner/
1 NAME Wilhelmine /Kunze/
2 TYPE birth
1 SEX F
1 RESN privacy
1 BIRT
2 DATE 2 FEB 1841
2 PLAC Dresden, Sachsen, Deutschland
1 ADOP
2 DATE 1846
2 FAMC @F2@
3 ADOP BOTH
1 FAMC @F3@
2 PEDI birth
1 FAMC @F2@
2 PEDI adopted
2 NOTE Annahme an Kindes statt nach dem Tod der Eltern.
1 _TODO
2 DESC Adoptionsakte im Stadtarchiv Dresden suchen
2 _PRTY high
0 @I8@ INDI
1 NAME Gottlieb /Kunze/
1 SEX M
1 DEAT
2 DATE 1845
1 FAMS @F3@
0 @I9@ INDI
1 NAME Rosina /Kunze/
2 _MARNM Kunze
1 SEX F
1 DEAT Y
1 FAMS @F3@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I4@
1 MARR
2 DATE 3 MAY 1827
2 PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
2 _SHAR @I5@
3 ROLE Witness
2 _SHAN Christoph Schäfer
3 ROLE Trauzeuge
2 SOUR @S1@
3 PAGE Traubuch 1827, S. 3
3 DATA
4 DATE 3 MAY 1827
4 TEXT Johann Georg Friedrich Lindner, Müller allhier, und Jgfr. Anna Maria Schäferin
3 QUAY 3
3 NOTE Eintrag schwer lesbar
1 MARB
2 DATE APR 1827
0 @F2@ FAM
1 HUSB @I1@
1 WIFE @I3@
1 CHIL @I7@
1 _STAT Never Married
1 NOTE Zweite Verbindung nach dem Tod der ersten Frau.
0 @F3@ FAM
1 HUSB @I8@
1 WIFE @I9@
1 CHIL @I7@
1 MARR Y
0 @S1@ SOUR
1 TITL Kirchenbuch Lindenthal 1800–1875
1 ABBR KB Lindenthal
1 AUTH Ev.-luth. Pfarramt Lindenthal
1 PUBL Unveröffentlichtes Manuskript
1 _TYPE Kirchenbuch
1 REPO @R1@
2 CALN KB Lin 4
3 MEDI Manuscript
1 NOTE Auf Mikrofilm eingesehen.
1 NOTE @N2@
0 @R1@ REPO
1 NAME Sächsisches Staatsarchiv Leipzig
1 ADDR Schongauerstraße 1
2 CONT 04328 Leipzig
2 CITY Leipzig
2 POST 04328
1 PHON +49 341 2555500
1 EMAIL poststelle-l@sta.smwk.sachsen.de
1 WWW https://www.staatsarchiv.sachsen.de
0 @N1@ NOTE Die Familie Lindner betrieb die Obermühle in Lindenthal
1 CONC  über vier Generationen.
1 CONT Quelle: Mühlenchronik.
0 @N2@ NOTE Sterbeeintrag nennt als Todesursache „Altersschwäche“.
1 SOUR @S1@
2 PAGE Sterbebuch 1871, S. 2
0 @O1@ OBJE
1 FILE Media\\Familie Lindner 1865.jpg
2 FORM jpeg
3 TYPE photo
2 TITL Familie Lindner um 1865
1 NOTE Fotograf unbekannt
0 @P1@ _PLAC Lindenthal, Amt Rochlitz, Sachsen, Deutschland
1 MAP
2 LATI N51.05
2 LONG E12.8
1 NOTE Ort mit Obermühle und Kirche.
0 TRLR
`;
