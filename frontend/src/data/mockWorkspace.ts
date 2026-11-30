import { Highlight, SearchPreviewResponse, WorkspaceDocument } from '../types/beacon';

const svgToDataUrl = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

const NOTE_PAGE_1_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1040" viewBox="0 0 800 1040">
  <rect width="800" height="1040" fill="#FAF7F2"/>
  <g stroke="#EDE6D8" stroke-width="1">
    <line x1="0" y1="90" x2="800" y2="90"/>
    <line x1="0" y1="130" x2="800" y2="130"/>
    <line x1="0" y1="170" x2="800" y2="170"/>
    <line x1="0" y1="210" x2="800" y2="210"/>
    <line x1="0" y1="250" x2="800" y2="250"/>
    <line x1="0" y1="290" x2="800" y2="290"/>
    <line x1="0" y1="330" x2="800" y2="330"/>
    <line x1="0" y1="370" x2="800" y2="370"/>
  </g>
  <line x1="72" y1="0" x2="72" y2="1040" stroke="#E8B4A0" stroke-width="1.5" opacity="0.6"/>
  <text x="92" y="68" font-family="Georgia, serif" font-size="26" font-weight="bold" fill="#241E1B">Lecture 04: Second Law &amp; The Carnot Cycle</text>
  <text x="92" y="114" font-family="sans-serif" font-size="15" fill="#241E1B">1. Kelvin-Planck &amp; Clausius Statements: No cyclic heat engine can convert</text>
  <text x="92" y="142" font-family="sans-serif" font-size="15" fill="#241E1B">all absorbed heat into mechanical work without rejecting heat to a cold sink.</text>
  <text x="92" y="182" font-family="sans-serif" font-size="15" fill="#241E1B">2. Reversible Carnot Engine operates between reservoirs T_H and T_C via</text>
  <text x="92" y="210" font-family="sans-serif" font-size="15" fill="#241E1B">two isothermal and two adiabatic (isentropic) quasi-static processes.</text>

  <!-- Formula block -->
  <rect x="92" y="242" width="380" height="72" rx="8" fill="#F6F2EA" stroke="#DDD3C2"/>
  <text x="115" y="286" font-family="monospace" font-size="20" fill="#241E1B">η_carnot = 1 - (T_C / T_H) = W_net / Q_H</text>

  <!-- Diagram 1: P-V Diagram -->
  <rect x="92" y="345" width="616" height="310" rx="10" fill="#F6F2EA" stroke="#DDD3C2" stroke-width="1.5"/>
  <text x="114" y="375" font-family="sans-serif" font-size="13" font-weight="bold" fill="#6B6056">FIG 4.1 — CARNOT P-V INDICATOR DIAGRAM</text>
  <line x1="150" y1="610" x2="640" y2="610" stroke="#241E1B" stroke-width="2"/>
  <line x1="150" y1="610" x2="150" y2="405" stroke="#241E1B" stroke-width="2"/>
  <text x="128" y="415" font-family="monospace" font-size="14" fill="#241E1B">P</text>
  <text x="646" y="615" font-family="monospace" font-size="14" fill="#241E1B">V</text>
  <path d="M 210 440 Q 320 465 440 500 Q 490 555 560 575 Q 390 560 280 525 Q 235 485 210 440 Z" fill="rgba(196, 115, 71, 0.14)" stroke="#C47347" stroke-width="2.5"/>
  <circle cx="210" cy="440" r="5" fill="#C47347"/>
  <circle cx="440" cy="500" r="5" fill="#C47347"/>
  <circle cx="560" cy="575" r="5" fill="#241E1B"/>
  <circle cx="280" cy="525" r="5" fill="#241E1B"/>
  <text x="200" y="428" font-family="monospace" font-size="12" fill="#241E1B">1 (T_H)</text>
  <text x="448" y="495" font-family="monospace" font-size="12" fill="#241E1B">2 (Isothermal Exp.)</text>
  <text x="530" y="595" font-family="monospace" font-size="12" fill="#241E1B">3 (T_C)</text>
  <text x="205" y="545" font-family="monospace" font-size="12" fill="#241E1B">4 (Adiabatic Comp.)</text>
  <text x="335" y="528" font-family="Georgia, serif" font-style="italic" font-size="14" fill="#C47347">W_net = ∮ P dV</text>

  <!-- Bottom text + Diagram 2 -->
  <text x="92" y="695" font-family="sans-serif" font-size="15" fill="#241E1B">3. Clausius Inequality &amp; Entropy: For any irreversible cycle, ∮ (δQ / T) &lt; 0.</text>
  <text x="92" y="725" font-family="sans-serif" font-size="15" fill="#241E1B">Entropy S is a state function: ΔS = ∫_rev (δQ / T) ≥ 0 for isolated systems.</text>

  <rect x="92" y="760" width="616" height="225" rx="10" fill="#F6F2EA" stroke="#DDD3C2" stroke-width="1.5"/>
  <text x="114" y="788" font-family="sans-serif" font-size="13" font-weight="bold" fill="#6B6056">FIG 4.2 — T-S RECTANGLE &amp; HEAT RESERVOIR FLOW</text>
  <rect x="170" y="820" width="160" height="120" fill="rgba(217, 160, 91, 0.2)" stroke="#D9A05B" stroke-width="2"/>
  <text x="145" y="825" font-family="monospace" font-size="12" fill="#241E1B">T_H</text>
  <text x="145" y="940" font-family="monospace" font-size="12" fill="#241E1B">T_C</text>
  <text x="205" y="885" font-family="monospace" font-size="13" fill="#241E1B">W_net = Area</text>
  <rect x="445" y="810" width="190" height="36" rx="6" fill="#EDE6D8" stroke="#C47347"/>
  <text x="485" y="833" font-family="sans-serif" font-size="12" fill="#241E1B">Hot Source (T_H)</text>
  <circle cx="540" cy="882" r="22" fill="#FAF7F2" stroke="#241E1B" stroke-width="1.5"/>
  <text x="533" y="887" font-family="monospace" font-size="13" fill="#241E1B">E</text>
  <rect x="445" y="922" width="190" height="36" rx="6" fill="#EDE6D8" stroke="#6B6056"/>
  <text x="490" y="945" font-family="sans-serif" font-size="12" fill="#241E1B">Cold Sink (T_C)</text>
