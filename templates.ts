import {
  Book,
  BookBlueprint,
  Chapter,
  Citation,
  GlossaryTerm,
  PedagogicalBlockTemplate,
} from '../types/book';

export const COVER_IMAGES = [
  {
    id: 'stem-handbook',
    label: 'Mathematical Grid & Linen',
    url: '/src/assets/images/cover_stem_handbook_1797217786479.jpg',
  },
  {
    id: 'humanities-monograph',
    label: 'Archival Stone & Prussian Ink',
    url: '/src/assets/images/cover_humanities_monograph_1797217788465.jpg',
  },
  {
    id: 'sciences-atlas',
    label: 'Botanical & Cellular Atlas',
    url: '/src/assets/images/cover_sciences_atlas_1797217786803.jpg',
  },
] as const;

export const PEDAGOGICAL_BLOCKS: PedagogicalBlockTemplate[] = [
  {
    id: 'objectives',
    label: 'Learning Objectives',
    category: 'Core Pedagogy',
    description: 'Measurable chapter goals framed with Bloom’s Taxonomy action verbs.',
    snippet: `:::objectives[Learning Objectives]
By the end of this chapter, you will be able to:
- **Define** the foundational terminology and scope of the domain.
- **Analyze** competing models and explain their underlying assumptions.
- **Apply** the core framework to solve structured real-world problems.
:::`,
  },
  {
    id: 'definition',
    label: 'Key Concept / Definition',
    category: 'Core Pedagogy',
    description: 'Highlighted formal definition box for core terminology.',
    snippet: `:::definition[Key Concept: Term Name]
**Formal Definition:** Provide a crisp, unambiguous statement of the concept.

*Intuition:* Explain why this idea matters in plain language before introducing notation.
:::`,
  },
  {
    id: 'warning',
    label: 'Common Pitfall / Misconception',
    category: 'Core Pedagogy',
    description: 'Pre-empt frequent student errors and edge-case misunderstandings.',
    snippet: `:::warning[Common Misconception]
Students frequently assume that correlation implies direct causal ordering. Always verify boundary conditions and confounding variables before drawing structural conclusions.
:::`,
  },
  {
    id: 'summary',
    label: 'Chapter Summary & Takeaways',
    category: 'Core Pedagogy',
    description: 'End-of-chapter synthesis checklist linking back to objectives.',
    snippet: `:::summary[Chapter Summary & Key Takeaways]
1. **Core Principle:** Concise one-sentence synthesis of the first major idea.
2. **Methodological Tool:** When and how to deploy the primary technique.
3. **Bridge Ahead:** How these results prepare the reader for the following chapter.
:::`,
  },
  {
    id: 'theorem',
    label: 'Theorem / Lemma & Proof',
    category: 'STEM & Proofs',
    description: 'Formal proposition, conditions, and structured proof outline.',
    snippet: `:::theorem[Theorem 1.1: Fundamental Balance Property]
Let $f: X \\to Y$ be a continuous mapping on a compact domain $X$. Then $f$ attains both its maximum and minimum values on $X$.

**Proof Sketch:** By compactness, every open cover admits a finite subcover...
:::`,
  },
  {
    id: 'example',
    label: 'Worked Example + Solution',
    category: 'STEM & Proofs',
    description: 'Step-by-step problem solving walkthrough with verification.',
    snippet: `:::example[Worked Example 1.2: Step-by-Step Derivation]
**Problem:** Given initial state $x_0 = 4$ and rate $r = 0.25$, compute the equilibrium value after $n = 3$ iterations.

**Step 1 — Identify Parameters:** List known quantities and governing relation.
**Step 2 — Substitute & Simplify:** Show intermediate algebraic steps clearly.
**Step 3 — Verify Units & Limits:** Confirm the result is physically and dimensionally consistent.
:::`,
  },
  {
    id: 'equation',
    label: 'Formula & Variable Legend',
    category: 'STEM & Proofs',
    description: 'Numbered display equation paired with symbol definitions.',
    snippet: `:::equation[Equation (1.4): Governing Conservation Law]
$$J = -D \\frac{d\\phi}{dx}$$

| Symbol | Quantity | SI Unit |
| --- | --- | --- |
| $J$ | Diffusion flux | mol / (m² · s) |
| $D$ | Diffusivity coefficient | m² / s |
| $\\phi$ | Concentration field | mol / m³ |
:::`,
  },
  {
    id: 'case-study',
    label: 'Case Study Vignette',
    category: 'Humanities & Context',
    description: 'Real-world application narrative with seminar discussion prompts.',
    snippet: `:::case-study[Case Study: Urban Transit Electrification]
In 2021, municipal transit planners evaluated battery-electric versus overhead-catenary buses across 14 high-frequency corridors.

**Analysis Questions:**
1. Which capital and operational constraints shaped the final fleet mix?
2. How would cold-climate battery degradation alter the break-even horizon?
:::`,
  },
  {
    id: 'source',
    label: 'Primary Source Excerpt',
    category: 'Humanities & Context',
    description: 'Annotated historical text, archival document, or seminal quote.',
    snippet: `:::source[Primary Source: Archival Memorandum (1968)]
> "A computational system should amplify human judgment rather than obscure the reasoning trail from its operator."

**Historical Context:** Explain the author, archival provenance, and significance to the chapter debate.
:::`,
  },
  {
    id: 'figure',
    label: 'Figure & Caption Frame',
    category: 'Assessment & Visuals',
    description: 'Numbered diagram placeholder with alt text and source credit.',
    snippet: `:::figure[Figure 1.1: System Feedback Architecture]
*[Diagram Specification: Two-stage closed-loop controller showing sensor input, comparator node, and actuator output.]*

**Caption:** Closed-loop regulation reduces steady-state drift under external perturbations. *Source: Author illustration.*
:::`,
  },
  {
    id: 'table',
    label: 'Structured Comparison Table',
    category: 'Assessment & Visuals',
    description: 'Clean Markdown matrix for contrasting theories, methods, or species.',
    snippet: `| Dimension | Approach A | Approach B |
| --- | --- | --- |
| Primary Assumption | Linear response | Nonlinear feedback |
| Data Requirement | Small sample | High-frequency stream |
| Best Use Case | Baseline estimation | Dynamic forecasting |`,
  },
  {
    id: 'quiz',
    label: 'Check Your Understanding Quiz',
    category: 'Assessment & Visuals',
    description: 'End-of-chapter formative questions with hidden/inline answer key.',
    snippet: `:::quiz[Check Your Understanding]
1. **Conceptual Check:** Which condition must hold before applying the approximation in Section 1.2?
   - A) Zero initial variance
   - B) Weak coupling between subsystems
   - C) Strictly discrete time steps

2. **Synthesis Prompt:** Construct a counterexample where the baseline model fails and propose a corrective term.

**Answer Key:** 1. **B** — Weak coupling ensures higher-order cross terms remain negligible. 2. *Answers will vary; look for explicit boundary violations.*
:::`,
  },
];

