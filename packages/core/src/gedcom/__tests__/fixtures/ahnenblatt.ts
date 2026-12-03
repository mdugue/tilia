/**
 * GEDCOM 5.5.1 in the dialect of Ahnenblatt 4, which follows the GEDCOM-L
 * addendum: `_RUFNAME`, `_GODP`, `_UID`, and above all `_LOC` place records
 * (names with a validity and a language, type, postal code, GOV id,
 * coordinates, links to the places a place belongs to) that the PLAC lines
 * point at. Covers a town that changed its name and its state, a parish
 * link next to the political one, and an estate no event happened at.
 */
export const AHNENBLATT_GED = `0 HEAD
1 SOUR AHN
2 VERS 4.21
2 NAME Ahnenblatt
2 CORP Dirk Böttcher
1 DATE 4 FEB 2025
2 TIME 18:02:11
1 SUBM @SUBM@
1 FILE Hoffmann.ged
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 LANG German
0 @SUBM@ SUBM
1 NAME Erika Beispiel
0 @I1@ INDI
1 NAME Friedrich Wilhelm /Hoffmann/
2 GIVN Friedrich Wilhelm
2 SURN Hoffmann
2 _RUFNAME Wilhelm
1 SEX M
1 _UID 0A1B2C3D4E5F60718293A4B5C6D7E8F9A1B2
1 BIRT
2 DATE 3 APR 1851
2 PLAC Kulm
3 _LOC @L1@
1 CHR
2 DATE 10 APR 1851
2 PLAC Kulm
3 _LOC @L1@
2 _GODP Heinrich Hoffmann
2 _GODP Luise Schmidt
1 RELI ev.
1 OCCU Lehrer
2 PLAC Gut Althausen
3 _LOC @L4@
1 DEAT
2 DATE 12 DEC 1920
2 PLAC Kulm
3 _LOC @L1@
1 FAMS @F1@
1 CHAN
2 DATE 1 FEB 2025
3 TIME 17:40:12
0 @I2@ INDI
1 NAME Auguste /Krüger/
2 GIVN Auguste
2 SURN Krüger
1 SEX F
1 BIRT
2 DATE ABT 1855
2 PLAC Thorn, Westpreußen
1 FAMS @F1@
1 CHAN
2 DATE 28 JAN 2025
3 TIME 09:12:00
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 MARR
2 DATE 14 OCT 1878
2 PLAC Kulm
3 _LOC @L1@
1 CHAN
2 DATE 1 FEB 2025
3 TIME 17:41:03
0 @S1@ SOUR
1 TITL Westpreußisches Ortsverzeichnis
1 AUTH Hans Maercker
0 @L1@ _LOC
1 NAME Chełmno
2 DATE FROM 1920
2 LANG pl
1 NAME Kulm
2 DATE TO 1920
2 LANG de
1 NAME Culm
2 ABBR Cu.
1 TYPE Stadt
2 _GOVTYPE 150
1 _POST 86-200
2 DATE FROM 1973
1 _GOV CULULMJO93FI
1 MAP
2 LATI N53.3492
2 LONG E18.4258
1 _LOC @L2@
2 TYPE POLI
2 DATE FROM 1818 TO 1920
1 _LOC @L3@
2 TYPE RELI
1 NOTE Bis 1920 Kreisstadt in Westpreußen.
1 SOUR @S1@
2 PAGE S. 112
1 CHAN
2 DATE 30 JAN 2025
3 TIME 11:05:44
0 @L2@ _LOC
1 NAME Kreis Kulm
1 TYPE Kreis
1 _LOC @L5@
2 TYPE POLI
0 @L3@ _LOC
1 NAME Kirchspiel Kulm
1 TYPE Kirchspiel
0 @L4@ _LOC
1 NAME Gut Althausen
1 TYPE Gebäude
1 MAP
2 LATI N53.3111
2 LONG E18.4003
1 _LOC @L2@
2 TYPE POLI
0 @L5@ _LOC
1 NAME Westpreußen
1 TYPE Provinz
0 @L6@ _LOC
1 NAME Vorwerk Neudorf
1 _LOC @L2@
2 TYPE POLI
1 NOTE Noch keiner Person zugeordnet.
0 TRLR
`;