</svg>
`);

const DIAGRAM_PV_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="520" height="260" viewBox="0 0 520 260">
  <rect width="520" height="260" fill="#FAF7F2" rx="8"/>
  <line x1="65" y1="215" x2="465" y2="215" stroke="#241E1B" stroke-width="2"/>
  <line x1="65" y1="215" x2="65" y2="30" stroke="#241E1B" stroke-width="2"/>
  <text x="45" y="40" font-family="monospace" font-size="13" fill="#241E1B">P</text>
  <text x="472" y="220" font-family="monospace" font-size="13" fill="#241E1B">V</text>
  <path d="M 115 65 Q 215 90 325 125 Q 370 175 430 190 Q 280 175 180 145 Q 140 105 115 65 Z" fill="rgba(196, 115, 71, 0.16)" stroke="#C47347" stroke-width="2.5"/>
  <circle cx="115" cy="65" r="4.5" fill="#C47347"/>
  <circle cx="325" cy="125" r="4.5" fill="#C47347"/>
  <circle cx="430" cy="190" r="4.5" fill="#241E1B"/>
  <circle cx="180" cy="145" r="4.5" fill="#241E1B"/>
  <text x="105" y="54" font-family="monospace" font-size="11" fill="#241E1B">1 (T_H)</text>
  <text x="332" y="120" font-family="monospace" font-size="11" fill="#241E1B">2 (Isothermal)</text>
  <text x="400" y="207" font-family="monospace" font-size="11" fill="#241E1B">3 (T_C)</text>
  <text x="105" y="162" font-family="monospace" font-size="11" fill="#241E1B">4 (Adiabatic)</text>
  <text x="225" y="146" font-family="Georgia, serif" font-style="italic" font-size="13" fill="#C47347">W_net = ∮ P dV</text>
</svg>
`);

const DIAGRAM_TS_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="520" height="220" viewBox="0 0 520 220">
  <rect width="520" height="220" fill="#FAF7F2" rx="8"/>
  <rect x="70" y="45" width="150" height="120" fill="rgba(217, 160, 91, 0.22)" stroke="#D9A05B" stroke-width="2"/>
  <text x="40" y="52" font-family="monospace" font-size="12" fill="#241E1B">T_H</text>
  <text x="40" y="168" font-family="monospace" font-size="12" fill="#241E1B">T_C</text>
  <text x="102" y="110" font-family="monospace" font-size="12" fill="#241E1B">W_net = ΔT · ΔS</text>
  <rect x="295" y="32" width="175" height="34" rx="6" fill="#EDE6D8" stroke="#C47347"/>
  <text x="328" y="54" font-family="sans-serif" font-size="12" fill="#241E1B">Hot Source (T_H)</text>
  <circle cx="382" cy="108" r="22" fill="#FAF7F2" stroke="#241E1B" stroke-width="1.5"/>
  <text x="376" y="113" font-family="monospace" font-size="13" fill="#241E1B">E</text>
  <line x1="382" y1="66" x2="382" y2="86" stroke="#C47347" stroke-width="2"/>
  <line x1="382" y1="130" x2="382" y2="152" stroke="#6B6056" stroke-width="2"/>
  <line x1="404" y1="108" x2="455" y2="108" stroke="#241E1B" stroke-width="2"/>
  <text x="458" y="112" font-family="monospace" font-size="11" fill="#241E1B">W_net</text>
  <rect x="295" y="152" width="175" height="34" rx="6" fill="#EDE6D8" stroke="#6B6056"/>
  <text x="334" y="174" font-family="sans-serif" font-size="12" fill="#241E1B">Cold Sink (T_C)</text>
