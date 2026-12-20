// Wisely Arcade A2A agent — stateless JSON-RPC, zero dependencies.
// Read-only game discovery over the Wisely Arcade catalogue: an A2A client
// sends a plain message ("Find a maths game for a 7-year-old") and gets back
// matching real games with links and lessons. Data mirrors
// https://wiselyarcade.com/catalogue.json (39 catalogue games; Urdu editions
// live on the website). Deploys as a Cloudflare Pages Function:
// functions/a2a.js -> https://wiselyarcade.com/a2a
// Agent card: https://wiselyarcade.com/.well-known/agent-card.json
// Docs: https://wiselyarcade.com/agents
// No authentication is required for read-only game discovery, and there is
// no published rate limit yet; please use it fairly.

const RATE = new Map(); // best-effort per-isolate limit only
const SITE = 'https://wiselyarcade.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, A2A-Version',
};

const GAMES = [{"slug": "2048-merge", "title": "2048 Merge", "url": "https://wiselyarcade.com/games/2048-merge", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["maths", "logic", "strategy"], "lesson": "Small smart steps add up to big wins.", "desc": "Play 2048 Merge free online — the famous 2048 puzzle game with a 100-level campaign. Slide the tiles, merge matching numbers, and chase the 2048 tile. No download, no sign-up."}, {"slug": "memory-match", "title": "Animal Memory Match", "url": "https://wiselyarcade.com/games/memory-match", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["memory"], "lesson": "Patience and paying attention always pay off.", "desc": "Play Animal Memory Match free online — flip cards and find all 8 animal pairs. A fun memory game for kids ages 5–9 that teaches patience and paying attention. No download."}, {"slug": "apex-gp", "title": "Apex GP", "url": "https://wiselyarcade.com/games/apex-gp", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Smooth is fast — control beats raw speed.", "desc": "Play Apex GP free online — a real 3D motorcycle Grand Prix racer. Race the classic circuit and 99 daylight sprint levels with jump ramps and river gaps, earn points, upgrade your bike's engine, tires and nitro, and climb 100 career levels. No download, no sign-up, family-friendly."}, {"slug": "arrowway-escape", "title": "Arrowway Escape", "url": "https://wiselyarcade.com/games/arrowway-escape", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["logic"], "lesson": "Order matters — free the blocked pieces in the right sequence.", "desc": "Play Arrowway Escape free online — an arrow escape puzzle: tap an arrow to slide it off the board, but only when its path to the edge is clear. Blocked taps cost a heart. 100 levels, no download, no sign-up."}, {"slug": "block-bloom", "title": "Block Bloom", "url": "https://wiselyarcade.com/games/block-bloom", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["logic"], "lesson": "Plan ahead — leave room for the future.", "desc": "Play Block Bloom free online — a Block Blast-style block puzzle — drag, place, clear. 100 levels, no download, no sign-up. Glossy 3D blocks, rising targets and a best-score endless mode, family-friendly."}, {"slug": "bubble-pop", "title": "Bubble Pop", "url": "https://wiselyarcade.com/games/bubble-pop", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["memory"], "lesson": "Aim with intention, not in a hurry.", "desc": "Play Bubble Pop free online — the classic bubble shooter with glossy 3D bubbles! Aim the cannon, match 3 or more bubbles to pop them, and drop whole clusters for bonus points. A new row slides in every 6 shots. No download, no sign-up, family-friendly."}, {"slug": "calm-fist-arena", "title": "Calm Fist Arena", "url": "https://wiselyarcade.com/games/calm-fist-arena", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing", "strategy"], "lesson": "Real strength is self-control — stay calm and strike with focus.", "desc": "Play Calm Fist Arena free online — a martial-arts fighting game with real painted fighters and big-screen arenas. Block to build Calm, then strike with focus. Beat 100 rivals across 50 lively places — street markets, ship decks, train tops, waterfalls and mountain temples — and learn that real strength is self-control. No download."}, {"slug": "chess", "title": "Chess", "url": "https://wiselyarcade.com/games/chess", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["strategy"], "lesson": "Every move has a consequence — think before you act.", "desc": "Play Chess free online against the computer — full rules, three difficulty levels, no download, no sign-up. Every move has a consequence: think before you act. Family-friendly."}, {"slug": "crown-logic", "title": "Crown Logic", "url": "https://wiselyarcade.com/games/crown-logic", "ages": "Ages 18+", "bands": ["adults"], "skills": ["logic"], "lesson": "Every constraint is a clue — limits don't block you, they quietly tell you where the answer must be.", "desc": "Play Crown Logic free online — a Queens-style crown placement logic puzzle. Place exactly one crown in every row, column and colour region, and never let two crowns touch, not even diagonally. 100 levels, each with exactly one solution, no download, no sign-up."}, {"slug": "daily-sudoku", "title": "Daily Sudoku", "url": "https://wiselyarcade.com/games/daily-sudoku", "ages": "Ages 18+", "bands": ["adults"], "skills": ["maths", "logic"], "lesson": "Big problems break into small steps.", "desc": "Play today's free Sudoku puzzle online — a fresh challenge every day. Fill the 9×9 grid using logic, with pencil notes, mistake tracking and timer. No download."}, {"slug": "daily-word-guess", "title": "Daily Word Guess", "url": "https://wiselyarcade.com/games/daily-word-guess", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["words"], "lesson": "Never give up — every wrong guess teaches you something.", "desc": "Play Daily Word Guess free online — one new word to crack every day, plus a 100-level word climb from 4-letter starters to 7-letter giants. Green, gold, grey — every wrong guess teaches you something. No download, no sign-up."}, {"slug": "forest-dash", "title": "Forest Dash", "url": "https://wiselyarcade.com/games/forest-dash", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["racing"], "lesson": "Keep going, even when you stumble.", "desc": "Play Forest Dash free online — an endless runner where fans of Subway Surfers and Temple Run will feel at home. Dodge, jump, and slide through a living forest, grab glowing fireflies, climb 100 levels from Sunny Grove to the storm peaks, and learn: keep going, every obstacle passes. No download, no sign-up, family-friendly."}, {"slug": "gk-quest", "title": "GK Quest", "url": "https://wiselyarcade.com/games/gk-quest", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["knowledge"], "lesson": "Smart is not magic — it's noticing patterns.", "desc": "Play GK Quest free online — a general knowledge quiz with 100 levels of questions on animals, space, science, geography, history, sports and food. Every answer teaches a true fact. No download, no sign-up."}, {"slug": "gem-grove-quest", "title": "Gem Grove Quest", "url": "https://wiselyarcade.com/games/gem-grove-quest", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["logic"], "lesson": "Small moves add up — one good match sets off a chain.", "desc": "Play Gem Grove Quest free online — a Candy Crush-style match-3 puzzle adventure — swap glossy gems, chain cascades and grow line and star gems. 100 levels, no download, no sign-up. Family-friendly."}, {"slug": "iq-quest", "title": "IQ Quest", "url": "https://wiselyarcade.com/games/iq-quest", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["logic", "knowledge"], "lesson": "Smart is not magic — it's noticing patterns.", "desc": "Play IQ Quest free online — 120 levels of patterns, number sequences, odd-one-out, analogies, riddles and puzzle grids. The higher you climb, the tougher it gets. No download, no sign-up."}, {"slug": "jigsaw-puzzle", "title": "Jigsaw Puzzle", "url": "https://wiselyarcade.com/games/jigsaw-puzzle", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["logic"], "lesson": "Patience — the picture comes together piece by piece.", "desc": "Play Jigsaw Puzzle free online — drag the pieces and rebuild 100 pictures — a different picture on every level, never repeated: game posters, storybook scenes and real photos of space, animals and famous places. 100 levels for kids ages 5–9 that teach patience, piece by piece. No download."}, {"slug": "letter-garden", "title": "Letter Garden", "url": "https://wiselyarcade.com/games/letter-garden", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Small steps every day make big things grow.", "desc": "Play Letter Garden free online — tap the letters in order to complete each word and watch your plant grow from seed to full bloom. 100 levels, a garden that grows with you. No download, no sign-up."}, {"slug": "ludo", "title": "Ludo", "url": "https://wiselyarcade.com/games/ludo", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["strategy"], "lesson": "You can't control the dice — only how you play the roll.", "desc": "Play Ludo free online — vs the computer or pass-and-play with up to 4 players, full classic rules, no download, no sign-up. You can't control the dice, only how you play the roll. Family-friendly."}, {"slug": "math-quest", "title": "Math Quest", "url": "https://wiselyarcade.com/games/math-quest", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["maths"], "lesson": "Big problems break into small steps.", "desc": "Play Math Quest free online — addition, subtraction, multiplication and division games with 5 levels from Toddler to Expert. Easy steps that grow harder as you climb. No download, no sign-up."}, {"slug": "mind-meter", "title": "Mind Meter", "url": "https://wiselyarcade.com/games/mind-meter", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["memory", "maths"], "lesson": "A sharp mind is built, not born.", "desc": "Play Mind Meter free online — a 3D brain challenge with 12 timed brain-teasers: number logic, patterns, verbal reasoning and math puzzles. Get your brain score, beat your best, and learn: a sharp mind is built, not born. No download, no sign-up, family-friendly."}, {"slug": "minesweeper", "title": "Minesweeper", "url": "https://wiselyarcade.com/games/minesweeper", "ages": "Ages 18+", "bands": ["adults"], "skills": ["logic"], "lesson": "Think before you act — every click counts.", "desc": "Play Minesweeper online free — the classic logic puzzle rebuilt with glossy HD 3D tiles. Reveal tiles, flag the mines, climb 120 levels and beat your best time. No download, no sign-up, family-friendly."}, {"slug": "missing-letters", "title": "Missing Letters", "url": "https://wiselyarcade.com/games/missing-letters", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Reading grows one letter at a time.", "desc": "Play Missing Letters free online — look at the picture, find the missing letter, and finish the word. A friendly reading game for kids ages 5–9. No download, no sign-up."}, {"slug": "neon-snake", "title": "Neon Snake", "url": "https://wiselyarcade.com/games/neon-snake", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Greed traps you — know when enough is enough.", "desc": "Play Neon Snake free online — the classic snake game with a glowing neon twist. Eat, grow, and don't get greedy. Keyboard + swipe controls, works on mobile."}, {"slug": "nitro-gp", "title": "Nitro GP", "url": "https://wiselyarcade.com/games/nitro-gp", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Smooth is fast — control beats raw speed.", "desc": "Play Nitro GP free online — Need-for-Speed-style 3D street racing. Race 3 laps against 5 rivals on neon night circuits, then take on daylight sprint levels with jump ramps and river gaps — 100 career levels in all. Dodge traffic, drift corners, earn points and upgrade your car. No download, no sign-up, family-friendly."}, {"slug": "paint-the-rocket", "title": "Paint the Rocket", "url": "https://wiselyarcade.com/games/paint-the-rocket", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["knowledge"], "lesson": "There are no wrong colours — your ideas can fly.", "desc": "Play Paint the Rocket free online — a tap-to-colour adventure for kids ages 5–9 with five big pictures to paint: a rocket, a castle, under the sea, a friendly robot and a garden. No download, no sign-up."}, {"slug": "peak-dash", "title": "Peak Dash", "url": "https://wiselyarcade.com/games/peak-dash", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Falling is information — every failed jump teaches the timing.", "desc": "Play Peak Dash free online — a precision platform game. Run and jump across mountain peaks, dodge spikes, ride moving platforms, bounce on springs, collect coins and plant the summit flag. 100 levels in 10 worlds, no download, no sign-up."}, {"slug": "sky-gp", "title": "Sky GP", "url": "https://wiselyarcade.com/games/sky-gp", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Aim high, but fly calm — panic crashes, patience lands.", "desc": "Play Sky GP free online — a 3D flying car racing game in a bright daytime sky. Race 5 rival flying cars through golden checkpoint rings, dodge bird flocks, cruise past airliners, beat 100 career levels or chase the clock in Time Trial. No download, no sign-up, family-friendly."}, {"slug": "spot-the-difference", "title": "Spot the Difference", "url": "https://wiselyarcade.com/games/spot-the-difference", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["memory"], "lesson": "Slow down and really look.", "desc": "Play Spot the Difference free online — a sharp-eyes puzzle game for kids ages 5–9. Two pictures, five scenes, 100 levels of hidden differences to find. No download, no sign-up."}, {"slug": "tower-stack", "title": "Tower Stack", "url": "https://wiselyarcade.com/games/tower-stack", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Big things are built one careful step at a time.", "desc": "Play Tower Stack online — a free tower stack game. Drop each sliding block at just the right moment and build the tallest tower you can. Levels get faster, wind kicks in, and patience wins. No download."}, {"slug": "trail-stunts", "title": "Trail Stunts", "url": "https://wiselyarcade.com/games/trail-stunts", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Balance beats speed.", "desc": "Play Trail Stunts free online — a Moto X3M-style physics bike stunt game with 100% original trails. Throttle, tilt, backflip and stick the landing across 3 wild trails. Fans of Moto X3M will feel right at home. No download."}, {"slug": "word-pet", "title": "Word Pet", "url": "https://wiselyarcade.com/games/word-pet", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Love and care help everything grow.", "desc": "Play Word Pet free online — tap the letters in order to finish each word, feed Biscuit the puppy, and watch him grow from a tiny egg to a crowned champion across 100 levels. A friendly word game for kids ages 5–9. No download, no sign-up."}, {"slug": "word-town", "title": "Word Town", "url": "https://wiselyarcade.com/games/word-town", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Great towns are built one brick — and one word — at a time.", "desc": "Play Word Town free online — tap letter tiles in order to complete each word and watch your 3D town grow, one building at a time, across 120 levels. A friendly spelling game for kids ages 5–9. No download, no sign-up."}, {"slug": "spot-the-scam", "title": "Spot the Scam", "url": "https://wiselyarcade.com/games/spot-the-scam", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["knowledge", "logic"], "lesson": "If it rushes you, flatters you, or asks for secrets — stop and check.", "desc": "Play Spot the Scam free online — read real-looking texts, emails and chats and decide: safe or scam? Learn the red flags scammers use, one message at a time. 100 levels. No download, no sign-up."}, {"slug": "needs-vs-wants", "title": "Needs vs Wants", "url": "https://wiselyarcade.com/games/needs-vs-wants", "ages": "Ages 5+", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "Needs first, then saving, then wants.", "desc": "Play Needs vs Wants free online — the money game where kids sort needs from wants, fill the savings jar, and learn smart spending. 100 levels. No download, no sign-up."}, {"slug": "forest-village", "title": "Forest Village", "url": "https://wiselyarcade.com/games/forest-village", "ages": "Ages 7+", "bands": ["kids", "teens"], "skills": ["maths", "strategy"], "lesson": "Plan backwards — tonight decides today.", "desc": "Play Forest Village free online — a real 3D village survival game. Assign villagers to gather, chop and build, plan backwards from tonight’s meal and fire, and learn real survival skills like making fire by rubbing sticks. 100 days, tough from Day 1. No download, no sign-up."}, {"slug": "chemistry-lab", "title": "Chemistry Lab", "url": "https://wiselyarcade.com/games/chemistry-lab", "ages": "Ages 7–12", "bands": ["kids", "teens"], "skills": ["knowledge"], "lesson": "Everything is built from small pieces.", "desc": "Play Chemistry Lab free online — a kids' chemistry game where you mix atoms in a flask to build water, salt, oxygen and more. Learn 20 elements and 20 real compounds across 100 levels. No download, no sign-up."}, {"slug": "reaction-lab", "title": "Reaction Lab", "url": "https://wiselyarcade.com/games/reaction-lab", "ages": "Ages 10–17", "bands": ["kids", "teens"], "skills": ["knowledge", "logic"], "lesson": "Nothing is lost — everything is accounted for.", "desc": "Play Reaction Lab free online — the tough chemistry game where you balance real chemical equations yourself. Atoms are never created or destroyed: fix the numbers until both sides match. 20 real reactions, 100 levels. No download, no sign-up."}, {"slug": "creator-quest", "title": "Creator Quest", "url": "https://wiselyarcade.com/games/creator-quest", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["knowledge"], "lesson": "Consistency and trust grow an audience — shortcuts and copying kill it.", "desc": "Play Creator Quest free online — run your own video channel! Choose topics, honest titles and kind comments, grow subscribers and trust across 100 levels to the Golden Play Button. No download, no sign-up."}, {"slug": "shopkeeper-quest", "title": "Shopkeeper Quest", "url": "https://wiselyarcade.com/games/shopkeeper-quest", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "Profit comes from happy customers, not from cheating them.", "desc": "Play Shopkeeper Quest free online — run your own online shop! Buy stock, set fair prices, pack parcels and keep customers happy across 100 levels to the Biggest Shop in Town. No download, no sign-up."}];
const SKILLS = {"memory": {"name": "Memory & Attention", "url": "https://wiselyarcade.com/skill-memory", "count": 4}, "logic": {"name": "Logic & Puzzles", "url": "https://wiselyarcade.com/skill-logic", "count": 9}, "maths": {"name": "Maths & Numbers", "url": "https://wiselyarcade.com/skill-maths", "count": 5}, "words": {"name": "Words & Reading", "url": "https://wiselyarcade.com/skill-words", "count": 5}, "racing": {"name": "Racing & Action", "url": "https://wiselyarcade.com/skill-racing", "count": 9}, "strategy": {"name": "Strategy & Board Games", "url": "https://wiselyarcade.com/skill-strategy", "count": 4}, "knowledge": {"name": "Knowledge & Creativity", "url": "https://wiselyarcade.com/skill-knowledge", "count": 9}};

// Topic words a parent or assistant might use, mapped to catalogue skills
// and/or specific games that genuinely teach that topic.
const TOPICS = [
  { words: ['maths', 'math', 'number', 'numbers', 'addition', 'subtraction', 'multiplication', 'division', 'arithmetic', 'counting'], skills: ['maths'], slugs: ['math-quest'] },
  { words: ['money', 'saving', 'save', 'spending', 'spend', 'budget', 'shop', 'shopping', 'business', 'profit', 'selling'], skills: ['maths'], slugs: ['needs-vs-wants', 'shopkeeper-quest'] },
  { words: ['reading', 'read', 'spelling', 'spell', 'words', 'word', 'letters', 'letter', 'alphabet', 'vocabulary'], skills: ['words'], slugs: [] },
  { words: ['memory', 'remember', 'attention', 'focus', 'concentration'], skills: ['memory'], slugs: [] },
  { words: ['logic', 'puzzle', 'puzzles', 'thinking', 'brain', 'iq', 'pattern', 'patterns', 'sudoku', 'minesweeper'], skills: ['logic'], slugs: [] },
  { words: ['racing', 'race', 'car', 'cars', 'bike', 'motorcycle', 'driving', 'speed', 'runner', 'running'], skills: ['racing'], slugs: [] },
  { words: ['strategy', 'chess', 'board', 'planning', 'plan'], skills: ['strategy'], slugs: ['chess'] },
  { words: ['knowledge', 'science', 'chemistry', 'quiz', 'general knowledge', 'gk', 'facts', 'learning'], skills: ['knowledge'], slugs: [] },
  { words: ['scam', 'safety', 'safe', 'online safety', 'stranger'], skills: ['knowledge', 'logic'], slugs: ['spot-the-scam'] },
  { words: ['patience', 'patient', 'calm', 'self-control', 'self control'], skills: [], slugs: ['memory-match', 'jigsaw-puzzle', 'calm-fist-arena', 'tower-stack'] },
  { words: ['creator', 'youtube', 'video', 'channel', 'content'], skills: ['knowledge'], slugs: ['creator-quest'] },
  { words: ['urdu'], skills: [], slugs: [] },
];

function jsonResponse(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS },
  });
}
function rpcErr(id, code, message) {
  return { jsonrpc: '2.0', id: id === undefined ? null : id, error: { code, message } };
}
function uuid() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function ageRange(ages) {
  const m = String(ages || '').match(/(\d+)\s*[–-]\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  const p = String(ages || '').match(/(\d+)\s*\+/);
  if (p) return [Number(p[1]), 99];
  return [0, 99];
}

function parseAge(text) {
  const m = text.match(/(\d{1,2})\s*(?:-|\s)?\s*(?:year|yr)s?\s*(?:old)?/) ||
            text.match(/\bage[d]?\s*(\d{1,2})\b/) ||
            text.match(/\bfor\s+(?:a\s+)?(\d{1,2})\b/);
  if (!m) return null;
  const age = Number(m[1]);
  return age >= 2 && age <= 99 ? age : null;
}

function findGames(text) {
  const lower = ' ' + text.toLowerCase() + ' ';
  const age = parseAge(lower);
  const wantSkills = new Set();
  const wantSlugs = new Set();
  for (const t of TOPICS) {
    if (t.words.some((w) => lower.includes(w))) {
      t.skills.forEach((s) => wantSkills.add(s));
      t.slugs.forEach((s) => wantSlugs.add(s));
    }
  }
  const wantsUrdu = lower.includes('urdu');
  const scored = GAMES.map((g) => {
    let score = 0;
    if (wantSlugs.has(g.slug)) score += 10;
    for (const s of g.skills) if (wantSkills.has(s)) score += 4;
    const hay = (g.title + ' ' + g.lesson + ' ' + g.desc).toLowerCase();
    for (const t of TOPICS) for (const w of t.words) if (w.length > 3 && lower.includes(w) && hay.includes(w)) score += 1;
    const [min, max] = ageRange(g.ages);
    const ageFit = age === null ? null : age >= min && age <= max;
    if (ageFit && score > 0) score += 3;
    return { g, score, ageFit };
  }).filter((x) => x.score > 0);
  // When an age is given, prefer games whose age guidance includes it.
  let pool = scored;
  if (age !== null) {
    const fit = scored.filter((x) => x.ageFit);
    if (fit.length) pool = fit;
  }
  pool.sort((a, b) => b.score - a.score || a.g.title.localeCompare(b.g.title));
  const TOPIC_NAMES = ['maths','money and saving','reading','memory','logic','racing','strategy','knowledge','online safety','patience','creating content','Urdu'];
  const topicNames = TOPICS.map((t,i)=>({t,name:TOPIC_NAMES[i]})).filter((x) => x.t.words.some((w) => lower.includes(w))).map((x) => x.name);
  const matches = pool.slice(0, 5).map((x) => {
    const direct = wantSlugs.has(x.g.slug);
    const shared = x.g.skills.filter((sk) => wantSkills.has(sk));
    const reason = direct
      ? `Direct match for ${topicNames.join(' and ') || 'your topic'}`
      : shared.length
        ? `Teaches ${shared.join(' and ')}${topicNames.length ? ' — related to ' + topicNames.join(' and ') : ''}`
        : 'Related recommendation from the catalogue';
    return { ...x.g, reason: age !== null && x.ageFit ? reason + `; age guidance includes age ${age}` : reason };
  });
  return { age, wantsUrdu, matches };
}

function gameLine(g) {
  return `- ${g.title} (${g.ages}) — ${g.url}\n  Why: ${g.reason}\n  Lesson: ${g.lesson}`;
}

function handleMessage(msg) {
  const id = msg && msg.id !== undefined ? msg.id : null;
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return rpcErr(id, -32600, 'Invalid Request: expected a JSON-RPC 2.0 message with a method.');
  }
  if (msg.method !== 'SendMessage' && msg.method !== 'message/send') {
    return rpcErr(id, -32601, `Method not found: ${msg.method}. Supported: SendMessage (legacy message/send also accepted).`);
  }
  const parts = (msg.params && msg.params.message && msg.params.message.parts) || [];
  const text = parts.map((p) => (p && (p.text || (p.kind === 'text' ? p.text : ''))) || '').join(' ').trim();
  const taskId = uuid();
  const contextId = (msg.params && msg.params.message && msg.params.message.contextId) || uuid();
  const now = new Date().toISOString();

  if (!text) {
    return { jsonrpc: '2.0', id, result: { task: {
      id: taskId, contextId,
      status: { state: 'TASK_STATE_INPUT_REQUIRED', timestamp: now,
        message: { role: 'agent', parts: [{ text: 'Which kind of game should I find? Send a message like "Find a maths game for a 7-year-old" or "A game that teaches saving money".' }] } },
    } } };
  }

  const { age, wantsUrdu, matches } = findGames(text);
  if (!matches.length) {
    return { jsonrpc: '2.0', id, result: { task: {
      id: taskId, contextId,
      status: { state: 'TASK_STATE_INPUT_REQUIRED', timestamp: now,
        message: { role: 'agent', parts: [{ text: 'I could not match that to a game in the Wisely Arcade catalogue. Try a topic like maths, money, reading, memory, logic or racing, with an age if you like — for example "Find a reading game for a 6-year-old". Full catalogue: https://wiselyarcade.com' }] } },
    } } };
  }

  const intro = age !== null
    ? `Games for age ${age} from Wisely Arcade (free, no download, no sign-up):`
    : 'Games from Wisely Arcade (free, no download, no sign-up):';
  let body = intro + '\n' + matches.map(gameLine).join('\n');
  if (wantsUrdu) body += '\nUrdu editions live on the website: https://wiselyarcade.com/ur';
  body += '\nEvery game teaches a life lesson and climbs 100 levels. Age bands are guidance — parents should choose what fits.';
  const data = {
    query: text,
    age,
    count: matches.length,
    games: matches.map((g) => ({
      slug: g.slug, title: g.title, url: g.url, ages: g.ages,
      skills: g.skills, lesson: g.lesson, reason: g.reason,
    })),
    catalogue: SITE + '/catalogue.json',
  };
  return { jsonrpc: '2.0', id, result: { task: {
    id: taskId, contextId,
    status: { state: 'TASK_STATE_COMPLETED', timestamp: now },
    artifacts: [{
      artifactId: uuid(),
      name: 'game-recommendations',
      description: 'Matching Wisely Arcade games with links and lessons',
      parts: [{ text: body }, { data }],
    }],
  } } };
}

