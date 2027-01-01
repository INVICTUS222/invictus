// INVICTUS interactive learning simulations (standalone module).
//
// Six genuinely interactive, offline explorers: human body, cell,
// chemistry, molecules, solar system and a photosynthesis / leaf
// biology model. Vanilla JS, inline SVG + canvas, no dependencies and
// no external assets. Render functions are pure string builders (they
// never touch the DOM); bindStudySims() wires events after the HTML is
// in the page and owns every animation handle so nothing leaks.
//
// Coordinator integration:
//   1. Append STUDY_SIMS_CSS to the app stylesheet (all classes are
//      prefixed `sim-`).
//   2. Keep one plain state object, e.g. const simUi = {};
//      html = renderStudySim(simId, simUi);
//      after inserting: bindStudySims(rootEl, simUi, rerender);
//      where rerender() re-renders the current sim and rebinds.
//   3. Call stopStudySimAnimations() when leaving the study screen.
//   4. studySimQuiz(simId) / studySimFacts(simId) feed quiz & notes UI.

const STUDY_SIMS = [
  { id: 'human-body', label: 'Human Body Explorer', caption: 'Tap organs and body systems to see what each one does.' },
  { id: 'cell', label: 'Cell Explorer', caption: 'Compare animal and plant cells, organelle by organelle.' },
  { id: 'chemistry', label: 'Chemistry Explorer', caption: 'Elements, the pH scale and states of matter you can play with.' },
  { id: 'molecule', label: 'Molecule Explorer', caption: 'Drag to rotate real molecules in 3D-style ball-and-stick view.' },
  { id: 'solar-system', label: 'Solar System Explorer', caption: 'Watch the eight planets orbit and tap one for its facts.' },
  { id: 'biology', label: 'Photosynthesis Lab', caption: 'Change sunlight, CO₂ and water, then explore inside a leaf.' },
];