</svg>
`);

const NOTE_PAGE_2_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="920" viewBox="0 0 800 920">
  <rect width="800" height="920" fill="#FAF7F2"/>
  <line x1="72" y1="0" x2="72" y2="920" stroke="#E8B4A0" stroke-width="1.5" opacity="0.6"/>
  <text x="92" y="68" font-family="Georgia, serif" font-size="25" font-weight="bold" fill="#241E1B">CS229: Backpropagation &amp; Gradient Descent</text>
  <text x="92" y="114" font-family="sans-serif" font-size="15" fill="#241E1B">Chain rule computation across layered computational graphs enables</text>
  <text x="92" y="142" font-family="sans-serif" font-size="15" fill="#241E1B">O(W) reverse-mode automatic differentiation for deep networks.</text>
  <rect x="92" y="180" width="616" height="240" rx="10" fill="#F6F2EA" stroke="#DDD3C2" stroke-width="1.5"/>
  <text x="115" y="210" font-family="sans-serif" font-size="13" font-weight="bold" fill="#6B6056">FIG 2.1 — COMPUTATION GRAPH (FORWARD &amp; BACKWARD PASS)</text>
  <circle cx="170" cy="300" r="28" fill="#EDE6D8" stroke="#241E1B" stroke-width="1.5"/>
  <text x="164" y="305" font-family="monospace" font-size="14" fill="#241E1B">x</text>
  <circle cx="330" cy="300" r="28" fill="#EDE6D8" stroke="#C47347" stroke-width="2"/>
  <text x="318" y="305" font-family="monospace" font-size="14" fill="#241E1B">z=Wx</text>
  <circle cx="490" cy="300" r="28" fill="#EDE6D8" stroke="#D9A05B" stroke-width="2"/>
  <text x="478" y="305" font-family="monospace" font-size="14" fill="#241E1B">σ(z)</text>
  <circle cx="640" cy="300" r="28" fill="#EDE6D8" stroke="#241E1B" stroke-width="1.5"/>
  <text x="633" y="305" font-family="monospace" font-size="14" fill="#241E1B">L</text>
  <line x1="198" y1="295" x2="300" y2="295" stroke="#241E1B" stroke-width="1.5"/>
  <line x1="358" y1="295" x2="460" y2="295" stroke="#241E1B" stroke-width="1.5"/>
  <line x1="518" y1="295" x2="610" y2="295" stroke="#241E1B" stroke-width="1.5"/>
  <text x="370" y="370" font-family="monospace" font-size="13" fill="#C47347">← ∂L/∂W = (∂L/∂a)(∂a/∂z)(∂z/∂W)</text>
</svg>
`);

const DIAGRAM_BACKPROP_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="520" height="200" viewBox="0 0 520 200">
  <rect width="520" height="200" fill="#FAF7F2" rx="8"/>
  <circle cx="80" cy="95" r="24" fill="#EDE6D8" stroke="#241E1B" stroke-width="1.5"/>
  <text x="74" y="100" font-family="monospace" font-size="13" fill="#241E1B">x</text>
  <circle cx="205" cy="95" r="24" fill="#EDE6D8" stroke="#C47347" stroke-width="2"/>
  <text x="191" y="100" font-family="monospace" font-size="12" fill="#241E1B">Wx+b</text>
  <circle cx="330" cy="95" r="24" fill="#EDE6D8" stroke="#D9A05B" stroke-width="2"/>
  <text x="318" y="100" font-family="monospace" font-size="12" fill="#241E1B">σ(z)</text>
  <circle cx="445" cy="95" r="24" fill="#EDE6D8" stroke="#241E1B" stroke-width="1.5"/>
  <text x="439" y="100" font-family="monospace" font-size="13" fill="#241E1B">L</text>
  <line x1="104" y1="90" x2="181" y2="90" stroke="#241E1B" stroke-width="1.5"/>
  <line x1="229" y1="90" x2="306" y2="90" stroke="#241E1B" stroke-width="1.5"/>
  <line x1="354" y1="90" x2="421" y2="90" stroke="#241E1B" stroke-width="1.5"/>
  <text x="150" y="155" font-family="monospace" font-size="12" fill="#C47347">← ∂L/∂W = δ · xᵀ</text>
</svg>
`);

export const MOCK_DOCUMENTS: WorkspaceDocument[] = [
  {
    id: 'doc-thermo-04',
    title: 'Thermodynamics & Carnot Cycle — Lecture 04',
    subject: 'ME 201 · Engineering Thermodynamics',
    uploaded_at: 'Today, 09:42 AM',
    cv: {
      doc_id: 'doc-thermo-04',
      title: 'Thermodynamics & Carnot Cycle — Lecture 04',
      raw_text: `Lecture 04: Second Law & The Carnot Cycle

