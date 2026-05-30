const fetch = require('node-fetch');

const subjects = ['math', 'science', 'english', 'filipino', 'general'];

// ── Filipino Vocabulary ──────────────────────────────────────────────────────
const FILIPINO_VOCAB = {
  nakakapagpabagabag: 'Ang "nakakapagpabagabag" ay nangangahulugang nakapagdudulot ng pagbabago ng damdamin — isang bagay na nakakaalarma, nakakaistorbo, o nakapag-aalala. Nagmula ito sa salitang-ugat na "bagabag" (anxiety/worry). In English: disturbing, worrying, or troubling.\n\nHalimbawa: "Nakakapagpabagabag ang balita tungkol sa bagyo."',
  nakakalito: 'Ang "nakakalito" ay nangangahulugang nagdudulot ng kalituhan. In English: confusing. Halimbawa: "Nakakalito ang aralin ngayon."',
  nakakatuwa: 'Ang "nakakatuwa" ay nangangahulugang nakakasaya o nakakaaliw. In English: amusing, cute, or funny.',
  nakakainis: 'Ang "nakakainis" ay nangangahulugang nagdudulot ng pagkairita. In English: annoying or irritating.',
  nakakagulat: 'Ang "nakakagulat" ay nangangahulugang nakapagbibigay ng gulat. In English: surprising or shocking.',
  nakakaawa: 'Ang "nakakaawa" ay nangangahulugang nagdudulot ng awa o habag. In English: pitiful. Halimbawa: "Nakakaawa ang bata."',
  nakakahiya: 'Ang "nakakahiya" ay nangangahulugang nagdudulot ng kahihiyan. In English: embarrassing or shameful.',
  nakakatulong: 'Ang "nakakatulong" ay nangangahulugang nagbibigay ng tulong o benepisyo. In English: helpful.',
  maganda: 'Ang "maganda" ay nangangahulugang may magandang hitsura. In English: beautiful or pretty.',
  masaya: 'Ang "masaya" ay nangangahulugang puno ng saya o kagalakan. In English: happy or joyful.',
  malungkot: 'Ang "malungkot" ay nangangahulugang may pakiramdam ng kalungkutan. In English: sad or sorrowful.',
  matalino: 'Ang "matalino" ay nangangahulugang may mataas na katalinuhan. In English: intelligent or smart.',
  matapang: 'Ang "matapang" ay nangangahulugang walang takot. In English: brave or courageous.',
  mahal: 'Ang "mahal" ay may dalawang kahulugan: (1) may mataas na presyo — expensive; (2) minamahal — beloved/dear.',
  mabilis: 'Ang "mabilis" ay nangangahulugang may bilis. In English: fast or quick.',
  mabagal: 'Ang "mabagal" ay nangangahulugang kumikilos nang dahan-dahan. In English: slow.',
  malaki: 'Ang "malaki" ay nangangahulugang may malaking sukat. In English: big or large.',
  maliit: 'Ang "maliit" ay nangangahulugang may maliit na sukat. In English: small or little.',
  malakas: 'Ang "malakas" ay nangangahulugang may lakas o kapangyarihan. In English: strong or powerful.',
  mahina: 'Ang "mahina" ay nangangahulugang kulang ang lakas. In English: weak.',
  mainit: 'Ang "mainit" ay nangangahulugang may mataas na temperatura. In English: hot or warm.',
  malamig: 'Ang "malamig" ay nangangahulugang may mababang temperatura. In English: cold or cool.',
  pagmamahal: 'Ang "pagmamahal" ay nangangahulugang matinding pagpapahalaga sa isa. In English: love or affection.',
  kalayaan: 'Ang "kalayaan" ay nangangahulugang estado ng pagiging malaya. In English: freedom or independence.',
  kapayapaan: 'Ang "kapayapaan" ay nangangahulugang kalagayan ng pagiging payapa. In English: peace.',
  katarungan: 'Ang "katarungan" ay nangangahulugang pantay na pagtrato at tamang pagpapasya. In English: justice or fairness.',
  katapatan: 'Ang "katapatan" ay nangangahulugang pagiging tapat at mapagkakatiwalaan. In English: loyalty or faithfulness.',
  pagbabago: 'Ang "pagbabago" ay nangangahulugang proseso ng pagiging iba mula sa dati. In English: change or transformation.',
  pananagutan: 'Ang "pananagutan" ay nangangahulugang responsibilidad o pagtupad ng tungkulin. In English: responsibility or accountability.',
  kahulugan: 'Ang "kahulugan" ay nangangahulugang ipinahihiwatig ng isang salita. In English: meaning or definition.',
  salita: 'Ang "salita" ay nangangahulugang yunit ng wika na may kahulugan. In English: word.',
  wika: 'Ang "wika" ay nangangahulugang sistema ng mga salita at gramatika ng isang grupo. In English: language.',
  kultura: 'Ang "kultura" ay ang mga kaugalian, tradisyon, at paniniwala ng isang grupo ng tao. In English: culture.',
  kasaysayan: 'Ang "kasaysayan" ay rekord ng mga nakaraang pangyayari ng tao. In English: history.',
  bayani: 'Ang "bayani" ay taong nagpakita ng tapang at sakripisyo para sa bansa. In English: hero.',
  puso: 'Ang "puso" ay ang organ na nagpapapalot ng dugo, o simbolo ng pagmamahal. In English: heart.',
  isipan: 'Ang "isipan" ay ang bahagi ng tao na nagbibigay-kakayahang mag-isip. In English: mind.',
  lakas: 'Ang "lakas" ay nangangahulugang kakayahan o puwersa. In English: strength or power.',
  buhay: 'Ang "buhay" ay nangangahulugang estado ng pagiging buhay, o ang kabuuan ng mga karanasan ng isang tao. In English: life.',
  kalikasan: 'Ang "kalikasan" ay ang natural na mundo na nakapaligid sa atin. In English: nature.',
  pamilya: 'Ang "pamilya" ay ang grupo ng mga taong magkakaugnay sa dugo o pagpapalaki. In English: family.',
  pagkakaisa: 'Ang "pagkakaisa" ay nangangahulugang pagiging iisa o nagkakasama. In English: unity.',
  karunungan: 'Ang "karunungan" ay nangangahulugang kaalaman at talino. In English: wisdom or knowledge.',
  dangal: 'Ang "dangal" ay nangangahulugang dignidad at karangalan. In English: dignity or honor.',
  sipag: 'Ang "sipag" ay nangangahulugang pagiging masipag at matiyaga. In English: diligence or hardwork.',
};

// ── Filipino Grammar (Parts of Speech) ──────────────────────────────────────
const FILIPINO_GRAMMAR = {
  pangngalan: 'Ang pangngalan ay salitang tumutukoy sa tao, bagay, hayop, lugar, o pangyayari. In English: noun.\n\nMga halimbawa: guro (teacher), libro (book), aso (dog), Maynila (Manila), bagyo (typhoon).\n\nMga uri ng pangngalan:\n• Pantangi – tukoy na pangalan (Juan, Pilipinas)\n• Pambalana – pangkaraniwang pangalan (bata, ilog, guro)\n• Konkreto – nakikita o nahihipo (mesa, pinto)\n• Abstrakto – hindi nakikita (pagmamahal, kalayaan)',
  pandiwa: 'Ang pandiwa ay salitang nagpapahayag ng kilos, galaw, o katayuan ng paksa. In English: verb.\n\nMga halimbawa: kumain (to eat), tumakbo (to run), matulog (to sleep).\n\nMga aspeto ng pandiwa:\n• Pawatas (infinitive): kumain, tumakbo\n• Naganap (completed): kumain na, tumakbo na\n• Nagaganap (ongoing): kumakain, tumatakbo\n• Gaganapin (future): kakain, tatakbo',
  'pang-uri': 'Ang pang-uri ay salitang nagbibigay-turing o naglalarawan sa pangngalan o panghalip. In English: adjective.\n\nMga halimbawa: maganda (beautiful), matalino (smart), mabilis (fast), malaki (big).\n\nMga uri:\n• Payak: maganda, mabait\n• Maylapi: pinakamaganda, napakamaganda\n• Tambalan: mapangarapin (dreamy)',
  panguri: 'Ang pang-uri ay salitang nagbibigay-turing o naglalarawan sa pangngalan. In English: adjective. Halimbawa: maganda, matalino, mabilis, malaki.',
  'pang-abay': 'Ang pang-abay ay salitang nagpapaliwanag sa pandiwa, pang-uri, o ibang pang-abay. In English: adverb.\n\nMga uri:\n• Pamanahon: kahapon, ngayon, bukas\n• Panlunan: dito, doon, saan\n• Paraan: mabilis, maingat, tahimik\n• Dami: marami, kaunti, lahat',
  pangabay: 'Ang pang-abay ay salitang nagpapaliwanag sa pandiwa o pang-uri. In English: adverb. Halimbawa: mabilis, tahimik, bukas, dito.',
  panghalip: 'Ang panghalip ay salitang pumapalit sa pangngalan. In English: pronoun.\n\nMga halimbawa:\n• Panauhan: ako (I), ikaw/ka (you), siya (he/she), kami (we-exclusive), tayo (we-inclusive), kayo (you plural), sila (they)\n• Pamatlig: ito (this), iyan (that), iyon (that over there)\n• Pananong: sino (who), ano (what), saan (where)',
  pangatnig: 'Ang pangatnig ay salitang nag-uugnay ng dalawa o higit pang salita o sugnay. In English: conjunction.\n\nHalimbawa: at (and), ngunit/pero (but), dahil (because), kung (if), o (or), kaya (so), upang/para (so that).',
  'pang-ukol': 'Ang pang-ukol ay salitang nagpapakita ng relasyon ng pangngalan sa ibang salita. In English: preposition.\n\nHalimbawa: sa (in/at/to), ng (of/by), para sa (for), tungkol sa (about), mula sa (from).',
  pangukol: 'Ang pang-ukol ay nagpapakita ng relasyon ng pangngalan sa ibang salita. In English: preposition. Halimbawa: sa, ng, para sa, tungkol sa.',
  pandamdam: 'Ang pandamdam ay salitang nagpapahayag ng matinding damdamin. In English: interjection.\n\nHalimbawa: Aray! (Ouch!), Hala! (Oh no!), Mabuhay! (Long live!), Hay nako! (Oh my!)',
};

// ── Types of Filipino Sentences ──────────────────────────────────────────────
const FILIPINO_SENTENCES_KB = {
  pasalaysay: 'Ang pangungusap na pasalaysay ay nagpapahayag ng katotohanan o impormasyon. Nagtatapos ito ng tuldok (.). Halimbawa: "Nag-aaral ang mga bata sa paaralan."',
  patanong: 'Ang pangungusap na patanong ay nagtatanong at nagtatapos ng tandang pananong (?). Halimbawa: "Saan ka pumunta kahapon?"',
  pautos: 'Ang pangungusap na pautos ay nagbibigay ng utos o kahilingan. Nagtatapos ito ng tuldok (.) o (!). Halimbawa: "Makinig ka sa guro."',
  padamdam: 'Ang pangungusap na padamdam ay nagpapahayag ng malakas na damdamin. Nagtatapos ito ng (!). Halimbawa: "Ang ganda ng tanawin!"',
};

