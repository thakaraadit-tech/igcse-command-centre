/* Syllabus and timetable data for the March 2027 Cambridge IGCSE series.
   Topics follow the current Cambridge syllabuses: 0417 (2026-28), 0607 (2025-27, Extended),
   0625 (2026-28), 0620 (2026-28), 0500 (2027-29), 0475 (2027), 0530 (2025-27), 0606 (2025-27). */
(function(){
const T = (prefix, groups) => {
  const out = [];
  groups.forEach(([g, items], gi) => items.forEach((name, i) => {
    out.push({ id: prefix + '-' + (gi+1) + '-' + (i+1), group: g, name });
  }));
  return out;
};


window.SUBJECTS = [
 { id:'ict', code:'0417', name:'ICT', full:'Information and Communication Technology', color:'var(--s-ict)',
   papers:[
     {p:'21', name:'Practical Test 2 (documents, databases, presentations)', date:'2027-01-27', s:'', dur:135, marks:70},
     {p:'31', name:'Practical Test 3 (spreadsheets, website authoring)', date:'2027-02-02', s:'', dur:135, marks:70},
     {p:'12', name:'Theory', date:'2027-02-08', s:'PM', dur:90, marks:80}],
   notes:[],
   topics: T('ict', [
    ['1 Types and components of computer systems', ['Hardware and software','Main components of computer systems','Operating systems','Types of computer','Emerging technologies']],
    ['2 Input and output devices', ['Input devices and their uses','Direct data entry devices','Output devices and their uses']],
    ['3 Storage devices and media', ['Magnetic, optical and solid-state storage']],
    ['4 Networks', ['Networks (LAN, WAN, WLAN, cloud)','Network issues and communication']],
    ['5 Effects of using IT', ['Microprocessor-controlled devices','Health problems from prolonged IT use']],
    ['6 ICT applications', ['Communication','Modelling applications','Computer controlled systems','School management systems','Booking systems','Banking applications','Computers in medicine','Expert systems','Retail industry','Recognition systems','Satellite systems']],
    ['7 Systems life cycle', ['Analysis','Design','Development and testing','Implementation','Documentation','Evaluation']],
    ['8 Safety and security', ['Physical safety','eSafety','Security of data']],
    ['9 Audience', ['Audience appreciation','Copyright']],
    ['10 Communication', ['Email','Effective use of the internet']],
    ['11 File management', ['Manage files effectively','Reduce file sizes']],
    ['12-17 Document production', ['Images','Layout, tables, headers and footers','Styles','Proofing','Graphs and charts','Document production']],
    ['18 Databases', ['Create a database structure','Manipulate data (queries, sorting)','Present data (reports)']],
    ['19 Presentations', ['Presentations']],
    ['20 Spreadsheets', ['Create a data model (formulas, functions)','Manipulate data (sort, filter)','Present data']],
    ['21 Website authoring', ['Web development layers','Create a web page (HTML)','Use stylesheets (CSS)']]
   ])},
 { id:'imath', code:'0607', name:'Int. Maths', full:'International Mathematics (Extended)', color:'var(--s-imath)',
   papers:[
     {p:'22', name:'Paper 2 Non-calculator', date:'2027-02-03', s:'AM', dur:90, marks:75},
     {p:'42', name:'Paper 4 Calculator', date:'2027-02-15', s:'AM', dur:90, marks:75},
     {p:'62', name:'Paper 6 Investigation and Modelling', date:'2027-02-23', s:'AM', dur:90, marks:50}],
   notes:[],
   topics: T('im', [
    ['1 Number', ['Types of number','Sets','Powers and roots','Fractions, decimals and percentages','Ordering','The four operations','Indices I','Standard form','Estimation','Ratio and proportion','Rates','Percentages','Using a calculator','Time','Money','Exponential growth and decay','Surds']],
    ['2 Algebra', ['Introduction to algebra','Algebraic manipulation','Algebraic fractions','Indices II','Equations','Inequalities','Sequences','Proportion']],
    ['3 Functions', ['Graphs of functions','Sketching graphs on a calculator','Functions','Finding a quadratic function','Asymptotes','Transforming graphs','The logarithmic function']],
    ['4 Coordinate geometry', ['Coordinates','Gradient of linear graphs','Length and midpoint','Equations of linear graphs','Parallel lines','Perpendicular lines']],
    ['5 Geometry', ['Geometrical terms','Angle measurement','Similarity','Symmetry','Angles','Circle theorems I','Circle theorems II']],
    ['6 Mensuration', ['Units of measure','Area and perimeter','Circles, arcs and sectors','Surface area and volume','Compound shapes']],
    ['7 Trigonometry', ['Pythagoras','Right-angled triangles','Exact trig values','Trigonometric functions','Non-right-angled triangles','3D Pythagoras and trig']],
    ['8 Transformations and vectors', ['Transformations','Vectors in 2D','Magnitude of a vector']],
    ['9 Probability', ['Introduction to probability','Relative and expected frequencies','Combined events']],
    ['10 Statistics', ['Classifying data','Interpreting data','Discrete and continuous data','Averages and spread','Averages on a calculator','Charts and diagrams','Scatter diagrams','Cumulative frequency']],
    ['Paper 6 Investigation', ['Investigation: spotting patterns and generalising','Modelling: forming and testing a model','Communicating reasoning']]
   ])},
 { id:'phys', code:'0625', name:'Physics', full:'Physics (Extended)', color:'var(--s-phys)',
   papers:[
     {p:'62', name:'Paper 6 Alternative to Practical', date:'2027-02-04', s:'AM', dur:60, marks:40},
     {p:'42', name:'Paper 4 Theory (Extended)', date:'2027-02-12', s:'AM', dur:75, marks:80},
     {p:'22', name:'Paper 2 Multiple Choice (Extended)', date:'2027-02-26', s:'AM', dur:45, marks:40}],
   notes:[],
   topics: T('ph', [
    ['1 Motion, forces and energy', ['Physical quantities and measurement','Motion','Mass and weight','Density','Forces','Momentum','Energy, work and power','Pressure']],
    ['2 Thermal physics', ['Kinetic particle model','Thermal properties and temperature','Transfer of thermal energy']],
    ['3 Waves', ['General properties of waves','Light','Electromagnetic spectrum','Sound']],
    ['4 Electricity and magnetism', ['Simple magnetism','Electrical quantities','Electric circuits','Electrical safety','Electromagnetic effects']],
    ['5 Nuclear physics', ['The nuclear model of the atom','Radioactivity']],
    ['6 Space physics', ['Earth and the Solar System','Stars and the Universe']],
    ['Practical skills', ['Planning an experiment','Tables, graphs and gradients','Errors, precision and improvements']]
   ])},
 { id:'chem', code:'0620', name:'Chemistry', full:'Chemistry (Extended)', color:'var(--s-chem)',
   papers:[
     {p:'42', name:'Paper 4 Theory (Extended)', date:'2027-02-05', s:'AM', dur:75, marks:80},
     {p:'62', name:'Paper 6 Alternative to Practical', date:'2027-02-09', s:'AM', dur:60, marks:40},
     {p:'22', name:'Paper 2 Multiple Choice (Extended)', date:'2027-03-03', s:'AM', dur:45, marks:40}],
   notes:[],
   topics: T('ch', [
    ['1 States of matter', ['Solids, liquids and gases','Diffusion']],
    ['2 Atoms, elements and compounds', ['Elements, compounds and mixtures','Atomic structure and the Periodic Table','Isotopes','Ions and ionic bonds','Simple molecules and covalent bonds','Giant covalent structures','Metallic bonding']],
    ['3 Stoichiometry', ['Formulae','Relative masses','The mole and the Avogadro constant']],
    ['4 Electrochemistry', ['Electrolysis','Hydrogen-oxygen fuel cells']],
    ['5 Chemical energetics', ['Exothermic and endothermic reactions']],
    ['6 Chemical reactions', ['Physical and chemical changes','Rate of reaction','Reversible reactions and equilibrium','Redox']],
    ['7 Acids, bases and salts', ['Properties of acids and bases','Oxides','Preparation of salts']],
    ['8 The Periodic Table', ['Arrangement of elements','Group I','Group VII','Transition elements','Noble gases']],
    ['9 Metals', ['Properties of metals','Uses of metals','Alloys','Reactivity series','Corrosion','Extraction of metals']],
    ['10 Chemistry of the environment', ['Water','Fertilisers','Air quality and climate']],
    ['11 Organic chemistry', ['Formulae and functional groups','Naming organic compounds','Fuels','Alkanes','Alkenes','Alcohols','Carboxylic acids','Polymers']],
    ['12 Experimental techniques and analysis', ['Experimental design','Acid-base titrations','Chromatography','Separation and purification','Identification of ions and gases']]
   ])},
 { id:'fle', code:'0500', name:'English', full:'First Language English', color:'var(--s-fle)',
   papers:[
     {p:'12', name:'Paper 1 Reading', date:'2027-02-08', s:'AM', dur:120, marks:80},
     {p:'22', name:'Paper 2 Directed Writing and Composition', date:'2027-02-10', s:'AM', dur:120, marks:80}],
   notes:[],
   alert:'New syllabus from 2027: Paper 1 is now four 20-mark questions and Paper 2 Section A is split into 1(a) and 1(b). Past papers from 2026 and earlier use the old layout, so use the 2027 specimen papers for timing.',
   topics: T('fle', [
    ['Paper 1 Reading', ['Q1 Comprehension: explicit meaning','Q1 Comprehension: implicit meaning','Q2(a) Selective summary (120 words)','Q2(b) Attitudes and opinions','Q3 Words from the text (2-mark questions)','Q3 Language task (200-250 words)','Q4 Extended response to reading (250-300 words)']],
    ['Paper 2 Directed Writing', ['1(a) Structured questions on the texts','1(b) Argue or persuade: speech','1(b) Letter','1(b) Article','1(b) Report']],
    ['Paper 2 Composition', ['Descriptive writing','Narrative writing']],
    ['Writing accuracy', ['Vocabulary and sentence variety','Spelling, punctuation and grammar','Register for audience and purpose']],
    ['Speaking (oral endorsement)', ['Individual talk (3-4 min)','Conversation (7-8 min)']]
   ])},
 { id:'lit', code:'0475', name:'Literature', full:'Literature in English', color:'var(--s-lit)',
   papers:[
     {p:'12', name:'Paper 1 Poetry and Prose', date:'2027-02-11', s:'AM', dur:90, marks:50},
     {p:'32', name:'Paper 3 Drama (Open Text)', date:'2027-02-22', s:'AM', dur:45, marks:25},
     {p:'42', name:'Paper 4 Unseen', date:'2027-02-22', s:'AM', dur:75, marks:25}],
   notes:[],
   proseOptions:['Things Fall Apart','What it Means When a Man Falls from the Sky','Pride and Prejudice','Fire on the Mountain','Hullaballoo in the Guava Orchard','I\u2019m the King of the Castle','To Kill a Mockingbird','Stories of Ourselves Vol 2 (ten stories)'],
   topics: T('lit', [
    ['Poetry: Songs of Ourselves Vol 1', ['Love Armed (Behn)','A Different History (Bhatt)','The Chimney-Sweeper (Blake)','Where I Come From (Brewster)','Report to Wordsworth (Boey)','Lament (Clarke)','The Cockroach (Halligan)','Follower (Heaney)','Storyteller (Lochhead)','Before the Sun (Mungoshi)','A Married State (Philips)','An Essay on Man (Pope)','Carpet-weavers, Morocco (Rumens)','Sonnet 18 (Shakespeare)','Hunting Snake (Wright)']],
    ['Prose set text', ['Plot and structure','Characters','Themes','Context','Key passages and quotations','Writer\u2019s methods (language, narrative voice)']],
    ['Drama: A Midsummer Night\u2019s Dream', ['Act 1','Act 2','Act 3','Act 4','Act 5','The lovers','The mechanicals','Oberon, Titania and Puck','Theseus and Hippolyta','Themes: love, order and disorder','Stagecraft and dramatic effect','Key quotations']],
    ['Unseen', ['Unseen poetry commentary','Unseen prose commentary','Planning in 15 minutes']],
    ['Essay technique', ['Passage-based answers','Essay questions','Embedding quotations and analysing effects']]
   ])},
 { id:'spa', code:'0530', name:'Spanish', full:'Spanish (Foreign Language)', color:'var(--s-spa)',
   papers:[
     {p:'22', name:'Paper 2 Reading', date:'2027-02-12', s:'PM', dur:60, marks:45},
     {p:'12', name:'Paper 1 Listening', date:'2027-02-24', s:'PM', dur:50, marks:40},
     {p:'42', name:'Paper 4 Writing', date:'2027-02-24', s:'PM', dur:60, marks:45}],
   notes:[],
   alert:'Paper 3 Speaking (role play and two conversations) is on a date your school sets.',
   topics: T('sp', [
    ['A Everyday activities', ['Time expressions','Food and drink','The human body and health','Travel and transport']],
    ['B Personal and social life', ['Self, family and friends','The home','Colours','Clothes and accessories','Leisure time']],
    ['C The world around us', ['People and places','Natural world, environment, climate and weather','Communications and technology','The built environment','Measurements','Materials']],
    ['D The world of work', ['Education','Work: jobs and careers']],
    ['E The international world', ['Countries, nationalities and languages','Culture, customs, faiths and celebrations']],
    ['Grammar', ['Nouns, articles and adjectives','Adverbs, comparatives and superlatives','Pronouns','Present tense (regular, irregular, reflexive)','Preterite and imperfect','Future and conditional','Perfect and pluperfect','Subjunctive (present)','Imperatives','Ser, estar, por and para','Prepositions and conjunctions','Numbers, dates and times']],
    ['Exam skills', ['Listening: multiple choice and matching','Reading: answers in Spanish','Writing: form filling','Writing: 80-90 word task','Writing: 130-140 word email or article','Speaking: role play','Speaking: topic conversations']]
   ])},
 { id:'amath', code:'0606', name:'Add Maths', full:'Additional Mathematics', color:'var(--s-amath)',
   papers:[
     {p:'12', name:'Paper 1 Non-calculator', date:'2027-02-24', s:'AM', dur:120, marks:80},
     {p:'22', name:'Paper 2 Calculator', date:'2027-03-02', s:'AM', dur:120, marks:80}],
   notes:[],
   topics: T('am', [
    ['1 Functions', ['Function terminology','Domain and range','Function notation','Graphs of y = f(x) and y = |f(x)|','Why some functions lack inverses','Finding inverses','Composite functions','Graphs of inverses']],
    ['2 Quadratic functions', ['Maximum and minimum values','Sketching and range','Discriminant and line-curve conditions','Solving quadratic equations','Quadratic inequalities']],
    ['3 Factors of polynomials', ['Remainder and factor theorems','Finding factors','Solving cubic equations']],
    ['4 Equations, inequalities and graphs', ['Modulus equations','Modulus inequalities','Substitution to form quadratics','Cubics and their moduli','Graphical cubic inequalities']],
    ['5 Simultaneous equations', ['Linear and non-linear simultaneous equations']],
    ['6 Logs and exponentials', ['Properties and graphs','Laws of logarithms','Solving a^x = b']],
    ['7 Straight-line graphs', ['Equation of a straight line','Parallel and perpendicular lines','Midpoint, length and perpendicular bisectors','Linear forms of relationships']],
    ['8 Circles', ['Equation of a circle','Line and circle intersections','Tangents to circles','Intersections of two circles']],
    ['9 Circular measure', ['Arc length and sector area (radians)']],
    ['10 Trigonometry', ['Six trigonometric functions','Amplitude and period','Graphs of trig functions','Trig identities','Solving trig equations','Proving trig relationships']],
    ['11 Permutations and combinations', ['Permutation or combination?','Notation and formulae','Arrangement and selection problems']],
    ['12 Series', ['Binomial theorem','General term','Arithmetic and geometric progressions','nth term and sums','Sum to infinity']],
    ['13 Vectors', ['Vector notation','Position and unit vectors','Magnitude and operations','Composing and resolving velocities']],
    ['14 Calculus', ['Derived functions','Derivative notation','Standard derivatives','Product and quotient rules','Tangents and normals','Stationary points','Rates of change and approximations','Practical maxima and minima','First and second derivative tests','Integration as reverse differentiation','Integrating sums of powers','Integrating standard functions','Definite integrals and areas','Kinematics','Displacement-velocity-acceleration graphs']]
   ])}
];
})();
window.OFFICIAL = {
  ict:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-information-and-communication-technology-0417/past-papers/',
  imath:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-international-mathematics-0607/past-papers/',
  phys:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-physics-0625/past-papers/',
  chem:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-chemistry-0620/past-papers/',
  fle:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-english-first-language-0500/past-papers/',
  lit:'https://www.cambridgeinternational.org/programmes-and-qualifications/english-literature-0475/past-papers/',
  spa:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-spanish-foreign-language-0530/past-papers/',
  amath:'https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-mathematics-additional-0606/past-papers/'
};