1. Kelvin-Planck & Clausius Statements: No cyclic heat engine can convert all absorbed heat into mechanical work without rejecting heat to a cold sink.
2. Reversible Carnot Engine operates between reservoirs T_H and T_C via two isothermal and two adiabatic (isentropic) quasi-static processes.
Formula: η_carnot = 1 - (T_C / T_H) = W_net / Q_H
3. Clausius Inequality & Entropy: For any irreversible cycle, ∮ (δQ / T) < 0. Entropy S is a state function: ΔS = ∫_rev (δQ / T) ≥ 0 for isolated systems.`,
      pages: [
        {
          page_num: 1,
          image_url: NOTE_PAGE_1_SVG,
          width: 800,
          height: 1040,
          regions: [
            {
              type: 'text',
              bbox: [82, 38, 635, 190],
              confidence: 0.96,
              text: 'Lecture 04: Second Law & The Carnot Cycle. Kelvin-Planck & Clausius Statements; Reversible Carnot Engine.',
            },
            {
              type: 'formula',
              bbox: [88, 238, 390, 80],
              confidence: 0.93,
              text: 'η_carnot = 1 - (T_C / T_H) = W_net / Q_H',
            },
            {
              type: 'diagram',
              bbox: [88, 340, 624, 320],
              confidence: 0.98,
            },
            {
              type: 'text',
              bbox: [82, 672, 635, 70],
              confidence: 0.95,
              text: 'Clausius Inequality & Entropy: For any irreversible cycle, ∮ (δQ / T) < 0.',
            },
            {
              type: 'diagram',
              bbox: [88, 755, 624, 235],
              confidence: 0.97,
            },
          ],
        },
      ],
      diagrams: [
        {
          id: 'diag-pv-cycle',
          url: DIAGRAM_PV_SVG,
          caption: 'Fig 4.1 — Carnot P-V Indicator Diagram (Isothermal & Adiabatic legs)',
          page_num: 1,
        },
        {
          id: 'diag-ts-reservoir',
          url: DIAGRAM_TS_SVG,
          caption: 'Fig 4.2 — T-S Rectangle & Heat Reservoir Energy Flow',
          page_num: 1,
        },
      ],
    },
    summary: {
      tldr: 'The Second Law of Thermodynamics bounds heat-to-work conversion: no cyclic engine can achieve 100% thermal efficiency. The reversible Carnot cycle sets the theoretical maximum efficiency η = 1 − T_C / T_H, while the Clausius inequality establishes entropy as a state function that never decreases in isolated systems.',
      sections: [
        {
          heading: '1. Second Law Formulations & Reversibility',
          bullets: [
            'Kelvin-Planck Statement: Impossible to construct a cyclic device that produces work while exchanging heat with only a single thermal reservoir.',
            'Clausius Statement: Heat cannot spontaneously flow from a colder body to a warmer body without external work input.',
            'Carnot’s Theorem: All reversible engines operating between the same T_H and T_C have identical efficiency, strictly greater than any irreversible engine.',
          ],
          related_diagram_id: 'diag-pv-cycle',
        },
        {
          heading: '2. Carnot Cycle Stages & Efficiency Derivation',
          bullets: [
            '1 → 2 (Isothermal Expansion at T_H): System absorbs heat Q_H while expanding quasi-statically.',
            '2 → 3 (Adiabatic Expansion): Temperature drops from T_H to T_C with zero heat transfer (δQ = 0).',
            '3 → 4 (Isothermal Compression at T_C): Heat Q_C is rejected to the cold sink.',
            '4 → 1 (Adiabatic Compression): Working fluid returns to initial state at T_H, closing the cycle.',
          ],
          related_diagram_id: 'diag-ts-reservoir',
        },
        {
          heading: '3. Clausius Inequality & Entropy Generation',
          bullets: [
            'For any reversible cycle ∮(δQ/T) = 0; for an irreversible cycle ∮(δQ/T) < 0.',
            'Entropy change ΔS = S₂ − S₁ is path-independent, making S an exact thermodynamic state property.',
            'Entropy generation S_gen ≥ 0 quantifies irreversibility due to friction, finite-ΔT heat transfer, and unrestrained expansion.',
          ],
          related_diagram_id: null,
        },
      ],
      key_takeaways: [
        'Carnot efficiency depends solely on absolute reservoir temperatures (in Kelvin), never on the working fluid.',
        'Area enclosed by both P-V and T-S Carnot loops equals net work output W_net = Q_H − Q_C.',
        'Maximum work extraction occurs only when every process in the cycle is internally and externally reversible.',
      ],
    },
    topics: [
      {
        id: 'topic-carnot',
        name: 'Carnot Cycle & Efficiency',
        importance_score: 10,
        pyq_match_level: 'high',
        summary: '4-stage reversible cycle (2 isothermal, 2 adiabatic) and η = 1 − T_C/T_H derivations.',
      },
      {
        id: 'topic-second-law',
        name: 'Kelvin-Planck & Clausius Statements',
        importance_score: 9,
        pyq_match_level: 'high',
        summary: 'Equivalence proofs between heat engine and refrigerator formulations of the Second Law.',
      },
      {
        id: 'topic-clausius-inequality',
        name: 'Clausius Inequality & Entropy',
        importance_score: 8,
        pyq_match_level: 'high',
        summary: 'Proof of ∮(δQ/T) ≤ 0 and entropy as an exact state function for isolated systems.',
      },
      {
        id: 'topic-ts-diagram',
        name: 'T-S & P-V Indicator Diagrams',
        importance_score: 7,
        pyq_match_level: 'medium',
        summary: 'Graphical interpretation of net work and heat transfer using area under curves.',
      },
      {
        id: 'topic-irreversibility',
        name: 'Irreversibility & Lost Work',
        importance_score: 6,
        pyq_match_level: 'low',
        summary: 'Sources of entropy generation: friction, mixing, and finite-temperature-difference heat flow.',
      },
    ],
    questions: {
      mcqs: [
        {
          question: 'A Carnot engine operates between 600 K and 300 K. If it absorbs 800 kJ from the hot reservoir, what is the net work output?',
          options: ['200 kJ', '400 kJ', '533 kJ', '600 kJ'],
          correct_index: 1,
          explanation: 'η_carnot = 1 − (300 / 600) = 0.50. Therefore W_net = η × Q_H = 0.50 × 800 kJ = 400 kJ.',
          topic_id: 'topic-carnot',
        },
        {
          question: 'Which pair of processes forms the two vertical boundaries of a Carnot cycle on a T-S diagram?',
          options: [
            'Two isobaric processes',
            'Two isothermal processes',
            'Two reversible adiabatic (isentropic) processes',
            'Two isochoric processes',
          ],
          correct_index: 2,
          explanation: 'Reversible adiabatic processes have δQ = 0, so ΔS = 0 (constant entropy), forming vertical lines on a T-S plot.',
          topic_id: 'topic-ts-diagram',
        },
        {
          question: 'For an irreversible cyclic process, the Clausius integral ∮ (δQ / T) is always:',
          options: ['Equal to zero', 'Strictly greater than zero', 'Strictly less than zero', 'Dependent on working fluid'],
          correct_index: 2,
          explanation: 'The Clausius inequality states ∮(δQ/T) ≤ 0, with strict inequality (< 0) holding for any irreversible cycle.',
          topic_id: 'topic-clausius-inequality',
        },
      ],
      short_answer: [
        {
          question: 'Why does the Carnot efficiency depend only on reservoir temperatures and not on the working substance?',
          model_answer:
            'Because every process in a Carnot cycle is reversible, Carnot’s theorem proves that any two reversible engines operating between the same T_H and T_C must have identical efficiency; otherwise, one could drive the other in reverse to violate the Clausius statement.',
          topic_id: 'topic-carnot',
        },
        {
          question: 'State the equivalence between the Kelvin-Planck and Clausius statements in two sentences.',
          model_answer:
            'If a device violates the Clausius statement by transferring heat from T_C to T_H without work, it can be coupled with a standard heat engine to convert heat from a single reservoir entirely into work, violating Kelvin-Planck. Conversely, a Kelvin-Planck violator can drive a refrigerator to move heat from cold to hot with zero net work.',
          topic_id: 'topic-second-law',
        },
      ],
      possible_exam_questions: [
        {
          question: 'Derive the expression for Carnot cycle efficiency using an ideal gas as the working fluid, and sketch both P-V and T-S diagrams.',
          marks: 10,
          key_points_to_cover: [
            'Label all 4 state points (1→2 isothermal exp., 2→3 adiabatic exp., 3→4 isothermal comp., 4→1 adiabatic comp.)',
            'Compute Q_H = nRT_H ln(V₂/V₁) and Q_C = nRT_C ln(V₃/V₄)',
            'Apply adiabatic relation T_H V₂^(γ−1) = T_C V₃^(γ−1) to show V₂/V₁ = V₃/V₄',
            'Conclude η = 1 − Q_C/Q_H = 1 − T_C/T_H',
          ],
          topic_id: 'topic-carnot',
        },
        {
          question: 'Prove that entropy is a property of the system using the Clausius inequality for reversible cycles.',
          marks: 5,
          key_points_to_cover: [
            'Consider two reversible paths A and B between states 1 and 2',
            'Write ∮(δQ/T)_rev = 0 and split into path A (1→2) and reverse path B (2→1)',
            'Show ∫_A (δQ/T) = ∫_B (δQ/T), proving path independence',
          ],
          topic_id: 'topic-clausius-inequality',
        },
      ],
    },
    pyqResults: [
      {
        title: 'GATE ME 2022 — Carnot Engine & Entropy Generation Question Paper',
        url: 'https://example.edu/gate-me-2022-thermo-pyq',
        snippet: 'Q.14: A reversible heat engine receives 6 kJ from a reservoir at T_H and rejects 2 kJ at 300 K. Find T_H and entropy change of the universe.',
        source_domain: 'gate.iitkgp.ac.in',
        matched_topic: 'Carnot Cycle & Efficiency',
        type: 'pdf',
      },
      {
        title: 'MIT 2.005 — Second Law & Clausius Inequality Problem Set (Solved)',
        url: 'https://ocw.mit.edu/courses/2-005-thermal-fluids-engineering',
        snippet: 'Worked exam problems covering equivalence of Kelvin-Planck and Clausius statements, plus T-S cycle area calculations.',
        source_domain: 'ocw.mit.edu',
        matched_topic: 'Kelvin-Planck & Clausius Statements',
        type: 'web',
      },
      {
        title: 'University End-Sem PYQ (2021–2024) — Thermodynamics Set B [Paywalled]',
        url: 'https://paywalled-exam-archive.example.com/thermo-set-b',
        snippet: 'Full 10-mark derivation questions on Carnot theorem and lost work in irreversible heat exchangers.',
        source_domain: 'exam-archive.example.com',
        matched_topic: 'Clausius Inequality & Entropy',
        type: 'web',
      },
    ],
    notesResults: [
      {
        title: 'NPTEL Lecture Notes — Second Law of Thermodynamics & Entropy',
        url: 'https://nptel.ac.in/courses/112105123/carnot-notes',
        snippet: 'Comprehensive handwritten-style derivations of Carnot efficiency, thermodynamic temperature scale, and Clausius theorem.',
        source_domain: 'nptel.ac.in',
        matched_topic: 'Carnot Cycle & Efficiency',
        type: 'web',
      },
      {
        title: 'Thermodynamics Cheat Sheet — P-V vs T-S Diagrams',
        url: 'https://engineering-handbook.example.org/ts-pv-diagrams',
        snippet: 'Side-by-side comparison of isothermal, isentropic, isobaric, and isochoric curves on P-V and T-S planes.',
        source_domain: 'engineering-handbook.example.org',
        matched_topic: 'T-S & P-V Indicator Diagrams',
        type: 'web',
      },
    ],
    mindMap: {
      nodes: [
        {
          id: 'root',
          label: 'Second Law & Carnot Cycle',
          category: 'root',
          details: 'Core governing principles of heat-to-work limits, reversibility, and entropy.',
        },
        {
          id: 't-carnot',
          label: 'Carnot Cycle (η = 1 − T_C/T_H)',
          category: 'topic',
          details: 'Maximum theoretical efficiency between two thermal reservoirs T_H and T_C.',
        },
        {
          id: 't-second-law',
          label: 'Kelvin-Planck & Clausius',
          category: 'topic',
          details: 'Two logically equivalent statements forbidding 100% heat-to-work conversion or spontaneous cold-to-hot flow.',
        },
        {
          id: 't-entropy',
          label: 'Clausius Inequality & Entropy',
          category: 'topic',
          details: '∮(δQ/T) ≤ 0 defines entropy S as an exact state function.',
        },
        {
          id: 'sub-iso',
          label: '2 Isothermal + 2 Adiabatic',
          category: 'subtopic',
          details: 'Heat absorbed at T_H, rejected at T_C; adiabatic legs connect the two temperature levels.',
        },
        {
          id: 'diag-node-pv',
          label: 'Fig 4.1: P-V Indicator Loop',
          category: 'diagram',
          diagram_url: DIAGRAM_PV_SVG,
          details: 'Enclosed area represents net mechanical work W_net = ∮ P dV.',
        },
        {
          id: 'q-node-10m',
          label: '10M Exam Q: Ideal Gas Derivation',
          category: 'question',
          details: 'High-frequency PYQ: Derive η = 1 − T_C/T_H using ideal gas relations and sketch P-V/T-S plots.',
        },
      ],
      edges: [
        { id: 'e1', source: 'root', target: 't-second-law', label: 'postulates' },
        { id: 'e2', source: 'root', target: 't-carnot', label: 'idealizes' },
        { id: 'e3', source: 'root', target: 't-entropy', label: 'quantifies' },
        { id: 'e4', source: 't-carnot', target: 'sub-iso', label: '4 stages' },
        { id: 'e5', source: 'sub-iso', target: 'diag-node-pv', label: 'visualized by' },
        { id: 'e6', source: 't-carnot', target: 'q-node-10m', label: 'tested in' },
        { id: 'e7', source: 't-second-law', target: 't-entropy', label: 'implies' },
      ],
    },
  },
  {
    id: 'doc-cs229-backprop',
    title: 'Backpropagation & Gradient Descent — CS229',
    subject: 'CS 229 · Machine Learning',
    uploaded_at: 'Yesterday, 06:15 PM',
    cv: {
      doc_id: 'doc-cs229-backprop',
      title: 'Backpropagation & Gradient Descent — CS229',
      raw_text: `CS229: Backpropagation & Gradient Descent