// ── Tayutay (Figures of Speech in Filipino) ──────────────────────────────────
const TAYUTAY_KB = {
  simile: 'Ang simile ay paghahambing ng dalawang bagay gamit ang "tulad ng", "parang", o "gaya ng". Halimbawa: "Ang buhok niya ay parang gabi" o "Matapang siya tulad ng leon."',
  metapora: 'Ang metapora ay direktang paghahambing nang hindi gumagamit ng "tulad ng" o "parang". Halimbawa: "Ikaw ang liwanag ng aking buhay" o "Ang puso niya ay bato."',
  personipikasyon: 'Ang personipikasyon ay pagbibigay ng katangiang pantao sa bagay o hayop. Halimbawa: "Tumatawa ang mga bulaklak sa hangin" o "Umiiyak ang langit."',
  pagmamalabis: 'Ang pagmamalabis (hyperbole) ay labis na pagpapalaki ng katotohanan. Halimbawa: "Naghintay ako ng isang libong taon" o "Namatay ako sa tawa."',
  aliterasyon: 'Ang aliterasyon ay paulit-ulit na paggamit ng parehong tunog sa simula ng mga salita. Halimbawa: "Si Sela ay suot ang sombrero sa simbahan."',
  onomatopeya: 'Ang onomatopeya ay salitang ginagaya ang tunog ng bagay. Halimbawa: katok (knock), kalabog (thud), hagulgol (sobbing), bungad (entry sound).',
  alusyon: 'Ang alusyon ay pahiwatig sa isang kilalang tao, lugar, o pangyayari. Halimbawa: "Siya ang aming Rizal sa panahon ngayon."',
  simbolismo: 'Ang simbolismo ay paggamit ng isang bagay bilang simbolo ng iba pang konsepto. Halimbawa: ang puso bilang simbolo ng pagmamahal, ang kalapati bilang simbolo ng kapayapaan.',
};

// ── Science Knowledge Base ────────────────────────────────────────────────────
const SCIENCE_KB = {
  photosynthesis: 'Photosynthesis is the process plants use to make their own food using sunlight.\n\nIngredients needed:\n• Sunlight (absorbed by chlorophyll in leaves)\n• Carbon dioxide — CO₂ (from the air, through tiny pores called stomata)\n• Water — H₂O (absorbed by roots from the soil)\n\nChemical formula: 6CO₂ + 6H₂O + sunlight → C₆H₁₂O₆ (glucose) + 6O₂\n\nSimply: Carbon dioxide + Water + Sunlight → Sugar (food) + Oxygen\n\nThis is why plants are vital — they produce the oxygen we breathe and are the base of most food chains!',
  evaporation: 'Evaporation is the process where liquid water changes into water vapor (gas) when it absorbs heat energy.\n\nIt happens at the surface of water when molecules gain enough energy to escape into the air.\n\nExamples:\n• Puddles disappearing after rain\n• Wet clothes drying under the sun\n• Ocean releasing moisture into the air\n\nEvaporation is the first step of the water cycle.',
  water_cycle: 'The water cycle (hydrological cycle) is the continuous movement of water on Earth:\n\n1. Evaporation – heat causes water from oceans/lakes to become vapor\n2. Condensation – vapor cools and forms clouds\n3. Precipitation – water falls as rain, snow, or hail\n4. Collection – water gathers in oceans, rivers, and groundwater\n5. Cycle repeats!\n\nThis is how Earth continuously recycles its water.',
  newton1: "Newton's First Law (Law of Inertia): An object at rest stays at rest, and an object in motion stays in motion at the same speed and direction, UNLESS acted upon by an unbalanced force.\n\nExample: A ball rolling on the floor eventually stops because of friction. In space with no friction, it would roll forever!\n\nInertia = the tendency of objects to resist changes in their motion.",
  newton2: "Newton's Second Law: Force = Mass × Acceleration (F = ma)\n\nThe greater the force applied, the greater the acceleration. The greater the mass, the more force needed.\n\nExample: Pushing a bicycle is easier than pushing a car because a car has more mass.",
  newton3: "Newton's Third Law: For every action, there is an equal and opposite reaction.\n\nExamples:\n• Jumping: you push the ground down — the ground pushes you up\n• A rocket: exhaust gases push downward — rocket moves upward\n• Swimming: you push water backward — water pushes you forward",
  cell: 'A cell is the basic unit of life. All living things are made of cells.\n\nAnimal cell parts:\n• Nucleus – the "brain" containing DNA\n• Mitochondria – the "powerhouse" producing energy (ATP)\n• Cell membrane – controls what enters and exits\n• Cytoplasm – jelly-like fluid inside\n• Ribosomes – make proteins\n\nPlant cells also have:\n• Cell wall – rigid outer layer for support\n• Chloroplasts – where photosynthesis happens\n• Vacuole – large storage sac for water',
  dna: 'DNA (Deoxyribonucleic Acid) carries genetic information — the instructions for building and running living organisms.\n\nKey facts:\n• Found in the nucleus of every cell\n• Shaped like a double helix (twisted ladder)\n• Contains 4 bases: Adenine (A), Thymine (T), Guanine (G), Cytosine (C)\n• A always pairs with T; G always pairs with C\n• Humans have about 3 billion base pairs\n• DNA determines traits like eye color, hair type, and height',
  ecosystem: 'An ecosystem is a community of living organisms interacting with each other and their non-living environment.\n\nComponents:\n• Producers – plants that make food via photosynthesis\n• Consumers – animals that eat plants (herbivores) or other animals (carnivores/omnivores)\n• Decomposers – bacteria and fungi that break down dead matter\n\nFood chain example: Grass → Rabbit → Snake → Eagle\n\nIn the Philippines: Seagrass → Sea turtle → Shark',
  gravity: "Gravity is a fundamental force of attraction between objects with mass.\n\nKey facts:\n• Earth's gravitational acceleration = 9.8 m/s²\n• That's why things fall when you drop them\n• The Moon's gravity is 1/6 of Earth's\n• Gravity keeps planets orbiting the Sun\n• More mass = stronger gravity\n\nNewton's formula: F = G × (m₁ × m₂) / r²",
  states_of_matter: 'Matter exists in four main states:\n\n1. Solid – fixed shape and volume; tightly packed particles (ice, rock, wood)\n2. Liquid – fixed volume, no fixed shape; flowing particles (water, oil)\n3. Gas – no fixed shape or volume; freely moving particles (oxygen, steam)\n4. Plasma – extremely energized state (found in the sun, lightning)\n\nChanges of state:\n• Melting: solid → liquid (ice → water)\n• Freezing: liquid → solid (water → ice)\n• Evaporation: liquid → gas (water → steam)\n• Condensation: gas → liquid (steam → water)\n• Sublimation: solid → gas directly (dry ice)',
  mitosis: 'Mitosis is the process of cell division that produces two identical daughter cells.\n\nStages: PMAT\n1. Prophase – chromosomes condense; spindle fibers form\n2. Metaphase – chromosomes line up in the middle\n3. Anaphase – chromosomes are pulled to opposite ends\n4. Telophase – two nuclei form; cell splits\n\nResult: 2 identical cells (same number of chromosomes as parent cell). Used for growth and repair.',
  volcano: 'A volcano is an opening in Earth\'s crust through which magma, gases, and ash escape.\n\nPhilippine examples: Mayon Volcano (most active), Taal Volcano, Pinatubo (1991 eruption).\n\nTypes of volcanic eruptions:\n• Effusive – gentle lava flow (low silica magma)\n• Explosive – violent explosion (high silica magma)\n\nThe Philippines is on the Pacific "Ring of Fire" — a zone of frequent earthquakes and volcanic activity.',
  earthquake: "An earthquake is the shaking of Earth's surface caused by sudden movement of tectonic plates.\n\nMeasurement: Seismograph measures intensity on the Richter or PHIVOLCS scale.\n\nThe Philippines experiences earthquakes frequently because it sits on the Pacific Ring of Fire where several tectonic plates meet (Philippine Plate, Eurasian Plate).\n\nEarthquake safety: Drop, Cover, Hold On.",
};

// ── Math Knowledge Base ────────────────────────────────────────────────────────
const MATH_KB = {
  quadratic: 'A quadratic equation has the form ax² + bx + c = 0, where a ≠ 0.\n\nSolve using the Quadratic Formula:\nx = (-b ± √(b² - 4ac)) / 2a\n\nExample: Solve x² - 5x + 6 = 0\n• a=1, b=-5, c=6\n• x = (5 ± √(25-24)) / 2 = (5 ± 1) / 2\n• x = 3 or x = 2\n\nYou can also factor: (x-3)(x-2) = 0 → x = 3 or x = 2 ✓',
  pythagorean: 'The Pythagorean Theorem: In a right triangle, a² + b² = c², where c is the hypotenuse (the side opposite the right angle).\n\nExample: A triangle has legs 3 cm and 4 cm. Find the hypotenuse.\n• 3² + 4² = c²\n• 9 + 16 = c²\n• c = √25 = 5 cm\n\nCommon right triangles: 3-4-5, 5-12-13, 8-15-17',
  fraction: 'Fractions represent parts of a whole. Top = numerator, Bottom = denominator.\n\nOperations:\n• Add/Subtract: Find common denominator first → 1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2\n• Multiply: Multiply across → 2/3 × 3/4 = 6/12 = 1/2\n• Divide: Flip second fraction and multiply → 2/3 ÷ 1/4 = 2/3 × 4/1 = 8/3\n\nSimplify: Divide by GCF → 6/8 ÷ 2/2 = 3/4',
  pemdas: 'PEMDAS — the order of operations:\nP – Parentheses (solve inside first)\nE – Exponents\nM – Multiplication ← left to right\nD – Division     ← left to right\nA – Addition     ← left to right\nS – Subtraction  ← left to right\n\nExample: 2 + 3 × 4² - (5+1)\n= 2 + 3 × 16 - 6\n= 2 + 48 - 6\n= 44',
  percentage: 'Percentage means "per hundred."\n\nFormulas:\n• % of a number: (percent ÷ 100) × number\n  → 20% of 500 = 0.20 × 500 = 100\n• What % is one number of another: (part ÷ whole) × 100\n  → 15 is what % of 60? = (15 ÷ 60) × 100 = 25%\n• Find the whole: part ÷ (percent ÷ 100)\n  → 30 is 25% of what? = 30 ÷ 0.25 = 120',
  multiplication: 'Multiplication means repeated addition.\n\nExample:\n• 4 × 3 means 4 groups of 3\n• 3 + 3 + 3 + 3 = 12\n• So 4 × 3 = 12\n\nHelpful rules:\n• Any number × 0 = 0\n• Any number × 1 = itself\n• Order does not matter: 4 × 3 = 3 × 4',
  square_root: 'A square root asks: "What number multiplied by itself gives this value?"\n\nExamples:\n• √25 = 5 because 5 × 5 = 25\n• √36 = 6 because 6 × 6 = 36\n• √49 = 7 because 7 × 7 = 49\n\nSquare roots are the opposite of squaring a number.',
  algebra: 'Algebra uses letters (variables) to represent unknown numbers.\n\nTo solve for a variable — isolate it on one side:\n• Whatever you do to one side, do to the other\n\nExample: 3x + 7 = 22\n• Subtract 7 from both sides: 3x = 15\n• Divide both sides by 3: x = 5\n\nCheck: 3(5) + 7 = 22 ✓',
  integers: 'Integers are whole numbers including negative numbers, zero, and positive numbers.\n\nRules for operations:\n• (+) × (+) = positive: 3 × 4 = 12\n• (-) × (-) = positive: -3 × -4 = 12\n• (+) × (-) = negative: 3 × -4 = -12\n• When adding negatives: -3 + (-4) = -7\n• When subtracting negatives: 5 - (-3) = 5 + 3 = 8',
  area_perimeter: 'Area and Perimeter formulas for common shapes:\n\nRectangle:\n• Area = length × width\n• Perimeter = 2(l + w)\n\nSquare:\n• Area = side²\n• Perimeter = 4 × side\n\nTriangle:\n• Area = ½ × base × height\n• Perimeter = a + b + c\n\nCircle:\n• Area = π × r²\n• Circumference = 2πr (where r = radius)',
  ratio_proportion: 'A ratio compares two quantities. A proportion is an equation showing two equal ratios.\n\nExample: If 3 pencils cost ₱15, how much do 5 pencils cost?\n• Ratio: 3:15 = 5:x\n• Cross multiply: 3x = 75\n• x = ₱25\n\nDirect proportion: as one increases, the other increases.\nInverse proportion: as one increases, the other decreases.',
  mean_median_mode: 'Measures of central tendency:\n\n• Mean (average): Add all values ÷ number of values\n  → Data: 4, 7, 9, 2, 3 → Mean = (4+7+9+2+3) ÷ 5 = 25 ÷ 5 = 5\n\n• Median (middle value): Arrange in order, find middle\n  → 2, 3, 4, 7, 9 → Median = 4\n\n• Mode (most frequent): The value that appears most\n  → 2, 3, 3, 4, 7 → Mode = 3',
};