const PAGE_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>A2A Agent — Wisely Arcade</title>
<meta name="description" content="The Wisely Arcade A2A agent: ask for a game by topic or age and get matching free games with lessons. Documentation at https://wiselyarcade.com/agents">
</head><body>
<main>
<h1>Wisely Arcade A2A Agent</h1>
<p>Send a JSON-RPC <em>SendMessage</em> request to this endpoint, for example
"Find a maths game for a 7-year-old", and the agent replies with matching
games from the 39-game catalogue, with links and lessons.</p>
<p>Agent card: <a href="https://wiselyarcade.com/.well-known/agent-card.json">/.well-known/agent-card.json</a> ·
Documentation: <a href="https://wiselyarcade.com/agents">/agents</a> ·
MCP server: <a href="https://wiselyarcade.com/mcp">/mcp</a></p>
<p>The agent is read-only and free. No authentication is required for
read-only game discovery. Requests are size-limited (16KB) with a
best-effort per-IP rate limit (60/minute per server instance) plus
Cloudflare's own protection; please use it fairly.</p>
</main>
</body></html>`;

export async function onRequest({ request }) {
  try {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method === 'GET' || request.method === 'HEAD') {
      return new Response(PAGE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300', ...CORS } });
    }
    if (request.method !== 'POST') {
      return jsonResponse(rpcErr(null, -32600, 'Method Not Allowed: use POST with a JSON-RPC SendMessage request.'), 405);
    }
    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > 16384) return jsonResponse(rpcErr(null, -32600, 'Request too large: body limit is 16KB'), 413);
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const nowMs = Date.now();
    const hits = (RATE.get(ip) || []).filter((t) => nowMs - t < 60000);
    if (hits.length >= 60) return jsonResponse(rpcErr(null, -32000, 'Rate limit: please slow down and try again in a minute'), 429);
    hits.push(nowMs); RATE.set(ip, hits);
    let body;
    try {
      const raw = await request.text();
      if (raw.length > 16384) return jsonResponse(rpcErr(null, -32600, 'Request too large: body limit is 16KB'), 413);
      body = JSON.parse(raw);
    } catch (e) {
      return jsonResponse(rpcErr(null, -32700, 'Parse error: body must be JSON'));
    }
    return jsonResponse(handleMessage(body));
  } catch (e) {
    return jsonResponse(rpcErr(null, -32603, 'Internal error'));
  }
}