/* What each paper tests, from the Cambridge syllabuses.
   t: topic id prefixes, most useful first. not: ids to leave out. cards: built-in card numbers (leave out for all, [] for none).
   note, tips and kit are reminders for that paper. */
(function(){
const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const DOC = 'Save often, with the exact file names the paper asks for.', SHOT = 'Print or screenshot evidence exactly where the paper says.';
window.PAPER_SCOPE = {
  'ict-21': { t:['ict-13','ict-14','ict-12','ict-11'], cards:[16,10,11,22], tips:[DOC, SHOT] },
  'ict-31': { t:['ict-15','ict-16','ict-12','ict-11'], cards:[17,18,19,10,11,22], tips:[DOC, SHOT] },
  'ict-12': { t:R(1,10).map(n => 'ict-' + n), cards:[...R(1,16), ...R(20,25)], note:'Theory questions can also ask about the practical topics: files, documents, databases, spreadsheets and websites.', tips:['Use the mark allocation to judge how many points to make.', 'Answer for the situation in the question, not in general.'], kit:'Black pens (and a spare).' },
  'imath-22': { t:['im'], not:['im-11','im-1-13','im-3-2','im-10-5'], cards:R(1,21), kit:'Black pen, pencil, eraser, ruler, protractor, compasses. No calculator in this paper.' },
  'imath-42': { t:['im'], not:['im-11'], cards:R(1,21), kit:'Black pen, pencil, eraser, ruler, protractor, compasses, graphic display calculator.' },
  'imath-62': { t:['im-11','im-2-7','im-3-4','im-3-1','im-3-2','im-2-5','im-2-8','im-1-16'], cards:[22,12,13,16,7], note:'Paper 6 can use any Extended topic. These are the most useful for spotting patterns and building models.', tips:['Show how you found each pattern: communication earns marks.', 'Test your rule on a new case before you use it.'], kit:'Black pen, pencil, eraser, ruler, graphic display calculator.' },
  'phys-62': { t:['ph-7','ph-1-1','ph-1-4','ph-1-5','ph-2-2','ph-2-3','ph-3-2','ph-4-2','ph-4-3','ph-1-2'], cards:[10,4,27,30,23,19,1], tips:['Read scales to the nearest half division and keep decimal places consistent.', 'Best-fit lines: use most of the grid and show the gradient triangle.'] },
  'phys-42': { t:['ph'], not:['ph-7'], tips:['Write the equation, substitute, then give the unit.', 'Use the mark allocation to judge how many points to make.'] },
  'phys-22': { t:['ph'], not:['ph-7'], tips:['Never leave a blank: there is no penalty for a wrong answer.', 'Skip a slow question and come back to it.'] },
  'chem-42': { t:['ch'] },
  'chem-62': { t:['ch-12','ch-6-2','ch-7-3','ch-7-1','ch-4-1','ch-5-1','ch-9-4','ch-9-5','ch-8-3','ch-1-1','ch-10-1','ch-6-4'], cards:[31,32,33,34,35,36,37,38,30,6,20,27,19], tips:['Record what you would see, not what it means, when asked for observations.', 'Plans need quantities, a fair test and repeats.'] },
  'chem-22': { t:['ch'], tips:['Never leave a blank: there is no penalty for a wrong answer.', 'Skip a slow question and come back to it.'] },
  'fle-12': { t:['fle-1','fle-4-1'], cards:[1,2,3,4,5,11,12], tips:['Read the questions before the texts.', 'Keep to the word limits in the summary and longer answers.'] },
  'fle-22': { t:['fle-2','fle-3','fle-4'], cards:[6,7,8,9,10,13,14], tips:['Spend the first minutes planning; it saves time later.', 'In directed writing, use and evaluate ideas from both texts.'] },
  'lit-12': { t:['lit-1','lit-2','lit-5'], cards:[], kit:'Black pens (and a spare).' },
  'lit-32': { t:['lit-3','lit-5'], kit:'Black pens. A clean copy of the play with no notes in it.' },
  'lit-42': { t:['lit-4','lit-5-3'], cards:[], tips:['Plan for 15 minutes before you write.', 'Short quotations, then analyse the words.'], kit:'Black pens (and a spare).' },
  'spa-22': { t:['sp-7-2','sp-1','sp-2','sp-3','sp-4','sp-5','sp-6'], tips:['Read the question first, then find that part of the text.', 'Watch for negatives and tense changes: they hide the answer.'] },
  'spa-12': { t:['sp-7-1','sp-6-12','sp-1','sp-2','sp-3','sp-4','sp-5'], tips:['Read the options before each recording starts.', 'You hear everything twice: check on the second play.'] },
  'spa-42': { t:['sp-7-3','sp-7-4','sp-7-5','sp-6','sp-1','sp-2','sp-3','sp-4','sp-5'], cards:[...R(41,62), ...R(1,40)] },
  'amath-12': { t:['am'], kit:'Black pen, pencil, ruler, protractor, compasses. No calculator in this paper.' },
  'amath-22': { t:['am'], tips:['Check the angle mode: radians or degrees.', 'Keep full accuracy until the last line, then round.'], kit:'Black pen, pencil, ruler, protractor, compasses, scientific calculator.' }
};
})();