export const FRONT_BACK_MATTER_TEMPLATES = [
  {
    id: 'preface',
    matterType: 'front' as const,
    title: 'Preface & How to Use This Book',
    subtitle: 'Pedagogical roadmap for instructors and students',
    content: `## Audience & Scope

This textbook is designed for a one-semester or two-semester course sequence. Each chapter opens with measurable learning objectives and concludes with synthesis questions.

## Pedagogical Features

- **Key Concept Boxes** highlight essential definitions on first encounter.
- **Worked Examples** model complete problem-solving workflows before independent exercises.
- **Common Misconception Alerts** flag frequent reasoning errors.

## Instructor Notes & Course Pacing

Chapters 1–4 establish core principles; Chapters 5 onward may be assigned modularly depending on syllabus emphasis.`,
  },
  {
    id: 'notation',
    matterType: 'front' as const,
    title: 'Notation & Symbols Guide',
    subtitle: 'Standard mathematical and editorial conventions',
    content: `## Typographic Conventions

- **Boldface** terms in body prose indicate entries included in the back-matter Glossary.
- Bracketed citations resolve automatically to the active bibliographic style.

## Core Symbols

| Symbol | Meaning | First Introduced |
| --- | --- | --- |
| $\\alpha, \\beta$ | Dimensionless scaling parameters | Chapter 1 |
| $\\Omega$ | Domain or state space | Chapter 2 |
| $\\Delta t$ | Discrete step interval | Chapter 3 |`,
  },
  {
    id: 'appendix-answers',
    matterType: 'back' as const,
    title: 'Appendix A: Selected Exercise Solutions',
    subtitle: 'Worked answers to odd-numbered review problems',
    content: `## Chapter 1 Solutions

**1.1** Begin by isolating the boundary conditions and verifying dimensional homogeneity across both sides of the relation.

**1.3** Counterexample: When $n = 0$, the denominator vanishes and the series diverges.`,
  },
  {
    id: 'acknowledgments',
    matterType: 'front' as const,
    title: 'Acknowledgments',
    subtitle: 'Colleagues, reviewers, and editorial contributors',
    content: `This volume grew out of lecture notes refined over several academic terms. The author gratefully acknowledges the students, teaching fellows, and peer reviewers whose critical feedback strengthened every chapter.`,
  },
];

