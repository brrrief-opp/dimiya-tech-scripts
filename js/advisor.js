/* DIMIYA Solution Advisor — v2
   One engine for the whole site. Content (catalog + questions) is separate from logic (scoring + flow) and from UI.
   - Catalog: services and solutions with business objectives, challenges, complements, first step, destination URL.
   - Questions: intent → needs (multi) → adaptive follow-up (picked from the strongest theme) → business context.
   - Engine: answers emit weighted signals; scores are summed, thresholds and rules applied; reasons are kept so
     every recommendation can explain itself. Not enough signal → a discovery consultation, never a filler result.
   - UI: guided cards, progress, back / change answers / restart, session save, keyboard, "talk to a specialist"
     available at every step. Page context (?from=) only suggests a start, it never decides the result. */
(() => {
  'use strict';
  const root = document.querySelector('[data-advisor-app]');
  const band = document.querySelectorAll('[data-advisor-band]');
  const FROM_PAGE = { 'managed-services': 'ms', cybersecurity: 'cy', 'ai-services': 'ai', cloud: 'cl', 'technology-resourcing': 'tr', index: 'home', '': 'home' };
  const pageKey = (location.pathname.split('/').pop() || '').replace('.html', '');

  /* ---------- Compact band on every page: intent buttons deep-link into the advisor page ---------- */
  /* closing CTA shares the band's dot field */
  document.querySelectorAll('.cta-section .cta').forEach(c => { if (c.querySelector('.adv-band-dots')) return; const cv = document.createElement('canvas'); cv.className = 'adv-band-dots'; cv.setAttribute('aria-hidden', 'true'); c.prepend(cv); dotField(cv); });
  band.forEach(b => {
    const from = FROM_PAGE[pageKey] || pageKey || 'home';
    b.querySelectorAll('[data-intent]').forEach(a => { a.href = '/solution-advisor?intent=' + a.dataset.intent + '&from=' + from; });
    const cv = b.querySelector('.adv-band-dots'); if (cv) dotField(cv);
  });

  /* DIMIYA dot field: a grid of small dots coloured by the brand gradient (by x), lit around a light that follows
     the pointer and drifts slowly when idle. Draws only while visible; static frame for reduced motion. */
  function dotField(cv) {
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const STOPS = [[0, [255, 154, 46]], [.3, [244, 75, 134]], [.55, [217, 69, 181]], [.78, [132, 99, 245]], [1, [47, 152, 255]]];
    const col = f => { for (let i = 1; i < STOPS.length; i++) if (f <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [z, cz] = STOPS[i], k = (f - a) / (z - a); return ca.map((v, j) => Math.round(v + (cz[j] - v) * k)); } return STOPS[4][1]; };
    const host = cv.parentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, dpr = 1, pts = [], vis = false, raf = 0, t0 = performance.now();
    const L = { x: .78, y: .5, tx: .78, ty: .5, on: 0, ton: 0 };
    const size = () => {
      const r = host.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = 16; pts = [];
      for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) pts.push([x, y, col(x / W)]);
      draw(performance.now());
    };
    function draw(now) {
      const t = (now - t0) / 1000;
      if (!still) { L.on += (L.ton - L.on) * .06; const ix = .55 + .3 * Math.sin(t * .17), iy = .5 + .35 * Math.sin(t * .29 + 1);
        L.x += ((L.on > .5 ? L.tx : ix) - L.x) * .08; L.y += ((L.on > .5 ? L.ty : iy) - L.y) * .08; }
      ctx.clearRect(0, 0, W, H);
      const lx = L.x * W, ly = L.y * H, R2 = Math.pow(Math.min(W, 1000) * .38, 2);
      for (const [x, y, c] of pts) {
        const d2 = (x - lx) ** 2 + (y - ly) ** 2, k = Math.exp(-d2 / R2);
        const w = still ? 0 : .5 + .5 * Math.sin(x * .012 + y * .018 - t * 1.1);
        const a = .16 + .7 * k + .08 * w * (1 - k);
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
        const r = .8 + 1.2 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      }
    }
    const loop = now => { draw(now); raf = vis && !still ? requestAnimationFrame(loop) : 0; };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !raf && !still) raf = requestAnimationFrame(loop); }).observe(host);
    /* 14 Dec: pointer following switched off for now (too busy); the light only drifts on its own */
    new ResizeObserver(size).observe(host); size();
  }
  if (!root) return;

  /* ---------- Catalog (content) ---------- */
  const C = {
    'managed-it': { type: 'Service', name: 'Managed IT Services', url: '/managed-services', line: 'Reliable, proactive IT operations: service desk, devices, cloud and applications under one partner.', why: 'It takes day-to-day IT off your plate, with agreed service levels and a team that knows your environment.', out: ['Fewer technology disruptions', 'Predictable support with agreed service levels', 'More time for your team to focus on the business'], first: ['A managed services conversation', 'We review your environment and support needs, then propose a service scope.'], comp: ['soc-mdr', 'backup'] },
    'co-managed': { type: 'Service', name: 'Co-Managed IT Services', url: '/managed-services#ms-models', line: 'Extend your internal IT team with specialist expertise, extra capacity and after-hours cover.', why: 'You already have an IT team: this adds capacity and specialist skills without replacing what works.', out: ['Extra capacity when your team needs it', 'Specialist skills on demand', 'After-hours and holiday cover'], first: ['A co-managed scoping call', 'We agree where DIMIYA adds most value alongside your team.'], comp: ['resourcing'] },
    'soc-mdr': { type: 'Service', name: 'Managed SOC & MDR', url: '/cybersecurity#service-soc-mdr', line: '24/7 monitoring, managed detection and response, threat intelligence and hunting.', why: 'It gives you round-the-clock visibility of threats and a team ready to respond.', out: ['Threats detected and contained faster', 'Round-the-clock visibility', 'Less pressure on your internal team'], first: ['A security assessment', 'We review your current posture and monitoring gaps before recommending a service level.'], comp: ['identity', 'grc'] },
    vapt: { type: 'Service', name: 'Vulnerability & Penetration Testing', url: '/cybersecurity#service-vapt', line: 'Find and fix weaknesses before attackers do, with clear fix priorities.', why: 'Testing shows where you are actually exposed, so effort goes where it matters most.', out: ['A clear, ranked list of weaknesses', 'Evidence for audits and customers', 'Confidence in your defences'], first: ['A scoping call for a security test', 'We agree what to test and how, around your systems and timelines.'], comp: ['soc-mdr'] },
    grc: { type: 'Service', name: 'Governance, Risk & Compliance', url: '/cybersecurity#service-grc', line: 'Policies, risk management and alignment with frameworks such as ISO 27001, Essential Eight and NIST.', why: 'It turns unclear requirements into a practical, prioritised compliance plan.', out: ['Clarity on what applies to you', 'A prioritised improvement roadmap', 'Audit-ready evidence'], first: ['A compliance gap assessment', 'We map where you stand against the frameworks that apply to you.'], comp: ['vapt'] },
    identity: { type: 'Service', name: 'Identity & Cloud Security', url: '/cybersecurity#service-identity-cloud-security', line: 'Stronger access controls across identities, endpoints, networks and cloud.', why: 'Most attacks start with identity; securing access closes the most common door.', out: ['Stronger sign-in protection', 'Consistent controls across cloud and devices', 'Reduced attack surface'], first: ['A security assessment', 'We review identities, access and cloud configuration.'], comp: ['soc-mdr'] },
    'incident-response': { type: 'Service', name: 'Incident Response & Recovery', url: '/cybersecurity#service-incident-response', line: 'Contain breaches, recover operations and strengthen continuity.', why: 'A tested response plan limits damage and gets you back to business sooner.', out: ['Faster containment', 'A clear plan when something goes wrong', 'Lessons that prevent repeat incidents'], first: ['An incident readiness review', 'We test your response plan and fill the gaps.'], comp: ['dr'] },
    awareness: { type: 'Service', name: 'Security Awareness', url: '/cybersecurity#service-security-awareness', line: 'Training, phishing simulations and human risk assessments.', why: 'People are the first line of defence; training reduces the most common risk.', out: ['Fewer successful phishing attempts', 'A security-aware culture', 'Measurable human-risk reduction'], first: ['A phishing baseline', 'We measure where you are today and plan training around it.'], comp: ['identity'] },
    'ai-strategy': { type: 'Service', name: 'AI Strategy & Readiness', url: '/ai-services#service-ai-strategy', line: 'Find where AI delivers real value and build a practical adoption roadmap.', why: 'Before investing, it pinpoints which processes would benefit most and what needs to be ready.', out: ['Clear, prioritised AI opportunities', 'Understanding of data and security readiness', 'A practical, phased roadmap'], first: ['An AI strategy session', 'We explore your workflows and identify the most valuable opportunities.'], comp: ['ai-integration', 'ai-governance'] },
    'ai-platforms': { type: 'Service', name: 'Enterprise AI Platforms', url: '/ai-services#service-enterprise-ai-platforms', line: 'Secure AI assistants for every employee: Copilot, ChatGPT Enterprise, Claude, Gemini.', why: 'Assistants that respect your permissions help people draft, summarise and find information faster.', out: ['Less time drafting, searching and summarising', 'Secure, permission-aware AI', 'Measurable adoption'], first: ['A platform and readiness review', 'We help choose the right platform and plan a safe pilot.'], comp: ['ai-governance'] },
    automation: { type: 'Service', name: 'Custom AI & Automation', url: '/ai-services#service-custom-ai-agentic', line: 'Assistants and AI agents built around your processes, knowledge and systems.', why: 'Repetitive, multi-step work is where agents and automation remove the most effort.', out: ['Less repetitive manual work', 'Faster turnaround on routine processes', 'Capacity to grow without adding effort'], first: ['A process discovery workshop', 'We map one or two processes and size the automation opportunity.'], comp: ['ai-integration', 'ai-strategy'] },
    'ai-integration': { type: 'Service', name: 'AI Integration & Enterprise Knowledge', url: '/ai-services#service-ai-integration-knowledge', line: 'Connect AI securely to your applications, data and organisational knowledge.', why: 'It brings scattered information together so people and AI can find accurate answers.', out: ['Better access to business information', 'Context-aware answers', 'Fewer hand-offs between systems'], first: ['A knowledge and systems review', 'We map where your information lives and how to connect it safely.'], comp: ['automation'] },
    'ai-governance': { type: 'Service', name: 'AI Governance & Security', url: '/ai-services#service-ai-governance-security', line: 'Policies, data protection and responsible AI practices.', why: 'It lets people use AI without putting sensitive data or reputation at risk.', out: ['Safe, approved AI use', 'Protected sensitive data', 'Visibility of shadow AI'], first: ['An AI risk review', 'We assess current AI use and set the guardrails you need.'], comp: ['ai-platforms'] },
    migration: { type: 'Service', name: 'Cloud Migration', url: '/cloud#service-cloud-migration', line: 'Applications, workloads and infrastructure migrated in planned, low-disruption waves.', why: 'Moving off ageing infrastructure improves reliability and gives you room to scale.', out: ['Modern, scalable infrastructure', 'Less time maintaining old systems', 'Planned, low-risk cut-overs'], first: ['A cloud readiness assessment', 'We inventory workloads and recommend the right target and plan.'], comp: ['managed-it', 'backup'] },
    'private-cloud': { type: 'Service', name: 'Private & Hybrid Cloud', url: '/cloud#service-private-cloud-hosting', line: 'Dedicated, secure cloud environments, connected with your existing infrastructure.', why: 'It gives you control over cost, performance and where your data lives.', out: ['Greater control over critical systems', 'Predictable cloud costs', 'Room to grow'], first: ['A cloud options review', 'We compare private, public and hybrid options for your workloads.'], comp: ['dr'] },
    dr: { type: 'Service', name: 'Disaster Recovery & Business Continuity', url: '/cloud#service-disaster-recovery', line: 'Recovery sites, failover plans and regular tests for critical systems.', why: 'It reduces the impact of outages so the business keeps running.', out: ['Less downtime after an outage', 'Tested, documented recovery', 'Confidence for customers and auditors'], first: ['A resilience assessment', 'We identify critical systems and agree recovery targets.'], comp: ['backup', 'incident-response'] },
    backup: { type: 'Service', name: 'Backup & Recovery', url: '/cloud#service-backup-recovery', line: 'Enterprise-grade backup with verified restores.', why: 'Verified backups protect you from data loss, ransomware and mistakes.', out: ['Protected business data', 'Verified, tested restores', 'Peace of mind'], first: ['A backup health check', 'We review what is protected today and how quickly it can be restored.'], comp: ['dr'] },
    resourcing: { type: 'Service', name: 'Technology Resourcing', url: '/technology-resourcing', line: 'Specialists and teams that join your organisation for a project, a role or an ongoing need.', why: 'It adds the exact skills you are missing, without a long hiring process.', out: ['Skills gaps filled quickly', 'Extra delivery capacity', 'Flexible engagement terms'], first: ['A resourcing conversation', 'We discuss the skills, availability and working model you need.'], comp: ['co-managed'] },
    crm: { type: 'Solution', name: 'CRM Solutions (Salesforce & Dynamics 365)', url: '/enterprise-applications', line: 'One connected view of every customer across sales, service and marketing.', why: 'Customer information in one place lets your teams respond faster and more personally.', out: ['A single view of each customer', 'More consistent service', 'Better pipeline visibility'], first: ['A CRM discovery session', 'We review your customer processes and current systems.'], comp: ['bi', 'ai-integration'] },
    erp: { type: 'Solution', name: 'ERP Solutions (Dynamics 365)', url: '/dynamics-365-erp', line: 'Finance, operations and supply chain on one modern platform.', why: 'Replacing disconnected legacy systems gives you a foundation that scales with the business.', out: ['Connected finance and operations', 'Less manual reconciliation', 'A platform that scales'], first: ['An ERP discovery session', 'We map your processes and the systems they depend on today.'], comp: ['bi', 'integration'] },
    bi: { type: 'Solution', name: 'Power BI & Data Analytics', url: '/power-bi-data-analytics', line: 'Trusted dashboards and reporting built on connected, reliable data.', why: 'Reliable, connected data turns reporting from a chore into a basis for decisions.', out: ['Trusted, up-to-date reporting', 'Less time compiling spreadsheets', 'Better-informed decisions'], first: ['A data and reporting review', 'We look at your data sources and the decisions you need to support.'], comp: ['integration', 'ai-integration'] },
    integration: { type: 'Solution', name: 'Enterprise Integration & Digital Platforms', url: '/digital-platforms', line: 'Connect your business systems so data flows without re-keying.', why: 'Systems that share data remove duplicate work and errors between teams.', out: ['Systems that work together', 'Less duplicate data entry', 'Faster processes end to end'], first: ['A systems and integration review', 'We map how information moves between your systems today.'], comp: ['bi', 'automation'] },
    discovery: { type: 'Consultation', name: 'Technology Discovery Consultation', url: '/contact', line: 'A short conversation with a senior specialist to clarify needs and priorities.', why: 'Your answers point in several directions, so the most useful first step is a focused conversation rather than a guess.', out: ['A clear view of priorities', 'Options explained in plain language', 'A recommended first step'], first: ['A free discovery consultation', 'A senior specialist reviews your answers with you and agrees priorities.'], comp: [] }
  };

  /* ---------- Questions (content). s = signals {offering: weight}, th = theme weights, u = phrase for the summary ---------- */
  const INTENTS = [
    { v: 'goal', l: 'I have a business goal I want to achieve', d: 'Start from the outcome you want.' },
    { v: 'challenge', l: 'I’m facing a business or technology challenge', d: 'Start from what isn’t working.' },
    { v: 'tech', l: 'I’m looking for a specific technology or service', d: 'Go straight to the area you have in mind.' },
    { v: 'explore', l: 'I’d like to explore what’s possible', d: 'Answer a few quick questions about your organisation.' }
  ];
  const GOALS = [
    { v: 'productivity', l: 'Improve productivity', u: 'improve productivity', th: { productivity: 3 } },
    { v: 'cost', l: 'Reduce operational costs', u: 'reduce operational costs', th: { cost: 3 } },
    { v: 'decisions', l: 'Make better business decisions', u: 'make better decisions with your data', th: { data: 3 } },
    { v: 'cx', l: 'Improve customer experience', u: 'improve customer experience', th: { cx: 3 } },
    { v: 'risk', l: 'Reduce business and technology risk', u: 'reduce risk', th: { security: 2, continuity: 1 } },
    { v: 'scale', l: 'Scale business operations', u: 'scale your operations', th: { scale: 3 } },
    { v: 'continuity', l: 'Improve business continuity', u: 'keep the business running through disruption', th: { continuity: 3 } },
    { v: 'transform', l: 'Accelerate digital transformation', u: 'accelerate digital transformation', th: { modernise: 2, ai: 1 } }
  ];
  const CHALLENGES = [
    { v: 'manual', l: 'Employees spend too much time on manual tasks', u: 'too much manual work', th: { productivity: 3 }, s: { automation: 2 } },
    { v: 'disconnected', l: 'Our business systems don’t work well together', u: 'disconnected systems', th: { integration: 3 }, s: { integration: 2 } },
    { v: 'data', l: 'We struggle to access reliable business data', u: 'unreliable access to data', th: { data: 3 }, s: { bi: 2 } },
    { v: 'unreliable', l: 'Our IT systems are unreliable', u: 'unreliable IT', th: { reliability: 3 }, s: { 'managed-it': 2 } },
    { v: 'cyber', l: 'We’re concerned about cyber threats', u: 'concern about cyber threats', th: { security: 3 } },
    { v: 'outdated', l: 'Our technology is becoming outdated', u: 'ageing technology', th: { modernise: 3 } },
    { v: 'skills', l: 'We don’t have enough internal technology expertise', u: 'not enough in-house expertise', th: { capacity: 3 } },
    { v: 'growth', l: 'Our systems can’t support business growth', u: 'systems that can’t keep up with growth', th: { scale: 3 } }
  ];
  const TECH = [
    { v: 'ms', l: 'Managed IT Services', u: 'managed IT services', th: { reliability: 3 }, s: { 'managed-it': 2 } },
    { v: 'cy', l: 'Cybersecurity', u: 'cybersecurity', th: { security: 3 } },
    { v: 'ai', l: 'AI & Automation', u: 'AI and automation', th: { ai: 3 } },
    { v: 'apps', l: 'Enterprise Applications (CRM, ERP, BI)', u: 'enterprise applications', th: { apps: 3 } },
    { v: 'cl', l: 'Cloud & Infrastructure', u: 'cloud and infrastructure', th: { modernise: 2, continuity: 1 } },
    { v: 'tr', l: 'Technology Resourcing', u: 'specialist resourcing', th: { capacity: 3 }, s: { resourcing: 2 } }
  ];
  const EXPLORE_STATE = [
    { v: 'basic', l: 'We run on a few core tools and manage IT ourselves', u: 'a lean setup managed in-house', th: { reliability: 2, security: 1 } },
    { v: 'growing', l: 'We’re growing and our systems are starting to strain', u: 'systems starting to strain under growth', th: { scale: 2, integration: 1 } },
    { v: 'complex', l: 'We have many systems that don’t always connect', u: 'many systems that don’t always connect', th: { integration: 2, data: 1 } },
    { v: 'mature', l: 'Our foundations are solid; we want to innovate', u: 'solid foundations and a wish to innovate', th: { ai: 2, data: 1 } }
  ];
  const EXPLORE_PRIO = [
    { v: 'p-eff', l: 'Getting more done with the same team', u: 'get more done with the same team', th: { productivity: 2 } },
    { v: 'p-sec', l: 'Being better protected', u: 'be better protected', th: { security: 2 } },
    { v: 'p-data', l: 'Seeing the business more clearly', u: 'see the business more clearly', th: { data: 2 } },
    { v: 'p-cust', l: 'Serving customers better', u: 'serve customers better', th: { cx: 2 } },
    { v: 'p-mod', l: 'Modernising ageing technology', u: 'modernise ageing technology', th: { modernise: 2 } },
    { v: 'p-ai', l: 'Using AI responsibly', u: 'use AI responsibly', th: { ai: 2 } }
  ];
  const NS = { v: 'unsure', l: 'I’m not sure yet', u: '', s: { discovery: 2 } };
  /* adaptive follow-ups, one per theme */
  const FOLLOW = {
    productivity: { q: 'What’s currently preventing your teams from working more efficiently?', o: [
      { v: 'f-manual', l: 'Too much repetitive manual work', u: 'repetitive manual work', s: { automation: 4, 'ai-strategy': 2 } },
      { v: 'f-scatter', l: 'Information is scattered across different systems', u: 'information scattered across systems', s: { integration: 3, 'ai-integration': 3 } },
      { v: 'f-old', l: 'Our existing software is outdated', u: 'outdated software', s: { erp: 2, crm: 1, migration: 2 } },
      { v: 'f-find', l: 'We struggle to find the information we need', u: 'difficulty finding information', s: { 'ai-integration': 3, 'ai-platforms': 2, bi: 1 } },
      { v: 'f-it', l: 'Technology issues frequently interrupt our work', u: 'frequent IT interruptions', s: { 'managed-it': 4 } },
      { v: 'f-people', l: 'We don’t have enough internal resources', u: 'limited internal resources', s: { resourcing: 3, 'co-managed': 2 } }, NS] },
    cost: { q: 'Where do you see the most avoidable cost today?', o: [
      { v: 'c-process', l: 'Inefficient, manual business processes', u: 'inefficient processes', s: { automation: 4, integration: 2 } },
      { v: 'c-infra', l: 'Infrastructure and cloud spend', u: 'infrastructure and cloud spend', s: { 'private-cloud': 4, migration: 2 } },
      { v: 'c-it', l: 'Running IT in-house', u: 'the cost of running IT in-house', s: { 'managed-it': 4 } },
      { v: 'c-licences', l: 'Too many overlapping tools and licences', u: 'overlapping tools and licences', s: { integration: 2, erp: 2, 'managed-it': 1 } }, NS] },
    data: { q: 'What makes it hard to rely on your business data?', o: [
      { v: 'd-frag', l: 'It’s spread across many systems and spreadsheets', u: 'data spread across systems and spreadsheets', s: { bi: 4, integration: 2 } },
      { v: 'd-manual', l: 'Reports take too long to put together', u: 'slow, manual reporting', s: { bi: 4, automation: 1 } },
      { v: 'd-trust', l: 'Numbers don’t match between teams', u: 'numbers that don’t match between teams', s: { bi: 3, erp: 2 } },
      { v: 'd-ai', l: 'We want AI to answer questions from our data', u: 'a wish to ask AI questions of your data', s: { 'ai-integration': 4, bi: 2 } }, NS] },
    cx: { q: 'What gets in the way of a great customer experience?', o: [
      { v: 'x-view', l: 'No single view of each customer', u: 'no single view of the customer', s: { crm: 5 } },
      { v: 'x-slow', l: 'Slow responses to customer requests', u: 'slow responses to customers', s: { crm: 3, automation: 2, 'ai-platforms': 1 } },
      { v: 'x-self', l: 'Customers can’t help themselves online', u: 'limited self-service', s: { automation: 3, integration: 2 } },
      { v: 'x-insight', l: 'We don’t know what customers value most', u: 'limited customer insight', s: { bi: 3, crm: 2 } }, NS] },
    security: { q: 'What would you most like to improve about your organisation’s security?', o: [
      { v: 's-see', l: 'Visibility of threats, around the clock', u: 'limited visibility of threats', s: { 'soc-mdr': 5 } },
      { v: 's-weak', l: 'Knowing where we’re vulnerable', u: 'not knowing where you’re vulnerable', s: { vapt: 5, grc: 1 } },
      { v: 's-comply', l: 'Meeting compliance or customer requirements', u: 'compliance requirements', s: { grc: 5 } },
      { v: 's-access', l: 'Protecting accounts, devices and cloud access', u: 'protecting accounts and access', s: { identity: 5 } },
      { v: 's-people', l: 'Reducing phishing and human error', u: 'phishing and human error', s: { awareness: 5 } },
      { v: 's-incident', l: 'Being ready if something goes wrong', u: 'readiness for an incident', s: { 'incident-response': 4, dr: 2 } }, NS] },
    scale: { q: 'What would hold you back if the business doubled?', o: [
      { v: 'g-ops', l: 'Our operational and finance systems', u: 'operational systems that won’t scale', s: { erp: 5, integration: 1 } },
      { v: 'g-cust', l: 'How we manage customers and sales', u: 'customer and sales management', s: { crm: 5 } },
      { v: 'g-infra', l: 'Our infrastructure and hosting', u: 'infrastructure that won’t scale', s: { migration: 4, 'private-cloud': 2 } },
      { v: 'g-people', l: 'Not enough people with the right skills', u: 'not enough skilled people', s: { resourcing: 4, 'co-managed': 1 } }, NS] },
    continuity: { q: 'What worries you most about disruption?', o: [
      { v: 'r-down', l: 'Systems going down for hours or days', u: 'risk of extended downtime', s: { dr: 5 } },
      { v: 'r-data', l: 'Losing important data', u: 'risk of data loss', s: { backup: 5 } },
      { v: 'r-ransom', l: 'A ransomware attack', u: 'ransomware', s: { backup: 3, 'incident-response': 3, 'soc-mdr': 2 } },
      { v: 'r-plan', l: 'We don’t have a tested recovery plan', u: 'no tested recovery plan', s: { dr: 4, 'incident-response': 1 } }, NS] },
    modernise: { q: 'What would you most like to modernise?', o: [
      { v: 'm-infra', l: 'Servers and on-premise infrastructure', u: 'ageing infrastructure', s: { migration: 5, 'private-cloud': 2 } },
      { v: 'm-apps', l: 'Core business applications', u: 'core business applications', s: { erp: 3, crm: 3 } },
      { v: 'm-work', l: 'How people work day to day', u: 'everyday ways of working', s: { 'ai-platforms': 3, 'managed-it': 2 } },
      { v: 'm-dr', l: 'Backup and recovery', u: 'backup and recovery', s: { backup: 3, dr: 3 } }, NS] },
    reliability: { q: 'How is IT supported today?', o: [
      { v: 'it-none', l: 'Informally, or by one person', u: 'informal IT support', s: { 'managed-it': 5 } },
      { v: 'it-team', l: 'By an internal team that’s stretched', u: 'a stretched internal team', s: { 'co-managed': 5, resourcing: 1 } },
      { v: 'it-vendor', l: 'By a provider we’re not happy with', u: 'an unsatisfying current provider', s: { 'managed-it': 5 } },
      { v: 'it-ok', l: 'It works, but security worries us', u: 'security worries', s: { 'soc-mdr': 3, identity: 2 } }, NS] },
    capacity: { q: 'What kind of help do you need most?', o: [
      { v: 'k-role', l: 'A specialist for a specific role', u: 'a specialist for a defined role', s: { resourcing: 5 } },
      { v: 'k-team', l: 'A team for a project', u: 'a team for a project', s: { resourcing: 4, migration: 1 } },
      { v: 'k-ops', l: 'Someone to run IT for us', u: 'someone to run IT for you', s: { 'managed-it': 5 } },
      { v: 'k-extend', l: 'Extra capacity alongside our IT team', u: 'extra capacity for your IT team', s: { 'co-managed': 5 } }, NS] },
    integration: { q: 'Where does the lack of connection hurt most?', o: [
      { v: 'i-rekey', l: 'Re-keying data between systems', u: 're-keying data between systems', s: { integration: 5, automation: 2 } },
      { v: 'i-report', l: 'Building reports across systems', u: 'cross-system reporting', s: { bi: 4, integration: 2 } },
      { v: 'i-cust', l: 'Customer information in several places', u: 'customer data in several places', s: { crm: 4, integration: 2 } },
      { v: 'i-fin', l: 'Finance and operations out of sync', u: 'finance and operations out of sync', s: { erp: 4, integration: 2 } }, NS] },
    ai: { q: 'Where are you with AI today?', o: [
      { v: 'a-start', l: 'We haven’t identified where AI would help', u: 'unclear AI opportunities', s: { 'ai-strategy': 5 } },
      { v: 'a-assist', l: 'We want secure AI assistants for our people', u: 'secure AI assistants for your people', s: { 'ai-platforms': 5, 'ai-governance': 1 } },
      { v: 'a-build', l: 'We have use cases to build or automate', u: 'specific use cases to build', s: { automation: 5, 'ai-integration': 2 } },
      { v: 'a-govern', l: 'People already use AI; we need control', u: 'AI already in use without clear controls', s: { 'ai-governance': 5 } }, NS] },
    apps: { q: 'Which area matters most?', o: [
      { v: 'p-crm', l: 'Customers, sales and service (CRM)', u: 'customers, sales and service', s: { crm: 5 } },
      { v: 'p-erp', l: 'Finance and operations (ERP)', u: 'finance and operations', s: { erp: 5 } },
      { v: 'p-bi', l: 'Reporting and analytics (BI)', u: 'reporting and analytics', s: { bi: 5 } },
      { v: 'p-int', l: 'Connecting the systems we have', u: 'connecting existing systems', s: { integration: 5 } }, NS] }
  };
  const CONTEXT = [
    { k: 'it', q: 'How is technology supported in your organisation?', o: [
      { v: 'none', l: 'No internal IT team', s: { 'managed-it': 2, 'co-managed': -3 } },
      { v: 'small', l: 'A small IT team', s: { 'co-managed': 1 } },
      { v: 'team', l: 'An established IT team', s: { 'co-managed': 1, resourcing: 1, 'managed-it': -1 } }] },
    { k: 'size', q: 'How large is your organisation?', o: [{ v: 's1', l: 'Under 50 people' }, { v: 's2', l: '50–250' }, { v: 's3', l: '250–1,000' }, { v: 's4', l: '1,000+' }] },
    { k: 'when', q: 'When are you hoping to make progress?', o: [{ v: 'now', l: 'As soon as possible' }, { v: 'q', l: 'In the next 3–6 months' }, { v: 'later', l: 'Later this year or beyond' }, { v: 'explore', l: 'Just exploring' }] }
  ];
  const PAGE_TECH = { ms: 'ms', cy: 'cy', ai: 'ai', cl: 'cl', tr: 'tr' };
  const PAGE_NAME = { ms: 'Managed Services', cy: 'Cybersecurity', ai: 'AI Services', cl: 'DIMIYA Cloud', tr: 'Technology Resourcing' };

  /* ---------- State + engine ---------- */
  const KEY = 'dmy-advisor-v2';
  const P = new URLSearchParams(location.search);
  let S;
  try { S = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  const fresh = () => ({ step: 'intent', intent: null, needs: [], explore: null, follow: null, theme: null, ctx: {}, note: '', from: P.get('from') || '', hist: [] });
  if (!S || P.get('intent')) { S = fresh(); if (P.get('intent') && INTENTS.some(i => i.v === P.get('intent'))) { S.intent = P.get('intent'); S.step = S.intent === 'explore' ? 'explore' : 'needs'; S.hist = ['intent']; } }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  const needList = () => S.intent === 'goal' ? GOALS : S.intent === 'challenge' ? CHALLENGES : S.intent === 'tech' ? TECH : EXPLORE_PRIO;
  const picked = () => {
    const out = [];
    if (S.intent === 'explore' && S.explore) out.push(EXPLORE_STATE.find(o => o.v === S.explore));
    needList().forEach(o => { if (S.needs.includes(o.v)) out.push(o); });
    return out.filter(Boolean);
  };
  const themeOf = () => {
    const t = {};
    picked().forEach((o, i) => Object.entries(o.th || {}).forEach(([k, w]) => { t[k] = (t[k] || 0) + w + (S.needs[0] === o.v ? .5 : 0); }));
    return Object.entries(t).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  };
  const score = () => {
    const sc = {}, why = {};
    const add = (sig, label, k) => Object.entries(sig || {}).forEach(([id, w]) => { sc[id] = (sc[id] || 0) + w * (k || 1); if (w > 0 && label) (why[id] = why[id] || []).push(label); });
    picked().forEach(o => add(o.s, o.u));
    const th = themeOf();
    // theme → default signals, so a goal alone still points somewhere sensible
    const TH = { productivity: { automation: 1, 'ai-strategy': 1 }, cost: { 'managed-it': 1, automation: 1 }, data: { bi: 2 }, cx: { crm: 2 }, security: { 'soc-mdr': 1, identity: 1 }, scale: { erp: 1, migration: 1 }, continuity: { dr: 1, backup: 1 }, modernise: { migration: 2 }, reliability: { 'managed-it': 2 }, capacity: { resourcing: 2 }, integration: { integration: 2 }, ai: { 'ai-strategy': 2 }, apps: { crm: 1, erp: 1, bi: 1 } };
    th.slice(0, 2).forEach((k, i) => add(TH[k], null, i ? .5 : 1));
    if (S.follow && S.theme && FOLLOW[S.theme]) { const f = FOLLOW[S.theme].o.find(o => o.v === S.follow); if (f) add(f.s, f.u, 1.2); }
    CONTEXT.forEach(c => { const o = c.o.find(x => x.v === S.ctx[c.k]); if (o) add(o.s, null); });
    // rules: co-managed needs a team; managed-it is the alternative when there is none
    if (S.ctx.it === 'none') { sc['co-managed'] = Math.min(sc['co-managed'] || 0, 0); }
    return { sc, why };
  };
  const recommend = () => {
    const { sc, why } = score();
    const ranked = Object.entries(sc).filter(([id, v]) => C[id] && id !== 'discovery' && v > 0).sort((a, b) => b[1] - a[1]);
    const unsure = (S.follow === 'unsure') + S.needs.includes('unsure');
    const top = ranked[0];
    const MIN = 4;
    if (!top || top[1] < MIN || (unsure && top[1] < 6)) return { primary: 'discovery', comps: ranked.slice(0, 2).filter(r => r[1] >= 2).map(r => r[0]), why, sc, thin: true };
    const comps = ranked.slice(1).filter(([id, v]) => v >= Math.max(2.5, top[1] * .45)).map(r => r[0]);
    // prefer listed complements of the primary when scores are close
    const pref = (C[top[0]].comp || []).filter(id => sc[id] > 0 && !comps.includes(id));
    const all = [...comps, ...pref].slice(0, 2);
    return { primary: top[0], comps: all, why, sc };
  };

  /* ---------- UI ---------- */
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const STAGES = [['intent', 'Start'], ['needs', 'Your needs'], ['follow', 'Details'], ['context', 'Context'], ['result', 'Recommendations']];
  const stageIdx = st => ({ intent: 0, needs: 1, explore: 1, follow: 2, context: 3, result: 4, send: 4, sent: 4 }[st] || 0);
  const ARROW = '<svg aria-hidden="true" viewBox="0 0 10 10" class="button-icon"><path d="M1 5h8" class="button-icon-line"></path><path d="M3 1.5 6.5 5 3 8.5" class="button-icon-head"></path></svg>';
  const $ = s => root.querySelector(s);
  const go = step => { S.hist.push(S.step); S.step = step; save(); render(true); };
  const back = () => { S.step = S.hist.pop() || 'intent'; save(); render(true); };
  const restart = () => { S = fresh(); save(); history.replaceState(null, '', location.pathname); render(true); };

  const opt = (o, on, multi, extra) => `<button type="button" class="adv-opt${on ? ' is-on' : ''}${multi ? ' is-multi' : ''}" data-v="${o.v}" aria-pressed="${on}">${multi ? '<i class="adv-check" aria-hidden="true"></i>' : ''}<span><b class="t-body-m">${e(o.l)}</b>${o.d ? `<small class="t-body-s">${e(o.d)}</small>` : ''}${extra || ''}</span></button>`;
  const qhead = (k, q, help) => `<span class="t-caption adv-k">${k}</span><h2 class="t-h3 adv-q" tabindex="-1">${e(q)}</h2>${help ? `<p class="t-body-m adv-help">${help}</p>` : ''}`;
  const foot = (canNext, nextLabel) => `<div class="adv-foot">${S.hist.length ? '<button type="button" class="adv-back" data-back>← Back</button>' : '<span></span>'}${nextLabel ? `<button type="button" class="button button-primary adv-next" data-next ${canNext ? '' : 'disabled aria-disabled="true"'}><div class="button-text">${nextLabel}</div>${ARROW}</button>` : ''}</div>`;

  function screen() {
    const st = S.step;
    if (st === 'intent') {
      const pk = PAGE_TECH[S.from];
      const hint = pk ? `<button type="button" class="adv-hint" data-hint="${pk}"><span class="t-caption">From ${e(PAGE_NAME[S.from])}</span><span class="t-body-s">Start with ${e(PAGE_NAME[S.from])} →</span></button>` : '';
      return qhead('Step 1 of 4', 'How can we help your organisation?', 'Choose the option closest to where you are today.') + hint + `<div class="adv-opts">${INTENTS.map(o => opt(o, S.intent === o.v)).join('')}</div>` + foot(false);
    }
    if (st === 'explore') return qhead('Step 2 of 5', 'Which best describes your technology today?') + `<div class="adv-opts">${EXPLORE_STATE.map(o => opt(o, S.explore === o.v)).join('')}</div>` + foot(false);
    if (st === 'needs') {
      const L = needList(), multi = true;
      const Q = { goal: ['What would you like to achieve?', 'Select up to three. Put the most important first.'], challenge: ['What’s getting in the way?', 'Select everything that applies.'], tech: ['Which area are you interested in?', 'Select one or more.'], explore: ['What would make the biggest difference in the next 12 months?', 'Select up to three.'] }[S.intent];
      const pre = S.intent === 'tech' && PAGE_TECH[S.from] && !S.needs.length ? [PAGE_TECH[S.from]] : null;
      if (pre) S.needs = pre;
      return qhead(S.intent === 'explore' ? 'Step 3 of 5' : 'Step 2 of 4', Q[0], Q[1]) + `<div class="adv-opts is-grid">${L.map(o => opt(o, S.needs.includes(o.v), multi, S.needs[0] === o.v && S.needs.length > 1 ? '<em class="adv-main t-caption">Main priority</em>' : '')).join('')}</div>` + foot(S.needs.length > 0, 'Continue');
    }
    if (st === 'follow') {
      const F = FOLLOW[S.theme];
      return qhead(S.intent === 'explore' ? 'Step 4 of 5' : 'Step 3 of 4', F.q, 'This helps us narrow the recommendation.') + `<div class="adv-opts">${F.o.map(o => opt(o, S.follow === o.v)).join('')}</div>` + foot(false);
    }
    if (st === 'context') {
      const done = CONTEXT.every(c => S.ctx[c.k]);
      return qhead(S.intent === 'explore' ? 'Step 5 of 5' : 'Step 4 of 4', 'A little about your organisation', 'Three quick choices. They shape the recommended first step.') +
        CONTEXT.map(c => `<fieldset class="adv-set"><legend class="t-body-m">${e(c.q)}</legend><div class="adv-chips">${c.o.map(o => `<button type="button" class="adv-chip${S.ctx[c.k] === o.v ? ' is-on' : ''}" data-ctx="${c.k}" data-v="${o.v}" aria-pressed="${S.ctx[c.k] === o.v}">${e(o.l)}</button>`).join('')}</div></fieldset>`).join('') +
        `<label class="adv-note"><span class="t-body-m">Anything else we should know? <small class="t-body-s">Optional</small></span><textarea rows="2" maxlength="600" placeholder="e.g. We’re moving offices in March and run Dynamics 365." data-note>${e(S.note || '')}</textarea></label>` + foot(done, 'See my recommendations');
    }
    if (st === 'result') return result();
    if (st === 'send') return sendForm();
    if (st === 'sent') return sent();
  }

  function understanding() {
    const p = picked().map(o => o.u).filter(Boolean);
    const f = S.follow && S.theme && FOLLOW[S.theme] && (FOLLOW[S.theme].o.find(o => o.v === S.follow) || {}).u;
    const join = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    const lead = { goal: 'You’re looking to ', challenge: 'You’re dealing with ', tech: 'You’re interested in ', explore: 'You’d like to ' }[S.intent] || '';
    let t = p.length ? lead + join(S.intent === 'explore' ? p.slice(1) : p) + '.' : 'You’d like to explore what’s possible.';
    if (S.intent === 'explore' && p[0]) t = 'Your organisation has ' + p[0] + '. ' + t;
    if (f) t += ' The main obstacle you mentioned is ' + f + '.';
    return t;
  }

  function card(id, why, main) {
    const o = C[id];
    const reasons = (why[id] || []).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 3);
    return `<article class="adv-rec${main ? ' is-main' : ''}">
      <div class="adv-rec-top"><span class="adv-type t-caption">${main ? 'Primary recommendation' : 'Complementary'} · ${o.type}</span></div>
      <h3 class="${main ? 't-h3' : 't-h4'}">${e(o.name)}</h3><p class="t-body-m adv-line">${e(o.line)}</p>
      ${main ? `<div class="adv-why"><span class="t-caption">Why we recommend it</span><p class="t-body-m">${reasons.length ? 'You told us about ' + e(reasons.join('; ')) + '. ' : ''}${e(o.why)}</p></div>
      <div class="adv-out"><span class="t-caption">Potential business outcomes</span><ul class="ms-eng-list">${o.out.map(x => `<li>${e(x)}</li>`).join('')}</ul></div>` : ''}
      <a class="adv-more t-body-s" href="${o.url}">${o.url === '/contact' ? 'Talk to a specialist' : 'Explore ' + e(o.type === 'Solution' ? 'this solution' : 'this service')} →</a></article>`;
  }

  function result() {
    const R = recommend(); S.last = R; save();
    const P0 = C[R.primary];
    const comps = R.comps.filter(id => id !== R.primary).map(id => card(id, R.why, false)).join('');
    return `<div class="adv-res">
      <div class="adv-res-head"><span class="t-caption adv-k">Your recommended technology roadmap</span><h2 class="t-h3 adv-q" tabindex="-1">Understanding your needs</h2><p class="t-body-l adv-sum">${e(understanding())}</p>
      ${R.thin ? '<p class="t-body-m adv-help">Your answers point in several directions, so we suggest starting with a short conversation rather than guessing.</p>' : `<p class="t-body-m adv-help">Based on your responses, we’ve identified ${1 + (R.comps.length ? R.comps.length : 0)} area${R.comps.length ? 's' : ''} where DIMIYA Tech could support your organisation.</p>`}</div>
      <div class="adv-recs">${card(R.primary, R.why, true)}${comps ? `<div class="adv-comps">${comps}</div>` : ''}</div>
      <div class="adv-next-step"><div><span class="t-caption">Your next step</span><h3 class="t-h4">${e(P0.first[0])}</h3><p class="t-body-m">${e(P0.first[1])}</p></div>
        <div class="adv-actions"><a href="/contact" class="button button-primary"><div class="button-text">Book a Free Consultation</div>${ARROW}</a>
        <button type="button" class="button button-secondary" data-send><div class="button-text">Email me these recommendations</div></button>
        <a href="/contact" class="adv-wa t-body-s">Or chat with a specialist on WhatsApp →</a></div></div>
      <div class="adv-res-foot"><button type="button" class="adv-back" data-edit>← Change my answers</button><button type="button" class="adv-back" data-restart>Start again</button></div></div>`;
  }

  function sendForm() {
    return qhead('Send my recommendations', 'Where should we send them?', 'We’ll email a copy of your recommendations. A specialist may follow up about them only.') +
      `<form class="adv-form" novalidate data-form>
        <label><span class="t-body-s">Full name *</span><input name="name" required autocomplete="name"></label>
        <label><span class="t-body-s">Business email *</span><input name="email" type="email" required autocomplete="email"></label>
        <label><span class="t-body-s">Company *</span><input name="company" required autocomplete="organization"></label>
        <label><span class="t-body-s">Phone <small>Optional</small></span><input name="phone" type="tel" autocomplete="tel"></label>
        <label class="adv-consent"><input type="checkbox" name="marketing"><span class="t-body-s">I’d also like occasional insights from DIMIYA Tech. (Optional — sending recommendations does not subscribe you.)</span></label>
        <p class="adv-err t-body-s" role="alert" hidden>Please fill in your name, a valid work email and company.</p>
        <div class="adv-foot"><button type="button" class="adv-back" data-back>← Back to recommendations</button><button class="button button-primary" type="submit"><div class="button-text">Send my recommendations</div>${ARROW}</button></div></form>`;
  }

  function leadSummary(f) {
    const R = S.last || recommend();
    const ctx = CONTEXT.map(c => (c.o.find(o => o.v === S.ctx[c.k]) || {}).l).filter(Boolean);
    return { objective: (picked()[0] || {}).l || '', needs: picked().map(o => o.l), detail: S.theme && FOLLOW[S.theme] ? (FOLLOW[S.theme].o.find(o => o.v === S.follow) || {}).l : '', context: ctx, note: S.note, recommended: [R.primary, ...R.comps].map(id => C[id].name), rationale: C[R.primary].why, source: S.from || 'direct', next: 'Email recommendations', contact: f };
  }
  function sent() {
    const L = S.lead || {};
    return qhead('Sent', 'Your recommendations are on their way.', 'Check your inbox in a few minutes. Here’s the summary our specialist will see, so you don’t have to repeat yourself.') +
      `<dl class="adv-lead">${[['Main objective', L.objective], ['Needs', (L.needs || []).join(' · ')], ['Detail', L.detail], ['Organisation', (L.context || []).join(' · ')], ['Recommended', (L.recommended || []).join(' · ')], ['Your note', L.note]].filter(r => r[1]).map(r => `<div><dt class="t-caption">${r[0]}</dt><dd class="t-body-m">${e(r[1])}</dd></div>`).join('')}</dl>
      <div class="adv-foot"><button type="button" class="adv-back" data-backres>← Back to recommendations</button><a href="/contact" class="button button-primary"><div class="button-text">Book a Free Consultation</div>${ARROW}</a></div>`;
  }

  function render(focus) {
    const idx = stageIdx(S.step);
    root.querySelector('.adv-steps').innerHTML = STAGES.map((s, i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-current' : ''}"><i aria-hidden="true"></i><span class="t-body-s">${s[1]}</span></li>`).join('');
    root.querySelector('.adv-bar i').style.transform = `scaleX(${(idx / (STAGES.length - 1)).toFixed(3)})`;
    const box = $('.adv-stage');
    box.classList.remove('is-in'); box.innerHTML = screen(); if (focus) { void box.offsetWidth; box.classList.add('is-in'); }
    root.classList.toggle('is-result', ['result', 'send', 'sent'].includes(S.step));
    if (focus) { const h = box.querySelector('.adv-q'); if (h) h.focus({ preventScroll: true }); const top = root.getBoundingClientRect().top; if (top < 0 || top > innerHeight * .5) root.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  root.addEventListener('click', ev => {
    const t = ev.target.closest('button, a'); if (!t || !root.contains(t)) return;
    if (t.matches('[data-back]')) return back();
    if (t.matches('[data-restart]')) return restart();
    if (t.matches('[data-edit]')) { S.hist = ['intent']; S.step = S.intent === 'explore' ? 'explore' : 'needs'; save(); return render(true); }
    if (t.matches('[data-send]')) return go('send');
    if (t.matches('[data-backres]')) { S.step = 'result'; save(); return render(true); }
    if (t.matches('[data-hint]')) { S.intent = 'tech'; S.needs = [t.dataset.hint]; return go('needs'); }
    if (t.matches('.adv-chip')) { S.ctx[t.dataset.ctx] = t.dataset.v; save(); const n = $('[data-note]'); if (n) S.note = n.value; return render(false); }
    if (t.matches('[data-next]')) {
      if (S.step === 'needs') { const th = themeOf(); S.theme = (th.find(k => FOLLOW[k]) || 'productivity'); if (S.prevTheme !== S.theme) S.follow = null; S.prevTheme = S.theme; return go('follow'); }
      if (S.step === 'context') { const n = $('[data-note]'); if (n) S.note = n.value.trim(); return go('result'); }
    }
    if (t.matches('.adv-opt')) {
      const v = t.dataset.v;
      if (S.step === 'intent') { if (S.intent !== v) { S.needs = []; S.explore = null; S.follow = null; } S.intent = v; return setTimeout(() => go(v === 'explore' ? 'explore' : 'needs'), 160); }
      if (S.step === 'explore') { S.explore = v; return setTimeout(() => go('needs'), 160); }
      if (S.step === 'needs') { const i = S.needs.indexOf(v); if (i > -1) S.needs.splice(i, 1); else { const max = S.intent === 'goal' || S.intent === 'explore' ? 3 : 8; if (S.needs.length >= max) S.needs.shift(); S.needs.push(v); } save(); return render(false); }
      if (S.step === 'follow') { S.follow = v; save(); return setTimeout(() => go('context'), 160); }
    }
  });
  root.addEventListener('input', ev => { if (ev.target.matches('[data-note]')) { S.note = ev.target.value; save(); } });
  root.addEventListener('submit', ev => {
    ev.preventDefault(); const f = ev.target, d = Object.fromEntries(new FormData(f).entries());
    const ok = d.name && d.company && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '');
    f.querySelector('.adv-err').hidden = !!ok; if (!ok) return;
    S.lead = leadSummary({ name: d.name, email: d.email, company: d.company, phone: d.phone, marketing: !!d.marketing });
    go('sent');
  });
  root.addEventListener('keydown', ev => {
    if (!['ArrowDown', 'ArrowUp'].includes(ev.key) || !ev.target.matches('.adv-opt')) return;
    const all = [...root.querySelectorAll('.adv-opt')], i = all.indexOf(ev.target); ev.preventDefault();
    (all[i + (ev.key === 'ArrowDown' ? 1 : -1)] || ev.target).focus();
  });
  render(false);
})();

/* Closing CTA + footer (option E · Dark CTA): one block; gradient glow layer in the CTA, embossed wordmark in the footer */
(() => {
  const pe = document.querySelector('.page-end'); if (!pe) return;
  pe.dataset.foot = 'le';
  const cta = pe.querySelector('.cta'); if (cta && !cta.querySelector('.cta-fx')) { const fx = document.createElement('div'); fx.className = 'cta-fx'; fx.setAttribute('aria-hidden', 'true'); fx.innerHTML = '<i></i><i></i><i></i><i></i>'; cta.prepend(fx); }
  const ft = pe.querySelector('.footer'); if (ft && !ft.querySelector('.foot-emboss')) { const em = document.createElement('div'); em.className = 'foot-emboss'; em.setAttribute('aria-hidden', 'true'); em.innerHTML = '<svg viewBox="-1 -1 298 61" preserveAspectRatio="xMidYMax meet"><defs><filter id="dmyDebossW" x="-2%" y="-6%" width="104%" height="112%" color-interpolation-filters="sRGB"><feFlood flood-color="#1d1d2b" flood-opacity=".16"/><feComposite in2="SourceAlpha" operator="out"/><feOffset dx=".3" dy=".7"/><feGaussianBlur stdDeviation=".75"/><feComposite in2="SourceAlpha" operator="in" result="soft"/><feFlood flood-color="#1d1d2b" flood-opacity=".13"/><feComposite in2="SourceAlpha" operator="out"/><feOffset dx=".08" dy=".18"/><feGaussianBlur stdDeviation=".1"/><feComposite in2="SourceAlpha" operator="in" result="edge"/><feFlood flood-color="#fff" flood-opacity="1"/><feComposite in2="SourceAlpha" operator="out"/><feOffset dx="-.3" dy="-.6"/><feGaussianBlur stdDeviation=".45"/><feComposite in2="SourceAlpha" operator="in" result="hl"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="hl"/><feMergeNode in="soft"/><feMergeNode in="edge"/></feMerge></filter></defs><g filter="url(#dmyDebossW)"><path d="M73.8965 1.19287V57.812H63.6543V1.19287H73.8965Z"></path><path d="M177.346 1.19287V57.812H167.104V1.19287H177.346Z"></path><path d="M235.772 1.97754L215.098 35.6055V58.1982H203.979V34.6621L204.089 34.4805L214.394 17.4434L214.382 17.4375L214.809 16.7314L224.193 1.18555L224.415 0.818359H236.485L235.772 1.97754ZM194.985 1.1875L204.585 17.2119L198.677 26.9629L183.29 1.97852L182.576 0.818359H194.764L194.985 1.1875Z"></path><path d="M270.002 1.27246L294.452 56.8779L294.922 57.9463H283.253L283.054 57.4893L273.725 36.1113L258.611 1.88672L258.14 0.818359H269.802L270.002 1.27246ZM259.552 25.5732L254.887 36.1123L251.017 44.8701L245.449 57.4912L245.248 57.9453H233.574L234.046 56.877L253.729 12.3203L259.552 25.5732Z"></path><path d="M88.9258 14.5723V57.4346H88.9268V14.5742L99.9834 37.6904V59.0098H87.3496V11.2764L88.9258 14.5723ZM153.556 59.0098H141.038V20.418L124.052 54.0938H116.856L105.766 31.9512L90.4844 0.00195312H97.3027L104.654 0.000976562L120.457 33.0078L136.369 0.000976562H153.556V59.0098ZM142.613 13.8018V57.4346H142.615V13.7988L142.613 13.8018ZM120.453 36.6475L103.662 1.57617L97.3027 1.57812H92.9189L99.2002 15.3701L99.1982 15.376L99.1992 15.377L99.2012 15.3721L92.9199 1.58008H97.3037L103.663 1.5791L120.454 36.6494L137.36 1.5791H151.979V1.57617H137.358L120.453 36.6475ZM90.4707 0.00683594L90.4688 0.00195312H90.4824L90.4707 0.00683594Z"></path><path d="M20.791 0C31.0079 6.9421e-05 39.1309 2.5 44.9199 7.71484L47.9678 10.4619H47.5693C51.581 15.3032 53.543 21.5115 53.543 29.2207C53.5429 38.4581 50.7685 45.8515 45.0459 51.1631C39.3148 56.4822 30.9059 59.0087 20.1016 59.0088H0.0234375V19.502H1.59961V57.4336H20.1016C30.3559 57.4335 38.1426 55.1074 43.4658 50.4639L43.9736 50.0088C45.0982 48.965 46.1036 47.8321 46.9902 46.6113L47.4238 45.9932C46.4356 47.4497 45.2854 48.7863 43.9746 50.0029C38.6436 54.9507 30.6878 57.4277 20.1025 57.4277H1.60059V19.502H12.6572V46.9453H21.4736C28.1011 46.9453 32.8831 45.3995 36.0732 42.5508C39.2308 39.6617 40.916 35.3789 40.916 29.4492C40.9158 23.3566 39.1758 19.0564 35.9453 16.2441C32.6729 13.3959 27.6005 11.834 20.4463 11.834H13.3682V11.8086H0.0234375V0H20.791ZM1.59961 10.2588H20.4463C35.1427 10.2589 42.4908 16.6555 42.4912 29.4492C42.4912 31.5079 42.2979 33.4062 41.9092 35.1426C42.2989 33.4048 42.4932 31.5051 42.4932 29.4443C42.4929 16.6503 35.1441 10.2529 20.4473 10.2529H1.60059V1.5752H1.59961V10.2588Z"></path></g></svg>'; (ft.querySelector('.padding-main') || ft).appendChild(em); }
})();

/* Closing CTA visual (option A · Ribbons): the hero ribbon figure inside the CTA panel */
(() => {
  const pe = document.querySelector('.page-end'), cta = pe && pe.querySelector('.cta'), holder = cta && cta.querySelector('.dotmatrix-wrap');
  if (!holder) return;
  pe.dataset.cv = 'a';
  const ribbons = document.createElement('canvas'); ribbons.className = 'cta-rib'; ribbons.setAttribute('aria-hidden', 'true');
  ribbons.dataset.palette = '#FF9A2E,#F44B86,#D945B5,#8463F5,#2F98FF';
  ribbons.dataset.frame = innerWidth < 992 ? '{"scale":1.25,"x":0.55,"y":-1.25,"roll":-78,"yaw":-18}' : '{"scale":1.95,"x":2.72,"y":0.18,"roll":-28,"yaw":-13}';
  cta.prepend(ribbons);
  if (window.DMYCtaRibbons) window.DMYCtaRibbons(ribbons);
  else { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/gh/brrrief-opp/dimiya-tech-scripts@main/js/cta-ribbons.js'; document.body.appendChild(s); }
})();


/* Footer · Contact & Socials (15 Dec): Contact and Book a Consultation move from Corporate to the top of this column,
   then a gap, then email, phone and socials. Done here so every page gets it. */
(() => {
  document.querySelectorAll('.footer').forEach(ft => {
    if (ft.querySelector('.footer-actions')) return;
    const head = [...ft.querySelectorAll('.footer-column .footer-heading')].find(h => /Contact/.test(h.textContent) && /Socials/.test(h.textContent)); if (!head) return;
    const moved = [...ft.querySelectorAll('.footer-column .footer-link')].filter(a => /^(Contact|Book a Consultation)$/.test(a.textContent.trim()) && !a.closest('.footer-column').contains(head));
    if (!moved.length) return;
    const box = document.createElement('div'); box.className = 'footer-list footer-actions';
    moved.sort((a, b) => /Contact/.test(a.textContent) ? -1 : 1).forEach(a => box.appendChild(a.parentElement));
    head.after(box);
  });
})();

/* CTA ribbon on scroll (B · Parallax turn): the figure drifts against the scroll and turns a little in 3D */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pe = document.querySelector('.page-end'), cta = pe && pe.querySelector('.cta-section .cta'); if (!cta) return;
  const cur = { dy: 0, dsc: 0, dyaw: 0 };
  const target = d => ({ dy: .42 * d, dsc: -.04 * Math.abs(d), dyaw: 11 * d });
  let base = null, src = '';
  const tick = () => { requestAnimationFrame(tick);
    const cv = cta.querySelector('.cta-rib'); if (!cv) return;
    if (cv.dataset.frame !== src) { src = cv.dataset.frame; try { base = Object.assign({ scale: 1, x: 0, y: 0, roll: -15, yaw: -14, twist: .47 }, JSON.parse(src)); } catch (e) {} }
    if (!base) return;
    const r = cta.getBoundingClientRect(), vh = innerHeight; if (r.bottom < -200 || r.top > vh + 200) return;
    const d = RM ? 0 : ((r.top + r.height / 2) - vh / 2) / (vh * .75), t = target(d);
    for (const k in cur) cur[k] += (t[k] - cur[k]) * .1;
    cv._live = { s: 0, x: base.x, y: base.y + cur.dy, scale: base.scale * (1 + cur.dsc), roll: base.roll, yaw: base.yaw + cur.dyaw, twist: base.twist };
    cv.style.opacity = '1'; };
  requestAnimationFrame(tick);
})();