// Escape every piece of text that reaches HTML. Uses the app-wide
// escapeHtml() when the coordinator has loaded it, otherwise a local
// equivalent with identical behaviour.
function simEsc(value) {
  if (typeof escapeHtml === 'function') return escapeHtml(value);
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STUDY_SIMS_CSS = `
.sim-wrap{--sim-bg:#0b0614;--sim-panel:#170d2b;--sim-panel2:#20123d;--sim-line:#3b2566;
--sim-text:#f3efff;--sim-muted:#b9a8e3;--sim-accent:#a855f7;--sim-accent2:#7c3aed;
--sim-good:#34d399;--sim-warn:#fbbf24;color:var(--sim-text);background:radial-gradient(120% 140% at 50% 0%,#241040 0%,var(--sim-bg) 62%);
border:1px solid var(--sim-line);border-radius:20px;padding:16px;font-family:inherit;box-sizing:border-box}
.sim-wrap *{box-sizing:border-box}
.sim-title{margin:0 0 4px;font-size:1.25rem;font-weight:800;letter-spacing:.01em}
.sim-caption{margin:0 0 14px;color:var(--sim-muted);font-size:.9rem;line-height:1.45}
.sim-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.sim-chip{appearance:none;border:1px solid var(--sim-line);background:var(--sim-panel);
color:var(--sim-text);border-radius:999px;padding:8px 14px;font-size:.85rem;font-weight:600;
cursor:pointer;min-height:40px;transition:background .15s,border-color .15s,transform .1s}
.sim-chip:hover{border-color:var(--sim-accent)}
.sim-chip:active{transform:scale(.97)}
.sim-chip.sim-on{background:linear-gradient(135deg,var(--sim-accent2),var(--sim-accent));
border-color:transparent;color:#fff;box-shadow:0 4px 16px rgba(168,85,247,.45)}
.sim-stage{background:linear-gradient(180deg,var(--sim-panel2),var(--sim-panel));
border:1px solid var(--sim-line);border-radius:16px;padding:12px;margin:0 0 12px;text-align:center}
.sim-stage svg{max-width:100%;height:auto;display:block;margin:0 auto}
.sim-canvas{width:100%;max-width:420px;aspect-ratio:1/1;display:block;margin:0 auto;
border-radius:12px;background:#07030f;touch-action:none}
.sim-canvas-wide{aspect-ratio:4/3}
.sim-panel{background:var(--sim-panel);border:1px solid var(--sim-line);border-radius:16px;
padding:14px 16px;margin:0 0 12px;text-align:left}
.sim-panel h3{margin:0 0 2px;font-size:1.05rem}
.sim-panel p{margin:6px 0 0;color:var(--sim-muted);line-height:1.55;font-size:.92rem}
.sim-tag{display:inline-block;font-size:.7rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
color:#e9d5ff;background:rgba(168,85,247,.22);border:1px solid rgba(168,85,247,.5);
border-radius:999px;padding:2px 9px;margin-bottom:6px}
.sim-fact{border-left:3px solid var(--sim-accent);padding-left:10px}
.sim-part{cursor:pointer;outline:none}
.sim-part:focus-visible .sim-part-shape,.sim-part:hover .sim-part-shape{stroke:#fff;stroke-width:2.5}
.sim-dim{opacity:.14}
.sim-selected .sim-part-shape{stroke:#fff;stroke-width:3;filter:drop-shadow(0 0 6px rgba(168,85,247,.9))}
.sim-label{fill:#e9d5ff;font-size:10px;font-weight:700;text-anchor:middle;pointer-events:none}
.sim-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px;margin:0 0 12px}
.sim-el{appearance:none;border:1px solid var(--sim-line);border-radius:10px;background:var(--sim-panel);
color:var(--sim-text);padding:6px 2px;cursor:pointer;min-height:56px;text-align:center}
.sim-el:hover{border-color:var(--sim-accent)}
.sim-el.sim-on{outline:2px solid #fff;box-shadow:0 0 0 3px rgba(168,85,247,.55)}
.sim-el-num{display:block;font-size:.62rem;color:var(--sim-muted)}
.sim-el-sym{display:block;font-size:1.05rem;font-weight:800;line-height:1.15}
.sim-el-name{display:block;font-size:.58rem;color:var(--sim-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sim-cat-alkali{background:#3b1030}.sim-cat-alkaline{background:#33204d}.sim-cat-transition{background:#2b1a4d}
.sim-cat-post{background:#1d2b4d}.sim-cat-metalloid{background:#123a3a}.sim-cat-nonmetal{background:#123324}
.sim-cat-halogen{background:#3a2f10}.sim-cat-noble{background:#101d3d}
.sim-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px}
.sim-btn{appearance:none;border:1px solid var(--sim-line);background:var(--sim-panel2);
color:var(--sim-text);border-radius:12px;padding:10px 16px;font-weight:700;cursor:pointer;min-height:44px}
.sim-btn:hover{border-color:var(--sim-accent)}
.sim-btn.sim-on{background:linear-gradient(135deg,var(--sim-accent2),var(--sim-accent));color:#fff;border-color:transparent}
.sim-slider{flex:1 1 160px;min-width:140px}
.sim-slider label{display:flex;justify-content:space-between;font-size:.85rem;font-weight:600;margin-bottom:6px}
.sim-slider output{color:#e9d5ff;font-variant-numeric:tabular-nums}
.sim-slider input[type=range]{width:100%;accent-color:var(--sim-accent);min-height:32px;cursor:pointer}
.sim-ph-bar{height:16px;border-radius:999px;margin:8px 0 4px;
background:linear-gradient(90deg,#ef4444,#f97316,#facc15,#22c55e,#14b8a6,#3b82f6,#8b5cf6)}
.sim-ph-marker{position:relative;height:0}
.sim-ph-marker span{position:absolute;top:-22px;transform:translateX(-50%);font-size:.75rem}
.sim-bar-row{display:grid;grid-template-columns:110px 1fr 52px;gap:10px;align-items:center;margin:8px 0;font-size:.88rem}
.sim-bar{height:14px;border-radius:999px;background:#0d0720;border:1px solid var(--sim-line);overflow:hidden}
.sim-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--sim-accent2),var(--sim-accent),#e879f9);
transition:width .25s ease}
.sim-bar-fill.sim-o2{background:linear-gradient(90deg,#0ea5e9,#22d3ee)}
.sim-equation{text-align:center;font-size:1.02rem;font-weight:700;background:#0d0720;
border:1px solid var(--sim-line);border-radius:12px;padding:12px 8px;margin:0 0 12px;overflow-x:auto;white-space:nowrap}
.sim-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:10px}
.sim-stat{background:#0d0720;border:1px solid var(--sim-line);border-radius:12px;padding:10px}
.sim-stat b{display:block;font-size:1rem}
.sim-stat span{font-size:.72rem;color:var(--sim-muted);text-transform:uppercase;letter-spacing:.06em}
.sim-legend{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;font-size:.85rem;margin-top:10px;color:var(--sim-muted)}
.sim-dot{display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:-2px;margin-right:5px;border:1px solid rgba(255,255,255,.55)}
.sim-note{font-size:.8rem;color:var(--sim-muted);line-height:1.5;margin:8px 0 0}
.sim-wrap button:focus-visible,.sim-wrap input:focus-visible{outline:3px solid #e9d5ff;outline-offset:2px}
@media (max-width:480px){.sim-wrap{padding:12px;border-radius:16px}.sim-bar-row{grid-template-columns:88px 1fr 46px}}
@media (prefers-reduced-motion:reduce){.sim-chip,.sim-bar-fill{transition:none}}
`;

// ---------------------------------------------------------------- data

const SIM_BODY_SYSTEMS = ['All', 'Nervous', 'Circulatory', 'Respiratory', 'Digestive', 'Urinary', 'Skeletal', 'Muscular'];

const SIM_BODY_PARTS = {
  brain: { name: 'Brain', system: 'Nervous', text: 'The control centre of the body. It receives signals from the senses, stores memories, plans movement and keeps processes like breathing and heartbeat running.', fact: 'Your brain contains about 86 billion neurons and uses roughly 20% of the energy your body spends at rest.' },
  heart: { name: 'Heart', system: 'Circulatory', text: 'A muscular pump with four chambers. The right side sends blood to the lungs to pick up oxygen; the left side pushes oxygen-rich blood to the whole body.', fact: 'At rest the heart beats about 60–100 times a minute and pumps roughly 7,500 litres of blood a day.' },
  lungs: { name: 'Lungs', system: 'Respiratory', text: 'Air travels down the windpipe into millions of tiny air sacs called alveoli. Oxygen passes into the blood there, and carbon dioxide passes out to be breathed away.', fact: 'Spread flat, the alveoli of both lungs would cover about 70 square metres — roughly half a tennis court.' },
  liver: { name: 'Liver', system: 'Digestive', text: 'The body’s chemical factory. It makes bile to help digest fats, stores glucose as glycogen, breaks down harmful substances and produces many blood proteins.', fact: 'The liver can regrow: even after losing a large part, the remaining tissue can restore its size.' },
  stomach: { name: 'Stomach', system: 'Digestive', text: 'A muscular bag that churns food and mixes it with hydrochloric acid and enzymes, turning a meal into a soupy liquid called chyme before it enters the small intestine.', fact: 'Stomach acid is strong enough to dissolve metal, so the stomach lining constantly renews itself.' },
  kidneys: { name: 'Kidneys', system: 'Urinary', text: 'Two bean-shaped filters. They remove urea and excess water and salts from the blood to make urine, keeping the body’s water and chemical balance steady.', fact: 'Together the kidneys filter about 180 litres of fluid a day, yet only about 1–2 litres leave as urine.' },
  bones: { name: 'Skeleton (Bones)', system: 'Skeletal', text: 'The framework that supports the body, protects organs (skull around the brain, ribs around heart and lungs), stores calcium and makes blood cells in the marrow.', fact: 'Adults have 206 bones; babies are born with about 300, some of which fuse as they grow.' },
  muscles: { name: 'Muscles', system: 'Muscular', text: 'Skeletal muscles pull on bones to move joints, usually working in opposing pairs — when the biceps contracts to bend the elbow, the triceps relaxes.', fact: 'There are more than 600 skeletal muscles, and the strongest by bite force is the jaw muscle, the masseter.' },
};

const SIM_CELL_ORGANELLES = {
  nucleus: { name: 'Nucleus', both: true, text: 'The control centre. It holds DNA — the instructions for building proteins and running the cell — and decides which genes are switched on.', fact: 'If stretched out, the DNA in one human cell would be about 2 metres long.' },
  mitochondria: { name: 'Mitochondria', both: true, text: 'The powerhouse. It carries out aerobic respiration, releasing energy from glucose as ATP, the cell’s usable energy currency.', fact: 'Mitochondria have their own small loop of DNA, a clue they were once free-living bacteria.' },
  ribosome: { name: 'Ribosomes', both: true, text: 'Tiny structures that build proteins by joining amino acids in the order coded by messenger RNA from the nucleus.', fact: 'A single cell can contain millions of ribosomes, each making proteins within seconds.' },
  membrane: { name: 'Cell Membrane', both: true, text: 'A thin, partially permeable barrier of fats and proteins. It controls what enters and leaves the cell — oxygen and glucose in, waste out.', fact: 'The membrane is only about 7 nanometres thick — roughly 10,000 times thinner than a hair.' },
  cytoplasm: { name: 'Cytoplasm', both: true, text: 'The jelly-like fluid filling the cell where most chemical reactions happen, including the first stage of respiration.', fact: 'Cytoplasm is mostly water, but it is packed with enzymes, salts and organelles.' },
  chloroplast: { name: 'Chloroplasts', plant: true, text: 'Green organelles containing chlorophyll. They trap sunlight for photosynthesis, making glucose and releasing oxygen.', fact: 'A leaf cell can hold 40–50 chloroplasts, which move within the cell to catch the best light.' },
  cellwall: { name: 'Cell Wall', plant: true, text: 'A tough outer layer of cellulose outside the membrane. It gives the plant cell a fixed shape and stops it bursting when full of water.', fact: 'Wood is mostly cell walls — cellulose is the most abundant organic material on Earth.' },
  vacuole: { name: 'Permanent Vacuole', plant: true, text: 'A large sac filled with cell sap. When full, it pushes the cytoplasm against the wall and keeps the cell firm (turgid), supporting the plant.', fact: 'In a mature plant cell the vacuole can take up to 90% of the cell’s volume.' },
};

// symbol, name, atomic number, mass, group/period note, category, fact
const SIM_ELEMENTS = [
  [1, 'H', 'Hydrogen', '1.008', 'Group 1 · Period 1', 'nonmetal', 'The lightest element and the most abundant in the universe; stars fuse it into helium.'],
  [2, 'He', 'Helium', '4.003', 'Group 18 · Period 1', 'noble', 'An unreactive noble gas used in balloons and to cool superconducting magnets.'],
  [3, 'Li', 'Lithium', '6.94', 'Group 1 · Period 2', 'alkali', 'The lightest metal; its ions move back and forth inside rechargeable batteries.'],
  [4, 'Be', 'Beryllium', '9.012', 'Group 2 · Period 2', 'alkaline', 'A stiff, light metal used in aerospace parts; its dust is toxic.'],
  [5, 'B', 'Boron', '10.81', 'Group 13 · Period 2', 'metalloid', 'A metalloid essential in borosilicate glass and detergents.'],
  [6, 'C', 'Carbon', '12.011', 'Group 14 · Period 2', 'nonmetal', 'Forms diamond, graphite and the backbone of every organic molecule.'],
  [7, 'N', 'Nitrogen', '14.007', 'Group 15 · Period 2', 'nonmetal', 'Makes up 78% of air and is essential for proteins and DNA.'],
  [8, 'O', 'Oxygen', '15.999', 'Group 16 · Period 2', 'nonmetal', 'Needed for respiration and burning; about 21% of the air.'],
  [9, 'F', 'Fluorine', '18.998', 'Group 17 · Period 2', 'halogen', 'The most reactive element; fluoride in toothpaste strengthens enamel.'],
  [10, 'Ne', 'Neon', '20.180', 'Group 18 · Period 2', 'noble', 'Glows orange-red in discharge tubes — the original neon sign.'],
  [11, 'Na', 'Sodium', '22.990', 'Group 1 · Period 3', 'alkali', 'A soft metal that reacts violently with water; with chlorine it forms table salt.'],
  [12, 'Mg', 'Magnesium', '24.305', 'Group 2 · Period 3', 'alkaline', 'Burns with a brilliant white flame and sits at the centre of chlorophyll.'],
  [13, 'Al', 'Aluminium', '26.982', 'Group 13 · Period 3', 'post', 'Light, corrosion-resistant metal used for aircraft, cans and foil.'],
  [14, 'Si', 'Silicon', '28.085', 'Group 14 · Period 3', 'metalloid', 'The semiconductor inside computer chips; sand is mostly silicon dioxide.'],
  [15, 'P', 'Phosphorus', '30.974', 'Group 15 · Period 3', 'nonmetal', 'Essential for DNA, bones and ATP; white phosphorus glows and ignites in air.'],
  [16, 'S', 'Sulfur', '32.06', 'Group 16 · Period 3', 'nonmetal', 'Yellow element used to make sulfuric acid, the world’s most-used industrial chemical.'],
  [17, 'Cl', 'Chlorine', '35.45', 'Group 17 · Period 3', 'halogen', 'A greenish gas used to disinfect water; part of common salt.'],
  [18, 'Ar', 'Argon', '39.948', 'Group 18 · Period 3', 'noble', 'The third most abundant gas in air; fills light bulbs to protect the filament.'],
  [19, 'K', 'Potassium', '39.098', 'Group 1 · Period 4', 'alkali', 'Vital for nerves and muscles; bananas are a famous source.'],
  [20, 'Ca', 'Calcium', '40.078', 'Group 2 · Period 4', 'alkaline', 'Builds bones and teeth and helps blood clot and muscles contract.'],
  [26, 'Fe', 'Iron', '55.845', 'Group 8 · Period 4', 'transition', 'Carries oxygen in haemoglobin and forms steel with carbon.'],
  [29, 'Cu', 'Copper', '63.546', 'Group 11 · Period 4', 'transition', 'Excellent electrical conductor used in wiring for thousands of years.'],
  [30, 'Zn', 'Zinc', '65.38', 'Group 12 · Period 4', 'transition', 'Coats steel to stop rust (galvanising) and is needed by many enzymes.'],
  [35, 'Br', 'Bromine', '79.904', 'Group 17 · Period 4', 'halogen', 'One of only two elements liquid at room temperature; a red-brown halogen.'],
  [47, 'Ag', 'Silver', '107.87', 'Group 11 · Period 5', 'transition', 'The best electrical conductor of all metals; long used for coins and jewellery.'],
  [53, 'I', 'Iodine', '126.90', 'Group 17 · Period 5', 'halogen', 'Needed by the thyroid gland; its vapour is a striking violet.'],
  [79, 'Au', 'Gold', '196.97', 'Group 11 · Period 6', 'transition', 'A noble metal that does not tarnish; all the gold ever mined would form a cube about 22 m across.'],
  [80, 'Hg', 'Mercury', '200.59', 'Group 12 · Period 6', 'transition', 'The only metal liquid at room temperature; highly toxic, once used in thermometers.'],
  [82, 'Pb', 'Lead', '207.2', 'Group 14 · Period 6', 'post', 'Dense, soft metal used in car batteries; poisonous, so removed from petrol and paint.'],
].map(([num, sym, name, mass, group, cat, fact]) => ({ num, sym, name, mass, group, cat, fact }));

const SIM_PH_EXAMPLES = [
  'Battery acid', 'Stomach acid', 'Lemon juice', 'Vinegar', 'Tomato juice',
  'Black coffee', 'Milk', 'Pure water', 'Sea water', 'Baking soda solution',
  'Toothpaste', 'Ammonia cleaner', 'Soapy water', 'Bleach', 'Drain cleaner',
];

// Molecules: atoms are [element, x, y, z] in angstrom-like units with
// realistic bond lengths/angles; bonds are [atomA, atomB, order].
const SIM_ATOM_STYLE = {
  H: { color: '#f8fafc', r: 0.32, name: 'Hydrogen' },
  C: { color: '#334155', r: 0.52, name: 'Carbon' },
  N: { color: '#3b82f6', r: 0.5, name: 'Nitrogen' },
  O: { color: '#ef4444', r: 0.5, name: 'Oxygen' },
};
const SIM_MOLECULES = {
  water: {
    name: 'Water', formula: 'H₂O',
    atoms: [['O', 0, 0.25, 0], ['H', -0.76, -0.35, 0], ['H', 0.76, -0.35, 0]],
    bonds: [[0, 1, 1], [0, 2, 1]],
    info: 'Two single O–H covalent bonds at a bent angle of 104.5°. The oxygen end is slightly negative and the hydrogen ends slightly positive, so water molecules attract each other with hydrogen bonds — why water is liquid at room temperature and an excellent solvent.',
  },
  methane: {
    name: 'Methane', formula: 'CH₄',
    atoms: [['C', 0, 0, 0], ['H', 0.63, 0.63, 0.63], ['H', -0.63, -0.63, 0.63],
      ['H', -0.63, 0.63, -0.63], ['H', 0.63, -0.63, -0.63]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    info: 'Four single C–H bonds point to the corners of a tetrahedron, 109.5° apart — the shape that keeps the electron pairs as far apart as possible. Methane is the main gas in natural gas and a powerful greenhouse gas.',
  },
  co2: {
    name: 'Carbon Dioxide', formula: 'CO₂',
    atoms: [['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]],
    bonds: [[0, 1, 2], [0, 2, 2]],
    info: 'The carbon forms a double bond (C=O) with each oxygen, giving a straight, linear molecule with a 180° angle. Plants take in CO₂ for photosynthesis; burning fuels releases it.',
  },
  ammonia: {
    name: 'Ammonia', formula: 'NH₃',
    atoms: [['N', 0, 0.35, 0], ['H', 0.94, -0.28, 0], ['H', -0.47, -0.28, 0.81], ['H', -0.47, -0.28, -0.81]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
    info: 'Three single N–H bonds form a trigonal pyramid (angle about 107°); nitrogen’s lone pair of electrons pushes the bonds together. Ammonia is made industrially by the Haber process for fertilisers.',
  },
  ethanol: {
    name: 'Ethanol', formula: 'C₂H₆O',
    atoms: [['C', -1.05, -0.35, 0], ['C', 0.35, 0.35, 0], ['O', 1.35, -0.45, 0], ['H', 1.95, 0.25, 0],
      ['H', -1.45, 0.55, 0.55], ['H', -1.45, 0.55, -0.55], ['H', -1.35, -1.25, 0],
      ['H', 0.55, 1.25, 0.55], ['H', 0.55, 1.25, -0.55]],
    bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]],
    info: 'A two-carbon chain (C–C) ending in an –OH hydroxyl group, which makes ethanol mix with water. It is the alcohol in drinks and is also used as a fuel and disinfectant.',
  },
};

// orbitR: display radius (compressed, not to scale). periodYears is the
// real orbital period; visual speed uses its square root so Neptune
// still moves on screen while relative order/speeds stay honest.
const SIM_PLANETS = [
  { name: 'Mercury', color: '#b8a89a', size: 3, orbitR: 30, periodYears: 0.24, distance: '57.9 million km (0.39 AU)', year: '88 Earth days', moons: '0', fact: 'The smallest planet and closest to the Sun; its surface swings from about 430 °C by day to −180 °C at night.' },
  { name: 'Venus', color: '#e8c47a', size: 5, orbitR: 46, periodYears: 0.62, distance: '108.2 million km (0.72 AU)', year: '225 Earth days', moons: '0', fact: 'The hottest planet (about 465 °C) thanks to a thick CO₂ atmosphere; it spins backwards, so slowly that its day is longer than its year.' },
  { name: 'Earth', color: '#4da3ff', size: 5.5, orbitR: 64, periodYears: 1, distance: '149.6 million km (1 AU)', year: '365.25 days', moons: '1', fact: 'The only known planet with life, liquid-water oceans and an oxygen-rich atmosphere.' },
  { name: 'Mars', color: '#e07a4a', size: 4, orbitR: 82, periodYears: 1.88, distance: '227.9 million km (1.52 AU)', year: '687 Earth days', moons: '2', fact: 'The red planet hosts Olympus Mons, the tallest volcano in the solar system — about 22 km high.' },
  { name: 'Jupiter', color: '#d8b48f', size: 11, orbitR: 104, periodYears: 11.86, distance: '778.5 million km (5.2 AU)', year: '11.9 Earth years', moons: '95 known', fact: 'The largest planet — over 1,300 Earths could fit inside. Its Great Red Spot is a storm wider than Earth.' },
  { name: 'Saturn', color: '#e6d3a3', size: 9.5, orbitR: 126, periodYears: 29.45, distance: '1.43 billion km (9.5 AU)', year: '29.4 Earth years', moons: '146 known', fact: 'Famous for bright rings of ice and rock; Saturn is so light for its size it would float in a big enough ocean.' },
  { name: 'Uranus', color: '#9fe3e0', size: 7, orbitR: 146, periodYears: 84.02, distance: '2.87 billion km (19.2 AU)', year: '84 Earth years', moons: '28 known', fact: 'An ice giant tipped on its side — its axis is tilted 98°, so it rolls around the Sun.' },
  { name: 'Neptune', color: '#5a7bff', size: 7, orbitR: 164, periodYears: 164.8, distance: '4.50 billion km (30.1 AU)', year: '164.8 Earth years', moons: '16 known', fact: 'The most distant planet, with the fastest winds in the solar system — up to 2,100 km/h.' },
];

const SIM_LEAF_PARTS = {
  epidermis: { name: 'Upper Epidermis', text: 'A single layer of transparent cells with a waxy cuticle. It lets light through to the cells below while reducing water loss from the leaf surface.', fact: 'The waxy cuticle is why water beads up and rolls off many leaves.' },
  palisade: { name: 'Palisade Mesophyll', text: 'Tightly packed, column-shaped cells near the top of the leaf, stuffed with chloroplasts. This is where most photosynthesis happens, close to the sunlight.', fact: 'Palisade cells can contain far more chloroplasts than any other leaf cell.' },
  spongy: { name: 'Spongy Mesophyll', text: 'Loosely arranged cells with big air spaces between them, so carbon dioxide can diffuse to the palisade cells and oxygen can diffuse out.', fact: 'The air spaces also scatter light inside the leaf, helping more cells catch it.' },
  stomata: { name: 'Stomata & Guard Cells', text: 'Tiny pores, mostly on the underside, each flanked by two guard cells that open and close it. CO₂ enters and oxygen and water vapour leave through them.', fact: 'A leaf may have tens of thousands of stomata per square centimetre.' },
  xylem: { name: 'Xylem', text: 'Dead, hollow tubes in the leaf vein that carry water and mineral ions up from the roots to the leaf for photosynthesis.', fact: 'Xylem vessels also help support the plant, like tiny reinforced pipes.' },
  phloem: { name: 'Phloem', text: 'Living tubes in the vein that carry dissolved sugars made in photosynthesis away from the leaf to growing parts and storage organs.', fact: 'Phloem can move sugars both up and down the plant, wherever they are needed.' },
};

const SIM_FACTS = {
  'human-body': [
    { title: 'Systems work together', text: 'No organ works alone: the lungs load oxygen into blood, the heart pumps it, muscles use it, and the kidneys clean the blood afterwards.' },
    { title: 'Homeostasis', text: 'The body keeps temperature, water, blood sugar and pH within narrow limits using feedback loops controlled by the brain and hormones.' },
    { title: 'Blood’s journey', text: 'Blood passes through the heart twice in one full circuit — once to the lungs, once to the body. This is called double circulation.' },
  ],
  cell: [
    { title: 'Why cells are small', text: 'A small cell has a large surface-area-to-volume ratio, so substances can diffuse in and out fast enough to keep it alive.' },
    { title: 'Plant vs animal', text: 'Plant cells add a cellulose wall, chloroplasts and a large permanent vacuole; animal cells have none of these but can change shape.' },
    { title: 'Diffusion', text: 'Particles move from where they are concentrated to where they are scarce, with no energy needed — how oxygen enters cells.' },
  ],
  chemistry: [
    { title: 'Reading the table', text: 'Elements in the same group (column) have similar properties because they have the same number of electrons in their outer shell.' },
    { title: 'Acids and alkalis', text: 'Acids produce hydrogen ions (H⁺) in water; alkalis produce hydroxide ions (OH⁻). Neutralisation forms a salt and water.' },
    { title: 'Particle model', text: 'Heating gives particles more kinetic energy: solids vibrate in place, liquids flow, and gases spread out to fill their container.' },
  ],
  molecule: [
    { title: 'Covalent bonds', text: 'Non-metal atoms share pairs of electrons. Each shared pair is one covalent bond; two shared pairs make a double bond.' },
    { title: 'Shape matters', text: 'Electron pairs repel, so molecules adopt shapes — tetrahedral, pyramidal, bent, linear — that keep pairs as far apart as possible.' },
    { title: 'Ball-and-stick models', text: 'Balls show atoms and sticks show bonds. They show shape and angles clearly, but atoms in reality touch each other.' },
  ],
  'solar-system': [
    { title: 'Gravity keeps orbits', text: 'Each planet is constantly falling towards the Sun while moving sideways fast enough to keep missing it — that is an orbit.' },
    { title: 'Inner vs outer planets', text: 'Mercury to Mars are small and rocky; Jupiter to Neptune are giants made mostly of gas and ice.' },
    { title: 'Why seasons happen', text: 'Earth’s axis is tilted 23.5°, so each hemisphere takes turns leaning towards the Sun during the year.' },
  ],
  biology: [
    { title: 'The equation', text: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. Light energy is stored as chemical energy in glucose; oxygen comes from splitting water.' },
    { title: 'Limiting factors', text: 'Photosynthesis speeds up with more light, CO₂ or warmth — until one factor runs short and limits the rate, like the shortest plank of a barrel.' },
    { title: 'Where glucose goes', text: 'Glucose is respired for energy, stored as starch, built into cellulose walls, or combined with nitrates to make proteins.' },
  ],
};

const SIM_QUIZZES = {
  'human-body': [
    { question: 'Which side of the heart pumps oxygen-rich blood to the body?', options: ['Right side', 'Left side', 'Both sides equally', 'Neither side'], answerIndex: 1, explanation: 'The left side receives oxygenated blood from the lungs and pumps it around the body; the right side sends blood to the lungs.' },
    { question: 'Where does gas exchange happen in the lungs?', options: ['Trachea', 'Bronchi', 'Alveoli', 'Diaphragm'], answerIndex: 2, explanation: 'Millions of tiny alveoli give a huge surface area where oxygen diffuses into the blood and carbon dioxide diffuses out.' },
    { question: 'What do the kidneys remove from the blood?', options: ['Oxygen', 'Urea and excess water', 'Glucose only', 'Red blood cells'], answerIndex: 1, explanation: 'Kidneys filter out urea (from breaking down proteins) plus excess water and salts, forming urine.' },
  ],
  cell: [
    { question: 'Which organelle releases energy by aerobic respiration?', options: ['Nucleus', 'Ribosome', 'Mitochondrion', 'Cell wall'], answerIndex: 2, explanation: 'Mitochondria respire glucose with oxygen to release energy as ATP.' },
    { question: 'Which structure is found in plant cells but not animal cells?', options: ['Cell membrane', 'Chloroplast', 'Cytoplasm', 'Nucleus'], answerIndex: 1, explanation: 'Chloroplasts contain chlorophyll for photosynthesis; animal cells do not photosynthesise.' },
    { question: 'What do ribosomes do?', options: ['Store water', 'Make proteins', 'Trap sunlight', 'Control entry of substances'], answerIndex: 1, explanation: 'Ribosomes join amino acids together in the order coded by DNA to build proteins.' },
  ],
  chemistry: [
    { question: 'What is the atomic number of carbon?', options: ['4', '6', '12', '14'], answerIndex: 1, explanation: 'Carbon has 6 protons, so its atomic number is 6; 12 is its relative atomic mass.' },
    { question: 'A solution with pH 2 is…', options: ['Strongly alkaline', 'Neutral', 'Weakly alkaline', 'Strongly acidic'], answerIndex: 3, explanation: 'pH below 7 is acidic, and the lower the number the stronger the acid; pH 2 is strongly acidic.' },
    { question: 'When a liquid boils, its particles…', options: ['Stop moving', 'Gain energy and spread far apart as a gas', 'Turn into different atoms', 'Become heavier'], answerIndex: 1, explanation: 'Heating gives particles kinetic energy to overcome attractions and move freely as a gas; the particles themselves do not change.' },
  ],
  molecule: [
    { question: 'What shape is a methane (CH₄) molecule?', options: ['Linear', 'Bent', 'Tetrahedral', 'Square flat'], answerIndex: 2, explanation: 'Four bonding pairs repel to the corners of a tetrahedron, 109.5° apart.' },
    { question: 'How many covalent bonds does each oxygen form in CO₂?', options: ['One single bond', 'One double bond', 'Two single bonds', 'No bonds'], answerIndex: 1, explanation: 'Carbon shares two pairs of electrons with each oxygen — a double bond, O=C=O.' },
    { question: 'Why is water a bent molecule?', options: ['Hydrogen atoms repel each other', 'Oxygen has two lone pairs that push the bonds together', 'It is not bent', 'Gravity bends it'], answerIndex: 1, explanation: 'Oxygen’s two lone pairs repel the bonding pairs, squeezing the H–O–H angle to 104.5°.' },
  ],
  'solar-system': [
    { question: 'Which planet has the longest year?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answerIndex: 3, explanation: 'Neptune is farthest from the Sun and takes about 164.8 Earth years to orbit once.' },
    { question: 'Which planet is known for its bright rings?', options: ['Mars', 'Saturn', 'Venus', 'Mercury'], answerIndex: 1, explanation: 'Saturn’s rings are made of countless ice and rock particles orbiting the planet.' },
    { question: 'Why do planets stay in orbit around the Sun?', options: ['Magnetism', 'The Sun’s gravity pulls them while they move sideways', 'Air pressure', 'They are attached by the solar wind'], answerIndex: 1, explanation: 'Gravity continually pulls each planet towards the Sun; its sideways motion turns that fall into an orbit.' },
  ],
  biology: [
    { question: 'What are the products of photosynthesis?', options: ['Carbon dioxide and water', 'Glucose and oxygen', 'Starch and carbon dioxide', 'Oxygen and water only'], answerIndex: 1, explanation: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂: glucose stores the energy and oxygen is released.' },
    { question: 'If light is very dim, adding more CO₂ will…', options: ['Greatly speed up photosynthesis', 'Have little effect because light is limiting', 'Stop photosynthesis', 'Turn glucose into starch'], answerIndex: 1, explanation: 'The factor in shortest supply — light — limits the rate, so extra CO₂ cannot help until light increases.' },
    { question: 'Which leaf tissue carries water from the roots?', options: ['Phloem', 'Spongy mesophyll', 'Xylem', 'Epidermis'], answerIndex: 2, explanation: 'Xylem vessels carry water and mineral ions up to the leaf; phloem carries sugars away.' },
  ],
};

// ------------------------------------------------------------- state

const SIM_DEFAULTS = {
  'human-body': () => ({ part: 'heart', system: 'All' }),
  cell: () => ({ kind: 'animal', organelle: 'nucleus' }),
  chemistry: () => ({ element: 'O', ph: 7, temp: 25 }),
  molecule: () => ({ mol: 'water', rotX: -0.4, rotY: 0.6, zoom: 1, auto: true }),
  'solar-system': () => ({ planet: 'Earth', playing: true, speed: 1, labels: true }),
  biology: () => ({ sun: 70, co2: 60, water: 80, leaf: 'palisade' }),
};

function simState(ui, simId) {
  const defaults = (SIM_DEFAULTS[simId] || (() => ({})))();
  const saved = ui && typeof ui === 'object' ? ui[simId] : null;
  return Object.assign(defaults, saved && typeof saved === 'object' ? saved : {});
}
function simEnsureState(ui, simId) {
  if (!ui[simId] || typeof ui[simId] !== 'object') ui[simId] = {};
  Object.assign(ui[simId], simState(ui, simId));
  return ui[simId];
}
function simClamp(v, lo, hi) { return Math.min(hi, Math.max(lo, Number(v) || 0)); }

function simChips(simId, action, items, current) {
  return '<div class="sim-chips" role="group">' + items.map((it) => {
    const value = typeof it === 'string' ? it : it.value;
    const label = typeof it === 'string' ? it : it.label;
    const on = value === current;
    return `<button type="button" class="sim-chip${on ? ' sim-on' : ''}" aria-pressed="${on}" data-sim-action="${simEsc(action)}" data-sim-id="${simEsc(simId)}" data-sim-value="${simEsc(value)}">${simEsc(label)}</button>`;
  }).join('') + '</div>';
}
function simPanel(tag, title, text, fact) {
  return `<div class="sim-panel" aria-live="polite"><span class="sim-tag">${simEsc(tag)}</span>` +
    `<h3>${simEsc(title)}</h3><p>${simEsc(text)}</p>` +
    (fact ? `<p class="sim-fact">${simEsc(fact)}</p>` : '') + '</div>';
}
function simSlider(simId, key, label, min, max, step, value, unit) {
  const id = `sim-${simId}-${key}`;
  return `<div class="sim-slider"><label for="${simEsc(id)}">${simEsc(label)}` +
    `<output data-sim-output="${simEsc(key)}">${simEsc(value)}${simEsc(unit || '')}</output></label>` +
    `<input type="range" id="${simEsc(id)}" min="${min}" max="${max}" step="${step}" value="${simEsc(value)}" ` +
    `aria-label="${simEsc(label)}" data-sim-input="${simEsc(key)}" data-sim-id="${simEsc(simId)}" data-sim-unit="${simEsc(unit || '')}"></div>`;
}
function simHead(simId) {
  const sim = STUDY_SIMS.find((s) => s.id === simId);
  return `<h2 class="sim-title">${simEsc(sim ? sim.label : 'Simulation')}</h2>` +
    `<p class="sim-caption">${simEsc(sim ? sim.caption : '')}</p>`;
}

// ----------------------------------------------------------- renders

function simPartAttrs(simId, action, value, label, selected, dim) {
  return `class="sim-part${selected ? ' sim-selected' : ''}${dim ? ' sim-dim' : ''}" tabindex="0" role="button" ` +
    `aria-label="${simEsc(label)}" aria-pressed="${!!selected}" data-sim-action="${simEsc(action)}" ` +
    `data-sim-id="${simEsc(simId)}" data-sim-value="${simEsc(value)}"`;
}

function renderHumanBody(ui) {
  const st = simState(ui, 'human-body');
  const part = SIM_BODY_PARTS[st.part] || SIM_BODY_PARTS.heart;
  const dim = (id) => st.system !== 'All' && SIM_BODY_PARTS[id].system !== st.system;
  const sel = (id) => st.part === id;
  const A = (id) => simPartAttrs('human-body', 'body-part', id, SIM_BODY_PARTS[id].name, sel(id), dim(id));
  const svg = `<svg viewBox="0 0 220 380" width="250" role="group" aria-label="Diagram of the human body. Tap an organ.">
    <ellipse cx="110" cy="42" rx="30" ry="36" fill="#2a1a4d" stroke="#5b3a9e" stroke-width="2"/>
    <path d="M72 84 Q110 70 148 84 L156 190 Q158 214 140 218 L132 330 Q131 348 118 348 Q106 348 105 330 L110 240 L115 330 Q114 348 102 348 Q89 348 88 330 L80 218 Q62 214 64 190 Z"
      fill="#221240" stroke="#5b3a9e" stroke-width="2"/>
    <path d="M70 92 Q44 120 40 176 Q39 192 50 193 Q60 194 63 180 L74 128 Z" fill="#221240" stroke="#5b3a9e" stroke-width="2"/>
    <path d="M150 92 Q176 120 180 176 Q181 192 170 193 Q160 194 157 180 L146 128 Z" fill="#221240" stroke="#5b3a9e" stroke-width="2"/>
    <g ${A('muscles')}><path class="sim-part-shape" d="M48 120 Q42 150 44 178" fill="none" stroke="#f472b6" stroke-width="9" stroke-linecap="round"/>
      <path class="sim-part-shape" d="M172 120 Q178 150 176 178" fill="none" stroke="#f472b6" stroke-width="9" stroke-linecap="round"/>
      <path class="sim-part-shape" d="M92 250 Q90 300 94 336" fill="none" stroke="#f472b6" stroke-width="10" stroke-linecap="round"/>
      <path class="sim-part-shape" d="M128 250 Q130 300 126 336" fill="none" stroke="#f472b6" stroke-width="10" stroke-linecap="round"/></g>
    <g ${A('bones')}><path class="sim-part-shape" d="M110 86 L110 200" stroke="#e7e5e4" stroke-width="5" stroke-dasharray="7 5" stroke-linecap="round"/>
      <path class="sim-part-shape" d="M84 104 Q110 116 136 104 M82 122 Q110 134 138 122 M84 140 Q110 152 136 140" fill="none" stroke="#e7e5e4" stroke-width="3.5"/>
      <circle class="sim-part-shape" cx="110" cy="40" r="24" fill="none" stroke="#e7e5e4" stroke-width="2" stroke-dasharray="4 4"/></g>
    <g ${A('brain')}><path class="sim-part-shape" d="M88 34 Q86 16 104 14 Q110 6 120 12 Q136 12 134 30 Q140 42 128 48 Q110 56 96 48 Q84 44 88 34Z" fill="#c084fc" stroke="#e9d5ff" stroke-width="1.5"/>
      <path d="M98 24 Q106 30 100 38 M118 20 Q124 28 117 36" fill="none" stroke="#7c3aed" stroke-width="2"/></g>
    <g ${A('lungs')}><path class="sim-part-shape" d="M104 96 Q80 100 78 128 Q77 152 94 154 Q104 154 104 140Z" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.5"/>
      <path class="sim-part-shape" d="M116 96 Q140 100 142 128 Q143 152 126 154 Q116 154 116 140Z" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.5"/>
      <path d="M110 78 L110 100 M110 100 L96 116 M110 100 L124 116" stroke="#bae6fd" stroke-width="3" fill="none"/></g>
    <g ${A('heart')}><path class="sim-part-shape" d="M110 146 Q96 130 88 140 Q80 151 92 163 L110 178 L128 163 Q140 151 132 140 Q124 130 110 146Z" fill="#ef4444" stroke="#fecaca" stroke-width="1.5"/></g>
    <g ${A('liver')}><path class="sim-part-shape" d="M76 168 Q110 158 144 168 Q142 186 118 188 Q84 188 76 176Z" fill="#b45309" stroke="#fcd34d" stroke-width="1.5"/></g>
    <g ${A('stomach')}><path class="sim-part-shape" d="M96 192 Q120 186 126 200 Q130 216 112 222 Q92 226 90 208 Q89 197 96 192Z" fill="#fb923c" stroke="#fed7aa" stroke-width="1.5"/></g>
    <g ${A('kidneys')}><path class="sim-part-shape" d="M80 196 Q68 200 70 216 Q72 232 84 230 Q90 216 86 202Z" fill="#a855f7" stroke="#e9d5ff" stroke-width="1.5"/>
      <path class="sim-part-shape" d="M140 196 Q152 200 150 216 Q148 232 136 230 Q130 216 134 202Z" fill="#a855f7" stroke="#e9d5ff" stroke-width="1.5"/></g>
    <text class="sim-label" x="110" y="372">Tap an organ — or use the buttons below</text></svg>`;
  const chips = Object.keys(SIM_BODY_PARTS).map((id) => ({ value: id, label: SIM_BODY_PARTS[id].name }));
  return `<section class="sim-wrap" data-sim-root="human-body">${simHead('human-body')}
    <p class="sim-note" style="margin:0 0 8px">Filter by body system:</p>
    ${simChips('human-body', 'body-system', SIM_BODY_SYSTEMS, st.system)}
    <div class="sim-stage">${svg}</div>
    ${simChips('human-body', 'body-part', chips, st.part)}
    ${simPanel(part.system + ' system', part.name, part.text, part.fact)}</section>`;
}

function renderCell(ui) {
  const st = simState(ui, 'cell');
  const plant = st.kind === 'plant';
  let organelleId = st.organelle;
  if (!SIM_CELL_ORGANELLES[organelleId] || (SIM_CELL_ORGANELLES[organelleId].plant && !plant)) organelleId = 'nucleus';
  const org = SIM_CELL_ORGANELLES[organelleId];
  const A = (id) => simPartAttrs('cell', 'cell-organelle', id, SIM_CELL_ORGANELLES[id].name, organelleId === id, false);
  const mito = (x, y, r) => `<g ${A('mitochondria')} transform="rotate(${r} ${x} ${y})">
    <ellipse class="sim-part-shape" cx="${x}" cy="${y}" rx="22" ry="11" fill="#f97316" stroke="#ffedd5" stroke-width="1.5"/>
    <path d="M${x - 14} ${y} q7 -7 14 0 q7 7 14 0" fill="none" stroke="#7c2d12" stroke-width="2"/></g>`;
  const ribo = [[70, 60], [250, 55], [60, 185], [265, 190], [150, 40], [170, 205], [95, 205], [235, 120]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#facc15"/>`).join('');
  const chloro = [[75, 65], [245, 70], [70, 175], [250, 175]].map(([x, y]) =>
    `<g ${A('chloroplast')}><ellipse class="sim-part-shape" cx="${x}" cy="${y}" rx="24" ry="12" fill="#22c55e" stroke="#bbf7d0" stroke-width="1.5"/>
     <path d="M${x - 16} ${y} H${x + 16}" stroke="#14532d" stroke-width="2.5"/></g>`).join('');
  const svg = plant
    ? `<svg viewBox="0 0 320 240" width="340" role="group" aria-label="Diagram of a plant cell. Tap an organelle.">
      <g ${A('cellwall')}><rect class="sim-part-shape" x="14" y="14" width="292" height="212" rx="26" fill="#14532d" stroke="#4ade80" stroke-width="7"/></g>
      <g ${A('cytoplasm')}><rect class="sim-part-shape" x="30" y="30" width="260" height="180" rx="20" fill="#1e1b4b" stroke="none"/></g>
      <g ${A('membrane')}><rect class="sim-part-shape" x="27" y="27" width="266" height="186" rx="22" fill="none" stroke="#c084fc" stroke-width="3"/></g>
      <g ${A('vacuole')}><ellipse class="sim-part-shape" cx="160" cy="122" rx="72" ry="52" fill="#0ea5e9" fill-opacity=".55" stroke="#7dd3fc" stroke-width="2"/>
        <text class="sim-label" x="160" y="126">vacuole</text></g>
      ${chloro}${mito(105, 48, -15)}${mito(215, 196, 12)}
      <g ${A('nucleus')}><circle class="sim-part-shape" cx="262" cy="122" r="24" fill="#a855f7" stroke="#e9d5ff" stroke-width="2"/>
        <circle cx="262" cy="122" r="9" fill="#581c87"/></g>
      <g ${A('ribosome')}>${ribo}</g></svg>`
    : `<svg viewBox="0 0 320 240" width="340" role="group" aria-label="Diagram of an animal cell. Tap an organelle.">
      <g ${A('cytoplasm')}><ellipse class="sim-part-shape" cx="160" cy="120" rx="142" ry="102" fill="#1e1b4b" stroke="none"/></g>
      <g ${A('membrane')}><ellipse class="sim-part-shape" cx="160" cy="120" rx="145" ry="105" fill="none" stroke="#c084fc" stroke-width="4"/></g>
      ${mito(78, 78, -25)}${mito(242, 82, 20)}${mito(88, 172, 15)}${mito(238, 168, -18)}
      <g ${A('nucleus')}><circle class="sim-part-shape" cx="160" cy="120" r="40" fill="#a855f7" stroke="#e9d5ff" stroke-width="2"/>
        <circle cx="160" cy="120" r="15" fill="#581c87"/><text class="sim-label" x="160" y="124">nucleus</text></g>
      <g ${A('ribosome')}>${ribo}</g></svg>`;
  const ids = Object.keys(SIM_CELL_ORGANELLES).filter((id) => plant || !SIM_CELL_ORGANELLES[id].plant);
  const chips = ids.map((id) => ({ value: id, label: SIM_CELL_ORGANELLES[id].name }));
  return `<section class="sim-wrap" data-sim-root="cell">${simHead('cell')}
    ${simChips('cell', 'cell-kind', [{ value: 'animal', label: 'Animal cell' }, { value: 'plant', label: 'Plant cell' }], st.kind)}
    <div class="sim-stage">${svg}</div>
    ${simChips('cell', 'cell-organelle', chips, organelleId)}
    ${simPanel(plant ? 'Plant cell' : 'Animal cell', org.name, org.text, org.fact)}
    <p class="sim-note">${plant
      ? 'Plant cells add a cellulose cell wall, chloroplasts and a large permanent vacuole.'
      : 'Animal cells have no cell wall, chloroplasts or large vacuole — switch to Plant cell to compare.'}</p></section>`;
}

function simPhInfo(ph) {
  const v = simClamp(Math.round(ph), 0, 14);
  const kind = v < 7 ? 'Acidic' : v > 7 ? 'Alkaline' : 'Neutral';
  return { value: v, kind, example: SIM_PH_EXAMPLES[v] };
}
function simMatterInfo(temp) {
  if (temp < 0) return { state: 'Solid (ice)', text: 'Particles vibrate in fixed positions in a regular lattice. The solid keeps its own shape.' };
  if (temp < 100) return { state: 'Liquid (water)', text: 'Particles stay close but slide past each other, so the liquid flows and takes the shape of its container.' };
  return { state: 'Gas (steam)', text: 'Particles move fast and spread far apart, filling the whole container.' };
}

function renderChemistry(ui) {
  const st = simState(ui, 'chemistry');
  const el = SIM_ELEMENTS.find((e) => e.sym === st.element) || SIM_ELEMENTS[7];
  const ph = simPhInfo(st.ph);
  const matter = simMatterInfo(st.temp);
  const grid = SIM_ELEMENTS.map((e) => {
    const on = e.sym === el.sym;
    return `<button type="button" class="sim-el sim-cat-${simEsc(e.cat)}${on ? ' sim-on' : ''}" aria-pressed="${on}"
      aria-label="${simEsc(e.name)}, symbol ${simEsc(e.sym)}, atomic number ${e.num}"
      data-sim-action="chem-element" data-sim-id="chemistry" data-sim-value="${simEsc(e.sym)}">
      <span class="sim-el-num">${e.num}</span><span class="sim-el-sym">${simEsc(e.sym)}</span>
      <span class="sim-el-name">${simEsc(e.name)}</span></button>`;
  }).join('');
  return `<section class="sim-wrap" data-sim-root="chemistry">${simHead('chemistry')}
    <div class="sim-grid" role="group" aria-label="Periodic table, first 20 elements plus common metals">${grid}</div>
    <div class="sim-panel" aria-live="polite"><span class="sim-tag">${simEsc(el.group)}</span>
      <h3>${simEsc(el.sym)} — ${simEsc(el.name)}</h3><p>${simEsc(el.fact)}</p>
      <div class="sim-stats">
        <div class="sim-stat"><b>${el.num}</b><span>Atomic number (protons)</span></div>
        <div class="sim-stat"><b>${simEsc(el.mass)}</b><span>Relative atomic mass</span></div>
        <div class="sim-stat"><b>${el.num}</b><span>Electrons (neutral atom)</span></div>
      </div></div>
    <div class="sim-panel"><h3>pH scale</h3>
      <div class="sim-row">${simSlider('chemistry', 'ph', 'pH value', 0, 14, 1, ph.value, '')}</div>
      <div class="sim-ph-bar" aria-hidden="true"></div>
      <p data-sim-ph-text><strong>pH ${ph.value} — ${simEsc(ph.kind)}.</strong> Example: ${simEsc(ph.example)}.
      ${ph.value < 7 ? 'Acids contain hydrogen ions (H⁺); lower pH means more acidic.'
        : ph.value > 7 ? 'Alkalis contain hydroxide ions (OH⁻); higher pH means more alkaline.'
        : 'Pure water is neutral: equal H⁺ and OH⁻ ions.'}</p></div>
    <div class="sim-panel"><h3>States of matter — water particles</h3>
      <div class="sim-row">${simSlider('chemistry', 'temp', 'Temperature', -20, 150, 5, st.temp, ' °C')}</div>
      <canvas class="sim-canvas sim-canvas-wide" data-sim-canvas="particles" width="420" height="315"
        role="img" aria-label="Animated particles showing the state of matter at the chosen temperature"></canvas>
      <p data-sim-matter-text><strong>${simEsc(matter.state)}.</strong> ${simEsc(matter.text)}</p></div></section>`;
}

function renderMolecule(ui) {
  const st = simState(ui, 'molecule');
  const mol = SIM_MOLECULES[st.mol] || SIM_MOLECULES.water;
  const used = [...new Set(mol.atoms.map((a) => a[0]))];
  const legend = used.map((sym) => {
    const count = mol.atoms.filter((a) => a[0] === sym).length;
    return `<span><span class="sim-dot" style="background:${simEsc(SIM_ATOM_STYLE[sym].color)}"></span>${simEsc(sym)} ${simEsc(SIM_ATOM_STYLE[sym].name)} × ${count}</span>`;
  }).join('');
  const bondSummary = mol.bonds.map(([a, b, order]) =>
    `${mol.atoms[a][0]}${order === 2 ? '=' : '–'}${mol.atoms[b][0]}`).join(' · ');
  return `<section class="sim-wrap" data-sim-root="molecule">${simHead('molecule')}
    ${simChips('molecule', 'mol-select',
      Object.keys(SIM_MOLECULES).map((id) => ({ value: id, label: `${SIM_MOLECULES[id].name} ${SIM_MOLECULES[id].formula}` })), st.mol)}
    <div class="sim-stage">
      <canvas class="sim-canvas" data-sim-canvas="molecule" width="420" height="420" tabindex="0"
        role="img" aria-label="Rotatable 3D model of ${simEsc(mol.name)}. Drag to rotate, or use arrow keys."></canvas>
      <div class="sim-legend">${legend}</div>
      <p class="sim-note">Drag on the model to rotate it. Arrow keys work too when the model is focused.</p>
    </div>
    <div class="sim-row">
      <button type="button" class="sim-btn${st.auto ? ' sim-on' : ''}" aria-pressed="${!!st.auto}"
        data-sim-action="mol-auto" data-sim-id="molecule">Auto-rotate ${st.auto ? 'on' : 'off'}</button>
      <button type="button" class="sim-btn" data-sim-action="mol-reset" data-sim-id="molecule">Reset view</button>
      ${simSlider('molecule', 'zoom', 'Zoom', 0.6, 1.8, 0.1, st.zoom, '×')}
    </div>
    <div class="sim-panel" aria-live="polite"><span class="sim-tag">${simEsc(mol.formula)}</span>
      <h3>${simEsc(mol.name)}</h3><p>${simEsc(mol.info)}</p>
      <p class="sim-fact">Bonds: ${simEsc(bondSummary)} (${mol.bonds.length} covalent bond${mol.bonds.length === 1 ? '' : 's'})</p></div></section>`;
}

function renderSolarSystem(ui) {
  const st = simState(ui, 'solar-system');
  const planet = SIM_PLANETS.find((p) => p.name === st.planet) || SIM_PLANETS[2];
  return `<section class="sim-wrap" data-sim-root="solar-system">${simHead('solar-system')}
    <div class="sim-stage">
      <canvas class="sim-canvas" data-sim-canvas="solar" width="420" height="420" tabindex="0"
        role="img" aria-label="Animated solar system. Tap a planet, or use the planet buttons below."></canvas>
      <p class="sim-note">Orbit sizes and speeds are compressed so every planet fits and moves on screen; order and relative speeds are preserved.</p>
    </div>
    <div class="sim-row">
      <button type="button" class="sim-btn${st.playing ? ' sim-on' : ''}" aria-pressed="${!!st.playing}"
        data-sim-action="solar-play" data-sim-id="solar-system">${st.playing ? 'Pause' : 'Play'}</button>
      <button type="button" class="sim-btn${st.labels ? ' sim-on' : ''}" aria-pressed="${!!st.labels}"
        data-sim-action="solar-labels" data-sim-id="solar-system">Labels ${st.labels ? 'on' : 'off'}</button>
      ${simSlider('solar-system', 'speed', 'Speed', 0.2, 3, 0.2, st.speed, '×')}
    </div>
    ${simChips('solar-system', 'solar-planet', SIM_PLANETS.map((p) => p.name), st.planet)}
    <div class="sim-panel" aria-live="polite"><span class="sim-tag">Planet</span>
      <h3><span class="sim-dot" style="background:${simEsc(planet.color)}"></span>${simEsc(planet.name)}</h3>
      <p>${simEsc(planet.fact)}</p>
      <div class="sim-stats">
        <div class="sim-stat"><b>${simEsc(planet.distance)}</b><span>Distance from Sun</span></div>
        <div class="sim-stat"><b>${simEsc(planet.year)}</b><span>Year length</span></div>
        <div class="sim-stat"><b>${simEsc(planet.moons)}</b><span>Moons</span></div>
      </div></div></section>`;
}

function simPhotoRate(sun, co2, water) {
  const vals = { sunlight: simClamp(sun, 0, 100), 'carbon dioxide': simClamp(co2, 0, 100), water: simClamp(water, 0, 100) };
  const limiting = Object.keys(vals).reduce((a, b) => (vals[a] <= vals[b] ? a : b));
  // Liebig-style: rate is set by the scarcest input, softened so small
  // amounts still produce a little oxygen.
  const rate = Math.round(100 * Math.pow(vals[limiting] / 100, 0.85));
  return { rate, oxygen: rate, glucose: Math.round(rate * 0.92), limiting, limitingValue: vals[limiting] };
}
function simPhotoText(r) {
  if (r.limitingValue >= 90) return 'Nothing is really limiting now — the leaf is near its maximum rate, set by its enzymes and chlorophyll.';
  return `The limiting factor is ${r.limiting}: it is in shortest supply, so increasing the other two will barely help until ${r.limiting} rises.`;
}

function renderBiology(ui) {
  const st = simState(ui, 'biology');
  const r = simPhotoRate(st.sun, st.co2, st.water);
  const leaf = SIM_LEAF_PARTS[st.leaf] || SIM_LEAF_PARTS.palisade;
  const A = (id) => simPartAttrs('biology', 'leaf-part', id, SIM_LEAF_PARTS[id].name, st.leaf === id, false);
  const bar = (key, label, value, cls) => `<div class="sim-bar-row"><span>${simEsc(label)}</span>
    <div class="sim-bar"><div class="sim-bar-fill ${cls}" data-sim-bar="${key}" style="width:${value}%"></div></div>
    <output data-sim-bar-value="${key}">${value}%</output></div>`;
  const leafSvg = `<svg viewBox="0 0 340 230" width="360" role="group" aria-label="Cross-section of a leaf. Tap a layer.">
    <circle cx="306" cy="26" r="16" fill="#facc15"/><path d="M292 42 L262 66 M306 46 L290 72" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
    <text class="sim-label" x="306" y="14">sunlight</text>
    <g ${A('epidermis')}><rect class="sim-part-shape" x="30" y="52" width="250" height="16" rx="7" fill="#a7f3d0" stroke="#ecfdf5" stroke-width="1.5"/>
      <text class="sim-label" x="155" y="64" fill="#064e3b" style="fill:#064e3b">upper epidermis + waxy cuticle</text></g>
    <g ${A('palisade')}>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      `<rect class="sim-part-shape" x="${36 + i * 30}" y="72" width="24" height="52" rx="9" fill="#16a34a" stroke="#bbf7d0" stroke-width="1.2"/>`).join('')}
      <text class="sim-label" x="155" y="102">palisade cells (most chloroplasts)</text></g>
    <g ${A('spongy')}><rect class="sim-part-shape" x="30" y="128" width="250" height="44" rx="10" fill="#166534" stroke="#86efac" stroke-width="1.2"/>
      ${[[60, 146], [110, 158], [160, 144], [215, 158], [255, 146]].map(([x, y]) =>
        `<ellipse cx="${x}" cy="${y}" rx="17" ry="9" fill="#052e16"/>`).join('')}
      <text class="sim-label" x="155" y="141">spongy mesophyll + air spaces</text></g>
    <g ${A('xylem')}><ellipse class="sim-part-shape" cx="150" cy="150" rx="17" ry="12" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.5"/>
      <text class="sim-label" x="150" y="154">xylem</text></g>
    <g ${A('phloem')}><ellipse class="sim-part-shape" cx="188" cy="150" rx="17" ry="12" fill="#fb923c" stroke="#ffedd5" stroke-width="1.5"/>
      <text class="sim-label" x="188" y="154">phloem</text></g>
    <rect x="30" y="176" width="250" height="14" rx="7" fill="#a7f3d0"/>
    <g ${A('stomata')}><ellipse class="sim-part-shape" cx="90" cy="183" rx="13" ry="8" fill="#052e16" stroke="#4ade80" stroke-width="3"/>
      <ellipse class="sim-part-shape" cx="225" cy="183" rx="13" ry="8" fill="#052e16" stroke="#4ade80" stroke-width="3"/>
      <path d="M90 196 L90 214 M225 196 L225 214" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round"/>
      <text class="sim-label" x="157" y="186" style="fill:#064e3b">lower epidermis</text>
      <text class="sim-label" x="157" y="224">stomata: CO₂ in · O₂ + water vapour out</text></g></svg>`;
  return `<section class="sim-wrap" data-sim-root="biology">${simHead('biology')}
    <div class="sim-equation">6CO₂ + 6H₂O &nbsp;— sunlight / chlorophyll →&nbsp; C₆H₁₂O₆ + 6O₂</div>
    <div class="sim-panel"><h3>Control the inputs</h3>
      <div class="sim-row">${simSlider('biology', 'sun', 'Sunlight', 0, 100, 5, st.sun, '%')}</div>
      <div class="sim-row">${simSlider('biology', 'co2', 'Carbon dioxide', 0, 100, 5, st.co2, '%')}</div>
      <div class="sim-row">${simSlider('biology', 'water', 'Water', 0, 100, 5, st.water, '%')}</div>
      ${bar('oxygen', 'Oxygen output', r.oxygen, 'sim-o2')}
      ${bar('glucose', 'Glucose made', r.glucose, '')}
      <p data-sim-photo-text><strong>Rate: ${r.rate}% of maximum.</strong> ${simEsc(simPhotoText(r))}</p></div>
    <h3 style="margin:4px 0 10px">Inside a leaf</h3>
    <div class="sim-stage">${leafSvg}</div>
    ${simChips('biology', 'leaf-part',
      Object.keys(SIM_LEAF_PARTS).map((id) => ({ value: id, label: SIM_LEAF_PARTS[id].name })), st.leaf)}
    ${simPanel('Leaf structure', leaf.name, leaf.text, leaf.fact)}</section>`;
}

const SIM_RENDERERS = {
  'human-body': renderHumanBody,
  cell: renderCell,
  chemistry: renderChemistry,
  molecule: renderMolecule,
  'solar-system': renderSolarSystem,
  biology: renderBiology,
};

function renderStudySim(simId, ui) {
  const render = SIM_RENDERERS[simId];
  if (!render) {
    return `<section class="sim-wrap"><h2 class="sim-title">Simulation not found</h2>` +
      `<p class="sim-caption">Choose one of: ${simEsc(STUDY_SIMS.map((s) => s.label).join(', '))}.</p></section>`;
  }
  return render(ui || {});
}
function studySimQuiz(simId) {
  return (SIM_QUIZZES[simId] || []).map((q) => ({
    question: q.question, options: q.options.slice(),
    answerIndex: q.answerIndex, explanation: q.explanation,
  }));
}
function studySimFacts(simId) {
  return (SIM_FACTS[simId] || []).map((f) => ({ title: f.title, text: f.text }));
}

// ------------------------------------------------- binding & animation

let SIM_ACTIVE_UI = null;

function stopStudySimAnimations(ui) {
  const target = ui || SIM_ACTIVE_UI;
  if (!target || !Array.isArray(target._timers)) return;
  target._timers.forEach((h) => {
    if (!h) return;
    h.stopped = true;
    if (h.type === 'interval') clearInterval(h.id);
    else if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(h.id);
  });
  target._timers = [];
}

// One rAF loop whose handle lives on ui._timers, so rebind/stop can
// always cancel it. tick(dtSeconds, nowSeconds).
function simAddLoop(ui, tick) {
  const handle = { type: 'raf', id: 0, stopped: false };
  let last = performance.now();
  const frame = (now) => {
    if (handle.stopped) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    tick(dt, now / 1000);
    if (!handle.stopped) handle.id = requestAnimationFrame(frame);
  };
  handle.id = requestAnimationFrame(frame);
  ui._timers.push(handle);
  return handle;
}

function simCanvasCtx(canvas) {
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const w = canvas.clientWidth || 340;
  const h = canvas.clientHeight || w;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function simDrawParticles(ui, canvas) {
  const { ctx, w, h } = simCanvasCtx(canvas);
  if (!Array.isArray(ui._particles) || ui._particles.length !== 56) {
    ui._particles = Array.from({ length: 56 }, (_, i) => ({
      x: 20 + Math.random() * (w - 40), y: 20 + Math.random() * (h - 40),
      vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60,
      col: i % 8, row: Math.floor(i / 8), phase: Math.random() * Math.PI * 2,
    }));
  }
  simAddLoop(ui, (dt, now) => {
    const temp = simState(ui, 'chemistry').temp;
    const mode = temp < 0 ? 'solid' : temp < 100 ? 'liquid' : 'gas';
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(168,85,247,.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    const speed = mode === 'gas' ? 90 + temp : mode === 'liquid' ? 26 + temp * 0.55 : 0;
    ui._particles.forEach((p) => {
      if (mode === 'solid') {
        const lx = w * 0.22 + p.col * (w * 0.08);
        const ly = h * 0.34 + p.row * (h * 0.085);
        const jitter = 1 + (temp + 20) * 0.06;
        p.x += (lx + Math.sin(now * 9 + p.phase) * jitter - p.x) * Math.min(1, dt * 8);
        p.y += (ly + Math.cos(now * 11 + p.phase) * jitter - p.y) * Math.min(1, dt * 8);
      } else {
        const cur = Math.hypot(p.vx, p.vy) || 1;
        const target = speed * (0.7 + (p.phase % 0.6));
        p.vx += (p.vx / cur * target - p.vx) * dt * 1.6;
        p.vy += (p.vy / cur * target - p.vy) * dt * 1.6;
        if (mode === 'liquid') p.vy += 55 * dt; // settle towards the bottom
        p.x += p.vx * dt; p.y += p.vy * dt;
        const top = mode === 'liquid' ? h * 0.38 : 16;
        if (p.x < 16 || p.x > w - 16) { p.vx *= -1; p.x = simClamp(p.x, 16, w - 16); }
        if (p.y < top || p.y > h - 16) { p.vy *= -1; p.y = simClamp(p.y, top, h - 16); }
      }
      const grad = ctx.createRadialGradient(p.x - 3, p.y - 3, 1, p.x, p.y, 9);
      const c = mode === 'solid' ? '#bae6fd' : mode === 'liquid' ? '#38bdf8' : '#e9d5ff';
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, c); grad.addColorStop(1, 'rgba(124,58,237,.85)');
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = grad; ctx.globalAlpha = mode === 'gas' ? 0.8 : 1; ctx.fill(); ctx.globalAlpha = 1;
    });
  });
}

function simProject(atom, rotX, rotY, scale, cx, cy) {
  const [, x0, y0, z0] = atom;
  const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
  const x1 = x0 * cosY + z0 * sinY;
  const z1 = -x0 * sinY + z0 * cosY;
  const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
  const y2 = y0 * cosX - z1 * sinX;
  const z2 = y0 * sinX + z1 * cosX;
  const persp = 4.2 / (4.2 - z2); // simple perspective: nearer = bigger
  return { x: cx + x1 * scale * persp, y: cy - y2 * scale * persp, z: z2, persp };
}

function simDrawMolecule(ui, canvas) {
  const { ctx, w, h } = simCanvasCtx(canvas);
  simAddLoop(ui, (dt) => {
    const st = simState(ui, 'molecule');
    if (st.auto && !ui._molDragging) {
      const live = simEnsureState(ui, 'molecule');
      live.rotY += dt * 0.7;
      st.rotY = live.rotY;
    }
    const mol = SIM_MOLECULES[st.mol] || SIM_MOLECULES.water;
    const scale = Math.min(w, h) * 0.21 * simClamp(st.zoom, 0.6, 1.8);
    const pts = mol.atoms.map((a) => simProject(a, st.rotX, st.rotY, scale, w / 2, h / 2));
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 1.4);
    bg.addColorStop(0, '#241040'); bg.addColorStop(1, '#07030f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // Bonds first (far to near), then atoms sorted by depth.
    const bonds = mol.bonds.slice().sort((a, b) =>
      (pts[a[0]].z + pts[a[1]].z) - (pts[b[0]].z + pts[b[1]].z));
    ctx.lineCap = 'round';
    bonds.forEach(([a, b, order]) => {
      const p = pts[a], q = pts[b];
      const dx = q.x - p.x, dy = q.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const ox = -dy / len * 4, oy = dx / len * 4;
      ctx.strokeStyle = 'rgba(233,213,255,.9)'; ctx.lineWidth = 7;
      const lines = order === 2 ? [[ox, oy], [-ox, -oy]] : [[0, 0]];
      lines.forEach(([lx, ly]) => {
        ctx.beginPath(); ctx.moveTo(p.x + lx, p.y + ly); ctx.lineTo(q.x + lx, q.y + ly); ctx.stroke();
      });
    });
    mol.atoms.map((atom, i) => ({ atom, p: pts[i] }))
      .sort((a, b) => a.p.z - b.p.z)
      .forEach(({ atom, p }) => {
        const style = SIM_ATOM_STYLE[atom[0]];
        const r = style.r * scale * 0.62 * p.persp;
        const grad = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.15, p.x, p.y, r);
        grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, style.color); grad.addColorStop(1, '#0b0614');
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = atom[0] === 'H' ? '#1e1b4b' : '#ffffff';
        ctx.font = `700 ${Math.max(10, r * 0.85)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(atom[0], p.x, p.y + 0.5);
      });
  });
  let lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    ui._molDragging = true; lastX = e.clientX; lastY = e.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ui._molDragging) return;
    const st = simEnsureState(ui, 'molecule');
    st.rotY += (e.clientX - lastX) * 0.012;
    st.rotX = simClamp(st.rotX + (e.clientY - lastY) * 0.012, -1.5, 1.5);
    lastX = e.clientX; lastY = e.clientY;
  });
  const endDrag = () => { ui._molDragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', (e) => {
    const st = simEnsureState(ui, 'molecule');
    const step = 0.18;
    if (e.key === 'ArrowLeft') st.rotY -= step;
    else if (e.key === 'ArrowRight') st.rotY += step;
    else if (e.key === 'ArrowUp') st.rotX = simClamp(st.rotX - step, -1.5, 1.5);
    else if (e.key === 'ArrowDown') st.rotX = simClamp(st.rotX + step, -1.5, 1.5);
    else return;
    e.preventDefault();
  });
}

function simDrawSolar(ui, canvas, rerender) {
  const { ctx, w, h } = simCanvasCtx(canvas);
  const cx = w / 2, cy = h / 2;
  const maxOrbit = SIM_PLANETS[SIM_PLANETS.length - 1].orbitR;
  const fit = (Math.min(w, h) / 2 - 16) / maxOrbit;
  if (!Array.isArray(ui._solarAngles)) ui._solarAngles = SIM_PLANETS.map((_, i) => i * 0.95 + 0.4);
  if (!Array.isArray(ui._stars)) {
    let seed = 42;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    ui._stars = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), r: rand() * 1.4 + 0.4 }));
  }
  simAddLoop(ui, (dt) => {
    const st = simState(ui, 'solar-system');
    if (st.playing) {
      SIM_PLANETS.forEach((p, i) => {
        // Earth ≈ 14 s per orbit at 1×; others scale with sqrt(period).
        ui._solarAngles[i] += dt * simClamp(st.speed, 0.2, 3) * (Math.PI * 2) / (14 * Math.sqrt(p.periodYears));
      });
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#07030f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(233,213,255,.8)';
    ui._stars.forEach((s) => { ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill(); });
    ui._solarPositions = SIM_PLANETS.map((p, i) => {
      const r = p.orbitR * fit;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = p.name === st.planet ? 'rgba(168,85,247,.75)' : 'rgba(124,58,237,.32)';
      ctx.lineWidth = p.name === st.planet ? 1.8 : 1; ctx.stroke();
      return { name: p.name, x: cx + Math.cos(ui._solarAngles[i]) * r, y: cy + Math.sin(ui._solarAngles[i]) * r };
    });
    const sun = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    sun.addColorStop(0, '#fff7cc'); sun.addColorStop(0.45, '#facc15'); sun.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fillStyle = sun; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fillStyle = '#fde68a'; ctx.fill();
    if (st.labels) {
      ctx.fillStyle = '#e9d5ff'; ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('Sun', cx, cy + 24);
    }
    SIM_PLANETS.forEach((p, i) => {
      const pos = ui._solarPositions[i];
      if (p.name === 'Saturn') {
        ctx.beginPath(); ctx.ellipse(pos.x, pos.y, p.size * 1.9, p.size * 0.62, -0.35, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(230,211,163,.85)'; ctx.lineWidth = 2.4; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.stroke();
      if (p.name === st.planet) {
        ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size + 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (st.labels) {
        ctx.fillStyle = '#e9d5ff'; ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.name, pos.x, pos.y - p.size - 6);
      }
    });
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (w / rect.width);
    const y = (e.clientY - rect.top) * (h / rect.height);
    let best = null, bestDist = 30; // generous tap target
    (ui._solarPositions || []).forEach((pos) => {
      const d = Math.hypot(pos.x - x, pos.y - y);
      if (d < bestDist) { bestDist = d; best = pos; }
    });
    if (best) { simEnsureState(ui, 'solar-system').planet = best.name; rerender(); }
  });
}

function bindStudySims(root, ui, rerender) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const state = ui && typeof ui === 'object' ? ui : {};
  const doRerender = typeof rerender === 'function' ? rerender : () => {};
  SIM_ACTIVE_UI = state;
  stopStudySimAnimations(state); // clear before rebind: never leak loops
  state._timers = [];

  const handleAction = (el) => {
    const simId = el.getAttribute('data-sim-id');
    const action = el.getAttribute('data-sim-action');
    const value = el.getAttribute('data-sim-value');
    if (!simId || !action) return;
    const st = simEnsureState(state, simId);
    if (action === 'body-part') st.part = value;
    else if (action === 'body-system') st.system = value;
    else if (action === 'cell-kind') {
      st.kind = value;
      if (value === 'animal' && SIM_CELL_ORGANELLES[st.organelle]?.plant) st.organelle = 'nucleus';
    } else if (action === 'cell-organelle') st.organelle = value;
    else if (action === 'chem-element') st.element = value;
    else if (action === 'mol-select') { st.mol = value; st.rotX = -0.4; st.rotY = 0.6; }
    else if (action === 'mol-auto') st.auto = !st.auto;
    else if (action === 'mol-reset') { st.rotX = -0.4; st.rotY = 0.6; st.zoom = 1; }
    else if (action === 'solar-play') st.playing = !st.playing;
    else if (action === 'solar-labels') st.labels = !st.labels;
    else if (action === 'solar-planet') st.planet = value;
    else if (action === 'leaf-part') st.leaf = value;
    else return;
    doRerender();
  };

  root.querySelectorAll('[data-sim-action]').forEach((el) => {
    el.addEventListener('click', () => handleAction(el));
    if (el.tagName && el.tagName.toLowerCase() !== 'button') {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleAction(el); }
      });
    }
  });

  // Sliders update state + the live readout in place (no rerender, so
  // dragging and keyboard adjustment never lose focus); animation
  // loops read the same state object, so they respond immediately.
  root.querySelectorAll('[data-sim-input]').forEach((input) => {
    input.addEventListener('input', () => {
      const simId = input.getAttribute('data-sim-id');
      const key = input.getAttribute('data-sim-input');
      const st = simEnsureState(state, simId);
      st[key] = Number(input.value);
      const out = input.closest('.sim-slider')?.querySelector('[data-sim-output]');
      if (out) out.textContent = `${input.value}${input.getAttribute('data-sim-unit') || ''}`;
      if (simId === 'chemistry' && key === 'ph') {
        const ph = simPhInfo(st.ph);
        const el = root.querySelector('[data-sim-ph-text]');
        if (el) el.innerHTML = `<strong>pH ${ph.value} — ${simEsc(ph.kind)}.</strong> Example: ${simEsc(ph.example)}. ` +
          simEsc(ph.value < 7 ? 'Acids contain hydrogen ions (H⁺); lower pH means more acidic.'
            : ph.value > 7 ? 'Alkalis contain hydroxide ions (OH⁻); higher pH means more alkaline.'
            : 'Pure water is neutral: equal H⁺ and OH⁻ ions.');
      }
      if (simId === 'chemistry' && key === 'temp') {
        const m = simMatterInfo(st.temp);
        const el = root.querySelector('[data-sim-matter-text]');
        if (el) el.innerHTML = `<strong>${simEsc(m.state)}.</strong> ${simEsc(m.text)}`;
      }
      if (simId === 'biology') {
        const r = simPhotoRate(st.sun, st.co2, st.water);
        [['oxygen', r.oxygen], ['glucose', r.glucose]].forEach(([k, v]) => {
          const fill = root.querySelector(`[data-sim-bar="${k}"]`);
          const val = root.querySelector(`[data-sim-bar-value="${k}"]`);
          if (fill) fill.style.width = `${v}%`;
          if (val) val.textContent = `${v}%`;
        });
        const el = root.querySelector('[data-sim-photo-text]');
        if (el) el.innerHTML = `<strong>Rate: ${r.rate}% of maximum.</strong> ${simEsc(simPhotoText(r))}`;
      }
    });
  });

  root.querySelectorAll('[data-sim-canvas]').forEach((canvas) => {
    const kind = canvas.getAttribute('data-sim-canvas');
    if (kind === 'particles') simDrawParticles(state, canvas);
    else if (kind === 'molecule') simDrawMolecule(state, canvas);
    else if (kind === 'solar') simDrawSolar(state, canvas, doRerender);
  });
}

// Guarded export for Node tests only; in the browser this is a plain
// script and the names above are globals, like other INVICTUS modules.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { STUDY_SIMS, STUDY_SIMS_CSS, renderStudySim, bindStudySims, stopStudySimAnimations, studySimQuiz, studySimFacts };
}