export const BLOOMS_TAXONOMY = [
  {
    level: 'Remember',
    focus: 'Recall facts, terms, and basic concepts',
    verbs: ['Define', 'Identify', 'List', 'Recall', 'Recognize', 'State'],
    stem: 'Define [term] and identify its primary components.',
  },
  {
    level: 'Understand',
    focus: 'Explain ideas, classify phenomena, summarize',
    verbs: ['Classify', 'Compare', 'Explain', 'Interpret', 'Paraphrase', 'Summarize'],
    stem: 'Explain why [phenomenon] occurs under [condition].',
  },
  {
    level: 'Apply',
    focus: 'Use methods and rules in concrete situations',
    verbs: ['Calculate', 'Demonstrate', 'Derive', 'Implement', 'Model', 'Solve'],
    stem: 'Apply [principle] to calculate [quantity] for the given system.',
  },
  {
    level: 'Analyze',
    focus: 'Draw connections, examine evidence, differentiate',
    verbs: ['Analyze', 'Contrast', 'Deconstruct', 'Differentiate', 'Examine', 'Test'],
    stem: 'Contrast [Model A] with [Model B] with respect to boundary sensitivity.',
  },
  {
    level: 'Evaluate',
    focus: 'Justify decisions, critique methodology',
    verbs: ['Appraise', 'Argue', 'Critique', 'Evaluate', 'Justify', 'Validate'],
    stem: 'Evaluate the validity of [claim] using empirical evidence from [case].',
  },
  {
    level: 'Create',
    focus: 'Produce original designs, proofs, or syntheses',
    verbs: ['Construct', 'Design', 'Formulate', 'Hypothesize', 'Synthesize', 'Propose'],
    stem: 'Formulate an experimental protocol to test [hypothesis].',
  },
];