// ── English Knowledge Base ────────────────────────────────────────────────────
const ENGLISH_KB = {
  noun: 'A noun is a word that names a person, place, thing, animal, or idea.\n\nExamples:\n• Person: teacher, student, doctor\n• Place: school, Manila, park\n• Thing: book, pencil, phone\n• Animal: dog, cat, bird\n• Idea: love, freedom, honesty',
  metaphor: 'A metaphor directly compares two unlike things by saying one IS the other — without "like" or "as."\n\nExamples:\n• "Life is a rollercoaster"\n• "The classroom was a zoo"\n• "Time is money"\n• "Her voice is music to my ears"\n\nTip: Metaphors make writing more vivid and powerful!',
  simile: 'A simile compares two unlike things using "like" or "as."\n\nExamples:\n• "He runs as fast as a cheetah"\n• "The water was like glass"\n• "She is as brave as a lion"\n\nTip: Simile has an "i" — think "I am LIKE something." Metaphor says you ARE it.',
  parts_of_speech: 'The 8 parts of speech in English:\n\n1. Noun – person, place, thing, idea (dog, school, love)\n2. Pronoun – replaces a noun (he, she, it, they)\n3. Verb – shows action or state (run, is, seem)\n4. Adjective – describes a noun (tall, blue, happy)\n5. Adverb – modifies a verb or adjective (quickly, very)\n6. Preposition – shows relationship (in, on, at, between)\n7. Conjunction – connects clauses (and, but, because)\n8. Interjection – expresses emotion (Oh!, Wow!, Oops!)',
  essay: 'A well-structured 5-paragraph essay:\n\n1. Introduction\n   • Hook (interesting opening)\n   • Background context\n   • Thesis statement (your main argument)\n\n2–4. Body Paragraphs\n   • Topic sentence\n   • Evidence/Examples\n   • Explanation\n   • Transition\n\n5. Conclusion\n   • Restate thesis (different words)\n   • Summarize main points\n   • Closing thought',
  subject_verb_agreement: 'Subject-verb agreement: the verb must match the subject in number.\n\nRules:\n• Singular subject → singular verb: "The dog barks."\n• Plural subject → plural verb: "The dogs bark."\n• "Each/Every" → singular: "Each student is responsible."\n• "And" joins two subjects → plural: "Tom and Jerry are friends."\n• "Or/Nor" → verb agrees with the closer subject: "Neither the students nor the teacher is wrong."',
  tenses: 'Three main English tenses:\n\n• Past – action completed: "She walked to school yesterday."\n• Present – current/habitual: "She walks to school every day."\n• Future – upcoming: "She will walk to school tomorrow."\n\nPerfect tenses:\n• Present Perfect: "She has walked to school." (action connected to now)\n• Past Perfect: "She had walked to school before it rained."\n• Future Perfect: "She will have walked to school by 7am."',
  figurative_language: 'Types of figurative language in English:\n\n• Simile: comparison using "like" or "as" → "fast as lightning"\n• Metaphor: direct comparison → "Life is a journey"\n• Personification: giving human traits to non-humans → "The wind whispered"\n• Hyperbole: extreme exaggeration → "I\'ve told you a million times"\n• Alliteration: repeated initial consonant sound → "Peter Piper picked"\n• Onomatopoeia: words that sound like what they mean → buzz, crash, sizzle',
  active_passive: 'Active vs. Passive Voice:\n\nActive voice: Subject does the action\n→ "The student (subject) answered the question."\n\nPassive voice: Subject receives the action\n→ "The question was answered by the student."\n\nTip: Active voice is generally clearer and more direct. Use passive voice when the doer is unknown or unimportant.',
};

