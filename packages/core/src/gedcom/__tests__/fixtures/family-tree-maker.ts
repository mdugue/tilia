/**
 * GEDCOM 5.5.1 in the dialect of Family Tree Maker / Ancestry: name
 * pieces, `_MARNM`, `_FREL` / `_MREL` per child, `_MILT`, `_DEST`,
 * `_PHOTO`, `_APID` on citations, inline (text-only) citations and media
 * records with local paths.
 */
export const FAMILY_TREE_MAKER_GED = `0 HEAD
1 SOUR FTM
2 VERS 24.2.2
2 NAME Family Tree Maker for Windows
2 CORP The Software MacKiev Company
3 ADDR 30 Union Wharf
4 CONT Boston, MA 02109
1 DEST GED55
1 DATE 5 JUN 2023
1 CHAR UTF-8
1 FILE Miller-Jones.ged
1 SUBM @SUBM@
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
0 @SUBM@ SUBM
1 NAME Pat Example
0 @I1@ INDI
1 NAME Mary Elizabeth /Jones/
2 GIVN Mary Elizabeth
2 SURN Jones
2 NICK Polly
2 _MARNM Miller
2 SOUR @S1@
3 PAGE Year: 1900; Census Place: Springfield, Sangamon, Illinois; Roll: 342
3 _APID 1,7602::12345678
1 SEX F
1 BIRT
2 DATE 3 FEB 1880
2 PLAC Springfield, Sangamon, Illinois, USA
2 SOUR Family bible of Mary Jones
3 TEXT Mary Elizabeth, born Febr. 3rd 1880
3 QUAY 2
1 RESI
2 DATE 1900
2 PLAC Springfield, Sangamon, Illinois, USA
2 SOUR @S1@
3 PAGE Year: 1900; Census Place: Springfield, Sangamon, Illinois; Roll: 342
3 _APID 1,7602::12345678
1 _DEST
2 DATE 1905
2 PLAC Chicago, Cook, Illinois, USA
1 DEAT
2 DATE ABT 1950
2 PLAC Chicago, Cook, Illinois, USA
1 _PHOTO @M1@
1 OBJE @M1@
1 FAMS @F1@
1 FAMS @F2@
0 @I2@ INDI
1 NAME William Henry /Miller/ Jr.
2 GIVN William Henry
2 SURN Miller
2 NSFX Jr.
1 SEX M
1 BIRT
2 DATE 12 OCT 1875
2 PLAC Peoria, Peoria, Illinois, USA
1 _MILT Private, 7th Illinois Volunteer Infantry
2 DATE BET 1898 AND 1899
2 PLAC Cuba
1 OCCU Clerk
2 DATE 1895
1 OCCU Carpenter
2 DATE 1900
2 _PRIM Y
1 EVEN Arrived on the SS Bremen
2 TYPE Arrival
2 DATE 17 MAY 1893
2 PLAC New York, New York, USA
1 DEAT
2 DATE 30 NOV 1941
2 PLAC Chicago, Cook, Illinois, USA
2 CAUS Pneumonia
1 FAMS @F2@
0 @I3@ INDI
1 NAME Thomas /Carter/
2 GIVN Thomas
2 SURN Carter
1 SEX M
1 DEAT
2 DATE 1903
1 FAMS @F1@
0 @I4@ INDI
1 NAME Alice /Carter/
2 GIVN Alice
2 SURN Carter
1 SEX F
1 BIRT
2 DATE 9 SEP 1901
1 FAMC @F1@
1 FAMC @F2@
0 @I5@ INDI
1 NAME Robert /Miller/
2 GIVN Robert
2 SURN Miller
1 SEX M
1 BIRT
2 DATE 21 JUN 1908
2 PLAC Chicago, Cook, Illinois, USA
1 FAMC @F2@
0 @I6@ INDI
1 NAME Grace /Miller/
2 GIVN Grace
2 SURN Miller
1 SEX F
1 BIRT
2 DATE 1912
1 ADOP
2 DATE 1915
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I3@
1 WIFE @I1@
1 CHIL @I4@
2 _FREL Natural
2 _MREL Natural
1 MARR
2 DATE 1899
2 PLAC Springfield, Sangamon, Illinois, USA
0 @F2@ FAM
1 HUSB @I2@
1 WIFE @I1@
1 CHIL @I4@
2 _FREL Step
2 _MREL Natural
1 CHIL @I5@
2 _FREL Natural
2 _MREL Natural
1 CHIL @I6@
2 _FREL Adopted
2 _MREL Adopted
1 MARR
2 DATE 14 FEB 1906
2 PLAC Chicago, Cook, Illinois, USA
2 SOUR @S2@
3 PAGE License no. 4411
1 _SEPR
2 DATE 1920
1 DIV
2 DATE 1922
0 @S1@ SOUR
1 TITL 1900 United States Federal Census
1 AUTH Ancestry.com
1 PUBL Ancestry.com Operations Inc, 2004, Provo, UT, USA
1 REPO @R1@
1 _APID 1,7602::0
0 @S2@ SOUR
1 TITL Cook County, Illinois, Marriage Index, 1871-1920
1 REPO @R1@
0 @R1@ REPO
1 NAME Ancestry.com
1 ADDR http://www.Ancestry.com
0 @M1@ OBJE
1 FILE C:\\Users\\Pat\\Documents\\Family Tree Maker\\Miller Media\\Mary Jones 1900.jpg
2 FORM jpg
2 TITL Mary Jones, about 1900
1 _DATE 1900
1 _META <metadataxml><content><line>scan</line></content></metadataxml>
0 TRLR
`;