export const BOOK_BLUEPRINTS: BookBlueprint[] = [
  {
    id: 'stem-engineering',
    name: 'STEM & Engineering Textbook',
    discipline: 'Engineering & Computer Science',
    audienceLevel: 'Undergraduate (2nd–3rd Year)',
    description:
      'Complete quantitative textbook structure with Notation Guide, Formal Theorems, Worked Examples, Problem Sets, and Solutions Appendix.',
    citationStyle: 'IEEE',
    coverImage: COVER_IMAGES[0].url,
    targetWordCount: 55000,
    chapters: [
      {
        matterType: 'front',
        title: 'Preface & Notation Guide',
        subtitle: 'Course prerequisites, symbols, and reading paths',
        learningObjectives: ['Navigate notation conventions and modular chapter dependencies'],
        targetWords: 1200,
        content: FRONT_BACK_MATTER_TEMPLATES[0].content + '\n\n' + FRONT_BACK_MATTER_TEMPLATES[1].content,
      },
      {
        matterType: 'body',
        title: 'Chapter 1: Foundations & Governing Principles',
        subtitle: 'Core axioms, dimensional analysis, and system boundaries',
        learningObjectives: [
          'Define state variables and conservation laws for closed systems',
          'Derive dimensionless ratios to check model scaling',
          'Solve baseline equilibrium problems using step-by-step verification',
        ],
        targetWords: 4500,
        content: `:::objectives[Learning Objectives]
- **Define** state variables and system boundaries rigorously.
- **Derive** governing balance equations from first principles.
- **Apply** dimensional checks to validate analytical results.
:::

## 1.1 System Boundaries and State Representation

Every quantitative model begins by specifying what lies inside the control volume and what crosses its boundary.

:::definition[Key Concept: State Space]
The **state space** of a system is the minimal set of variables whose values at time $t_0$, together with future inputs, uniquely determine all future system behavior.
:::

:::example[Worked Example 1.1: Linear Conservation Check]
**Problem:** Verify steady-state mass balance across a two-inlet mixing junction with flow rates $q_1 = 2.4\\text{ L/s}$ and $q_2 = 1.6\\text{ L/s}$.

**Solution:** Under steady incompressible flow, $q_{\\text{out}} = q_1 + q_2 = 4.0\\text{ L/s}$.
:::

:::quiz[Chapter 1 Problem Set]
1. State the difference between an extensive and an intensive state variable.
2. Construct a dimensional check for $E = \\frac{1}{2}mv^2$.
:::`,
      },
      {
        matterType: 'body',
        title: 'Chapter 2: Analytical Methods & Modeling',
        subtitle: 'Linearization, error bounds, and stability criteria',
        learningObjectives: [
          'Analyze local stability around equilibrium points',
          'Evaluate truncation error in first-order approximations',
        ],
        targetWords: 5000,
        content: `:::objectives[Learning Objectives]
- **Analyze** local behavior near operating equilibria.
- **Evaluate** approximation errors under perturbation.
:::

## 2.1 Perturbation and Linearization

Write your core exposition here, pairing derivations with physical intuition.`,
      },
      {
        matterType: 'back',
        title: 'Appendix: Selected Problem Solutions',
        subtitle: 'Worked keys for odd-numbered exercises',
        learningObjectives: [],
        targetWords: 1500,
        content: FRONT_BACK_MATTER_TEMPLATES[2].content,
      },
    ],
  },
  {
    id: 'humanities-monograph',
    name: 'Humanities & History Monograph',
    discipline: 'History & Cultural Studies',
    audienceLevel: 'Upper-Division Seminar / Graduate',
    description:
      'Editorial narrative structure featuring Historiography, Primary Source Dossiers, Critical Debates, Chronology, and Bibliographic Essay.',
    citationStyle: 'Chicago',
    coverImage: COVER_IMAGES[1].url,
    targetWordCount: 65000,
    chapters: [
      {
        matterType: 'front',
        title: 'Introduction: Historiography & Method',
        subtitle: 'Framing the archive, periodization, and central thesis',
        learningObjectives: [
          'Situate the central argument within major historiographical debates',
          'Evaluate archival provenance and silences in primary records',
        ],
        targetWords: 2500,
        content: `## Central Argument and Scope

Open with a vivid historical vignette that anchors the analytical question driving the volume.

:::source[Primary Source: Framing Testimony]
> "Record the exact phrasing of the foundational archival passage here."

**Provenance Note:** Archive, collection, box/folio reference, and editorial translation notes.
:::`,
      },
      {
        matterType: 'body',
        title: 'Chapter 1: Origins & Institutional Context',
        subtitle: 'Social networks, material conditions, and early print culture',
        learningObjectives: [
          'Trace institutional transformations across the formative decades',
          'Compare regional primary accounts to identify contested narratives',
        ],
        targetWords: 5500,
        content: `:::objectives[Seminar Objectives]
- **Examine** how institutional charters shaped civic participation.
- **Compare** metropolitan and provincial archival accounts.
:::

## 1.1 The Material Archive

Develop the narrative with close readings of primary texts and explicit historiographical signposts.`,
      },
      {
        matterType: 'back',
        title: 'Chronology & Bibliographic Essay',
        subtitle: 'Key dates and curated guide to further reading',
        learningObjectives: [],
        targetWords: 2000,
        content: `## Selected Chronology

| Year | Event | Primary Significance |
| --- | --- | --- |
| 1789 | Founding Decree | Reorganized municipal charters |
| 1815 | Treaty Settlement | Redefined regional trade corridors |`,
      },
    ],
  },
  {
    id: 'medical-sciences',
    name: 'Medical & Life Sciences Core Text',
    discipline: 'Biology & Clinical Sciences',
    audienceLevel: 'Pre-Med / Medical & Nursing',
    description:
      'Pathway-driven structure with Learning Objectives, Anatomical Overviews, Clinical Case Studies, Differential Tables, and Board-Style Review.',
    citationStyle: 'APA',
    coverImage: COVER_IMAGES[2].url,
    targetWordCount: 50000,
    chapters: [
      {
        matterType: 'front',
        title: 'How to Use This Clinical Text',
        subtitle: 'Visual hierarchy, pathway icons, and board-prep alignment',
        learningObjectives: [],
        targetWords: 900,
        content: FRONT_BACK_MATTER_TEMPLATES[0].content,
      },
      {
        matterType: 'body',
        title: 'Chapter 1: Cellular Homeostasis & Signaling',
        subtitle: 'Membrane transport, second messengers, and clinical correlates',
        learningObjectives: [
          'Explain active vs. passive transmembrane transport kinetics',
          'Correlate channelopathies with presenting clinical signs',
        ],
        targetWords: 4200,
        content: `:::objectives[Learning Objectives]
- **Explain** electrochemical gradients across lipid bilayers.
- **Analyze** clinical presentations resulting from transporter dysfunction.
:::

## 1.1 Membrane Architecture and Selective Permeability

:::case-study[Clinical Correlate: Acute Electrolyte Imbalance]
A 42-year-old patient presents with muscle weakness and ECG flattening following prolonged diuretic therapy.

**Diagnostic Reasoning:** Connect potassium channel conductance to resting membrane hyperpolarization.
:::

:::warning[Board Exam Pitfall]
Do not confuse primary active transport (direct ATP hydrolysis) with secondary symport driven by the sodium gradient.
:::`,
      },
      {
        matterType: 'back',
        title: 'High-Yield Reference Tables',
        subtitle: 'Normal laboratory intervals and pathway summary',
        learningObjectives: [],
        targetWords: 1200,
        content: `## Normal Reference Intervals

| Parameter | Reference Range | Clinical Note |
| --- | --- | --- |
| Serum $\\text{Na}^+$ | 135–145 mEq/L | Primary extracellular osmole |
| Serum $\\text{K}^+$ | 3.5–5.0 mEq/L | Tightly regulated for excitability |`,
      },
    ],
  },
  {
    id: 'intro-coursebook',
    name: 'Introductory University Coursebook',
    discipline: 'Social Sciences & General Education',
    audienceLevel: 'First-Year Undergraduate',
    description:
      'Accessible 12-week course companion with Warm-Up Prompts, Core Theory, Applied Boxes, Key Terms, and Review Quizzes.',
    citationStyle: 'APA',
    coverImage: COVER_IMAGES[1].url,
    targetWordCount: 40000,
    chapters: [
      {
        matterType: 'front',
        title: 'Syllabus Map & Student Guide',
        subtitle: 'Week-by-week reading schedule and study strategies',
        learningObjectives: [],
        targetWords: 1000,
        content: FRONT_BACK_MATTER_TEMPLATES[0].content,
      },
      {
        matterType: 'body',
        title: 'Chapter 1: Why Models Matter in Everyday Reasoning',
        subtitle: 'From intuition to structured empirical inquiry',
        learningObjectives: [
          'Distinguish descriptive claims from causal explanations',
          'Identify hidden assumptions in public data charts',
        ],
        targetWords: 3200,
        content: `:::objectives[Learning Objectives]
- **Distinguish** correlation, causation, and selection bias.
- **Evaluate** everyday policy claims using structured evidence.
:::

## 1.1 Opening Inquiry

Begin with a relatable question students can debate before seeing the formal framework.`,
      },
    ],
  },
  {
    id: 'k12-workbook',
    name: 'K-12 Guided Workbook Edition',
    discipline: 'Secondary Education & AP Prep',
    audienceLevel: 'High School / AP',
    description:
      'Scaffolded inquiry lessons with Vocabulary Builders, Guided Practice, Check-for-Understanding prompts, and Teacher Notes.',
    citationStyle: 'MLA',
    coverImage: COVER_IMAGES[0].url,
    targetWordCount: 28000,
    chapters: [
      {
        matterType: 'front',
        title: 'Teacher & Student Orientation',
        subtitle: 'Pacing guide, standards alignment, and rubric overview',
        learningObjectives: [],
        targetWords: 800,
        content: `## How Lessons Are Structured

Each unit moves through **Explore**, **Build Vocabulary**, **Guided Practice**, and **Independent Check**.`,
      },
      {
        matterType: 'body',
        title: 'Unit 1: Investigating Rates of Change',
        subtitle: 'Tables, graphs, and verbal interpretations',
        learningObjectives: [
          'Interpret slope as a constant rate of change with units',
          'Translate between tabular data, equations, and graphs',
        ],
        targetWords: 2500,
        content: `:::objectives[Lesson Goals]
- **Identify** units of rate from real-world graphs.
- **Explain** what positive, negative, and zero rates mean in context.
:::

## Guided Practice

Work through the first table together before completing Problems 1–4 independently.`,
      },
    ],
  },
  {
    id: 'blank-monograph',
    name: 'Blank Custom Monograph',
    discipline: 'General Academic',
    audienceLevel: 'Custom',
    description: 'Clean, unopinionated starter manuscript ready for your own chapter architecture.',
    citationStyle: 'APA',
    coverImage: COVER_IMAGES[0].url,
    targetWordCount: 35000,
    chapters: [
      {
        matterType: 'body',
        title: 'Chapter 1: Introduction',
        subtitle: 'Opening chapter',
        learningObjectives: ['State the central thesis and scope of Chapter 1'],
        targetWords: 3000,
        content: `## 1.1 Opening Section\n\nBegin writing your textbook here.`,
      },
    ],
  },
];

