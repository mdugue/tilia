/**
 * GEDCOM 5.5.1 in the dialect of webtrees 2: `_UID` on every record,
 * `_WT_USER` under CHAN, `_TODO` tasks, `_WT_OBJE_SORT`, media records with
 * a typed FORM, `RESN` on single facts, and `_LOC` place records with
 * `_GOV` as its gazetteer modules write them.
 */
export const WEBTREES_GED = `0 HEAD
1 SOUR webtrees
2 NAME webtrees
2 VERS 2.2.1
1 DEST DISKETTE
1 DATE 21 SEP 2025
2 TIME 08:44:19
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 FILE tree1.ged
1 LANG English
1 SUBM @X1@
0 @X1@ SUBM
1 NAME Sam Example
0 @X2@ INDI
1 NAME Margaret Anne /O'Brien/
2 GIVN Margaret Anne
2 SURN O'Brien
2 NICK Peggy
1 NAME Margaret Anne /Walsh/
2 TYPE married
2 GIVN Margaret Anne
2 SURN Walsh
1 SEX F
1 BIRT
2 DATE 17 MAR 1898
2 PLAC Ennis, Clare, Ireland
3 MAP
4 LATI N52.8436
4 LONG W8.9864
3 _LOC @X7@
1 RESI
2 DATE FROM 1921 TO 1940
2 PLAC Boston, Suffolk, Massachusetts, USA
2 RESN privacy
1 DEAT
2 DATE 4 JAN 1975
2 PLAC Boston, Suffolk, Massachusetts, USA
2 CAUS Pneumonia
1 FAMS @X4@
1 _TODO Find the passenger list
2 DATE 20 SEP 2025
2 _WT_USER sam
1 OBJE @X5@
1 _WT_OBJE_SORT @X5@
1 _UID 4D7C2B1A9E8F4A6BB3C2D1E0F9A8B7C6
1 CHAN
2 DATE 20 SEP 2025
3 TIME 19:21:07
2 _WT_USER sam
0 @X3@ INDI
1 NAME Thomas /Walsh/
2 GIVN Thomas
2 SURN Walsh
1 SEX M
1 FAMS @X4@
1 _UID 5E8D3C2BAF904B7CC4D3E2F10AB9C8D7
1 CHAN
2 DATE 19 SEP 2025
3 TIME 10:02:55
2 _WT_USER sam
0 @X4@ FAM
1 HUSB @X3@
1 WIFE @X2@
1 MARR
2 DATE 9 JUN 1923
2 PLAC Boston, Suffolk, Massachusetts, USA
1 _UID 6F9E4D3CB0A15C8DD5E4F3021BCAD9E8
1 CHAN
2 DATE 19 SEP 2025
3 TIME 10:04:31
2 _WT_USER sam
0 @X5@ OBJE
1 FILE photos/margaret-1920.jpg
2 FORM jpg
3 TYPE photo
2 TITL Margaret O'Brien, about 1920
1 _UID 70AF5E4DC1B26D9EE6F504132CDBEAF9
0 @X6@ SOUR
1 TITL Civil registration of births, Ennis district
1 ABBR Ennis births
1 _UID 81B06F5ED2C37EAFF70615243DECFB0A
0 @X7@ _LOC
1 NAME Ennis
1 NAME Inis
2 LANG ga
1 TYPE Town
1 _GOV object_1073411
1 MAP
2 LATI N52.8436
2 LONG W8.9864
1 _LOC @X8@
2 TYPE POLI
0 @X8@ _LOC
1 NAME Clare
1 TYPE County
0 TRLR
`;
