/* Cambridge’s own figures for each subject code, for the papers in data.js.
   gt: marks on each paper, [maximum, A, B, C, D, E, F, G], by sitting (m26 = March 2026, j24 = June 2024 variant 1).
   tot: weighted marks out of max for the whole subject, [A*, A, B, C, D, E, F, G]. w: what one mark on a paper is worth.
   from: first March sitting in the current format. lib: files on cambridgeinternational.org/Images.
   Source: the grade threshold tables and past paper pages on cambridgeinternational.org. */
window.CAMBRIDGE = {
  ict: {
    code: "0417",
    max: 280,
    w: {"12":1.4,"21":1.2,"31":1.2},
    m: {"12":80,"21":70,"31":70},
    tot: {m23:[207,174,141,109,93,78,63,48],m24:[210,178,146,115,96,77,58,39],m25:[212,182,152,123,105,87,70,53],m26:[216,187,158,129,110,91,71,51]},
    gt: {"12":{m23:[80,37,32,28,24,20,16,12],m24:[80,38,33,28,24,20,15,10],m25:[80,35,30,25,21,17,13,10],m26:[80,39,34,29,25,21,17,13],j24:[80,34,29,25,21,16,11,6]},"21":{m23:[70,51,40,29,25,21,17,13],m24:[70,52,42,32,27,21,16,11],m25:[70,55,46,36,31,26,21,16],m26:[70,50,41,31,27,23,18,13],j24:[70,50,39,28,24,20,15,10]},"31":{m23:[70,51,40,29,25,21,17,13],m24:[70,52,41,31,25,20,15,10],m25:[70,56,46,37,32,27,22,17],m26:[70,60,51,43,36,28,21,14],j24:[70,49,41,32,27,22,18,14]}},
    lib: {er:"569716-june-2024-examiner-report.pdf",p:{"12":{j24:{qp:"569721-june-2024-question-paper-11.pdf",ms:"569718-june-2024-mark-scheme-paper-11.pdf"},sp:{y:2023,qp:"595525-2023-specimen-paper-1.pdf",ms:"595544-2023-specimen-paper-1-mark-scheme.pdf"}},"21":{j24:{qp:"569722-june-2024-question-paper-21.pdf",ms:"569719-june-2024-mark-scheme-paper-21.pdf",files:"569723-june-2024-supporting-document-21.zip"},sp:{y:2027,qp:"766835-2027-specimen-paper-2.pdf",ms:"766831-2027-specimen-paper-2-mark-scheme.pdf",files:"766827-2027-specimen-paper-2-supporting-files.zip"}},"31":{j24:{qp:"668876-june-2024-question-paper-31.pdf",ms:"668874-june-2024-mark-scheme-paper-31.pdf",files:"569724-june-2024-supporting-document-31.zip"},sp:{y:2027,qp:"766836-2027-specimen-paper-3.pdf",ms:"766832-2027-specimen-paper-3-mark-scheme.pdf",files:"766828-2027-specimen-paper-3-supporting-files.zip"}}},gt:{m23:"683963-information-and-communication-technology-0417-march-2023-grade-threshold-table.pdf",m24:"711757-information-and-communication-technology-0417-march-2024-grade-threshold-table.pdf",m25:"734978-information-and-communication-technology-0417-march-2025-grade-threshold-table.pdf",m26:"758467-information-and-communication-technology-0417-march-2026-grade-threshold-table.pdf",j24:"716088-information-and-communication-technology-0417-june-2024-grade-threshold-table.pdf"}}
  },
  imath: {
    code: "0607",
    max: 250,
    w: {"22":1.33333,"42":1.33333,"62":1},
    m: {"22":75,"42":75,"62":50},
    tot: {m25:[219,189,159,130,101,73],m26:[222,194,152,111,90,69]},
    gt: {"22":{m23:[40,28,22,17,13,9],m24:[40,33,24,16,12,9],m25:[75,56,48,38,29,20],m26:[75,60,46,32,25,18],j24:[40,29,21,14,10,7]},"42":{m23:[120,81,69,58,45,32],m24:[120,84,74,63,47,30],m25:[75,60,50,41,32,23],m26:[75,57,44,32,26,20],j24:[120,89,69,46,31,15]},"62":{m23:[60,35,32,27,24,21],m24:[60,39,34,29,23,18],m25:[50,34,29,25,20,16],m26:[50,38,32,26,22,18],j24:[60,38,30,23,18,13]}},
    from: 25,
    lib: {er:"569849-june-2024-examiner-report.pdf",p:{"22":{j24:{qp:"569857-june-2024-question-paper-21.pdf",ms:"569851-june-2024-mark-scheme-paper-21.pdf"},sp:{y:2025,qp:"662633-2025-specimen-paper-2.pdf",ms:"662634-2025-specimen-paper-2-mark-scheme.pdf"}},"42":{j24:{qp:"671431-june-2024-question-paper-41.pdf",ms:"671425-june-2024-mark-scheme-paper-41.pdf"},sp:{y:2025,qp:"662643-2025-specimen-paper-4.pdf",ms:"662645-2025-specimen-paper-4-mark-scheme.pdf"}},"62":{j24:{qp:"671433-june-2024-question-paper-61.pdf",ms:"671427-june-2024-mark-scheme-paper-61.pdf"},sp:{y:2025,qp:"662652-2025-specimen-paper-6.pdf",ms:"662653-2025-specimen-paper-6-mark-scheme.pdf"}}},gt:{m23:"683964-cambridge-international-mathematics-0607-march-2023-grade-threshold-table.pdf",m24:"711744-cambridge-international-mathematics-0607-march-2024-grade-threshold-table.pdf",m25:"735005-cambridge-international-mathematics-0607-march-2025-grade-threshold-table.pdf",m26:"758469-cambridge-international-mathematics-0607-march-2026-grade-threshold-table.pdf",j24:"716100-cambridge-international-mathematics-0607-june-2024-grade-threshold-table.pdf"}}
  },
  phys: {
    code: "0625",
    max: 200,
    w: {"22":1.5,"42":1.25,"62":1},
    m: {"22":40,"42":80,"62":40},
    tot: {m23:[133,115,97,79,68,57,46,35],m24:[148,127,106,86,74,62,51,40],m25:[158,136,114,92,78,65,52,39],m26:[158,135,112,89,76,63,50,37]},
    gt: {"22":{m23:[40,25,22,19,17,15,13,11],m24:[40,32,28,24,21,18,15,13],m25:[40,30,26,22,19,17,15,13],m26:[40,28,25,21,19,16,14,12],j24:[40,24,21,18,16,15,14,13]},"42":{m23:[80,43,34,26,21,16,12,8],m24:[80,45,35,26,21,17,13,9],m25:[80,54,44,34,28,21,15,9],m26:[80,52,41,31,25,19,13,7],j24:[80,46,33,21,19,16,14,12]},"62":{m23:[40,24,21,18,16,14,11,8],m24:[40,23,20,17,16,14,12,10],m25:[40,23,20,16,14,13,11,9],m26:[40,28,23,19,17,15,13,11],j24:[40,28,25,21,18,16,13,10]}},
    lib: {er:"570003-june-2024-examiner-report.pdf",p:{"22":{j24:{qp:"570011-june-2024-question-paper-21.pdf",ms:"570005-june-2024-mark-scheme-paper-21.pdf"},sp:{y:2023,qp:"595784-2023-specimen-paper-2.pdf",ms:"595772-2023-specimen-paper-2-mark-scheme.pdf"}},"42":{j24:{qp:"671385-june-2024-question-paper-41.pdf",ms:"671373-june-2024-mark-scheme-paper-41.pdf"},sp:{y:2023,qp:"595786-2023-specimen-paper-4.pdf",ms:"595774-2023-specimen-paper-4-mark-scheme.pdf"}},"62":{j24:{qp:"671387-june-2024-question-paper-61.pdf",ms:"671375-june-2024-mark-scheme-paper-61.pdf"},sp:{y:2023,qp:"595789-2023-specimen-paper-6.pdf",ms:"595776-2023-specimen-paper-6-mark-scheme.pdf"}}},gt:{m23:"683974-physics-0625-march-2023-grade-threshold-table.pdf",m24:"711759-physics-0625-march-2024-grade-threshold-table.pdf",m25:"735008-physics-0625-march-2025-grade-threshold-table.pdf",m26:"758473-physics-0625-march-2026-grade-threshold-table.pdf",j24:"716106-physics-0625-june-2024-grade-threshold-table.pdf"}}
  },
  chem: {
    code: "0620",
    max: 200,
    w: {"22":1.5,"42":1.25,"62":1},
    m: {"22":40,"42":80,"62":40},
    tot: {m23:[157,135,113,91,76,62,49,36],m24:[164,136,108,81,69,57,46,35],m25:[177,154,126,99,85,72,58,44],m26:[172,145,117,89,77,66,54,42]},
    gt: {"22":{m23:[40,28,24,21,18,15,13,11],m24:[40,30,25,19,17,15,13,11],m25:[40,32,25,19,17,15,13,11],m26:[40,31,25,20,18,16,14,12],j24:[40,27,22,18,16,15,13,11]},"42":{m23:[80,53,42,31,25,19,13,8],m24:[80,51,39,28,23,17,12,7],m25:[80,61,51,40,34,28,21,14],m26:[80,56,45,32,27,22,17,12],j24:[80,53,40,26,22,16,12,8]},"62":{m23:[40,27,24,21,18,16,13,10],m24:[40,27,22,17,15,13,11,10],m25:[40,30,25,20,17,14,12,10],m26:[40,28,23,19,16,14,12,10],j24:[40,30,24,18,16,14,12,10]}},
    lib: {er:"520537-june-2024-examiner-report.pdf",p:{"22":{j24:{qp:"520512-june-2024-question-paper-21.pdf",ms:"520494-june-2024-mark-scheme-paper-21.pdf"},sp:{y:2023,qp:"595751-2023-specimen-paper-2.pdf",ms:"595729-2023-specimen-paper-2-mark-scheme.pdf"}},"42":{j24:{qp:"671419-june-2024-question-paper-41.pdf",ms:"671413-june-2024-mark-scheme-paper-41.pdf"},sp:{y:2023,qp:"595758-2023-specimen-paper-4.pdf",ms:"595731-2023-specimen-paper-4-mark-scheme.pdf"}},"62":{j24:{qp:"671421-june-2024-question-paper-61.pdf",ms:"671415-june-2024-mark-scheme-paper-61.pdf"},sp:{y:2023,qp:"595759-2023-specimen-paper-6.pdf",ms:"595735-2023-specimen-paper-6-mark-scheme.pdf"}}},gt:{m23:"683943-chemistry-0620-march-2023-grade-threshold-table.pdf",m24:"711745-chemistry-0620-march-2024-grade-threshold-table.pdf",m25:"735007-chemistry-0620-march-2025-grade-threshold-table.pdf",m26:"758456-chemistry-0620-march-2026-grade-threshold-table.pdf",j24:"716105-chemistry-0620-june-2024-grade-threshold-table.pdf"}}
  },
  fle: {
    code: "0500",
    max: 160,
    w: {"12":1,"22":1},
    m: {"12":80,"22":80},
    tot: {m23:[119,105,91,78,63,48,33,18],m24:[120,108,96,84,69,55,40,25],m25:[126,112,98,85,70,55,40,25],m26:[118,106,94,83,69,55,40,25]},
    gt: {"12":{m23:[80,50,44,37,28,20,12,4],m24:[80,52,46,40,32,25,17,9],m25:[80,56,49,41,33,25,17,9],m26:[80,50,45,39,32,25,17,9],j24:[80,47,40,33,28,23,18,13]},"22":{m23:[80,55,48,41,35,28,21,14],m24:[80,56,50,44,37,30,23,16],m25:[80,56,50,44,37,30,23,16],m26:[80,56,50,44,37,30,23,16],j24:[80,55,49,43,36,30,23,16]}},
    lib: {er:"521356-june-2024-examiner-report.pdf",p:{"12":{j24:{qp:"521350-june-2024-question-paper-11.pdf",ms:"521328-june-2024-mark-scheme-paper-11.pdf",in:"521344-june-2024-insert-paper-11.pdf"},sp:{y:2027,qp:"718842-2027-specimen-paper-1.pdf",ms:"635245-2024-specimen-paper-1-markscheme.pdf",in:"718835-2027-specimen-paper-1-insert.pdf"}},"22":{j24:{qp:"521351-june-2024-question-paper-21.pdf",ms:"521329-june-2024-mark-scheme-paper-21.pdf",in:"521345-june-2024-insert-paper-21.pdf"},sp:{y:2027,qp:"718843-2027-specimen-paper-2.pdf",ms:"718839-2027-specimen-paper-2-mark-scheme.pdf",in:"718836-2027-specimen-paper-2-insert.pdf"}}},gt:{m23:"683948-english-first-language-oral-endorsement-0500-march-2023-grade-threshold-table.pdf",m24:"711748-english-first-language-oral-endorsement-0500-march-2024-grade-threshold-table.pdf",m25:"734998-english-first-language-oral-endorsement-0500-march-2025-grade-threshold-table.pdf",m26:"758459-english-first-language-0500-march-2026-grade-threshold-table.pdf",j24:"716122-first-language-english-oral-endorsement-0500-june-2024-grade-threshold-table.pdf"}}
  },
  lit: {
    code: "0475",
    max: 100,
    w: {"12":1,"32":1,"42":1},
    m: {"12":50,"32":25,"42":25},
    tot: {m23:[70,59,48,38,32,26,20,14],m24:[74,63,52,41,34,28,22,16],m25:[74,63,52,41,34,28,22,16],m26:[72,62,52,42,35,28,22,16]},
    gt: {"12":{m23:[50,28,23,18,15,13,10,7],m24:[50,30,25,20,17,14,11,8],m25:[50,30,25,20,17,14,11,8],m26:[50,30,26,21,18,14,11,8],j24:[50,29,23,18,16,14,12,10]},"32":{m23:[25,14,12,10,9,7,6,5],m24:[25,15,12,10,8,7,6,5],m25:[25,15,12,10,8,7,6,5],m26:[25,15,12,10,8,7,6,5],j24:[25,14,12,10,8,7,6,5]},"42":{m23:[25,17,13,10,8,6,4,2],m24:[25,18,15,11,9,7,5,3],m25:[25,18,15,11,9,7,5,3],m26:[25,17,14,11,9,7,5,3],j24:[25,17,14,11,9,7,6,5]}},
    lib: {er:"646848-june-2024-examiner-report.pdf",p:{"12":{j24:{qp:"646856-june-2024-question-paper-11.pdf",ms:"646850-june-2024-mark-scheme-paper-11.pdf"},sp:{y:2020,qp:"414753-2020-specimen-paper-1.pdf",ms:"414779-2020-specimen-mark-scheme-1.pdf"}},"32":{j24:{qp:"646861-june-2024-question-paper-31.pdf",ms:"646853-june-2024-mark-scheme-paper-31.pdf"},sp:{y:2020,qp:"414758-2020-specimen-paper-3.pdf",ms:"414783-2020-specimen-paper-3-mark-scheme.pdf"}},"42":{j24:{qp:"670222-june-2024-question-paper-41.pdf",ms:"670220-june-2024-mark-scheme-paper-41.pdf"},sp:{y:2020,qp:"414759-2020-specimen-paper-4.pdf",ms:"414784-2020-specimen-paper-4-mark-scheme.pdf"}}},gt:{m23:"683968-literature-in-english-0475-march-2023-grade-threshold-table.pdf",m24:"711749-literature-in-english-0475-march-2024-grade-threshold-table.pdf",m25:"734996-literature-in-english-0475-march-2025-grade-threshold-table.pdf",m26:"758470-literature-in-english-0475-march-2026-grade-threshold-table.pdf",j24:"716107-literature-in-english-0475-june-2024-grade-threshold-table.pdf"}}
  },
  spa: {
    code: "0530",
    max: 200,
    w: {"12":1.25,"22":1.11111,"42":1.11111,"03":1.25},
    m: {"12":40,"22":45,"42":45,"03":40},
    tot: {m23:[154,135,116,98,82,66,50,34],m24:[165,144,123,102,85,69,54,39],m25:[162,142,122,102,85,69,54,39],m26:[165,144,123,102,85,69,54,39]},
    gt: {"12":{m23:[40,30,27,24,21,18,15,12],m24:[40,29,26,23,20,17,15,13],m25:[40,28,25,23,20,17,15,13],m26:[40,29,26,23,20,17,15,13],j24:[40,28,25,22,19,17,15,13]},"22":{m23:[45,25,21,16,14,11,8,5],m24:[45,29,24,18,15,12,9,6],m25:[45,28,23,18,15,12,9,6],m26:[45,29,23,18,15,12,9,6],j24:[45,28,23,19,17,14,11,8]},"42":{m23:[45,29,24,20,16,12,9,6],m24:[45,32,26,21,17,13,9,5],m25:[45,32,27,21,17,13,9,5],m26:[45,32,27,21,17,13,9,5],j24:[45,30,24,18,14,10,7,4]},"03":{m23:[40,30,26,22,18,14,10,6],m24:[40,32,28,24,20,16,12,8],m25:[40,32,28,24,20,16,12,8],m26:[40,32,28,24,20,16,12,8],j24:[40,32,28,24,20,16,12,8]}},
    lib: {er:"570163-june-2024-examiner-report.pdf",p:{"12":{j24:{qp:"570167-june-2024-question-paper-11.pdf",ms:"570164-june-2024-mark-scheme-paper-11.pdf",audio:"604302-june-2024-audio-paper-11.mp3",tr:"604304-june-2024-transcript-paper-11.pdf"},sp:{y:2021,qp:"503486-2021-specimen-paper-1.pdf",ms:"503453-2021-specimen-paper-1-mark-scheme.pdf",audio:"504540-2021-specimen-paper-1-audio.mp3",tr:"503513-2021-specimen-paper-1-transcript.pdf"}},"22":{j24:{qp:"570168-june-2024-question-paper-21.pdf",ms:"570165-june-2024-mark-scheme-paper-21.pdf"},sp:{y:2021,qp:"503496-2021-specimen-paper-2.pdf",ms:"503462-2021-specimen-paper-2-mark-scheme.pdf"}},"42":{j24:{qp:"570169-june-2024-question-paper-41.pdf",ms:"570166-june-2024-mark-scheme-paper-41.pdf"},sp:{y:2021,qp:"503501-2021-specimen-paper-4.pdf",ms:"503466-2021-specimen-paper-4-mark-scheme.pdf"}},"03":{j24:{qp:"570170-june-2024-role-play-paper-03.pdf"},sp:{qp:"503508-2021-specimen-paper-3-candidate-cards.pdf",y:2021}}},gt:{m23:"683979-spanish-foreign-language-0530-march-2023-grade-threshold-table.pdf",m24:"711762-spanish-foreign-language-0530-march-2024-grade-threshold-table.pdf",m25:"735001-spanish-foreign-language-0530-march-2025-grade-threshold-table.pdf",m26:"758476-spanish-foreign-language-0530-march-2026-grade-threshold-table.pdf",j24:"716154-spanish-foreign-language-0530-june-2024-grade-threshold-table.pdf"}}
  },
  amath: {
    code: "0606",
    max: 160,
    w: {"12":1,"22":1},
    m: {"12":80,"22":80},
    tot: {m25:[139,119,87,56,44,32],m26:[139,119,88,57,43,30]},
    gt: {"12":{m23:[80,55,43,30,24,18],m24:[80,61,48,35,29,22],m25:[80,58,42,27,21,16],m26:[80,59,44,30,23,16],j24:[80,53,38,22,16,10]},"22":{m23:[80,52,41,31,25,20],m24:[80,51,39,27,21,16],m25:[80,61,45,29,23,16],m26:[80,60,44,27,20,14],j24:[80,52,38,25,19,13]}},
    from: 25,
    lib: {er:"647354-june-2024-examiner-report.pdf",p:{"12":{j24:{qp:"647366-june-2024-question-paper-11.pdf",ms:"647358-june-2024-mark-scheme-paper-11.pdf"},sp:{y:2025,qp:"664576-2025-specimen-paper-1.pdf",ms:"664580-specimen-paper-1-markscheme.pdf"}},"22":{j24:{qp:"647367-june-2024-question-paper-21.pdf",ms:"647359-june-2024-mark-scheme-paper-21.pdf"},sp:{y:2025,qp:"664577-2025-specimen-paper-2.pdf",ms:"664581-2025-specimen-paper-2-mark-scheme.pdf"}}},gt:{m23:"683935-additional-mathematics-0606-march-2023-grade-threshold-table.pdf",m24:"711740-additional-mathematics-0606-march-2024-grade-threshold-table.pdf",m25:"735004-additional-mathematics-0606-march-2025-grade-threshold-table.pdf",m26:"758468-additional-mathematics-0606-march-2026-grade-threshold-table.pdf",j24:"716098-additional-mathematics-0606-june-2024-grade-threshold-table.pdf"}}
  }
};
