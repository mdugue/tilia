/**
 * GEDCOM 5.5.1 in the dialect of Gramps 5.2: zero-padded record ids, an
 * event TYPE that repeats the event's description, `_FREL` / `_MREL` on
 * every child, inline media objects with absolute paths, note records,
 * `CHAN` with a time on every record, and coordinates under PLAC.
 */
export const GRAMPS_GED = `0 HEAD
1 SOUR Gramps
2 VERS 5.2.2
2 NAME Gramps
1 DATE 9 MAY 2025
2 TIME 20:11:03
1 SUBM @SUBM@
1 FILE /home/ole/Stamtræ.ged
1 COPR Copyright (c) 2025 Ole Eksempel.
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 LANG Danish
0 @SUBM@ SUBM
1 NAME Ole Eksempel
1 ADDR Not Provided
2 ADR1 Not Provided
0 @I0001@ INDI
1 NAME Ole /Jensen/
2 GIVN Ole
2 SURN Jensen
1 SEX M
1 BIRT
2 TYPE Birth of Ole Jensen
2 DATE 2 JUN 1880
2 PLAC Tønder, Sønderjylland, Danmark
3 MAP
4 LATI N54.9333
4 LONG E8.8667
2 SOUR @S0001@
3 PAGE 1880, nr. 41
3 QUAY 2
1 DEAT
2 TYPE Death of Ole Jensen
2 DATE 30 NOV 1951
2 PLAC Tønder, Sønderjylland, Danmark
3 MAP
4 LATI N54.9333
4 LONG E8.8667
1 OCCU Snedker
1 FAMS @F0001@
1 OBJE
2 FORM jpeg
2 TITL Ole Jensen 1910
2 FILE /home/ole/Billeder/ole-1910.jpg
1 NOTE @N0001@
1 CHAN
2 DATE 9 MAY 2025
3 TIME 20:10:11
0 @I0002@ INDI
1 NAME Karen /Madsen/
2 GIVN Karen
2 SURN Madsen
1 NAME Karen /Jensen/
2 TYPE married
2 GIVN Karen
2 SURN Jensen
1 SEX F
1 BIRT
2 TYPE Birth of Karen Madsen
2 DATE BET 1882 AND 1884
1 FAMS @F0001@
1 CHAN
2 DATE 8 MAY 2025
3 TIME 19:02:40
0 @I0003@ INDI
1 NAME Peter /Jensen/
2 GIVN Peter
2 SURN Jensen
1 SEX M
1 BIRT
2 TYPE Birth of Peter Jensen
2 DATE 1909
1 FAMC @F0001@
2 PEDI adopted
1 CHAN
2 DATE 8 MAY 2025
3 TIME 19:05:12
0 @F0001@ FAM
1 HUSB @I0001@
1 WIFE @I0002@
1 MARR
2 TYPE Marriage of Ole Jensen and Karen Madsen
2 DATE 12 MAY 1905
2 PLAC Møgeltønder, Sønderjylland, Danmark
1 CHIL @I0003@
2 _FREL Adopted
2 _MREL Birth
1 CHAN
2 DATE 9 MAY 2025
3 TIME 20:09:58
0 @S0001@ SOUR
1 TITL Tønder kirkebog 1875-1891
1 AUTH Tønder sogn
1 REPO @R0001@
2 CALN C 450 A-12
3 MEDI Book
1 CHAN
2 DATE 7 MAY 2025
3 TIME 21:30:00
0 @R0001@ REPO
1 NAME Rigsarkivet Aabenraa
1 ADDR Haderslevvej 45
2 ADR1 Haderslevvej 45
2 CITY Aabenraa
2 POST 6200
1 CHAN
2 DATE 7 MAY 2025
3 TIME 21:28:17
0 @N0001@ NOTE Udlært hos mester Hansen i Tønder.
1 CHAN
2 DATE 9 MAY 2025
3 TIME 20:10:11
0 TRLR
`;