Chain rule computation across layered computational graphs enables O(W) reverse-mode automatic differentiation for deep networks.`,
      pages: [
        {
          page_num: 1,
          image_url: NOTE_PAGE_2_SVG,
          width: 800,
          height: 920,
          regions: [
            {
              type: 'text',
              bbox: [85, 42, 620, 115],
              confidence: 0.95,
              text: 'CS229: Backpropagation & Gradient Descent. Chain rule computation across layered computational graphs.',
            },
            {
              type: 'diagram',
              bbox: [88, 175, 624, 250],
              confidence: 0.97,
            },
          ],
        },
      ],
      diagrams: [
        {
          id: 'diag-comp-graph',
          url: DIAGRAM_BACKPROP_SVG,
          caption: 'Fig 2.1 — Forward & Backward Pass Computation Graph',
          page_num: 1,
        },
      ],
    },
    summary: {
      tldr: 'Reverse-mode automatic differentiation (backpropagation) computes exact parameter gradients in a single backward sweep by caching intermediate activations during the forward pass.',
      sections: [
        {
          heading: '1. Reverse-Mode Chain Rule',
          bullets: [
            'Forward pass evaluates z = Wx + b and activation a = σ(z), storing values for gradient reuse.',
            'Backward pass propagates upstream error signal δ = ∂L/∂z from output layer to input layer.',
          ],
          related_diagram_id: 'diag-comp-graph',
        },
      ],
      key_takeaways: [
        'Backpropagation reduces gradient complexity from O(W²) naive finite differences to O(W).',
      ],
    },
    topics: [
      {
        id: 'topic-chain-rule',
        name: 'Computational Graph & Chain Rule',
        importance_score: 9,
        pyq_match_level: 'high',
        summary: 'Local Jacobian products and upstream gradient flow.',
      },
      {
        id: 'topic-vanishing',
        name: 'Vanishing Gradients',
        importance_score: 8,
        pyq_match_level: 'medium',
        summary: 'Why saturating activations like sigmoid attenuate gradients in deep layers.',
      },
    ],
    questions: {
      mcqs: [
        {
          question: 'Why does backpropagation cache forward activations z and a?',
          options: [
            'To reduce GPU memory usage',
            'To avoid recomputing upstream terms during the backward chain-rule pass',
            'To normalize batch statistics',
            'To replace the learning rate',
          ],
          correct_index: 1,
          explanation: 'Local derivatives such as ∂a/∂z depend on the forward values; caching them keeps the backward pass O(W).',
          topic_id: 'topic-chain-rule',
        },
      ],
      short_answer: [
        {
          question: 'What causes vanishing gradients in deep sigmoid networks?',
          model_answer: 'The maximum derivative of the sigmoid function is 0.25. Multiplying many terms ≤ 0.25 across layers causes gradients to shrink exponentially toward zero.',
          topic_id: 'topic-vanishing',
        },
      ],
      possible_exam_questions: [
        {
          question: 'Derive the weight gradient ∂L/∂W^(l) for an L-layer MLP with cross-entropy loss.',
          marks: 10,
          key_points_to_cover: [
            'Define pre-activation z^(l) and activation a^(l)',
            'Compute output layer error δ^(L) = a^(L) − y',
            'Show recurrence δ^(l) = (W^(l+1)ᵀ δ^(l+1)) ⊙ σ\'(z^(l))',
          ],
          topic_id: 'topic-chain-rule',
        },
      ],
    },
    pyqResults: [
      {
        title: 'Stanford CS229 Midterm — Backpropagation Matrix Calculus',
        url: 'https://cs229.stanford.edu/midterm-backprop',
        snippet: 'Derive matrix-form gradients for a 2-layer neural network with ReLU hidden units.',
        source_domain: 'cs229.stanford.edu',
        matched_topic: 'Computational Graph & Chain Rule',
        type: 'web',
      },
    ],
    notesResults: [
      {
        title: 'CS231n Notes — Backpropagation, Intuitions & Vectorization',
        url: 'https://cs231n.github.io/optimization-2/',
        snippet: 'Detailed walkthrough of local gradients, add/mul/max gates, and staged computation.',
        source_domain: 'cs231n.github.io',
        matched_topic: 'Computational Graph & Chain Rule',
        type: 'web',
      },
    ],
    mindMap: {
      nodes: [
        {
          id: 'root-bp',
          label: 'Backpropagation',
          category: 'root',
          details: 'Reverse-mode automatic differentiation for neural networks.',
        },
        {
          id: 't-graph',
          label: 'Computation Graph',
          category: 'topic',
          details: 'Directed acyclic graph of elementary differentiable operations.',
        },
        {
          id: 'd-bp',
          label: 'Fig 2.1: Forward/Backward',
          category: 'diagram',
          diagram_url: DIAGRAM_BACKPROP_SVG,
          details: 'Visualizes forward activations and backward δ flow.',
        },
      ],
      edges: [
        { id: 'bp-e1', source: 'root-bp', target: 't-graph', label: 'uses' },
        { id: 'bp-e2', source: 't-graph', target: 'd-bp', label: 'illustrated by' },
      ],
    },
  },
];

export const MOCK_INITIAL_HIGHLIGHTS: Highlight[] = [
  {
    id: 'hl-1',
    doc_id: 'doc-thermo-04',
    source_module: 'summary',
    anchor_id: 'summary-tldr',
    text: 'reversible Carnot cycle sets the theoretical maximum efficiency η = 1 − T_C / T_H',
    color: 'gold',
    note: 'Remember: temperatures MUST be in Kelvin for all numerical PYQs!',
    created_at: '10:04 AM',
  },
  {
    id: 'hl-2',
    doc_id: 'doc-thermo-04',
    source_module: 'ingest',
    anchor_id: 'ingest-raw-text',
    text: 'For any irreversible cycle, ∮ (δQ / T) < 0.',
    color: 'clay',
    note: 'Key Clausius inequality sign — often tested in GATE MCQs.',
    created_at: '10:07 AM',
  },
  {
    id: 'hl-3',
    doc_id: 'doc-thermo-04',
    source_module: 'summary',
    anchor_id: 'summary-sec-2',
    text: 'Area enclosed by both P-V and T-S Carnot loops equals net work output',
    color: 'sage',
    created_at: '10:12 AM',
  },
];

export const MOCK_PREVIEWS: Record<string, SearchPreviewResponse> = {
  'https://example.edu/gate-me-2022-thermo-pyq': {
    title: 'GATE ME 2022 — Carnot Engine & Entropy Generation Question Paper',
    author: 'IIT Kharagpur · Mechanical Engineering Committee',
    site_name: 'gate.iitkgp.ac.in',
    original_url: 'https://example.edu/gate-me-2022-thermo-pyq',
    fetch_status: 'ok',
    markdown_content: `### Question 14 (2 Marks · Thermodynamics)