// ── Pattern matching helper ───────────────────────────────────────────────────
function findInKB(lowerQ) {
  const simpleMath = lowerQ.match(/(?:what is|calculate|solve)?\s*(-?\d+(?:\.\d+)?)\s*([+\-*x×\/])\s*(-?\d+(?:\.\d+)?)\??$/i);
  if (simpleMath) {
    const left = Number(simpleMath[1]);
    const op = simpleMath[2];
    const right = Number(simpleMath[3]);
    let answer;
    if (op === '+') answer = left + right;
    if (op === '-') answer = left - right;
    if (op === '*' || op === 'x' || op === '×') answer = left * right;
    if (op === '/') {
      if (right === 0) return 'You cannot divide by zero because division by zero is undefined.';
      answer = left / right;
    }
    if (answer !== undefined) return `${left} ${op} ${right} = ${answer}`;
  }

  // Filipino word definition patterns
  const defPatterns = [
    /(?:ibig sabihin|kahulugan|meaning|what does|what is the meaning of)\s+(?:ng\s+|of\s+)?["""']?(\w+)/i,
    /(\w+)\s+(?:in english|sa english|meaning|kahulugan)/i,
    /define\s+(\w+)/i,
    /what is\s+(\w+)\??$/i,
  ];
  for (const pat of defPatterns) {
    const m = lowerQ.match(pat);
    if (m && m[1]) {
      const word = m[1].toLowerCase().replace(/[^a-z]/g, '');
      if (FILIPINO_VOCAB[word]) return FILIPINO_VOCAB[word];
    }
  }

  // Filipino grammar
  for (const [key, val] of Object.entries(FILIPINO_GRAMMAR)) {
    if (lowerQ.includes(key)) return val;
  }

  // Filipino sentence types
  for (const [key, val] of Object.entries(FILIPINO_SENTENCES_KB)) {
    if (lowerQ.includes(key)) return val;
  }

  // Tayutay
  for (const [key, val] of Object.entries(TAYUTAY_KB)) {
    if (lowerQ.includes(key)) return val;
  }

  // Science topics
  if (lowerQ.includes('photosynthesis')) return SCIENCE_KB.photosynthesis;
  if (lowerQ.includes('evaporation')) return lowerQ.includes('example') ? 'An example of evaporation: wet clothes drying under the sun. The liquid water in the clothes slowly changes into water vapor (gas) and escapes into the air.' : SCIENCE_KB.evaporation;
  if (lowerQ.includes('water cycle') || lowerQ.includes('water cycle')) return SCIENCE_KB.water_cycle;
  if (lowerQ.match(/newton'?s? (first|1st|1)/i) || lowerQ.includes('law of inertia')) return SCIENCE_KB.newton1;
  if (lowerQ.match(/newton'?s? (second|2nd|2)/i) || lowerQ.includes('f = ma') || lowerQ.includes('f=ma')) return SCIENCE_KB.newton2;
  if (lowerQ.match(/newton'?s? (third|3rd|3)/i) || lowerQ.includes('action.*reaction')) return SCIENCE_KB.newton3;
  if (lowerQ.includes("newton's law") || lowerQ.includes('newton') && lowerQ.includes('law')) {
    return SCIENCE_KB.newton1 + '\n\n---\n\n' + SCIENCE_KB.newton2 + '\n\n---\n\n' + SCIENCE_KB.newton3;
  }
  if (lowerQ.includes('cell') && (lowerQ.includes('biology') || lowerQ.includes('basic unit') || lowerQ.includes('plant') || lowerQ.includes('animal') || lowerQ.includes('mitochondria'))) return SCIENCE_KB.cell;
  if (lowerQ.includes('dna') || lowerQ.includes('deoxyribonucleic')) return SCIENCE_KB.dna;
  if (lowerQ.includes('ecosystem') || lowerQ.includes('food chain') || lowerQ.includes('food web')) return SCIENCE_KB.ecosystem;
  if (lowerQ.includes('gravity') || lowerQ.includes('gravitational')) return SCIENCE_KB.gravity;
  if (lowerQ.includes('states of matter') || lowerQ.includes('solid') && lowerQ.includes('liquid') && lowerQ.includes('gas')) return SCIENCE_KB.states_of_matter;
  if (lowerQ.includes('mitosis') || lowerQ.includes('cell division')) return SCIENCE_KB.mitosis;
  if (lowerQ.includes('volcano') || lowerQ.includes('mayon') || lowerQ.includes('taal volcano') || lowerQ.includes('pinatubo')) return SCIENCE_KB.volcano;
  if (lowerQ.includes('earthquake') || lowerQ.includes('lindol') || lowerQ.includes('tectonic')) return SCIENCE_KB.earthquake;
  if (lowerQ.includes('precipitation')) return 'Precipitation is water that falls from clouds to the ground — rain, snow, sleet, or hail. It is part of the water cycle. In the Philippines, precipitation mostly comes as rain, especially during the rainy season (June–November).';
  if (lowerQ.includes('chlorophyll')) return 'Chlorophyll is the green pigment found in plant cells (specifically in chloroplasts). It absorbs sunlight (mostly red and blue light) to power photosynthesis. Chlorophyll gives plants their green color because it reflects green light.';

  // Math topics
  if (lowerQ.includes('quadratic')) return MATH_KB.quadratic;
  if (lowerQ.includes('pythagorean') || lowerQ.includes('a² + b²') || lowerQ.includes('a2 + b2')) return MATH_KB.pythagorean;
  if (lowerQ.includes('fraction')) return MATH_KB.fraction;
  if (lowerQ.includes('pemdas') || lowerQ.includes('bodmas') || lowerQ.includes('order of operations')) return MATH_KB.pemdas;
  if (lowerQ.includes('percent') || lowerQ.includes('%')) return MATH_KB.percentage;
  if (lowerQ.includes('multiplication') || lowerQ.includes('multiply') || lowerQ.includes('times table')) return MATH_KB.multiplication;
  if (lowerQ.includes('square root') || lowerQ.includes('√')) return MATH_KB.square_root;
  if (lowerQ.includes('algebra') || lowerQ.includes('solve for x') || lowerQ.includes('variable')) return MATH_KB.algebra;
  if (lowerQ.includes('integer')) return MATH_KB.integers;
  if (lowerQ.includes('area') || lowerQ.includes('perimeter') || lowerQ.includes('circumference')) return MATH_KB.area_perimeter;
  if (lowerQ.includes('ratio') || lowerQ.includes('proportion')) return MATH_KB.ratio_proportion;
  if (lowerQ.includes('mean') || lowerQ.includes('median') || lowerQ.includes('mode') || lowerQ.includes('average')) return MATH_KB.mean_median_mode;

  // English topics
  if (lowerQ.includes('metaphor') && !lowerQ.includes('simile')) return ENGLISH_KB.metaphor;
  if (lowerQ.includes('simile') && !lowerQ.includes('metaphor')) return ENGLISH_KB.simile;
  if (lowerQ.includes('simile') && lowerQ.includes('metaphor')) return ENGLISH_KB.metaphor + '\n\n---\n\n' + ENGLISH_KB.simile;
  if (lowerQ.includes('parts of speech') || lowerQ.includes('noun') && lowerQ.includes('verb')) return ENGLISH_KB.parts_of_speech;
  if (lowerQ.includes('essay') || lowerQ.includes('paragraph structure')) return ENGLISH_KB.essay;
  if (lowerQ.includes('subject-verb') || lowerQ.includes('subject verb agreement') || lowerQ.includes('agreement')) return ENGLISH_KB.subject_verb_agreement;
  if (lowerQ.includes('tense') || lowerQ.includes('past tense') || lowerQ.includes('future tense')) return ENGLISH_KB.tenses;
  if (lowerQ.includes('figurative') || lowerQ.includes('figures of speech')) return ENGLISH_KB.figurative_language;
  if (lowerQ.includes('active voice') || lowerQ.includes('passive voice')) return ENGLISH_KB.active_passive;
  if (lowerQ.match(/\bnoun\b/) || lowerQ.includes('what is noun')) return ENGLISH_KB.noun;

  // Advanced Math
  if (lowerQ.includes('trigonometry') || lowerQ.includes('soh cah toa') || lowerQ.includes('sohcahtoa') || lowerQ.includes('sin cos tan') || lowerQ.includes('sinθ') || lowerQ.includes('cosθ')) return MATH_ADVANCED_KB.trigonometry;
  if (lowerQ.includes('logarithm') || lowerQ.includes('log base') || lowerQ.includes('natural log') || lowerQ.includes('ln(')) return MATH_ADVANCED_KB.logarithm;
  if (lowerQ.includes('limit') && (lowerQ.includes('calculus') || lowerQ.includes('lim') || lowerQ.includes('approaches'))) return MATH_ADVANCED_KB.limits;
  if (lowerQ.includes('derivative') || lowerQ.includes('differentiat') || lowerQ.includes('d/dx') || lowerQ.includes('dy/dx') || lowerQ.includes('power rule') || lowerQ.includes('chain rule')) return MATH_ADVANCED_KB.derivative;
  if (lowerQ.includes('integral') || lowerQ.includes('integrat') || lowerQ.includes('antiderivative') || lowerQ.includes('area under')) return MATH_ADVANCED_KB.integral;
  if (lowerQ.includes('standard deviation') || lowerQ.includes('variance') || lowerQ.includes('normal distribution') || lowerQ.includes('bell curve') || lowerQ.includes('correlation')) return MATH_ADVANCED_KB.statistics;
  if (lowerQ.includes('probability') || lowerQ.includes('combination') || lowerQ.includes('permutation') || lowerQ.includes('p(a)') || lowerQ.includes('p(event)')) return MATH_ADVANCED_KB.probability;
  if (lowerQ.includes('system') && lowerQ.includes('equation') || lowerQ.includes('elimination method') || lowerQ.includes('substitution method') && lowerQ.includes('equation')) return MATH_ADVANCED_KB.systems_of_equations;
  if (lowerQ.includes('exponent') || lowerQ.includes('power rule') && lowerQ.includes('math') || lowerQ.includes('a^m') || lowerQ.includes('negative exponent')) return MATH_ADVANCED_KB.exponents;

  // Chemistry
  if (lowerQ.includes('periodic table') || lowerQ.includes('alkali metal') || lowerQ.includes('noble gas') || lowerQ.includes('halogen') || lowerQ.includes('atomic number')) return CHEMISTRY_KB.periodic_table;
  if (lowerQ.includes('ionic bond') || lowerQ.includes('covalent bond') || lowerQ.includes('metallic bond') || lowerQ.includes('chemical bond') || lowerQ.includes('leo ger')) return CHEMISTRY_KB.chemical_bonds;
  if (lowerQ.includes('acid') && lowerQ.includes('base') || lowerQ.includes('ph scale') || lowerQ.includes('ph level') || lowerQ.includes('neutralization') || lowerQ.includes('alkali')) return CHEMISTRY_KB.acids_bases;
  if (lowerQ.includes('stoichiometry') || lowerQ.includes('mole ratio') || lowerQ.includes('avogadro') || lowerQ.includes('molar mass')) return CHEMISTRY_KB.stoichiometry;
  if (lowerQ.includes('organic chemistry') || lowerQ.includes('functional group') || lowerQ.includes('alkane') || lowerQ.includes('alkene') || lowerQ.includes('alcohol') && lowerQ.includes('chemistry') || lowerQ.includes('biomolecule') || lowerQ.includes('carbohydrate') && lowerQ.includes('chemistry')) return CHEMISTRY_KB.organic_chemistry;
  if (lowerQ.includes('chemical reaction') || lowerQ.includes('synthesis reaction') || lowerQ.includes('decomposition reaction') || lowerQ.includes('combustion reaction') || lowerQ.includes('balance') && lowerQ.includes('equation')) return CHEMISTRY_KB.chemical_reactions;

  // Physics
  if (lowerQ.includes('kinematics') || lowerQ.includes('kinematic equation') || (lowerQ.includes('free fall') && !lowerQ.includes('history')) || (lowerQ.includes('displacement') && lowerQ.includes('velocity'))) return PHYSICS_KB.kinematics;
  if (lowerQ.includes('work energy') || lowerQ.includes('kinetic energy') || lowerQ.includes('potential energy') || lowerQ.includes('joule') || lowerQ.includes('watt') && lowerQ.includes('power') || lowerQ.includes('mechanical energy')) return PHYSICS_KB.work_energy;
  if (lowerQ.includes('wave') && (lowerQ.includes('physics') || lowerQ.includes('transverse') || lowerQ.includes('longitudinal') || lowerQ.includes('frequency') || lowerQ.includes('wavelength') || lowerQ.includes('amplitude'))) return PHYSICS_KB.waves;
  if (lowerQ.includes('electric') && (lowerQ.includes('circuit') || lowerQ.includes('current') || lowerQ.includes('voltage') || lowerQ.includes('resistance') || lowerQ.includes("ohm's law") || lowerQ.includes('ohms law'))) return PHYSICS_KB.electricity;
  if (lowerQ.includes('momentum') || lowerQ.includes('impulse') && lowerQ.includes('physics') || lowerQ.includes('elastic collision') || lowerQ.includes('inelastic collision')) return PHYSICS_KB.momentum;
  if (lowerQ.includes('thermodynamics') || lowerQ.includes('heat transfer') || lowerQ.includes('conduction') && lowerQ.includes('heat') || lowerQ.includes('convection') || lowerQ.includes('absolute zero') || lowerQ.includes('kelvin')) return PHYSICS_KB.thermodynamics;

  // Advanced Biology
  if (lowerQ.includes('genetics') || lowerQ.includes('heredity') || lowerQ.includes('dominant') && lowerQ.includes('recessive') || lowerQ.includes('allele') || lowerQ.includes('genotype') || lowerQ.includes('phenotype') || lowerQ.includes("mendel's law") || lowerQ.includes('mendel')) return BIOLOGY_KB.genetics;
  if (lowerQ.includes('punnett') || lowerQ.includes('sex-linked') || lowerQ.includes('x-linked') || lowerQ.includes('color blind') && lowerQ.includes('gene')) return BIOLOGY_KB.punnett_square;
  if (lowerQ.includes('evolution') || lowerQ.includes('natural selection') || lowerQ.includes("darwin's theory") || lowerQ.includes('darwin') || lowerQ.includes('adaptation') && lowerQ.includes('biology')) return BIOLOGY_KB.evolution;
  if (lowerQ.includes('organ system') || lowerQ.includes('human body') || lowerQ.includes('circulatory') || lowerQ.includes('respiratory system') || lowerQ.includes('digestive system') || lowerQ.includes('nervous system')) return BIOLOGY_KB.human_body;
  if (lowerQ.includes('ecology') || lowerQ.includes('biome') || lowerQ.includes('biodiversity') || lowerQ.includes('philippine eagle') || lowerQ.includes('endemic species') || lowerQ.includes('coral triangle')) return BIOLOGY_KB.ecology;

  // Advanced English
  if (lowerQ.includes('literary device') || lowerQ.includes('alliteration') || lowerQ.includes('assonance') || lowerQ.includes('foreshadowing') || lowerQ.includes('symbolism') || lowerQ.includes('allegory') || lowerQ.includes('paradox')) return ENGLISH_ADVANCED_KB.literary_devices;
  if (lowerQ.includes('argumentative essay') || lowerQ.includes('expository') || lowerQ.includes('narrative essay') || lowerQ.includes('descriptive essay') || lowerQ.includes('compare and contrast') || lowerQ.includes('essay type') || lowerQ.includes('types of essay')) return ENGLISH_ADVANCED_KB.essay_types;
  if (lowerQ.includes('thesis statement') || lowerQ.includes('thesis') && lowerQ.includes('essay') || lowerQ.includes('claim') && lowerQ.includes('essay')) return ENGLISH_ADVANCED_KB.thesis_statement;
  if (lowerQ.includes('grammar rule') || lowerQ.includes('comma splice') || lowerQ.includes('run-on') || lowerQ.includes('apostrophe') && lowerQ.includes('grammar') || lowerQ.includes('pronoun agreement')) return ENGLISH_ADVANCED_KB.grammar_rules;
  if (lowerQ.includes('research paper') || lowerQ.includes('rrl') || lowerQ.includes('related literature') || lowerQ.includes('abstract') && lowerQ.includes('paper') || lowerQ.includes('methodology') && lowerQ.includes('paper') || lowerQ.includes('citation') || lowerQ.includes('bibliography') || lowerQ.includes('plagiarism')) return ENGLISH_ADVANCED_KB.research_writing;
  if (lowerQ.includes('literary analysis') || lowerQ.includes('theme') && lowerQ.includes('literature') || lowerQ.includes('plot diagram') || lowerQ.includes('rising action') || lowerQ.includes('noli me tangere') || lowerQ.includes('el filibusterismo') || lowerQ.includes('florante')) return ENGLISH_ADVANCED_KB.literature;

  // Philippine History
  if (lowerQ.includes('precolonial') || lowerQ.includes('pre-colonial') || lowerQ.includes('barangay') && lowerQ.includes('history') || lowerQ.includes('datu') || lowerQ.includes('baybayin') || lowerQ.includes('animism') && lowerQ.includes('philippines')) return PH_HISTORY_KB.precolonial;
  if (lowerQ.includes('spanish') && (lowerQ.includes('colonial') || lowerQ.includes('philippines') || lowerQ.includes('period')) || lowerQ.includes('legazpi') || lowerQ.includes('encomienda') || lowerQ.includes('galleon trade') || lowerQ.includes('katipunan') || lowerQ.includes('gomburza')) return PH_HISTORY_KB.spanish_era;
  if (lowerQ.includes('american') && lowerQ.includes('colonial') && lowerQ.includes('philippines') || lowerQ.includes('thomasite') || lowerQ.includes('philippine-american war') || lowerQ.includes('bataan death march') || lowerQ.includes('commonwealth') && lowerQ.includes('philippines')) return PH_HISTORY_KB.american_era;
  if (lowerQ.includes('edsa') || lowerQ.includes('people power') || lowerQ.includes('marcos') && lowerQ.includes('martial law') || lowerQ.includes('aquino') && lowerQ.includes('philippines') || lowerQ.includes('philippine independence') || lowerQ.includes('1986')) return PH_HISTORY_KB.independence;
  if (lowerQ.includes('rizal') || lowerQ.includes('noli me tangere') || lowerQ.includes('el filibusterismo') || lowerQ.includes('mi ultimo adios') || lowerQ.includes('la liga filipina')) return PH_HISTORY_KB.rizal;
  if (lowerQ.includes('world war') || lowerQ.includes('ww1') || lowerQ.includes('ww2') || lowerQ.includes('world history') || lowerQ.includes('ancient civilization') || lowerQ.includes('renaissance') || lowerQ.includes('cold war') || lowerQ.includes('industrial revolution')) return PH_HISTORY_KB.world_history;

  // Economics & Government
  if (lowerQ.includes('supply') && lowerQ.includes('demand') || lowerQ.includes('gdp') || lowerQ.includes('inflation') || lowerQ.includes('economics') || lowerQ.includes('market economy') || lowerQ.includes('bsp') || lowerQ.includes('bangko sentral')) return SOCIAL_STUDIES_KB.economics;
  if (lowerQ.includes('philippine government') || lowerQ.includes('three branches') || lowerQ.includes('legislative') && lowerQ.includes('philippines') || lowerQ.includes('senate') && lowerQ.includes('philippines') || lowerQ.includes('constitution') && lowerQ.includes('philippines') || lowerQ.includes('democracy') && lowerQ.includes('government')) return SOCIAL_STUDIES_KB.government;

  // Specific fact checks
  if (lowerQ.includes('capital of the philippines') || lowerQ.includes('capital ng pilipinas')) {
    return 'The capital of the Philippines is Manila. It is located on the island of Luzon and is the center of government and business. Note: Metro Manila (NCR) is the capital region, and Manila is the capital city.';
  }
  if (lowerQ.includes('lapu-lapu') || lowerQ.includes('lapu lapu') || lowerQ.includes('battle of mactan')) {
    return 'Lapu-Lapu was the chieftain of Mactan Island, Cebu. He is celebrated as the first Filipino hero who resisted foreign conquest. On April 27, 1521, his forces defeated the Spanish explorer Ferdinand Magellan in the Battle of Mactan, where Magellan was killed. Lapu-Lapu is now a national symbol of Philippine resistance and independence. The city of Lapu-Lapu in Cebu and a species of grouper fish are named after him.';
  }
  if (lowerQ.includes('1+1') || lowerQ.includes('1 + 1')) return 'The answer to 1+1 is 2.';
  if (lowerQ.includes('isda')) return "The Filipino word for fish is 'isda'. Example: Ang isda ay nakatira sa tubig. (Fish live in water.)";
  if (lowerQ.includes('pangngalan')) return FILIPINO_GRAMMAR.pangngalan;

  return null;
}

// ── Advanced Math KB ─────────────────────────────────────────────────────────
const MATH_ADVANCED_KB = {
  trigonometry: 'Trigonometry studies the relationship between angles and sides in triangles.\n\nSOH-CAH-TOA (for right triangles):\n• sin θ = Opposite / Hypotenuse\n• cos θ = Adjacent / Hypotenuse\n• tan θ = Opposite / Adjacent\n\nCommon angle values:\n| Angle | sin   | cos   | tan  |\n|-------|-------|-------|------|\n| 0°    | 0     | 1     | 0    |\n| 30°   | 1/2   | √3/2  | 1/√3 |\n| 45°   | √2/2  | √2/2  | 1    |\n| 60°   | √3/2  | 1/2   | √3   |\n| 90°   | 1     | 0     | undef|\n\nPythagorean Identity: sin²θ + cos²θ = 1',

  logarithm: 'A logarithm answers: "To what power must the base be raised to get this number?"\n\nlog_b(x) = y means b^y = x\n\nExamples:\n• log₁₀(100) = 2 because 10² = 100\n• log₂(8) = 3 because 2³ = 8\n• ln(e) = 1 (natural log, base = e ≈ 2.718)\n\nKey Rules:\n• Product: log(ab) = log(a) + log(b)\n• Quotient: log(a/b) = log(a) - log(b)\n• Power: log(aⁿ) = n·log(a)\n• log_b(b) = 1 always\n• log_b(1) = 0 always',

  limits: 'A limit describes the value a function approaches as x approaches a value.\n\nNotation: lim(x→a) f(x) = L\n\nBasic examples:\n• lim(x→2) x² = 4 (just substitute)\n• lim(x→0) (sin x)/x = 1 (famous limit)\n\nLimit rules:\n• lim[f(x) + g(x)] = lim f(x) + lim g(x)\n• lim[f(x) × g(x)] = lim f(x) × lim g(x)\n• lim[c·f(x)] = c · lim f(x)\n\nIf substitution gives 0/0, use L\'Hôpital\'s Rule or factor and simplify.',

  derivative: 'A derivative measures how fast a function changes at any point — the instantaneous rate of change.\n\nNotation: f\'(x), dy/dx, or d/dx[f(x)]\n\nBasic Rules:\n• Constant: d/dx[c] = 0\n• Power Rule: d/dx[xⁿ] = n·xⁿ⁻¹\n• Sum Rule: d/dx[f+g] = f\' + g\'\n• Product Rule: d/dx[fg] = f\'g + fg\'\n• Chain Rule: d/dx[f(g(x))] = f\'(g(x))·g\'(x)\n\nExamples:\n• d/dx[x³] = 3x²\n• d/dx[5x² + 3x] = 10x + 3\n• d/dx[sin x] = cos x\n• d/dx[eˣ] = eˣ\n\nApplication: The derivative of position = velocity; of velocity = acceleration.',

  integral: 'An integral is the reverse of differentiation — it finds the area under a curve.\n\nIndefinite Integral (antiderivative):\n∫f(x)dx = F(x) + C (C = constant)\n\nBasic Rules:\n• ∫xⁿ dx = xⁿ⁺¹/(n+1) + C (n ≠ -1)\n• ∫eˣ dx = eˣ + C\n• ∫cos x dx = sin x + C\n• ∫sin x dx = -cos x + C\n\nDefinite Integral:\n∫[a→b] f(x)dx = F(b) - F(a) → gives the actual area\n\nExample: ∫₀² x² dx = [x³/3]₀² = 8/3 - 0 = 8/3',

  statistics: 'Key statistics concepts:\n\nMeasures of spread:\n• Range = max - min\n• Variance = average of squared deviations from the mean\n• Standard Deviation (σ) = √Variance\n  → Small σ = data clustered near mean\n  → Large σ = data spread out\n\nNormal Distribution (Bell Curve):\n• 68% of data falls within 1σ of the mean\n• 95% within 2σ\n• 99.7% within 3σ\n\nCorrelation: measures relationship strength between two variables (-1 to 1)\n• r = 1: perfect positive correlation\n• r = -1: perfect negative correlation\n• r = 0: no correlation',

  probability: 'Probability measures how likely an event is to occur.\n\nP(Event) = Number of favorable outcomes / Total outcomes\n\nRange: 0 (impossible) to 1 (certain)\n\nTypes:\n• Theoretical: based on math → P(heads) = 1/2\n• Experimental: based on trials\n\nRules:\n• P(A or B) = P(A) + P(B) - P(A and B)\n• P(A and B) = P(A) × P(B) [if independent]\n• P(not A) = 1 - P(A)\n\nCombinations & Permutations:\n• Permutation (order matters): P(n,r) = n!/(n-r)!\n• Combination (order doesn\'t matter): C(n,r) = n!/[r!(n-r)!]',

  systems_of_equations: 'A system of equations has two or more equations with the same variables.\n\nMethods to solve:\n\n1. Substitution:\n   • Solve one equation for one variable\n   • Substitute into the other equation\n   Example: x + y = 5 and 2x - y = 1\n   → y = 5 - x → 2x - (5-x) = 1 → 3x = 6 → x = 2, y = 3\n\n2. Elimination:\n   • Add or subtract equations to eliminate one variable\n   Example: 3x + 2y = 12 and x - 2y = 4\n   → Add: 4x = 16 → x = 4 → y = 0\n\n3. Graphing: plot both lines; the intersection is the solution.',

  exponents: 'Exponent Rules:\n\n• Product Rule: aᵐ × aⁿ = aᵐ⁺ⁿ\n• Quotient Rule: aᵐ / aⁿ = aᵐ⁻ⁿ\n• Power Rule: (aᵐ)ⁿ = aᵐⁿ\n• Zero Exponent: a⁰ = 1 (a ≠ 0)\n• Negative Exponent: a⁻ⁿ = 1/aⁿ\n• Fractional Exponent: a^(1/n) = ⁿ√a\n\nExamples:\n• 2³ × 2² = 2⁵ = 32\n• x⁵ / x² = x³\n• (3²)³ = 3⁶ = 729\n• 5⁰ = 1\n• 4^(1/2) = √4 = 2',
};

// ── Chemistry KB ─────────────────────────────────────────────────────────────
const CHEMISTRY_KB = {
  periodic_table: 'The Periodic Table organizes all 118 known elements by atomic number.\n\nKey features:\n• Rows = Periods (elements have same number of electron shells)\n• Columns = Groups/Families (elements have similar chemical properties)\n• Metals (left side): conduct electricity, shiny, malleable\n• Non-metals (right side): poor conductors, often gases\n• Metalloids (staircase): properties of both\n\nGroups to know:\n• Group 1 – Alkali Metals (Li, Na, K) — very reactive\n• Group 17 – Halogens (F, Cl, Br) — highly reactive non-metals\n• Group 18 – Noble Gases (He, Ne, Ar) — very stable, unreactive\n\nFirst 20 elements: H, He, Li, Be, B, C, N, O, F, Ne, Na, Mg, Al, Si, P, S, Cl, Ar, K, Ca',

  chemical_bonds: 'Chemical bonds hold atoms together in molecules:\n\n1. Ionic Bond\n   • Metal + Non-metal\n   • One atom transfers electrons to another\n   • Forms positive and negative ions (cations and anions)\n   • Example: NaCl (table salt) — Na⁺ and Cl⁻\n\n2. Covalent Bond\n   • Non-metal + Non-metal\n   • Atoms share electrons\n   • Example: H₂O, CO₂, O₂\n\n3. Metallic Bond\n   • Metal + Metal\n   • Electrons are shared in a "sea" — explains electrical conductivity\n\nMemory tip: "Leo the lion says GER" — Lose Electrons Oxidized, Gain Electrons Reduced',

  acids_bases: 'Acids and Bases:\n\nAcid: substance that releases H⁺ ions (protons)\n• pH < 7\n• Tastes sour, conducts electricity\n• Examples: HCl (stomach acid), H₂SO₄, vinegar (acetic acid)\n\nBase (Alkali): substance that accepts H⁺ ions or releases OH⁻\n• pH > 7\n• Feels slippery, tastes bitter\n• Examples: NaOH, Mg(OH)₂ (antacid), ammonia, baking soda\n\npH Scale: 0–14\n• 0–6: Acidic (0 = strongest acid)\n• 7: Neutral (pure water)\n• 8–14: Basic (14 = strongest base)\n\nNeutralization: Acid + Base → Salt + Water\n  HCl + NaOH → NaCl + H₂O',

  stoichiometry: 'Stoichiometry uses a balanced chemical equation to calculate how much of each substance is involved in a reaction.\n\nSteps:\n1. Write and balance the equation\n2. Convert given quantity to moles (divide by molar mass)\n3. Use mole ratio from equation\n4. Convert back to grams or liters if needed\n\nExample: How much H₂O forms from 4g of H₂?\n• Equation: 2H₂ + O₂ → 2H₂O\n• 4g H₂ ÷ 2g/mol = 2 mol H₂\n• 2 mol H₂ × (2 mol H₂O / 2 mol H₂) = 2 mol H₂O\n• 2 mol H₂O × 18g/mol = 36g H₂O\n\nMole = 6.022 × 10²³ particles (Avogadro\'s number)',

  organic_chemistry: 'Organic chemistry studies carbon-containing compounds.\n\nFunctional Groups (key groups that determine chemical behavior):\n• Alkane: C-C single bonds only (CH₄ methane, C₂H₆ ethane)\n• Alkene: contains C=C double bond (C₂H₄ ethylene)\n• Alkyne: contains C≡C triple bond (C₂H₂ acetylene)\n• Alcohol: –OH group (ethanol, C₂H₅OH — found in beverages)\n• Carboxylic acid: –COOH (acetic acid in vinegar)\n• Ester: –COO– (found in fruits and perfumes)\n• Amine: –NH₂ (found in amino acids)\n\nBiomolecules (organic molecules in living things):\n• Carbohydrates: sugars and starches (C, H, O)\n• Proteins: made of amino acids\n• Lipids: fats and oils\n• Nucleic acids: DNA, RNA',

  chemical_reactions: 'Types of Chemical Reactions:\n\n1. Synthesis (Combination): A + B → AB\n   Example: 2H₂ + O₂ → 2H₂O\n\n2. Decomposition: AB → A + B\n   Example: 2H₂O → 2H₂ + O₂\n\n3. Single Displacement: A + BC → AC + B\n   Example: Zn + H₂SO₄ → ZnSO₄ + H₂\n\n4. Double Displacement: AB + CD → AD + CB\n   Example: NaCl + AgNO₃ → AgCl + NaNO₃\n\n5. Combustion: Fuel + O₂ → CO₂ + H₂O + energy\n   Example: CH₄ + 2O₂ → CO₂ + 2H₂O\n\nBalancing equations: number of atoms of each element must be equal on both sides.',
};

// ── Advanced Physics KB ───────────────────────────────────────────────────────
const PHYSICS_KB = {
  kinematics: 'Kinematics describes motion without asking why it happens.\n\nKey Variables:\n• d = displacement (m)\n• v = velocity (m/s), v₀ = initial velocity\n• a = acceleration (m/s²)\n• t = time (s)\n\nThe 4 Kinematic Equations:\n1. v = v₀ + at\n2. d = v₀t + ½at²\n3. v² = v₀² + 2ad\n4. d = (v + v₀)t / 2\n\nFree Fall: object falls under gravity alone\n• a = 9.8 m/s² downward\n• If dropped from rest: v₀ = 0\n\nExample: A ball is dropped from 45m. How long does it fall?\n• d = ½at² → 45 = ½(9.8)t² → t = 3 seconds',

  work_energy: 'Work and Energy:\n\nWork (W) = Force × displacement × cos θ\n• Unit: Joule (J)\n• No displacement = no work done!\n\nEnergy types:\n• Kinetic Energy (KE) = ½mv² (energy of motion)\n• Potential Energy (PE) = mgh (energy of position)\n• Total Mechanical Energy = KE + PE (conserved without friction)\n\nWork-Energy Theorem: W_net = ΔKE\n\nPower (P) = Work / time = W/t\n• Unit: Watt (W) = J/s\n• 1 horsepower = 746 W\n\nEfficiency = (useful energy output / total energy input) × 100%',

  waves: 'Waves transfer energy without transferring matter.\n\nTypes:\n• Transverse: particles move perpendicular to wave direction (light, water waves)\n• Longitudinal: particles move parallel to wave direction (sound waves)\n\nKey Properties:\n• Wavelength (λ): distance between identical points\n• Frequency (f): number of waves per second (Hz)\n• Period (T): time for one complete wave T = 1/f\n• Wave speed: v = fλ\n• Amplitude: maximum displacement from rest position\n\nSound in air: ~340 m/s\nLight in vacuum: 3 × 10⁸ m/s (c)\n\nElectromagnetic spectrum (low → high frequency):\nRadio → Microwave → Infrared → Visible → Ultraviolet → X-ray → Gamma',

  electricity: 'Electric Charge and Current:\n\n• Electric charge measured in Coulombs (C)\n• Positive charge: protons; Negative charge: electrons\n• Opposite charges attract; like charges repel\n• Coulomb\'s Law: F = k(q₁q₂)/r²\n\nElectric Current (I): flow of charge, measured in Amperes (A)\n\nOhm\'s Law: V = IR\n• V = Voltage (Volts) — electrical pressure\n• I = Current (Amps) — flow of electrons\n• R = Resistance (Ohms, Ω) — opposition to flow\n\nPower: P = IV = I²R = V²/R\n\nSeries Circuit: same current through all, resistances add\nParallel Circuit: same voltage across all, currents add',

  momentum: 'Momentum (p) = mass × velocity (p = mv)\n• Unit: kg·m/s\n\nLaw of Conservation of Momentum:\n• Total momentum before collision = Total momentum after collision\n• p₁ᵢ + p₂ᵢ = p₁f + p₂f (in absence of external forces)\n\nTypes of Collisions:\n• Elastic: both momentum AND kinetic energy conserved (billiard balls)\n• Inelastic: only momentum conserved; KE not conserved\n• Perfectly Inelastic: objects stick together after collision\n\nImpulse = Force × time = change in momentum (Δp)\n\nExample: A 5kg ball at 10m/s collides with a stationary 5kg ball.\n• If elastic: first ball stops, second moves at 10m/s\n• If perfectly inelastic: both move at 5m/s together',

  thermodynamics: 'Thermodynamics is the study of heat and energy transfer.\n\nTemperature scales:\n• Celsius (°C): 0°C = freezing, 100°C = boiling\n• Kelvin (K): K = °C + 273 (0 K = absolute zero)\n• Fahrenheit (°F): °F = (°C × 9/5) + 32\n\nHeat Transfer:\n• Conduction: heat transfer through direct contact (metals)\n• Convection: heat transfer through fluid movement (hot air rises)\n• Radiation: heat transfer through electromagnetic waves (sun\'s heat)\n\nLaws of Thermodynamics:\n1. Energy cannot be created or destroyed — only transformed\n2. Heat naturally flows from hot to cold\n3. At absolute zero (0 K), molecular motion stops',
};

// ── Advanced Biology KB ───────────────────────────────────────────────────────
const BIOLOGY_KB = {
  genetics: 'Genetics is the study of heredity — how traits pass from parents to offspring.\n\nKey Terms:\n• Gene: a segment of DNA that codes for a trait\n• Allele: a variant form of a gene (e.g., B = brown eyes, b = blue eyes)\n• Genotype: genetic makeup (BB, Bb, bb)\n• Phenotype: the physical expression (brown eyes, blue eyes)\n• Dominant allele: expressed even with one copy (B)\n• Recessive allele: only expressed with two copies (bb)\n• Homozygous: two identical alleles (BB or bb)\n• Heterozygous: two different alleles (Bb)\n\nMendel\'s Laws:\n1. Law of Segregation: alleles separate during gamete formation\n2. Law of Independent Assortment: genes for different traits sort independently',

  punnett_square: 'A Punnett Square predicts the probability of offspring genotypes.\n\nExample: Tall (T) is dominant over short (t). Two heterozygous parents (Tt × Tt):\n\n    T    t\nT | TT | Tt |\nt | Tt | tt |\n\nResults:\n• 25% TT (homozygous tall)\n• 50% Tt (heterozygous tall)\n• 25% tt (short)\n• Phenotype ratio: 3 tall : 1 short\n• Genotype ratio: 1:2:1\n\nFor sex-linked traits: males (XY) need only one copy of an X-linked recessive allele to show the trait (e.g., color blindness, hemophilia).',

  evolution: 'Evolution is the change in the genetic makeup of a population over time.\n\nDarwin\'s Theory of Natural Selection:\n1. Variation: individuals have different traits\n2. Inheritance: traits are passed to offspring\n3. Selection: some traits improve survival/reproduction\n4. Adaptation: favorable traits become more common over generations\n\nEvidence for evolution:\n• Fossil record\n• Comparative anatomy (homologous structures)\n• DNA similarities between species\n• Direct observation (antibiotic resistance)\n\nTypes of evolution:\n• Convergent: unrelated species develop similar traits (dolphins and fish)\n• Divergent: related species evolve differently (Darwin\'s finches)',

  human_body: 'Major organ systems of the human body:\n\n• Skeletal: 206 bones; support, protection, movement\n• Muscular: voluntary (skeletal), involuntary (cardiac, smooth)\n• Circulatory: heart, blood vessels, blood — transports oxygen and nutrients\n• Respiratory: lungs, trachea — gas exchange (O₂ in, CO₂ out)\n• Digestive: breaks down food — mouth → esophagus → stomach → intestines\n• Nervous: brain, spinal cord, nerves — control center\n• Endocrine: glands that produce hormones (insulin, adrenaline)\n• Immune: lymph nodes, white blood cells — fight infection\n• Excretory: kidneys, liver — removes waste\n• Reproductive: produces offspring\n\nBlood types: A, B, AB (universal recipient), O (universal donor)',

  ecology: 'Ecology studies how organisms interact with each other and their environment.\n\nLevels of organization:\nOrganism → Population → Community → Ecosystem → Biome → Biosphere\n\nBiomes (major climate-based ecosystems):\n• Tropical rainforest (high rainfall, high biodiversity)\n• Desert (low rainfall, extreme temperatures)\n• Grassland/Savanna (moderate rainfall)\n• Temperate forest (four seasons)\n• Tundra (frozen ground, minimal plant life)\n• Ocean (largest biome on Earth)\n\nPhilippine biodiversity:\n• The Philippines is a biodiversity hotspot\n• Home to endemic species like the Philippine Eagle, Tarsier, Tamaraw\n• Coral Triangle: world\'s most biodiverse marine area includes the Philippines\n\nEnvironmental concerns: deforestation, coral reef degradation, pollution, climate change',
};

// ── Advanced English KB ───────────────────────────────────────────────────────
const ENGLISH_ADVANCED_KB = {
  literary_devices: 'Literary devices are techniques writers use to convey meaning:\n\n• Alliteration: repeated initial consonant sounds ("Peter Piper picked")\n• Assonance: repeated vowel sounds ("The rain in Spain stays mainly")\n• Personification: giving human qualities to non-human things ("The moon smiled")\n• Irony: saying the opposite of what is meant (verbal), or unexpected outcomes (situational)\n• Foreshadowing: hints about future events\n• Flashback: returning to a past event\n• Symbolism: object represents something beyond its literal meaning (dove = peace)\n• Imagery: language that appeals to the senses ("The crisp autumn air smelled of cinnamon")\n• Allegory: a story where characters represent abstract ideas (Animal Farm)\n• Paradox: seemingly contradictory but possibly true ("Less is more")',

  essay_types: 'Types of Academic Essays:\n\n1. Argumentative/Persuasive\n   • Takes a clear stance on an issue\n   • Uses evidence and logic to convince the reader\n   • Acknowledges counterarguments\n\n2. Expository\n   • Explains or informs objectively\n   • No personal opinion — just facts\n   • Example: explaining how volcanoes form\n\n3. Narrative\n   • Tells a story (can be personal)\n   • Has plot, characters, setting, conflict, resolution\n\n4. Descriptive\n   • Paints a vivid picture using sensory details\n   • "Show, don\'t tell"\n\n5. Compare and Contrast\n   • Examines similarities and differences\n   • Block method (AAABBB) or Point-by-point (ABABAB)\n\n6. Cause and Effect\n   • Explores why something happened and its consequences',

  thesis_statement: 'A thesis statement is the central argument of your essay — usually the last sentence of the introduction.\n\nA strong thesis:\n✅ Makes a specific, debatable claim\n✅ Tells the reader what the essay will argue\n✅ Can be supported with evidence\n\nWeak: "Social media is bad."\nStrong: "The unregulated use of social media by teenagers leads to increased rates of anxiety, depression, and reduced academic performance."\n\nFormula: [Topic] + [Your claim/position] + [Why/How]\n\nFor argumentative essays, anticipate the opposition:\n"Although some argue that [counterargument], [your thesis] because [reasons]."',

  grammar_rules: 'Essential English Grammar Rules:\n\n1. Sentence structure: Every sentence needs a subject and a verb.\n   ✅ "The student studies hard." ❌ "The student." (fragment)\n\n2. Run-on sentences: Don\'t join independent clauses with just a comma (comma splice).\n   ❌ "I love math, I study every day."\n   ✅ "I love math, so I study every day." OR "I love math; I study every day."\n\n3. Pronoun-antecedent agreement: Pronoun must match its noun.\n   ❌ "Everyone brought their lunch." (traditionally, "his or her")\n   ✅ "The students brought their lunches."\n\n4. Apostrophes:\n   • Possession: Maria\'s book, the students\' desks\n   • Contractions: it\'s (it is), they\'re (they are)\n   • NO apostrophe for plurals: "The 1990s were eventful."\n\n5. Than vs. Then:\n   • Than = comparison ("She is taller than me.")\n   • Then = time/sequence ("We ate, then we slept.")',

  research_writing: 'Research/Academic Writing Guide:\n\nStructure of a research paper:\n1. Abstract: brief summary of the entire paper\n2. Introduction: background, problem statement, thesis\n3. Review of Related Literature (RRL): what others have found\n4. Methodology: how the research was conducted\n5. Results: what was found\n6. Discussion: interpretation and implications\n7. Conclusion: summary and recommendations\n8. References/Bibliography\n\nCitation Formats:\n• APA (social sciences): Author, A. (Year). Title. Publisher.\n• MLA (humanities): Author. "Title." Publisher, Year.\n• Chicago: Footnotes or endnotes system\n\nAvoiding plagiarism:\n• Paraphrase and cite sources\n• Use quotation marks for direct quotes\n• Create a proper bibliography',

  literature: 'Approaches to Literary Analysis:\n\n• Theme: the central message or insight about life\n• Character Analysis: traits, motivations, development (dynamic vs. static)\n• Setting: time, place, and atmosphere — how it affects the story\n• Point of View:\n  - 1st person: narrator is a character ("I saw it happen")\n  - 3rd person limited: narrator knows one character\'s thoughts\n  - 3rd person omniscient: narrator knows all characters\n• Conflict types:\n  - Man vs. Man, Man vs. Nature, Man vs. Society, Man vs. Self\n• Plot diagram: Exposition → Rising Action → Climax → Falling Action → Resolution\n\nNotable Philippine Literature:\n• Jose Rizal: Noli Me Tangere, El Filibusterismo\n• Francisco Balagtas: Florante at Laura\n• Nick Joaquin: Portrait of the Artist as Filipino',
};

// ── Philippine History KB ─────────────────────────────────────────────────────
const PH_HISTORY_KB = {
  precolonial: 'Pre-colonial Philippines (before 1565):\n\nSocial Structure:\n• Barangay: basic political unit, led by a Datu\n• Classes: Datu (chief), Maharlika (freemen/warriors), Timawa (freemen), Alipin (dependents)\n\nEconomy:\n• Barter trading with China, Japan, Borneo, India\n• Agriculture (rice, root crops), fishing, weaving, jewelry-making\n\nReligion:\n• Animism: belief that spirits inhabit natural objects\n• Influence from Hindu-Buddhist kingdoms\n• Islam spread to Mindanao and Sulu (13th–15th century)\n\nWriting System:\n• Baybayin — indigenous script used before Spanish colonization\n• Written on perishable materials (bamboo, leaves)\n\nThe Philippines had trade relations with China (Song and Ming dynasties) centuries before Spanish arrival.',

  spanish_era: 'Spanish Colonial Period (1565–1898):\n\n1521: Magellan arrives; Battle of Mactan — Lapu-Lapu defeats Magellan\n1565: Miguel López de Legazpi establishes first permanent Spanish settlement in Cebu\n1571: Manila becomes capital of the Spanish colony\n\nSpanish impacts:\n• Christianity (Catholicism) introduced and spread\n• Encomienda system: Spaniards taxed and controlled large land areas\n• Reducción: forced resettlement into towns around a church (the plaza complex)\n• Introduction of public schools and universities (UST founded 1611)\n• Galleon Trade: Manila-Acapulco route, 1565–1815\n\nResistance:\n• Dagami Revolt (1565), Tamblot Revolt (1621), Diego Silang Revolt (1762)\n• Gomburza (1872): Fathers Gomez, Burgos, Zamora — executed; inspired Rizal\n• Katipunan (1892): secret revolutionary society founded by Andres Bonifacio',

  american_era: 'American Colonial Period (1898–1946):\n\n1898: Spanish-American War → Spain cedes Philippines to the US for $20 million (Treaty of Paris)\n1899–1902: Philippine-American War — Filipinos resist American rule\n\nAmerican contributions:\n• Public education system — free primary education for all\n• English as medium of instruction (Thomasites — American teachers)\n• Democratic institutions (Philippine Commission, later Philippine Commonwealth)\n• Infrastructure: roads, bridges, telegraph\n• Public health: reduction of diseases, vaccination programs\n\n1935: Philippine Commonwealth established; Manuel Quezon becomes president\n1941–1945: Japanese occupation during World War II\n• Bataan Death March (1942)\n• Battle for Manila (1945) — most destroyed city after Warsaw\n\n1946: July 4 — Philippine Independence proclaimed',

  independence: 'Post-Independence Philippines (1946–present):\n\n1946–1972: Republic era — reconstruction, Huk Rebellion, economic development\n\n1972–1986: Marcos Dictatorship\n• Ferdinand Marcos declares Martial Law (September 21, 1972)\n• Suspension of civil liberties, military rule, media control\n• Ninoy Aquino assassination (August 21, 1983)\n\n1986: EDSA People Power Revolution (February 22–25)\n• Peaceful uprising ousts Marcos\n• Corazon Aquino becomes president\n• Considered one of the most successful nonviolent revolutions in history\n\n1987: New Philippine Constitution ratified\n\nKey post-EDSA presidents:\n• Corazon Aquino (1986–1992)\n• Fidel Ramos (1992–1998)\n• Joseph Estrada (1998–2001)\n• Gloria Macapagal-Arroyo (2001–2010)\n• Benigno Aquino III (2010–2016)\n• Rodrigo Duterte (2016–2022)\n• Ferdinand Marcos Jr. (2022–present)',

  rizal: 'Jose Rizal — Philippine National Hero:\n\nBorn: June 19, 1861, Calamba, Laguna\nExecuted: December 30, 1896, Bagumbayan (Luneta), Manila\n\nAchievements:\n• Ophthalmologist, writer, poet, sculptor, naturalist, polyglot (spoke ~22 languages)\n• Founded La Liga Filipina (1892) — civic organization for reform\n\nMajor Works:\n• Noli Me Tangere (1887) — "Touch Me Not"; exposes abuses of Spanish clergy and colonial system\n• El Filibusterismo (1891) — darker sequel; themes of revolution and social injustice\n• Mi Último Adiós — farewell poem written the night before his execution\n\nRizal\'s impact:\n• Inspired the Katipunan revolution\n• Symbol of peaceful reform through education and writing\n• RA 1425 (Rizal Law) requires Philippine schools to teach Rizal\'s works',

  world_history: 'Key World History Events:\n\nAncient Civilizations:\n• Mesopotamia (3000 BCE): first civilization, writing, laws (Code of Hammurabi)\n• Egypt: pyramids, hieroglyphics, pharaohs\n• Greece: democracy, philosophy (Socrates, Plato, Aristotle), Olympics\n• Rome: republic → empire, Roman law, spread of Christianity\n\nMedieval Period (500–1500 CE):\n• Feudalism in Europe\n• Islamic Golden Age: advances in science, medicine, mathematics\n• Mongol Empire (1206–1368): largest contiguous land empire\n\nModern Era:\n• Renaissance (1300s–1600s): rebirth of arts and science\n• Age of Exploration (1400s–1600s): Magellan, Columbus\n• Industrial Revolution (1760s–1840s): machines replace manual labor\n• World War I (1914–1918), World War II (1939–1945)\n• Cold War (1947–1991): US vs. USSR\n• United Nations founded (1945)',
};

// ── Economics & Social Studies KB ────────────────────────────────────────────
const SOCIAL_STUDIES_KB = {
  economics: 'Basic Economics:\n\nSupply and Demand:\n• Law of Demand: as price increases, quantity demanded decreases (inverse relationship)\n• Law of Supply: as price increases, quantity supplied increases (direct relationship)\n• Equilibrium: price where supply equals demand\n\nTypes of economies:\n• Market/Capitalist: private ownership, price system determines production\n• Command/Socialist: government controls production and prices\n• Mixed: combination of market and government intervention\n\nMacroeconomic concepts:\n• GDP (Gross Domestic Product): total value of goods/services produced in a country in a year\n• Inflation: general increase in prices over time, decreasing purchasing power\n• Unemployment: people actively seeking work but cannot find it\n• Interest rate: cost of borrowing money (set by central bank)\n\nIn the Philippines: Bangko Sentral ng Pilipinas (BSP) manages monetary policy.',

  government: 'Philippine Government:\n\nForm: Unitary presidential republic\n\n3 Branches:\n• Executive: President (6-year term, no re-election), Vice President, Cabinet\n• Legislative: Congress = Senate (24 senators, 6-year term) + House of Representatives\n• Judicial: Supreme Court (Chief Justice + 14 Associate Justices)\n\nConstitution: 1987 Constitution (ratified after Marcos era)\n\nLocal Government:\n• Province → City/Municipality → Barangay\n\nCivil Service: professional government employees\n\nTypes of government worldwide:\n• Democracy: power from the people\n• Monarchy: hereditary ruler (constitutional or absolute)\n• Republic: elected representatives\n• Dictatorship/Autocracy: single ruler with unlimited power\n• Theocracy: ruled by religious law (e.g., Iran)',
};

const initializeAI = () => {
  console.log('Hugging Face AI service initialized');
  if (!process.env.HUGGINGFACE_TOKEN) {
    console.warn('Warning: HUGGINGFACE_TOKEN not set. Using local knowledge base only.');
  }
};

function detectSubject(question, selectedSubject) {
  const lowerQuestion = question.toLowerCase();
  const normalized = (selectedSubject || '').toLowerCase();

  if (subjects.includes(normalized) && normalized !== 'general') return normalized;

  if (/[+\-*\/=]/.test(lowerQuestion) || /\b\d+\b/.test(lowerQuestion) ||
      lowerQuestion.includes('math') || lowerQuestion.includes('algebra') ||
      lowerQuestion.includes('fraction') || lowerQuestion.includes('percent') ||
      lowerQuestion.includes('equation') || lowerQuestion.includes('calculate') ||
      lowerQuestion.includes('solve') || lowerQuestion.includes('geometry')) {
    return 'math';
  }

  if (lowerQuestion.includes('science') || lowerQuestion.includes('photosynthesis') ||
      lowerQuestion.includes('evaporation') || lowerQuestion.includes('water cycle') ||
      lowerQuestion.includes('cell') || lowerQuestion.includes('dna') ||
      lowerQuestion.includes('gravity') || lowerQuestion.includes('newton') ||
      lowerQuestion.includes('ecosystem') || lowerQuestion.includes('volcano') ||
      lowerQuestion.includes('earthquake') || lowerQuestion.includes('atom') ||
      lowerQuestion.includes('molecule') || lowerQuestion.includes('mitosis') ||
      lowerQuestion.includes('chlorophyll')) {
    return 'science';
  }

  if (lowerQuestion.includes('grammar') || lowerQuestion.includes('essay') ||
      lowerQuestion.includes('sentence') || lowerQuestion.includes('english') ||
      lowerQuestion.includes('metaphor') || lowerQuestion.includes('simile') ||
      lowerQuestion.includes('verb') || lowerQuestion.includes('noun') ||
      lowerQuestion.includes('tense') || lowerQuestion.includes('figurative')) {
    return 'english';
  }

  if (lowerQuestion.includes('filipino') || lowerQuestion.includes('tagalog') ||
      lowerQuestion.includes('salita') || lowerQuestion.includes('kahulugan') ||
      lowerQuestion.includes('ibig sabihin') || lowerQuestion.includes('pangngalan') ||
      lowerQuestion.includes('pandiwa') || lowerQuestion.includes('pang-uri') ||
      lowerQuestion.includes('panghalip') || lowerQuestion.includes('pangatnig') ||
      lowerQuestion.includes('tayutay') || lowerQuestion.includes('metapora') ||
      lowerQuestion.includes('simile') && lowerQuestion.includes('halimbawa') ||
      lowerQuestion.includes('pangungusap') || lowerQuestion.includes('pautos') ||
      lowerQuestion.includes('pasalaysay') || lowerQuestion.includes('bayani') ||
      lowerQuestion.includes('pilipinas') || lowerQuestion.includes('wika')) {
    return 'filipino';
  }

  return 'general';
}

function detectQuestionType(question) {
  const lowerQuestion = question.toLowerCase();
  if (lowerQuestion.includes('example') || lowerQuestion.includes('halimbawa') || lowerQuestion.includes('sample')) return 'example';
  if (lowerQuestion.includes('explain') || lowerQuestion.includes('paliwanag') ||
      lowerQuestion.includes('why') || lowerQuestion.includes('how') ||
      lowerQuestion.includes('bakit') || lowerQuestion.includes('paano')) return 'explanation';
  if (lowerQuestion.startsWith('what is') || lowerQuestion.startsWith('ano ang') ||
      lowerQuestion.startsWith('what are') || lowerQuestion.includes('define') ||
      lowerQuestion.includes('definition') || lowerQuestion.includes('kahulugan') ||
      lowerQuestion.includes('ibig sabihin')) return 'definition';
  return 'general';
}

function detectSentiment(question) {
  const lowerQuestion = question.toLowerCase();
  if (lowerQuestion.includes("don't get") || lowerQuestion.includes('confused') ||
      lowerQuestion.includes('nalilito') || lowerQuestion.includes('di ko gets') ||
      lowerQuestion.includes('hindi ko gets') || lowerQuestion.includes('hirap') ||
      lowerQuestion.includes("don't understand") || lowerQuestion.includes('do not understand') ||
      lowerQuestion.includes('i dont understand') || lowerQuestion.includes('i do not understand') ||
      lowerQuestion.includes('hindi ko maintindihan') || lowerQuestion.includes('simplify') ||
      lowerQuestion.includes('make it simple')) return 'confused';
  if (lowerQuestion.includes('frustrated') || lowerQuestion.includes('nakakainis') ||
      lowerQuestion.includes('ang hirap') || lowerQuestion.includes('i give up') ||
      lowerQuestion.includes('hindi ko kaya')) return 'frustrated';
  return 'neutral';
}

async function generateResponse(question, selectedSubject) {
  const category = detectSubject(question, selectedSubject);
  const questionType = detectQuestionType(question);
  const sentiment = detectSentiment(question);
  const lowerQuestion = question.toLowerCase();

  const supportivePrefix = (sentiment === 'confused' || sentiment === 'frustrated')
    ? "Let's break it down simply. "
    : '';

  // Try local knowledge base first
  const specificAnswer = findInKB(lowerQuestion);
  if (specificAnswer) {
    return { category, questionType, sentiment, response: supportivePrefix + specificAnswer };
  }

  // Try HuggingFace as fallback for truly unknown questions
  try {
    const token = process.env.HUGGINGFACE_TOKEN;
    if (!token) return { category, questionType, sentiment, response: getSubjectFallback(category, supportivePrefix) };

    const API_URL = 'https://api-inference.huggingface.co/models/facebook/bart-large-cnn';
    const prompt = `This is an educational explanation for a Filipino student: ${question}. Subject: ${category}.`;

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ inputs: prompt, options: { wait_for_model: false } })
    });

    if (response.ok) {
      const result = await response.json();
      if (result && result[0] && result[0].generated_text && result[0].generated_text.length > 20) {
        return { category, questionType, sentiment, response: result[0].generated_text };
      }
    }
  } catch (error) {
    console.error('HuggingFace API error:', error.message);
  }

  return { category, questionType, sentiment, response: getSubjectFallback(category, supportivePrefix) };
}

function getSubjectFallback(category, prefix = '') {
  const fallbacks = {
    science: `${prefix}I can help with Science! Try asking about:\n• Photosynthesis, Water Cycle, or States of Matter\n• Newton's Laws, Kinematics, or Work & Energy\n• Cells, DNA, Genetics, or Evolution\n• Chemistry: Acids/Bases, Periodic Table, Chemical Bonds\n• Physics: Electricity, Waves, Thermodynamics\n• Volcanoes and Earthquakes in the Philippines`,
    math: `${prefix}I can help with Math! Try asking about:\n• Algebra, Quadratic Equations, Systems of Equations\n• Trigonometry (SOH-CAH-TOA, sin/cos/tan)\n• Derivatives and Integrals (Calculus)\n• Logarithms and Exponents\n• Probability, Statistics, Standard Deviation\n• Pythagorean Theorem, Area, Perimeter`,
    english: `${prefix}I can help with English! Try asking about:\n• Literary Devices (metaphor, simile, alliteration, symbolism)\n• Essay Types (argumentative, expository, narrative)\n• Thesis Statements and Essay Structure\n• Grammar Rules (subject-verb agreement, apostrophes)\n• Research Paper Writing and Citations\n• Literary Analysis (theme, plot, character, point of view)`,
    filipino: `${prefix}Makakatulong ako sa Filipino! Subukan mong magtanong tungkol sa:\n• Mga bahagi ng salita (pangngalan, pandiwa, pang-uri)\n• Mga uri ng pangungusap (pasalaysay, patanong, pautos, padamdam)\n• Tayutay (simile, metapora, personipikasyon)\n• Kahulugan ng mga salita sa Filipino`,
    general: `${prefix}I'm here to help you study! I can answer questions about:\n\n📐 **Math**: Algebra, Trigonometry, Calculus, Statistics, Probability\n🧪 **Science**: Biology, Chemistry, Physics, Earth Science\n📖 **English**: Grammar, Essay Writing, Literary Analysis, Research Writing\n🌺 **Filipino**: Grammar, Tayutay, Philippine Literature\n📜 **History**: Philippine History, World History, Jose Rizal\n💰 **Social Studies**: Economics, Philippine Government\n\nTry asking a specific question about any of these topics!`,
  };
  return fallbacks[category] || fallbacks.general;
}

module.exports = { initializeAI, generateResponse, detectSubject, detectQuestionType, detectSentiment };
