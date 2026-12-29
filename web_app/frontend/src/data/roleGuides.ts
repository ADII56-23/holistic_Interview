export interface TechCategory {
  category: string;
  items: string[];
}

export interface CareerStage {
  level: string;
  years: string;
  focus: string;
}

export interface RoadmapPhase {
  phase: string;
  duration: string;
  topics: string[];
  milestone: string;
}

export interface RecommendedBook {
  title: string;
  author: string;
  focus: string;
}

export interface InterviewRound {
  round: string;
  details: string;
}

export interface RoleGuide {
  title: string;
  summary: string;
  jd: string;
  technologies: TechCategory[];
  skills: {
    core: string[];
    soft: string[];
    certifications: string[];
  };
  careerPath: CareerStage[];
  roadmap: RoadmapPhase[];
  books: RecommendedBook[];
  interviewFocus: InterviewRound[];
  practiceTopics: string[];
}

export const ROLE_GUIDES: RoleGuide[] = [
  {
    title: 'Software Engineer',
    summary: 'Design, build, test, and maintain reliable software systems, APIs, and user-facing applications across the full development lifecycle.',
    jd: `Job Title: Software Engineer

Role Summary:
We are looking for a Software Engineer to join our engineering team. You will design, build, test, and maintain scalable applications and backend services that power core product features.

Responsibilities:
- Design and implement clean, maintainable, and secure code across backend and/or frontend services.
- Collaborate with product managers, designers, and engineers to translate requirements into technical specs.
- Build and integrate REST/GraphQL APIs, databases, and third-party services.
- Write unit, integration, and end-to-end tests; participate actively in code reviews.
- Debug production issues, profile performance bottlenecks, and improve reliability.
- Contribute to CI/CD pipelines, monitoring, and technical documentation.

Requirements:
- Bachelor's degree in Computer Science, Engineering, or equivalent practical experience.
- Proficiency in at least one programming language (Python, Java, JavaScript/TypeScript, C++, or Go).
- Solid understanding of Data Structures, Algorithms, OOP, and relational/NoSQL databases.
- Experience with Git version control, HTTP/REST fundamentals, and testing workflows.
- Strong problem-solving skills, ownership mindset, and clear technical communication.

Preferred Qualifications:
- Exposure to Docker, Kubernetes, AWS/GCP/Azure, and CI/CD automation.
- Familiarity with system design fundamentals (caching, queues, horizontal scaling).`,
    technologies: [
      { category: 'Languages', items: ['Python', 'JavaScript / TypeScript', 'Java', 'C++', 'Go', 'SQL'] },
      { category: 'Frontend', items: ['React', 'Next.js', 'HTML5 / CSS3', 'Tailwind CSS', 'Vite'] },
      { category: 'Backend & APIs', items: ['Node.js / Express', 'FastAPI / Django', 'Spring Boot', 'REST', 'GraphQL'] },
      { category: 'Databases', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis'] },
      { category: 'DevOps & Cloud', items: ['Git / GitHub', 'Docker', 'Kubernetes', 'AWS / GCP / Azure', 'GitHub Actions'] },
      { category: 'Testing & Quality', items: ['Pytest', 'Jest / Vitest', 'Playwright', 'Postman', 'SonarQube'] },
    ],
    skills: {
      core: [
        'Data Structures & Algorithms',
        'Object-Oriented & Functional Design',
        'Database Schema & Query Optimization',
        'API Design & Authentication (JWT / OAuth)',
        'Version Control & Code Reviews',
        'Debugging, Logging & Performance Profiling',
        'System Design Basics',
      ],
      soft: [
        'Structured Problem Solving',
        'Clear Technical Writing',
        'Cross-Team Collaboration',
        'Estimating & Prioritizing Tasks',
        'Giving & Receiving Constructive Feedback',
      ],
      certifications: [
        'AWS Certified Developer – Associate',
        'Google Associate Cloud Engineer',
        'Meta Front-End / Back-End Developer Certificate',
        'Oracle Certified Java SE Developer',
      ],
    },
    careerPath: [
      { level: 'Junior / SDE I', years: '0–2 yrs', focus: 'Implement well-scoped features, write tests, fix bugs, and build strong codebase fundamentals.' },
      { level: 'Software Engineer / SDE II', years: '2–5 yrs', focus: 'Own complete services/features end-to-end, write design docs, and mentor junior engineers.' },
      { level: 'Senior Engineer', years: '5–8 yrs', focus: 'Architect scalable systems, drive cross-team technical decisions, and raise engineering standards.' },
      { level: 'Staff / Principal Engineer', years: '8+ yrs', focus: 'Set org-wide technical direction, solve ambiguous high-impact problems, and align architecture with business goals.' },
    ],
    roadmap: [
      {
        phase: 'Phase 1: Core Fundamentals',
        duration: 'Weeks 1–4',
        topics: ['One primary language deeply (syntax, OOP, memory basics)', 'Git branching, pull requests & CLI workflows', 'HTTP, JSON, and REST fundamentals'],
        milestone: 'Build a CLI tool or small REST API with clean Git history and README.',
      },
      {
        phase: 'Phase 2: Data Structures & Algorithms',
        duration: 'Weeks 5–10',
        topics: ['Arrays, Hash Maps, Stacks, Queues, Linked Lists', 'Trees, Graphs, Recursion & Backtracking', 'Dynamic Programming, Sorting & Big-O Analysis'],
        milestone: 'Solve 120–150 curated problems focusing on explaining time/space trade-offs aloud.',
      },
      {
        phase: 'Phase 3: Full-Stack & Databases',
        duration: 'Weeks 11–16',
        topics: ['SQL indexing, joins & transactions', 'Auth flows (JWT, sessions, password hashing)', 'Frontend state management & API integration'],
        milestone: 'Ship a deployed full-stack app with auth, database persistence, and automated tests.',
      },
      {
        phase: 'Phase 4: System Design & Interview Readiness',
        duration: 'Weeks 17–20',
        topics: ['Caching (Redis), queues, load balancing & rate limiting', 'Dockerizing services & basic CI/CD', 'Behavioral stories using the STAR framework'],
        milestone: 'Complete 3–5 mock coding + system design interviews with timed reviews.',
      },
    ],
    books: [
      { title: 'Cracking the Coding Interview', author: 'Gayle Laakmann McDowell', focus: 'DSA problem patterns, Big-O reasoning, and coding interview walkthroughs.' },
      { title: 'Clean Code', author: 'Robert C. Martin', focus: 'Readable naming, function design, refactoring, and maintainable code habits.' },
      { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', focus: 'Databases, replication, partitioning, caching, and distributed system trade-offs.' },
      { title: 'The Pragmatic Programmer', author: 'David Thomas & Andrew Hunt', focus: 'Practical engineering judgment, debugging, automation, and career craft.' },
    ],
    interviewFocus: [
      { round: 'Online Assessment / Coding Screen', details: '1–2 timed DSA problems (arrays, hashing, trees, graphs, or DP) plus complexity analysis.' },
      { round: 'Technical Deep Dive', details: 'API/database design, debugging, concurrency basics, and walkthrough of a past project.' },
      { round: 'System Design (Mid/Senior)', details: 'Scalable architecture for URL shortener, chat app, feed, or notification service.' },
      { round: 'Behavioral / Culture Fit', details: 'Conflict resolution, ownership, tight deadlines, and learning from failures (STAR format).' },
    ],
    practiceTopics: ['Time & Space Complexity', 'REST API Design', 'SQL Indexing & ACID', 'Authentication & Security', 'Caching Strategies', 'Project Trade-offs'],
  },
  {
    title: 'Data Analyst',
    summary: 'Collect, clean, analyze, and visualize business datasets to uncover trends and guide clear, data-backed decisions.',
    jd: `Job Title: Data Analyst

Role Summary:
We are seeking a detail-oriented Data Analyst to turn raw operational and customer data into actionable insights, dashboards, and strategic recommendations.

Responsibilities:
- Extract, clean, validate, and transform structured datasets using SQL and Python/Excel.
- Design and maintain executive dashboards in Power BI, Tableau, or Looker Studio.
- Perform exploratory data analysis, cohort/funnel analysis, and KPI tracking.
- Collaborate with product, marketing, and finance teams to answer business questions.
- Communicate findings clearly through concise narratives, charts, and presentations.

Requirements:
- Strong proficiency in SQL (joins, CTEs, window functions, aggregations).
- Hands-on experience with Excel (PivotTables, XLOOKUP, Power Query) and BI tools.
- Working knowledge of Python (Pandas, NumPy, Matplotlib/Seaborn) or R.
- Solid foundation in descriptive statistics, hypothesis testing, and A/B test interpretation.
- Sharp attention to data quality and business context.`,
    technologies: [
      { category: 'Querying & Spreadsheets', items: ['SQL (PostgreSQL / BigQuery / MySQL)', 'Microsoft Excel', 'Google Sheets', 'Power Query'] },
      { category: 'Programming', items: ['Python', 'Pandas', 'NumPy', 'Matplotlib / Seaborn', 'R'] },
      { category: 'BI & Visualization', items: ['Power BI', 'Tableau', 'Looker Studio', 'Metabase'] },
      { category: 'Data Stack & ETL', items: ['dbt', 'Apache Airflow (basics)', 'Snowflake', 'Google BigQuery', 'Jupyter Notebooks'] },
    ],
    skills: {
      core: ['Complex SQL & Window Functions', 'Data Cleaning & Wrangling', 'Exploratory Data Analysis', 'KPI & Metric Design', 'Dashboard Storytelling', 'A/B Testing & Statistical Significance', 'Root-Cause Analysis'],
      soft: ['Business Acumen', 'Translating Data for Non-Technical Stakeholders', 'Structured Curiosity', 'Documentation & Reproducibility'],
      certifications: ['Google Data Analytics Professional Certificate', 'Microsoft Power BI Data Analyst (PL-300)', 'Tableau Desktop Specialist', 'AWS Certified Data Engineer – Associate'],
    },
    careerPath: [
      { level: 'Junior Data Analyst', years: '0–2 yrs', focus: 'Write clean SQL queries, maintain reports, clean data, and validate dashboard accuracy.' },
      { level: 'Data Analyst', years: '2–4 yrs', focus: 'Own departmental KPIs, run deep-dive analyses, design A/B tests, and advise stakeholders.' },
      { level: 'Senior Data Analyst', years: '4–7 yrs', focus: 'Build scalable semantic models, define North Star metrics, and mentor analysts.' },
      { level: 'Analytics Manager / Principal', years: '7+ yrs', focus: 'Lead analytics strategy, partner with executives, and govern data quality org-wide.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Excel & Business Metrics', duration: 'Weeks 1–3', topics: ['XLOOKUP, INDEX/MATCH, PivotTables, Power Query', 'Core KPIs (CAC, LTV, Churn, Retention, Conversion)'], milestone: 'Build an interactive sales KPI workbook from a public CSV dataset.' },
      { phase: 'Phase 2: SQL Mastery', duration: 'Weeks 4–7', topics: ['Joins, subqueries, CTEs, CASE statements', 'Window functions (ROW_NUMBER, LAG/LEAD, RANK)', 'Cohort & funnel queries'], milestone: 'Solve 60+ realistic SQL analytics problems.' },
      { phase: 'Phase 3: BI Dashboards', duration: 'Weeks 8–11', topics: ['Power BI (DAX, data modeling) or Tableau (calculated fields, filters)', 'Chart choice & dashboard layout clarity'], milestone: 'Publish 2 portfolio dashboards with executive summary slides.' },
      { phase: 'Phase 4: Python & Statistics', duration: 'Weeks 12–16', topics: ['Pandas transformations & EDA notebooks', 'Mean/median/variance, confidence intervals, p-values, A/B testing'], milestone: 'Complete an end-to-end churn or experiment analysis case study.' },
    ],
    books: [
      { title: 'Storytelling with Data', author: 'Cole Nussbaumer Knaflic', focus: 'Designing clear charts and executive presentations that drive action.' },
      { title: 'SQL for Data Analysis', author: 'Cathy Tanimura', focus: 'Time-series, cohorts, text parsing, and experiment analysis in SQL.' },
      { title: 'Naked Statistics', author: 'Charles Wheelan', focus: 'Intuitive understanding of probability, correlation, regression, and bias.' },
      { title: 'Practical Statistics for Data Scientists', author: 'Peter Bruce et al.', focus: 'Hands-on hypothesis testing, sampling, and statistical inference.' },
    ],
    interviewFocus: [
      { round: 'SQL Live Assessment', details: 'Joins, aggregations, CTEs, window functions, and handling NULLs or duplicates.' },
      { round: 'Business Case Study', details: 'Diagnosing a sudden metric drop (e.g., 15% dip in daily active users or revenue).' },
      { round: 'Statistics & Experimentation', details: 'Sample size, p-value, Type I/II errors, guardrail metrics, and A/B test pitfalls.' },
      { round: 'Dashboard & Stakeholder Review', details: 'Walk through a past project: problem, cleaning steps, insights, and measured business impact.' },
    ],
    practiceTopics: ['SQL Window Functions', 'Metric Drop Root Cause', 'A/B Testing Basics', 'Data Cleaning Strategy', 'KPI Design', 'Executive Storytelling'],
  },
  {
    title: 'Product Manager',
    summary: 'Own product vision, discovery, prioritization, and cross-functional execution to solve meaningful user problems and drive business outcomes.',
    jd: `Job Title: Product Manager

Role Summary:
We are seeking a customer-obsessed Product Manager to define product strategy, prioritize the roadmap, and partner with engineering, design, and go-to-market teams to ship impactful products.

Responsibilities:
- Conduct user research, competitor analysis, and market sizing to uncover high-value opportunities.
- Define product vision, PRDs (Product Requirements Documents), user stories, and success metrics.
- Prioritize roadmap initiatives using frameworks such as RICE, ICE, or MoSCoW.
- Collaborate closely with engineering and UX design throughout discovery, sprint execution, and launch.
- Track adoption, retention, and funnel metrics post-launch and iterate rapidly based on evidence.

Requirements:
- Strong analytical, strategic thinking, and structured communication skills.
- Ability to translate ambiguous customer pain points into crisp specs and measurable outcomes.
- Familiarity with agile development, wireframing tools, and product analytics.
- Track record of leading cross-functional initiatives without formal authority.`,
    technologies: [
      { category: 'Roadmapping & Docs', items: ['Notion', 'Confluence', 'Jira', 'Linear', 'Productboard'] },
      { category: 'Design & Discovery', items: ['Figma', 'Miro', 'Whimsical', 'Loom', 'Typeform'] },
      { category: 'Product Analytics', items: ['Mixpanel', 'Amplitude', 'Google Analytics 4', 'PostHog', 'SQL (basics)'] },
      { category: 'Experimentation', items: ['Optimizely', 'LaunchDarkly', 'Statsig', 'Hotjar'] },
    ],
    skills: {
      core: ['Product Discovery & User Interviews', 'PRD Writing & Scoping', 'Roadmap Prioritization (RICE / ICE)', 'Metrics & North Star Definition', 'Competitive & Market Analysis', 'Go-To-Market Planning', 'Basic Technical Literacy (APIs / Data)'],
      soft: ['Influence Without Authority', 'Crisp Written & Verbal Communication', 'Trade-Off Decision Making', 'Customer Empathy', 'Conflict Resolution'],
      certifications: ['Pragmatic Institute Certified (PMC)', 'Product School PMC', 'Scrum.org PSPO I', 'Google Project Management Certificate'],
    },
    careerPath: [
      { level: 'Associate Product Manager (APM)', years: '0–2 yrs', focus: 'Write specs, analyze user feedback, track metrics, and ship small features with mentorship.' },
      { level: 'Product Manager', years: '2–5 yrs', focus: 'Own a product area or squad roadmap, drive discovery, and hit quarterly OKRs.' },
      { level: 'Senior Product Manager', years: '5–8 yrs', focus: 'Lead multi-quarter strategy, ambiguous bets, and high-visibility cross-functional launches.' },
      { level: 'Group PM / Director / VP of Product', years: '8+ yrs', focus: 'Manage product portfolios, coach PMs, and shape company-level strategy.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Product Thinking', duration: 'Weeks 1–3', topics: ['User personas, Jobs-To-Be-Done (JTBD), problem framing', 'Product teardowns of 5 apps you use daily'], milestone: 'Publish 2 structured product teardowns identifying 1 UX improvement each.' },
      { phase: 'Phase 2: Execution & PRDs', duration: 'Weeks 4–6', topics: ['Writing crisp PRDs & acceptance criteria', 'Agile/Scrum rituals, sprint trade-offs, edge cases'], milestone: 'Draft a complete 2-page PRD with goals, non-goals, wireframes, and KPIs.' },
      { phase: 'Phase 3: Metrics & Analytics', duration: 'Weeks 7–9', topics: ['AARRR pirate metrics, retention cohorts, funnels', 'Basic SQL & A/B experiment design'], milestone: 'Define a metrics tree and launch dashboard for a hypothetical feature.' },
      { phase: 'Phase 4: Strategy & Mock Cases', duration: 'Weeks 10–12', topics: ['Product sense, estimation, root-cause & prioritization cases', 'Behavioral leadership stories'], milestone: 'Practice 10 timed mock PM interviews (design, metrics, strategy).' },
    ],
    books: [
      { title: 'Inspired', author: 'Marty Cagan', focus: 'How empowered product teams discover and build products customers love.' },
      { title: 'Cracking the PM Interview', author: 'Gayle Laakmann McDowell & Jackie Bavaro', focus: 'End-to-end prep for product sense, metrics, estimation, and behavioral rounds.' },
      { title: 'Continuous Discovery Habits', author: 'Teresa Torres', focus: 'Weekly user interviews and opportunity solution trees.' },
      { title: 'Lean Analytics', author: 'Alistair Croll & Benjamin Yoskovitz', focus: 'Picking the One Metric That Matters at each product stage.' },
    ],
    interviewFocus: [
      { round: 'Product Design / Sense', details: 'Design a product or feature for a specific audience with clear goals, pain points, and prioritization.' },
      { round: 'Metrics & Root Cause', details: 'Define success metrics or diagnose why a key metric dropped suddenly.' },
      { round: 'Strategy & Prioritization', details: 'Build-vs-buy, market entry, pricing, or trade-offs between competing roadmap items.' },
      { round: 'Execution & Behavioral', details: 'Shipping under constraints, resolving engineering/design disagreements, handling failed launches.' },
    ],
    practiceTopics: ['CIRCLES Product Design', 'RICE Prioritization', 'North Star & Guardrail Metrics', 'Root-Cause Diagnosis', 'PRD Structure', 'Stakeholder Alignment'],
  },
  {
    title: 'Business Analyst',
    summary: 'Bridge business goals and technology delivery through structured requirements gathering, process modeling, and data-driven recommendations.',
    jd: `Job Title: Business Analyst

Role Summary:
We are looking for a Business Analyst to assess current workflows, gather stakeholder requirements, analyze operational data, and translate business needs into clear functional specifications.

Responsibilities:
- Elicit, document, and validate business and functional requirements (BRD, FRD, User Stories).
- Map current-state (AS-IS) and future-state (TO-BE) business processes using BPMN/flowcharts.
- Analyze operational and financial datasets to quantify inefficiencies and ROI.
- Facilitate workshops with business stakeholders, product teams, and engineers.
- Support User Acceptance Testing (UAT), change management, and post-implementation reviews.

Requirements:
- Strong analytical, documentation, and stakeholder facilitation skills.
- Proficiency in Excel, SQL fundamentals, and process mapping tools (Lucidchart, Visio, Draw.io).
- Understanding of Agile/Scrum, SDLC, and requirement traceability.
- Experience translating complex workflows into crisp diagrams and acceptance criteria.`,
    technologies: [
      { category: 'Documentation & Agile', items: ['Jira', 'Confluence', 'Azure DevOps', 'Notion', 'Trello'] },
      { category: 'Process Modeling', items: ['Draw.io', 'Lucidchart', 'Microsoft Visio', 'Miro', 'BPMN 2.0'] },
      { category: 'Data & Reporting', items: ['Microsoft Excel', 'SQL', 'Power BI', 'Tableau', 'Google Sheets'] },
      { category: 'CRM / ERP Exposure', items: ['Salesforce', 'SAP (basics)', 'ServiceNow', 'Postman (API basics)'] },
    ],
    skills: {
      core: ['Requirements Elicitation & Workshops', 'BRD / FRD / SRS Documentation', 'User Stories & Acceptance Criteria (Gherkin)', 'Process Mapping (AS-IS / TO-BE)', 'Gap & Root-Cause Analysis', 'UAT Planning & Execution', 'Basic SQL & Data Validation'],
      soft: ['Active Listening', 'Stakeholder Management', 'Negotiation & Scope Control', 'Clear Presentation Skills', 'Systems Thinking'],
      certifications: ['IIBA ECBA / CCBA / CBAP', 'PMI-PBA', 'CSPO (Certified Scrum Product Owner)', 'Google Data Analytics Certificate'],
    },
    careerPath: [
      { level: 'Junior Business Analyst', years: '0–2 yrs', focus: 'Document requirements, maintain traceability matrices, assist UAT, and build operational reports.' },
      { level: 'Business Analyst', years: '2–5 yrs', focus: 'Lead stakeholder workshops, design TO-BE workflows, and own delivery documentation.' },
      { level: 'Senior / Lead BA', years: '5–8 yrs', focus: 'Drive enterprise transformation projects, mentor BAs, and shape governance standards.' },
      { level: 'Principal BA / Product Director / Consultant', years: '8+ yrs', focus: 'Advise executives on business architecture, ROI, and multi-year digital strategy.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Core BA Fundamentals', duration: 'Weeks 1–3', topics: ['SDLC vs Agile', 'BRD vs FRD vs User Stories', 'RACI matrix & stakeholder analysis'], milestone: 'Draft a sample BRD + user stories with Given/When/Then criteria.' },
      { phase: 'Phase 2: Process Modeling', duration: 'Weeks 4–6', topics: ['Flowcharts, Swimlane diagrams, BPMN 2.0', 'Gap analysis & bottleneck identification'], milestone: 'Map an AS-IS and TO-BE workflow for an e-commerce checkout or support process.' },
      { phase: 'Phase 3: Data & BI Fluency', duration: 'Weeks 7–10', topics: ['Excel PivotTables & lookups', 'SQL joins, GROUP BY, CTEs', 'Building a clean KPI dashboard'], milestone: 'Analyze a sample operational dataset and present 3 cost-saving recommendations.' },
      { phase: 'Phase 4: UAT & Case Interviews', duration: 'Weeks 11–12', topics: ['UAT scripts, defect triage, change control', 'Handling scope creep & conflicting stakeholders'], milestone: 'Practice 6 mock BA case studies and behavioral scenarios.' },
    ],
    books: [
      { title: 'BABOK Guide', author: 'IIBA', focus: 'Industry-standard reference for business analysis knowledge areas and techniques.' },
      { title: 'Seven Steps to Mastering Business Analysis', author: 'Barbara Carkenord', focus: 'Practical, beginner-friendly guide to elicitation, modeling, and delivery.' },
      { title: 'User Story Mapping', author: 'Jeff Patton', focus: 'Turning requirements into shared visual product plans.' },
      { title: 'Case in Point', author: 'Marc Cosentino', focus: 'Structured frameworks for breaking down business problems.' },
    ],
    interviewFocus: [
      { round: 'Requirements & Documentation', details: 'How you gather unclear requirements, handle scope creep, and validate acceptance criteria.' },
      { round: 'Process & Case Analysis', details: 'Walk through improving a broken business workflow or diagnosing declining efficiency.' },
      { round: 'Data & SQL Check', details: 'Basic SQL queries, Excel modeling, and translating metrics into recommendations.' },
      { round: 'Stakeholder Behavioral', details: 'Resolving conflicting priorities between business leaders and engineering teams.' },
    ],
    practiceTopics: ['BRD vs FRD vs User Story', 'Handling Scope Creep', 'AS-IS / TO-BE Mapping', 'UAT Strategy', 'SQL Joins & Aggregations', 'Stakeholder Conflict'],
  },
  {
    title: 'UX/UI Designer',
    summary: 'Research user behavior, structure intuitive flows, and craft accessible, polished interfaces validated through prototyping and usability testing.',
    jd: `Job Title: UX/UI Designer

Role Summary:
We are looking for a thoughtful UX/UI Designer to design simple, accessible, and engaging web and mobile experiences from research and wireframing through high-fidelity design systems.

Responsibilities:
- Plan and conduct user interviews, usability tests, and competitive UX audits.
- Create user flows, information architecture, low-fidelity wireframes, and interactive prototypes.
- Design responsive, accessible (WCAG 2.1) UI screens and maintain reusable Figma design systems.
- Collaborate closely with product managers and frontend developers during handoff and QA.
- Iterate on designs based on qualitative feedback and quantitative product metrics.

Requirements:
- Strong portfolio demonstrating end-to-end UX process (problem, research, iterations, outcome).
- Proficiency in Figma (Auto Layout, components, variables, prototyping).
- Solid understanding of typography, spacing, hierarchy, color contrast, and responsive grids.
- Clear articulation of design trade-offs and user-centered reasoning.`,
    technologies: [
      { category: 'Design & Prototyping', items: ['Figma', 'FigJam', 'Framer', 'Adobe XD', 'Sketch'] },
      { category: 'Research & Testing', items: ['Maze', 'Useberry', 'Hotjar', 'Dovetail', 'Google Forms'] },
      { category: 'Visual & Motion', items: ['Illustrator', 'Photoshop', 'Lottie / Rive', 'Principle'] },
      { category: 'Handoff & Web Basics', items: ['HTML5 / CSS3', 'Tailwind CSS (basics)', 'Storybook', 'WCAG Contrast Checkers'] },
    ],
    skills: {
      core: ['User Research & Synthesis', 'Information Architecture', 'Wireframing & Rapid Prototyping', 'Visual Hierarchy & Typography', 'Design Systems & Tokens', 'Accessibility (WCAG AA)', 'Usability Testing & Iteration'],
      soft: ['Empathy & Listening', 'Presenting Design Rationale', 'Accepting Critique Gracefully', 'Cross-Functional Collaboration'],
      certifications: ['Google UX Design Professional Certificate', 'Nielsen Norman Group (NN/g) UX Certification', 'Interaction Design Foundation (IxDF)'],
    },
    careerPath: [
      { level: 'Junior UX/UI Designer', years: '0–2 yrs', focus: 'Execute flows and screens within an existing design system while learning research craft.' },
      { level: 'Product / UX Designer', years: '2–5 yrs', focus: 'Own end-to-end feature discovery, testing, high-fidelity UI, and developer handoff.' },
      { level: 'Senior Product Designer', years: '5–8 yrs', focus: 'Lead complex product areas, govern design systems, and influence product strategy.' },
      { level: 'Staff / Principal / Design Lead', years: '8+ yrs', focus: 'Shape design vision, org quality bar, and cross-platform experience architecture.' },
    ],
    roadmap: [
      { phase: 'Phase 1: UX Principles & Figma', duration: 'Weeks 1–4', topics: ['Visual hierarchy, spacing, typography, grid systems', 'Figma Auto Layout, components & variants'], milestone: 'Recreate 3 clean real-world screens and build a mini button/input component kit.' },
      { phase: 'Phase 2: Research & Flows', duration: 'Weeks 5–8', topics: ['User interviews, empathy maps, journey maps', 'Information architecture & task flows'], milestone: 'Interview 5 users about a daily workflow and map their biggest friction points.' },
      { phase: 'Phase 3: Prototyping & Testing', duration: 'Weeks 9–12', topics: ['Interactive Figma prototypes', 'Unmoderated usability tests & iteration'], milestone: 'Run 5 usability tests, document what failed, and redesign based on evidence.' },
      { phase: 'Phase 4: Portfolio & Critique Prep', duration: 'Weeks 13–16', topics: ['Case study storytelling (problem → research → trade-offs → impact)', 'Whiteboard design challenges'], milestone: 'Publish a 2–3 case study portfolio and practice 5 timed critique sessions.' },
    ],
    books: [
      { title: 'The Design of Everyday Things', author: 'Don Norman', focus: 'Affordances, signifiers, feedback, and human-centered problem solving.' },
      { title: 'Don’t Make Me Think', author: 'Steve Krug', focus: 'Usability heuristics, scannability, and practical web design clarity.' },
      { title: 'Refactoring UI', author: 'Adam Wathan & Steve Schoger', focus: 'Practical visual polish: spacing, contrast, depth, and typography.' },
      { title: 'Articulating Design Decisions', author: 'Tom Greever', focus: 'Defending design choices clearly with stakeholders and engineers.' },
    ],
    interviewFocus: [
      { round: 'Portfolio Walkthrough', details: 'Deep dive into 2 case studies focusing on why you made specific decisions and measurable outcomes.' },
      { round: 'App Critique', details: 'Evaluate an existing product live on usability, hierarchy, flows, and business alignment.' },
      { round: 'Whiteboard Challenge', details: '45-minute open-ended prompt: clarify user/goals, sketch core flow, address edge cases.' },
      { round: 'Engineering Collaboration', details: 'Design handoff, responsive edge cases, accessibility checks, and design system trade-offs.' },
    ],
    practiceTopics: ['Accessibility (WCAG)', 'Design Systems & Tokens', 'Usability Heuristics', 'Case Study Storytelling', 'Whiteboard Prompts', 'Dev Handoff'],
  },
  {
    title: 'QA Engineer',
    summary: 'Protect software quality through risk-based test planning, thorough manual exploration, automated test suites, and reliable bug reporting.',
    jd: `Job Title: QA Engineer

Role Summary:
We are looking for a QA Engineer to ensure our web and API products meet high reliability, performance, and usability standards before every release.

Responsibilities:
- Create clear test plans, test scenarios, and edge-case matrices from product specs.
- Execute manual exploratory, regression, cross-browser, and API testing.
- Build and maintain automated end-to-end and integration tests using Playwright, Cypress, or Selenium.
- Write reproducible bug reports with clear steps, severity/priority, logs, and expected vs actual behavior.
- Integrate test suites into CI/CD pipelines and collaborate closely with developers to fix root causes.

Requirements:
- Strong knowledge of STLC, testing levels (unit, integration, E2E), and bug lifecycle.
- Hands-on experience with API testing (Postman) and at least one automation framework.
- Familiarity with Git, SQL validation, and browser DevTools.
- Detail-oriented mindset with strong communication skills.`,
    technologies: [
      { category: 'UI Automation', items: ['Playwright', 'Cypress', 'Selenium', 'Appium'] },
      { category: 'API & Performance', items: ['Postman', 'REST Assured', 'k6', 'JMeter', 'Swagger / OpenAPI'] },
      { category: 'Languages & Runners', items: ['JavaScript / TypeScript', 'Python (Pytest)', 'Java (TestNG / JUnit)'] },
      { category: 'CI/CD & Tracking', items: ['Jira', 'TestRail', 'GitHub Actions', 'Browser DevTools', 'Docker'] },
    ],
    skills: {
      core: ['Test Plan & Test Case Design', 'Boundary Value & Equivalence Partitioning', 'API Contract & Status Validation', 'UI Automation & Reliable Locators', 'Cross-Browser & Responsive Testing', 'Bug Triage (Severity vs Priority)', 'Basic SQL Data Verification'],
      soft: ['Curious & Skeptical Mindset', 'Clear Bug Documentation', 'Calm Release Communication', 'Advocating for End-User Quality'],
      certifications: ['ISTQB Certified Tester (CTFL)', 'ISTQB Test Automation Engineer', 'Postman API Fundamentals Student Expert'],
    },
    careerPath: [
      { level: 'Junior QA / Test Engineer', years: '0–2 yrs', focus: 'Execute test suites, report bugs clearly, validate fixes, and learn automation basics.' },
      { level: 'QA Engineer / SDET', years: '2–5 yrs', focus: 'Own automation frameworks, API/performance testing, and CI/CD quality gates.' },
      { level: 'Senior QA / Lead SDET', years: '5–8 yrs', focus: 'Architect test strategy across multiple teams, shift-left practices, and mentor engineers.' },
      { level: 'QA Manager / Quality Architect', years: '8+ yrs', focus: 'Define release confidence standards, tooling investments, and reliability engineering.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Testing Fundamentals', duration: 'Weeks 1–3', topics: ['SDLC vs STLC, QA vs QC', 'Test pyramid, regression vs smoke vs sanity', 'Severity vs priority & clean bug reports'], milestone: 'Write a full test plan + 25 edge-case test cases for a login/checkout flow.' },
      { phase: 'Phase 2: API & SQL Testing', duration: 'Weeks 4–6', topics: ['HTTP methods, status codes, headers, auth tokens', 'Postman collections & automated assertions', 'SQL queries for verifying backend state'], milestone: 'Build a Postman collection validating CRUD + negative edge cases on a demo API.' },
      { phase: 'Phase 3: Test Automation', duration: 'Weeks 7–12', topics: ['Playwright or Cypress basics', 'Page Object Model & stable selectors', 'Flaky test debugging & GitHub Actions'], milestone: 'Automate 15 critical user flows running automatically on every push.' },
      { phase: 'Phase 4: Performance & Interviews', duration: 'Weeks 13–16', topics: ['Basic load testing with k6/JMeter', 'Security basics (XSS, auth bypass checks)', 'Test scenario interview prompts'], milestone: 'Complete a mock QA technical + automation code review interview.' },
    ],
    books: [
      { title: 'Lessons Learned in Software Testing', author: 'Cem Kaner, James Bach & Bret Pettichord', focus: 'Practical testing judgment, heuristics, and real-world QA trade-offs.' },
      { title: 'Agile Testing', author: 'Lisa Crispin & Janet Gregory', focus: 'Building quality into fast iterative engineering teams.' },
      { title: 'Foundations of Software Testing', author: 'Dorothy Graham et al.', focus: 'Structured ISTQB concepts, test design techniques, and coverage.' },
      { title: 'Explore It!', author: 'Elisabeth Hendrickson', focus: 'Sharp exploratory testing techniques that uncover hidden defects.' },
    ],
    interviewFocus: [
      { round: 'Test Scenario Design', details: 'Generate positive, negative, boundary, security, and edge cases for a feature (e.g., search, cart, OTP).' },
      { round: 'Automation & Coding', details: 'Selectors, waiting strategies, Page Object Model, flaky test fixes, and basic scripting.' },
      { round: 'API & Debugging', details: 'Status codes, payload validation, reading network tabs, and reproducing intermittent bugs.' },
      { round: 'Quality Strategy', details: 'Handling tight deadlines, missed bugs in production, and Severity vs Priority disputes.' },
    ],
    practiceTopics: ['Severity vs Priority', 'Smoke vs Sanity vs Regression', 'Test Pyramid', 'Flaky Tests', 'API Negative Testing', 'Exploratory Testing'],
  },
  {
    title: 'Marketing Specialist',
    summary: 'Plan, launch, and optimize multi-channel campaigns across content, SEO, social, and email to grow brand awareness and qualified pipeline.',
    jd: `Job Title: Marketing Specialist

Role Summary:
We are looking for a creative and analytical Marketing Specialist to plan multi-channel campaigns, produce engaging messaging, and measure performance across acquisition and retention funnels.

Responsibilities:
- Plan and execute digital campaigns across email, social media, SEO, and paid channels.
- Write clear, audience-specific copy for landing pages, newsletters, ads, and blogs.
- Track campaign KPIs (CTR, CAC, CPA, conversion rate, ROAS) and recommend optimizations.
- Coordinate with design, content, and sales teams to maintain brand consistency.
- Research audience behavior, competitors, and emerging channel opportunities.

Requirements:
- Strong copywriting, storytelling, and visual layout sensibility.
- Hands-on familiarity with GA4, SEO basics, social scheduling, and email tools.
- Ability to analyze metrics and run structured A/B experiments.
- Organized project management with strong attention to deadlines.`,
    technologies: [
      { category: 'Analytics & SEO', items: ['Google Analytics 4', 'Google Search Console', 'Ahrefs / Semrush', 'Hotjar'] },
      { category: 'Email & CRM', items: ['HubSpot', 'Mailchimp', 'Klaviyo', 'Brevo'] },
      { category: 'Ads & Social', items: ['Meta Ads Manager', 'Google Ads', 'LinkedIn Campaign Manager', 'Buffer / Hootsuite'] },
      { category: 'Creative & Web', items: ['Canva', 'Figma (basics)', 'WordPress / Webflow', 'Notion'] },
    ],
    skills: {
      core: ['Copywriting & Positioning', 'SEO & Content Strategy', 'Paid & Organic Funnel Optimization', 'Email Lifecycle Automation', 'A/B Testing & Conversion Analysis', 'Audience Segmentation', 'Brand Storytelling'],
      soft: ['Creative Agility', 'Data-Informed Curiosity', 'Cross-Team Coordination', 'Empathy for Buyer Psychology'],
      certifications: ['Google Digital Marketing & E-commerce', 'HubSpot Content / Inbound Marketing', 'Google Ads Search Certification', 'Meta Certified Digital Marketing Associate'],
    },
    careerPath: [
      { level: 'Marketing Coordinator / Specialist', years: '0–2 yrs', focus: 'Execute campaigns, draft copy, manage calendars, and report weekly channel metrics.' },
      { level: 'Growth / Senior Marketing Specialist', years: '2–5 yrs', focus: 'Own acquisition/retention channels, budget pacing, and structured experiments.' },
      { level: 'Marketing Manager', years: '5–8 yrs', focus: 'Lead multi-channel strategy, brand launches, and manage specialists or agencies.' },
      { level: 'Head of Marketing / CMO', years: '8+ yrs', focus: 'Own revenue pipeline, positioning, category strategy, and executive growth planning.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Positioning & Copywriting', duration: 'Weeks 1–3', topics: ['Ideal Customer Profile (ICP), value propositions', 'Headlines, CTAs, AIDA & PAS copy frameworks'], milestone: 'Rewrite a landing page hero + 3 email sequences for a real product.' },
      { phase: 'Phase 2: SEO & Organic Content', duration: 'Weeks 4–6', topics: ['Search intent, keyword clusters, on-page SEO', 'Content distribution across LinkedIn/YouTube/blogs'], milestone: 'Build a 30-day content calendar targeting 5 high-intent keywords.' },
      { phase: 'Phase 3: Analytics & Paid Basics', duration: 'Weeks 7–9', topics: ['GA4 events, UTM tracking, funnel drop-offs', 'Meta/Google Ads structure, CAC, ROAS, CTR'], milestone: 'Design a mock $1,000 test campaign plan with target CPA and hypotheses.' },
      { phase: 'Phase 4: Portfolio & Interview Prep', duration: 'Weeks 10–12', topics: ['Documenting before/after metrics & learnings', 'Mock launch strategy cases'], milestone: 'Assemble a 3-project portfolio PDF with clear results and takeaways.' },
    ],
    books: [
      { title: 'Building a StoryBrand', author: 'Donald Miller', focus: 'Clarifying brand messaging so customers immediately understand value.' },
      { title: 'Obviously Awesome', author: 'April Dunford', focus: 'Sharp product positioning in crowded markets.' },
      { title: 'Influence', author: 'Robert Cialdini', focus: 'Evidence-backed psychology behind persuasion and buyer decisions.' },
      { title: 'Hacking Growth', author: 'Sean Ellis & Morgan Brown', focus: 'Rapid experimentation loops across acquisition and retention.' },
    ],
    interviewFocus: [
      { round: 'Campaign Case Study', details: 'Plan a go-to-market campaign given a target audience, budget, and goal metric.' },
      { round: 'Metrics & Optimization', details: 'Diagnose low CTR, high bounce rate, or rising CAC and propose concrete tests.' },
      { round: 'Writing / Creative Prompt', details: 'Draft ad variations, a cold email, or a social post live for a sample product.' },
      { round: 'Collaboration & Ownership', details: 'Working with sales/design, prioritizing channels, and learning from underperforming campaigns.' },
    ],
    practiceTopics: ['CAC vs LTV', 'UTM & Funnel Tracking', 'SEO Search Intent', 'Landing Page Conversion', 'A/B Test Ideas', 'Audience Positioning'],
  },
  {
    title: 'Sales Representative',
    summary: 'Prospect qualified leads, uncover buyer pain points through consultative discovery, communicate value clearly, and close revenue opportunities.',
    jd: `Job Title: Sales Representative

Role Summary:
We are seeking a driven Sales Representative to generate pipeline, run discovery conversations, present tailored solutions, and consistently meet revenue targets.

Responsibilities:
- Prospect new accounts via outbound email, cold calling, LinkedIn, and inbound follow-ups.
- Conduct structured discovery calls to understand customer goals, budgets, and timelines.
- Deliver clear product demos tailored to the prospect's specific use case.
- Manage objections professionally, negotiate terms, and close deals accurately.
- Maintain clean pipeline hygiene, forecasting, and call notes inside the CRM.

Requirements:
- Strong verbal/written communication, active listening, and persuasion skills.
- Goal-oriented resilience with consistent follow-up discipline.
- Familiarity with CRM tools (Salesforce, HubSpot) and sales prospecting workflows.
- Coachable attitude and comfort receiving live feedback.`,
    technologies: [
      { category: 'CRM & Pipeline', items: ['Salesforce', 'HubSpot CRM', 'Pipedrive', 'Zoho CRM'] },
      { category: 'Prospecting & Outreach', items: ['LinkedIn Sales Navigator', 'Apollo.io', 'Outreach / Salesloft', 'ZoomInfo'] },
      { category: 'Calls & Enablement', items: ['Gong / Chorus', 'Zoom / Google Meet', 'Loom', 'Calendly'] },
    ],
    skills: {
      core: ['Outbound Prospecting & Cadences', 'Discovery Frameworks (BANT / MEDDIC / SPIN)', 'Value-Based Product Demos', 'Objection Handling', 'Negotiation & Closing', 'Pipeline Forecasting'],
      soft: ['Active Listening', 'Resilience & Rejection Handling', 'Time Management', 'Executive Presence', 'Coachability'],
      certifications: ['HubSpot Inbound Sales Certification', 'Salesforce Certified Sales Representative', 'Sandler Foundations'],
    },
    careerPath: [
      { level: 'SDR / BDR', years: '0–1.5 yrs', focus: 'Prospect outbound leads, qualify interest, and book high-quality meetings for AEs.' },
      { level: 'Account Executive (AE)', years: '1.5–4 yrs', focus: 'Run full sales cycles: discovery, demo, proposal, negotiation, and closing.' },
      { level: 'Senior / Enterprise AE', years: '4–8 yrs', focus: 'Manage complex multi-stakeholder deals, longer cycles, and large contract values.' },
      { level: 'Sales Manager / VP of Sales', years: '8+ yrs', focus: 'Coach teams, build playbooks, own regional quotas, and forecast company revenue.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Prospecting Craft', duration: 'Weeks 1–2', topics: ['ICP research, trigger events, personalization', 'Writing short, crisp cold emails & LinkedIn notes'], milestone: 'Draft a 5-step outbound cadence tailored to one B2B persona.' },
      { phase: 'Phase 2: Discovery & Qualification', duration: 'Weeks 3–5', topics: ['SPIN & BANT questions', 'Uncovering urgency, budget & decision makers'], milestone: 'Role-play 5 recorded discovery calls and critique your talk-to-listen ratio.' },
      { phase: 'Phase 3: Demos & Objection Handling', duration: 'Weeks 6–8', topics: ['Tying features directly to buyer pain', 'Handling "too expensive", "send info", and "no time"'], milestone: 'Build a personal objection-handling cheat sheet for 10 common pushbacks.' },
      { phase: 'Phase 4: Mock Closing', duration: 'Weeks 9–10', topics: ['Mutual action plans, next steps, negotiation', 'CRM pipeline hygiene & interview pitches'], milestone: 'Complete 3 mock "sell me this / cold call / demo" interview loops.' },
    ],
    books: [
      { title: 'Never Split the Difference', author: 'Chris Voss', focus: 'Tactical empathy, mirroring, labeling, and high-trust negotiation.' },
      { title: 'SPIN Selling', author: 'Neil Rackham', focus: 'Research-backed discovery questions for consultative deals.' },
      { title: 'Fanatical Prospecting', author: 'Jeb Blount', focus: 'Consistent pipeline building across phone, email, and social.' },
      { title: 'The Challenger Sale', author: 'Matthew Dixon & Brent Adamson', focus: 'Teaching buyers new insights rather than just pitching features.' },
    ],
    interviewFocus: [
      { round: 'Cold Call / Role Play', details: 'Live opener, handling initial brush-offs, qualifying pain, and booking a next step.' },
      { round: 'Discovery & Demo', details: 'Structuring a needs-based conversation rather than jumping straight into pitching.' },
      { round: 'Resilience & Metrics', details: 'How you bounce back after rejection, manage quota pressure, and organize daily activity.' },
      { round: 'Coachability Test', details: 'Taking immediate feedback on your mock pitch and improving on a second take.' },
    ],
    practiceTopics: ['Cold Call Openers', 'SPIN / BANT Questions', 'Price Objections', 'Talk-to-Listen Ratio', 'Quota Discipline', 'Coachability'],
  },
  {
    title: 'Human Resources Specialist',
    summary: 'Support talent acquisition, smooth onboarding, employee engagement, compliance, and healthy workplace culture.',
    jd: `Job Title: Human Resources Specialist

Role Summary:
We are looking for an empathetic, organized Human Resources Specialist to support recruitment, employee onboarding, policy administration, and day-to-day employee relations.

Responsibilities:
- Manage end-to-end hiring coordination: job postings, resume screening, interviews, and offers.
- Deliver welcoming onboarding programs and keep employee records accurate and confidential.
- Address employee queries regarding policies, leave, benefits, and workplace concerns.
- Assist with performance review cycles, training initiatives, and engagement surveys.
- Ensure compliance with labor regulations and company documentation standards.

Requirements:
- Strong interpersonal empathy, discretion, and conflict-resolution judgment.
- Excellent written/verbal communication and multi-tasking across hiring pipelines.
- Familiarity with ATS/HRIS tools, Excel/Sheets, and basic employment compliance.`,
    technologies: [
      { category: 'ATS & Recruiting', items: ['Greenhouse', 'Lever', 'Workable', 'LinkedIn Recruiter', 'Naukri / Indeed'] },
      { category: 'HRIS & Payroll', items: ['Workday', 'BambooHR', 'Zoho People', 'Keka', 'Darwinbox'] },
      { category: 'Engagement & Productivity', items: ['Lattice', 'Culture Amp', 'Microsoft Excel', 'Google Workspace', 'Slack'] },
    ],
    skills: {
      core: ['Talent Sourcing & Structured Screening', 'Onboarding Experience Design', 'Employee Relations & Mediation', 'HR Policy & Compliance Basics', 'HR Metrics (Time-to-Hire, Attrition, Offer Acceptance)', 'Confidential Recordkeeping'],
      soft: ['High Emotional Intelligence', 'Discretion & Confidentiality', 'Neutral Conflict Mediation', 'Clear & Compassionate Communication'],
      certifications: ['SHRM-CP', 'HRCI aPHR / PHR', 'LinkedIn Learning People Analytics'],
    },
    careerPath: [
      { level: 'HR Coordinator / Specialist', years: '0–2 yrs', focus: 'Coordinate interviews, onboarding, documentation, and employee helpdesk queries.' },
      { level: 'HR Generalist / Recruiter', years: '2–5 yrs', focus: 'Own hiring pipelines, policy rollout, performance cycles, and ER cases.' },
      { level: 'HR Business Partner (HRBP)', years: '5–8 yrs', focus: 'Advise department leaders on org design, retention, and workforce planning.' },
      { level: 'HR Director / Chief People Officer', years: '8+ yrs', focus: 'Shape company culture, compensation strategy, and executive people initiatives.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Core HR Lifecycle', duration: 'Weeks 1–3', topics: ['Hire-to-retire lifecycle', 'Job descriptions, structured interview scorecards', 'Onboarding checklists'], milestone: 'Design a 30-60-90 day onboarding plan for a new hire.' },
      { phase: 'Phase 2: Recruiting & Candidate UX', duration: 'Weeks 4–6', topics: ['Boolean sourcing on LinkedIn', 'Screening calls & reducing bias', 'Offer negotiation & closing'], milestone: 'Write an unbiased interview rubric and sample outreach template.' },
      { phase: 'Phase 3: Employee Relations & Metrics', duration: 'Weeks 7–9', topics: ['Handling workplace conflict neutrally', 'Documentation, PIPs & exit interviews', 'Attrition, eNPS & Time-to-Hire tracking'], milestone: 'Build a simple HR dashboard sheet tracking hiring funnel conversion.' },
      { phase: 'Phase 4: Compliance & Mock Scenarios', duration: 'Weeks 10–12', topics: ['Confidentiality & ethical judgment', 'Situational HR case interviews'], milestone: 'Practice 8 behavioral and tricky employee-relations scenarios.' },
    ],
    books: [
      { title: 'Work Rules!', author: 'Laszlo Bock', focus: 'Data-driven hiring, culture, and people operations lessons.' },
      { title: 'Radical Candor', author: 'Kim Scott', focus: 'Caring personally while challenging directly during tough feedback conversations.' },
      { title: 'Crucial Conversations', author: 'Joseph Grenny et al.', focus: 'Navigating emotionally charged discussions fairly and productively.' },
      { title: 'The First 90 Days', author: 'Michael D. Watkins', focus: 'Helping new hires and leaders ramp effectively.' },
    ],
    interviewFocus: [
      { round: 'Situational Judgment', details: 'Handling underperformance, interpersonal conflict, confidentiality breaches, or policy exceptions.' },
      { round: 'Recruiting Process', details: 'Screening criteria, candidate experience, improving offer-acceptance rates, and avoiding bias.' },
      { round: 'Metrics & Operations', details: 'How you track hiring speed, retention trends, and employee satisfaction.' },
      { round: 'Culture & Empathy', details: 'Balancing employee advocacy with fair business priorities.' },
    ],
    practiceTopics: ['Structured Interviewing', 'Confidentiality Ethics', 'Conflict Mediation', 'Onboarding 30-60-90', 'Attrition Root Cause', 'HR Metrics'],
  },
  {
    title: 'Customer Service Representative',
    summary: 'Resolve customer questions quickly and empathetically across chat, email, and phone while turning tough moments into lasting loyalty.',
    jd: `Job Title: Customer Service Representative

Role Summary:
We are looking for a patient, solution-oriented Customer Service Representative to support customers across phone, email, and live chat with professionalism and speed.

Responsibilities:
- Respond promptly and empathetically to customer inquiries, billing questions, and product issues.
- Diagnose problems accurately, provide clear step-by-step guidance, and escalate complex bugs properly.
- Maintain accurate ticket notes, tags, and follow-ups inside the helpdesk system.
- Meet team quality benchmarks including CSAT, First Response Time (FRT), and Resolution Time.
- Share recurring customer pain points with product and operations teams to prevent future tickets.

Requirements:
- Clear, calm written and spoken English communication skills.
- Patience, empathy, and composure with frustrated customers.
- Comfort juggling helpdesk software, knowledge bases, and multitasking calmly.`,
    technologies: [
      { category: 'Helpdesk & Ticketing', items: ['Zendesk', 'Intercom', 'Freshdesk', 'HubSpot Service Hub', 'Jira Service Management'] },
      { category: 'Communication', items: ['Slack', 'Zoom / Phone Softphones', 'Live Chat', 'CRM Notes'] },
      { category: 'Documentation', items: ['Notion', 'Confluence', 'Google Sheets', 'Loom (quick walkthroughs)'] },
    ],
    skills: {
      core: ['De-escalation & Empathy', 'Active Listening & Clarifying Questions', 'Clear Written Explanations', 'Ticket Prioritization & SLA Management', 'First-Contact Resolution (FCR)', 'Knowledge Base Documentation'],
      soft: ['Patience Under Pressure', 'Positive Tone', 'Accountability', 'Fast Learning of Product Workflows', 'Team Handoff Discipline'],
      certifications: ['HubSpot Service Hub Certification', 'Zendesk Support Administrator (optional)', 'LinkedIn Customer Service Foundations'],
    },
    careerPath: [
      { level: 'Customer Support Associate', years: '0–1.5 yrs', focus: 'Resolve frontline tickets accurately, maintain high CSAT, and learn product deeply.' },
      { level: 'Senior Support Specialist / Escalations', years: '1.5–3 yrs', focus: 'Handle complex technical/billing escalations, QA reviews, and help-doc updates.' },
      { level: 'Support Team Lead / CSM', years: '3–6 yrs', focus: 'Coach agents, monitor SLA metrics, or transition into Customer Success Management.' },
      { level: 'Head of Customer Experience / Support', years: '6+ yrs', focus: 'Own global support operations, tooling, self-service deflection, and retention KPIs.' },
    ],
    roadmap: [
      { phase: 'Phase 1: Tone & Clarity', duration: 'Weeks 1–2', topics: ['Empathy-first responses', 'Avoiding jargon, using clear numbered steps', 'L.A.S.T. de-escalation framework (Listen, Apologize, Solve, Thank)'], milestone: 'Write sample replies to 5 angry or confused customer emails.' },
      { phase: 'Phase 2: Helpdesk & Metrics', duration: 'Weeks 3–4', topics: ['Ticket queues, tags, macros, SLAs', 'Key KPIs: CSAT, FRT, FCR, AHT'], milestone: 'Practice triaging 15 sample tickets by urgency and business impact.' },
      { phase: 'Phase 3: Troubleshooting & Escalations', duration: 'Weeks 5–6', topics: ['Reproducing issues before escalating', 'Writing crisp bug summaries for engineers'], milestone: 'Draft 3 escalation notes with steps, user impact, and screenshots.' },
      { phase: 'Phase 4: Live Role-Play Prep', duration: 'Weeks 7–8', topics: ['Saying "no" politely with alternatives', 'Timed chat/call simulation'], milestone: 'Practice 5 live de-escalation mock scenarios with peer feedback.' },
    ],
    books: [
      { title: 'Unreasonable Hospitality', author: 'Will Guidara', focus: 'Creating memorable customer experiences through thoughtful care.' },
      { title: 'The Effortless Experience', author: 'Matthew Dixon et al.', focus: 'Why reducing customer effort drives stronger loyalty than flashy perks.' },
      { title: 'Delivering Happiness', author: 'Tony Hsieh', focus: 'Building service-first culture and authentic customer trust.' },
      { title: 'Nonviolent Communication', author: 'Marshall B. Rosenberg', focus: 'Calm, empathetic language during tense interactions.' },
    ],
    interviewFocus: [
      { round: 'Angry Customer Role-Play', details: 'De-escalate frustration, acknowledge feelings, take ownership, and offer a clear path forward.' },
      { round: 'Written Response Test', details: 'Compose a polite, accurate email explaining a delay, bug, or policy limitation.' },
      { round: 'Prioritization & SLAs', details: 'How you decide which ticket to answer first when multiple urgent requests arrive.' },
      { round: 'Reliability & Ownership', details: 'Examples of going the extra mile or spotting a recurring product issue.' },
    ],
    practiceTopics: ['L.A.S.T. De-escalation', 'Saying No Politely', 'CSAT & FCR Metrics', 'Ticket Prioritization', 'Bug Escalation Notes', 'Empathetic Writing'],
  },
];

export const ROLE_GUIDE_MAP: Record<string, RoleGuide> = ROLE_GUIDES.reduce((acc, g) => {
  acc[g.title] = g;
  return acc;
}, {} as Record<string, RoleGuide>);

export function buildFallbackCustomGuide(roleTitle: string, jdText: string): RoleGuide {
  const cleanTitle = roleTitle.trim() || 'Custom Role';
  const stop = new Set([
    'about', 'above', 'after', 'again', 'against', 'being', 'below', 'between', 'could', 'during',
    'every', 'first', 'having', 'including', 'other', 'should', 'their', 'there', 'these', 'those',
    'through', 'under', 'using', 'where', 'which', 'while', 'within', 'without', 'would', 'years',
    'experience', 'strong', 'ability', 'skills', 'working', 'knowledge', 'understanding', 'team',
    'teams', 'work', 'role', 'responsibilities', 'requirements', 'preferred', 'summary', 'title',
    'looking', 'join', 'build', 'create', 'manage', 'support', 'ensure', 'deliver', 'across',
    'minimum', 'bachelor', 'degree', 'related', 'field', 'excellent', 'communication', 'good',
  ]);
  const words = jdText.match(/\b[A-Za-z][A-Za-z0-9+#.-]{2,}\b/g) || [];
  const freq: Record<string, number> = {};
  for (const w of words) {
    const low = w.toLowerCase();
    if (!stop.has(low) && w.length <= 24) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }
  const topTerms = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .filter((v, idx, arr) => arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx)
    .slice(0, 14);

  const techList = topTerms.slice(0, 8);
  const skillList = topTerms.slice(0, 6);

  return {
    title: cleanTitle,
    summary: `Tailored preparation guide built directly from your pasted job description for ${cleanTitle}.`,
    jd: jdText,
    technologies: [
      {
        category: 'Extracted Tools & Keywords',
        items: techList.length > 0 ? techList : ['Core Domain Tools', 'Collaboration Suite', 'Reporting / Analytics'],
      },
      {
        category: 'Supporting Stack',
        items: ['Documentation & Wiki', 'Version / Workflow Tracking', 'Presentation Tools'],
      },
    ],
    skills: {
      core: skillList.length > 0 ? skillList : ['Domain Fundamentals', 'Structured Problem Solving', 'Quality & Execution'],
      soft: ['Clear Communication', 'Cross-Team Collaboration', 'Prioritization Under Deadlines', 'Ownership & Follow-Through'],
      certifications: [`Recognized ${cleanTitle} Certification`, 'Role-Relevant Cloud or Tool Credential'],
    },
    careerPath: [
      { level: 'Entry / Associate', years: '0–2 yrs', focus: 'Master day-to-day workflows, tools, and deliver reliable scoped work.' },
      { level: `Mid-Level ${cleanTitle}`, years: '2–5 yrs', focus: 'Own key deliverables independently and collaborate across teams.' },
      { level: `Senior ${cleanTitle}`, years: '5–8 yrs', focus: 'Lead ambiguous initiatives, mentor peers, and improve processes.' },
      { level: 'Lead / Principal', years: '8+ yrs', focus: 'Drive strategic direction and cross-functional impact.' },
    ],
    roadmap: [
      {
        phase: 'Phase 1: Decode Requirements',
        duration: 'Week 1',
        topics: (topTerms.slice(0, 3).length > 0 ? topTerms.slice(0, 3) : ['Core responsibilities', 'Must-have tools']),
        milestone: 'Map every JD requirement to 1 concrete example from your experience.',
      },
      {
        phase: 'Phase 2: Close Skill Gaps',
        duration: 'Weeks 2–4',
        topics: (topTerms.slice(3, 6).length > 0 ? topTerms.slice(3, 6) : ['Practical tooling', 'Domain case studies']),
        milestone: 'Build a small hands-on project or write-up demonstrating the core skills.',
      },
      {
        phase: 'Phase 3: Mock Interviews',
        duration: 'Weeks 5–6',
        topics: ['Role-specific technical/scenario questions', 'Behavioral STAR stories', 'Questions to ask the interviewer'],
        milestone: 'Complete 3 timed mock interviews tailored to this exact JD.',
      },
    ],
    books: [
      { title: 'Cracking the Coding / Case Interview', author: 'Role-specific classic', focus: 'Structured problem breakdown and clear communication.' },
      { title: 'Designing Your Life', author: 'Bill Burnett & Dave Evans', focus: 'Intentional skill building and career navigation.' },
      { title: 'Deep Work', author: 'Cal Newport', focus: 'Focused practice habits to master complex skills faster.' },
    ],
    interviewFocus: [
      { round: 'Recruiter / Screening', details: 'Motivation, background match, timeline, and alignment with the job summary.' },
      { round: 'Core Competency Round', details: `Hands-on assessment covering ${techList.slice(0, 4).join(', ') || 'the main responsibilities in the JD'}.` },
      { round: 'Behavioral / Hiring Manager', details: 'Real examples demonstrating ownership, conflict resolution, and measurable outcomes.' },
    ],
    practiceTopics: topTerms.slice(0, 6).length > 0 ? topTerms.slice(0, 6) : ['Core JD Requirements', 'Past Project Impact', 'Problem Solving', 'Team Collaboration'],
  };
}