A reversible Carnot heat engine receives **6 kJ** of heat from a thermal reservoir at temperature $T_H$ and rejects **2 kJ** of heat to a cold sink at **300 K**.

1. Determine the source temperature $T_H$ in Kelvin.
2. Calculate the net work produced by the engine.
3. Compute the total entropy change of the universe $\\Delta S_{\\text{univ}}$.

---

### Official Solution Key

- Since the engine is **reversible**, the ratio of heat transfers equals the ratio of absolute temperatures:
  \`Q_H / Q_C = T_H / T_C\`
- Substituting values: \`T_H = 300 × (6 / 2) = 900 K\`.
- Net work output: \`W_net = Q_H - Q_C = 6 - 2 = 4 kJ\`.
- For a reversible cycle, total entropy change of the universe is **0 kJ/K** because \`ΔS_source + ΔS_sink = -6/900 + 2/300 = 0\`.`,
  },
  'https://ocw.mit.edu/courses/2-005-thermal-fluids-engineering': {
    title: 'MIT 2.005 — Second Law & Clausius Inequality Problem Set',
    author: 'Prof. John H. Lienhard V',
    site_name: 'MIT OpenCourseWare',
    original_url: 'https://ocw.mit.edu/courses/2-005-thermal-fluids-engineering',
    fetch_status: 'ok',
    markdown_content: `### Problem 3: Equivalence of Second Law Statements

Prove that a violation of the **Clausius statement** implies a violation of the **Kelvin-Planck statement**.

### Conceptual Walkthrough

Suppose a hypothetical refrigerator $R^*$ transfers heat $Q_C$ from a cold reservoir at $T_C$ to a hot reservoir at $T_H$ with **zero work input** ($W = 0$).

Now couple $R^*$ with an ordinary heat engine $E$ operating between the same two reservoirs, such that $E$ rejects exactly $Q_C$ to the cold sink while absorbing $Q_H$ from the hot reservoir and producing net work $W_{\\text{net}} = Q_H - Q_C$.

Looking at the combined system $(R^* + E)$:
- The cold reservoir experiences **zero net heat exchange** ($+Q_C - Q_C = 0$).
- The combined device operates in a cycle, exchanges heat with **only a single reservoir** ($T_H$), and produces net positive work $W_{\\text{net}} > 0$.
- This directly contradicts the **Kelvin-Planck statement**.`,
  },
  'https://paywalled-exam-archive.example.com/thermo-set-b': {
    title: 'University End-Sem PYQ (2021–2024) — Thermodynamics Set B',
    author: null,
    site_name: 'exam-archive.example.com',
    original_url: 'https://paywalled-exam-archive.example.com/thermo-set-b',
    fetch_status: 'blocked',
    markdown_content: '',
  },
};