export function createStarterSampleWorkspace(uid: string): {
  book: Book;
  chapters: Chapter[];
  citations: Citation[];
  glossary: GlossaryTerm[];
} {
  const bookId = 'sample_computational_modeling';
  const book: Book = {
    id: bookId,
    ownerId: uid,
    title: 'Foundations of Computational Modeling',
    subtitle: 'Methods, Formal Proofs, and Applied Case Studies for Quantitative Inquiry',
    authorName: 'Dr. Elena Vance & Editorial Contributors',
    discipline: 'Computer Science & Applied Mathematics',
    audienceLevel: 'Undergraduate (2nd–3rd Year)',
    edition: 'First Edition',
    isbn: '978-1-96042-018-4',
    publisher: 'FolioPress University Imprint',
    citationStyle: 'APA',
    templateId: 'stem-engineering',
    coverImage: COVER_IMAGES[0].url,
    targetWordCount: 48000,
    description:
      'An accessible yet mathematically rigorous introduction to discrete and continuous modeling, algorithm analysis, and reproducible scientific simulation.',
  };

  const chapters: Chapter[] = [
    {
      id: 'ch_front_preface',
      ownerId: uid,
      bookId,
      matterType: 'front',
      orderIndex: 0,
      title: 'Preface & How to Use This Book',
      subtitle: 'Pedagogical structure, prerequisites, and instructor pacing',
      learningObjectives: [],
      status: 'final',
      targetWords: 900,
      notes: 'Remind instructors that Chapter 3 can be taught alongside a Python or Julia lab.',
      content: `## Purpose of This Volume

Computational modeling bridges abstract mathematical theory and messy empirical data. Rather than treating derivations and numerical code as separate worlds, every chapter in this book pairs formal definitions with worked examples and diagnostic pitfalls [@knuth1997art].

## Pedagogical Conventions

- **Learning Objectives** open every chapter using measurable action verbs.
- **Worked Examples** model complete problem-solving steps before end-of-chapter sets.
- **Inline Citations** link directly to the compiled bibliography in your chosen style.`,
    },
    {
      id: 'ch_01_abstraction',
      ownerId: uid,
      bookId,
      matterType: 'body',
      orderIndex: 1,
      title: 'Chapter 1: Abstraction, State, and Discrete Systems',
      subtitle: 'Translating physical phenomena into formal state-transition models',
      learningObjectives: [
        'Define state space, transition rules, and invariant properties',
        'Derive closed-form recurrences for linear discrete processes',
        'Identify common modeling pitfalls when discretizing continuous time',
      ],
      status: 'review',
      targetWords: 4000,
      notes: 'Verify Figure 1.1 diagram caption before copyedit.',
      content: `:::objectives[Learning Objectives]
By the end of this chapter, you will be able to:
- **Define** the state space, parameter set, and transition operator of a discrete model.
- **Derive** closed-form solutions for first-order linear recurrences.
- **Analyze** stability and convergence behavior using boundary checks.
:::

## 1.1 What Makes a Model Useful?

All models simplify reality; the art of modeling lies in preserving the mechanisms that govern the question at hand while discarding irrelevant noise [@box1976science]. When designing a textbook explanation, move deliberately from concrete intuition to formal notation.

:::definition[Key Concept: Discrete State-Transition System]
A **discrete state-transition system** is a tuple $(S, s_0, T)$ where $S$ is a countable set of valid states, $s_0 \\in S$ is the initial configuration, and $T: S \\to S$ maps each state to its successor at step $n + 1$.
:::

## 1.2 Linear Growth and Equilibrium Analysis

Consider a population or queue whose state $x_n$ updates each period by a proportional retention factor $r$ and constant inflow $b$:

:::equation[Equation (1.1): Affine Discrete Recurrence]
$$x_{n+1} = r \\cdot x_n + b$$

| Symbol | Interpretation | Domain |
| --- | --- | --- |
| $x_n$ | State magnitude at step $n$ | $\\mathbb{R}_{\\ge 0}$ |
| $r$ | Retention / damping multiplier | $(0, 1)$ for stability |
| $b$ | Constant per-step inflow | $\\mathbb{R}$ |
:::

:::example[Worked Example 1.1: Finding the Fixed Point]
**Problem:** Suppose a watershed reservoir retains $80\\%$ of its water each week ($r = 0.8$) while receiving $b = 12$ million liters of steady tributary inflow. Determine the long-run equilibrium volume $x^*$.

**Step 1 — Impose Fixed-Point Condition:** At equilibrium, $x_{n+1} = x_n = x^*$.
**Step 2 — Solve Linear Equation:**
$x^* = 0.8x^* + 12 \\implies 0.2x^* = 12 \\implies x^* = 60\\text{ million liters.}$
**Step 3 — Interpret Stability:** Because $|r| = 0.8 < 1$, perturbations decay exponentially toward $60$ million liters [@strogatz2018nonlinear].
:::

:::warning[Common Misconception: Step-Size Aliasing]
Never extrapolate a weekly discrete multiplier $r$ directly to daily steps by dividing $r / 7$. Exponential decay compounds multiplicatively, requiring $r_{\\text{daily}} = r^{1/7}$.
:::

:::figure[Figure 1.1: Geometric Convergence to Equilibrium]
*[Diagram Specification: Cobweb phase plot comparing $y = x$ and $y = 0.8x + 12$, illustrating monotonic approach from $x_0 = 15$ to $x^* = 60$.]*

**Caption:** Trajectory of successive iterates converging toward the fixed point whenever $|r| < 1$.
:::

:::quiz[Check Your Understanding]
1. Under what condition on $r$ does $x_{n+1} = rx_n + b$ diverge to infinity?
   - A) $0 < r < 1$
   - B) $|r| > 1$
   - C) $b = 0$

2. **Synthesis Exercise:** Derive the closed-form formula for $x_n$ in terms of $x_0, r, b$, and $n$.

**Answer Key:** 1. **B** — When $|r| > 1$, deviations from the fixed point amplify each step. 2. $x_n = r^n x_0 + b \\frac{1 - r^n}{1 - r}$ for $r \\neq 1$.
:::`,
    },
    {
      id: 'ch_02_algorithms',
      ownerId: uid,
      bookId,
      matterType: 'body',
      orderIndex: 2,
      title: 'Chapter 2: Algorithmic Complexity & Verification',
      subtitle: 'Asymptotic bounds, loop invariants, and empirical benchmarking',
      learningObjectives: [
        'Prove correctness of iterative algorithms using loop invariants',
        'Compare asymptotic runtime bounds across data structures',
      ],
      status: 'drafting',
      targetWords: 4500,
      notes: 'Add a case study comparing hash tables vs. balanced trees on real-world indexing.',
      content: `:::objectives[Learning Objectives]
- **Construct** formal loop invariants for iterative routines.
- **Analyze** worst-case and amortized time complexity.
:::

## 2.1 Why Correctness Precedes Optimization

Before tuning runtime constants, an engineer must establish that an algorithm terminates and satisfies its postcondition [@cormen2022introduction].

:::theorem[Theorem 2.1: Loop Invariant Principle]
If a predicate $P$ holds prior to the first iteration (**Initialization**), and remains true after each body execution assuming it held before (**Maintenance**), then $P$ holds upon loop **Termination**.
:::

:::case-study[Case Study: Indexing 10 Million Library Records]
University catalog search latency jumped above 4 seconds when sequential scans ran on unindexed metadata. Switching to a B-tree index reduced disk page reads from $O(N)$ to $O(\\log_B N)$.
:::`,
    },
    {
      id: 'ch_back_appendix',
      ownerId: uid,
      bookId,
      matterType: 'back',
      orderIndex: 3,
      title: 'Appendix A: Mathematical Preliminaries',
      subtitle: 'Summary of series identities and Big-O rules',
      learningObjectives: [],
      status: 'outline',
      targetWords: 1200,
      notes: 'Include geometric series identity and summation bounds.',
      content: `## Geometric Series Reference

For any ratio $r \\neq 1$:

$$\\sum_{k=0}^{n-1} r^k = \\frac{1 - r^n}{1 - r}$$`,
    },
  ];

  const citations: Citation[] = [
    {
      id: 'cit_box1976',
      ownerId: uid,
      bookId,
      citeKey: 'box1976science',
      sourceType: 'article',
      authors: 'Box, George E. P.',
      year: '1976',
      title: 'Science and Statistics',
      publication: 'Journal of the American Statistical Association',
      volume: '71',
      issue: '356',
      pages: '791-799',
      publisher: 'Taylor & Francis',
      doiOrUrl: 'https://doi.org/10.1080/01621459.1976.10480949',
      annotation: 'Classic essay introducing the maxim that all models are approximations.',
    },
    {
      id: 'cit_knuth1997',
      ownerId: uid,
      bookId,
      citeKey: 'knuth1997art',
      sourceType: 'book',
      authors: 'Knuth, Donald E.',
      year: '1997',
      title: 'The Art of Computer Programming, Volume 1: Fundamental Algorithms',
      publication: '',
      volume: '1',
      issue: '',
      pages: '1-650',
      publisher: 'Addison-Wesley Professional',
      doiOrUrl: '978-0201896831',
      annotation: 'Foundational reference on algorithm analysis and mathematical notation.',
    },
    {
      id: 'cit_strogatz2018',
      ownerId: uid,
      bookId,
      citeKey: 'strogatz2018nonlinear',
      sourceType: 'book',
      authors: 'Strogatz, Steven H.',
      year: '2018',
      title: 'Nonlinear Dynamics and Chaos: With Applications to Physics, Biology, Chemistry, and Engineering',
      publication: '',
      volume: '',
      issue: '',
      pages: '1-513',
      publisher: 'CRC Press',
      doiOrUrl: 'https://doi.org/10.1201/9780429492563',
      annotation: 'Clear pedagogical treatment of fixed points and cobweb diagrams.',
    },
    {
      id: 'cit_cormen2022',
      ownerId: uid,
      bookId,
      citeKey: 'cormen2022introduction',
      sourceType: 'book',
      authors: 'Cormen, Thomas H.; Leiserson, Charles E.; Rivest, Ronald L.; Stein, Clifford',
      year: '2022',
      title: 'Introduction to Algorithms (4th ed.)',
      publication: '',
      volume: '',
      issue: '',
      pages: '1-1312',
      publisher: 'MIT Press',
      doiOrUrl: '978-0262046305',
      annotation: 'Standard reference for loop invariants and asymptotic complexity.',
    },
  ];

  const glossary: GlossaryTerm[] = [
    {
      id: 'gl_state_space',
      ownerId: uid,
      bookId,
      term: 'State Space',
      definition:
        'The complete set of minimal variables whose current values uniquely determine the future evolution of a dynamical or computational system.',
      chapterRef: 'Chapter 1',
    },
    {
      id: 'gl_fixed_point',
      ownerId: uid,
      bookId,
      term: 'Fixed Point (Equilibrium)',
      definition:
        'A state value x* that remains invariant under the transition operator, satisfying T(x*) = x*.',
      chapterRef: 'Chapter 1',
    },
    {
      id: 'gl_loop_invariant',
      ownerId: uid,
      bookId,
      term: 'Loop Invariant',
      definition:
        'A logical assertion that holds before the first iteration of a loop and is preserved by every subsequent execution of the loop body.',
      chapterRef: 'Chapter 2',
    },
  ];

  return { book, chapters, citations, glossary };
}
