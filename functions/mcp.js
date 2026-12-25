// Wisely Arcade MCP server — stateless Streamable HTTP, zero dependencies.
// Read-only tools over the Wisely Arcade game catalogue: any MCP-compatible
// assistant (Claude, Cursor, ChatGPT…) can list, search and recommend the
// site's 42 catalogue games (plus Urdu editions on the website). Data mirrors https://wiselyarcade.com/catalogue.json
// Deploys as a Cloudflare Pages Function: functions/mcp.js -> https://wiselyarcade.com/mcp

const SERVER = { name: 'wiselyarcade', version: '1.1.0', title: 'Wisely Arcade Games' };
const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const SITE = 'https://wiselyarcade.com';

const GAMES = [{"slug": "2048-merge", "title": "2048 Merge", "url": "https://wiselyarcade.com/games/2048-merge", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["maths", "logic", "strategy"], "lesson": "Small smart steps add up to big wins.", "desc": "Play 2048 Merge free online — the famous 2048 puzzle game with a 100-level campaign. Slide the tiles, merge matching numbers, and chase the 2048 tile. No download, no sign-up."}, {"slug": "memory-match", "title": "Animal Memory Match", "url": "https://wiselyarcade.com/games/memory-match", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["memory"], "lesson": "Patience and paying attention always pay off.", "desc": "Play Animal Memory Match free online — flip cards and find all 8 animal pairs. A fun memory game for kids ages 5–9 that teaches patience and paying attention. No download."}, {"slug": "apex-gp", "title": "Apex GP", "url": "https://wiselyarcade.com/games/apex-gp", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Smooth is fast — control beats raw speed.", "desc": "Play Apex GP free online — a real 3D motorcycle Grand Prix racer. Race the classic circuit and 99 daylight sprint levels with jump ramps and river gaps, earn points, upgrade your bike's engine, tires and nitro, and climb 100 career levels. No download, no sign-up, family-friendly."}, {"slug": "arrowway-escape", "title": "Arrowway Escape", "url": "https://wiselyarcade.com/games/arrowway-escape", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["logic"], "lesson": "Order matters — free the blocked pieces in the right sequence.", "desc": "Play Arrowway Escape free online — an arrow escape puzzle: tap an arrow to slide it off the board, but only when its path to the edge is clear. Blocked taps cost a heart. 100 levels, no download, no sign-up."}, {"slug": "block-bloom", "title": "Block Bloom", "url": "https://wiselyarcade.com/games/block-bloom", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["logic"], "lesson": "Plan ahead — leave room for the future.", "desc": "Play Block Bloom free online — a Block Blast-style block puzzle — drag, place, clear. 100 levels, no download, no sign-up. Glossy 3D blocks, rising targets and a best-score endless mode, family-friendly."}, {"slug": "bubble-pop", "title": "Bubble Pop", "url": "https://wiselyarcade.com/games/bubble-pop", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["memory"], "lesson": "Aim with intention, not in a hurry.", "desc": "Play Bubble Pop free online — the classic bubble shooter with glossy 3D bubbles! Aim the cannon, match 3 or more bubbles to pop them, and drop whole clusters for bonus points. A new row slides in every 6 shots. No download, no sign-up, family-friendly."}, {"slug": "calm-fist-arena", "title": "Calm Fist Arena", "url": "https://wiselyarcade.com/games/calm-fist-arena", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing", "strategy"], "lesson": "Real strength is self-control — stay calm and strike with focus.", "desc": "Play Calm Fist Arena free online — a martial-arts fighting game with real painted fighters and big-screen arenas. Block to build Calm, then strike with focus. Beat 100 rivals across 50 lively places — street markets, ship decks, train tops, waterfalls and mountain temples — and learn that real strength is self-control. No download."}, {"slug": "chess", "title": "Chess", "url": "https://wiselyarcade.com/games/chess", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["strategy"], "lesson": "Every move has a consequence — think before you act.", "desc": "Play Chess free online against the computer — full rules, three difficulty levels, no download, no sign-up. Every move has a consequence: think before you act. Family-friendly."}, {"slug": "crown-logic", "title": "Crown Logic", "url": "https://wiselyarcade.com/games/crown-logic", "ages": "Ages 18+", "bands": ["adults"], "skills": ["logic"], "lesson": "Every constraint is a clue — limits don't block you, they quietly tell you where the answer must be.", "desc": "Play Crown Logic free online — a Queens-style crown placement logic puzzle. Place exactly one crown in every row, column and colour region, and never let two crowns touch, not even diagonally. 100 levels, each with exactly one solution, no download, no sign-up."}, {"slug": "daily-sudoku", "title": "Daily Sudoku", "url": "https://wiselyarcade.com/games/daily-sudoku", "ages": "Ages 18+", "bands": ["adults"], "skills": ["maths", "logic"], "lesson": "Big problems break into small steps.", "desc": "Play today's free Sudoku puzzle online — a fresh challenge every day. Fill the 9×9 grid using logic, with pencil notes, mistake tracking and timer. No download."}, {"slug": "daily-word-guess", "title": "Daily Word Guess", "url": "https://wiselyarcade.com/games/daily-word-guess", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["words"], "lesson": "Never give up — every wrong guess teaches you something.", "desc": "Play Daily Word Guess free online — one new word to crack every day, plus a 100-level word climb from 4-letter starters to 7-letter giants. Green, gold, grey — every wrong guess teaches you something. No download, no sign-up."}, {"slug": "forest-dash", "title": "Forest Dash", "url": "https://wiselyarcade.com/games/forest-dash", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["racing"], "lesson": "Keep going, even when you stumble.", "desc": "Play Forest Dash free online — an endless runner where fans of Subway Surfers and Temple Run will feel at home. Dodge, jump, and slide through a living forest, grab glowing fireflies, climb 100 levels from Sunny Grove to the storm peaks, and learn: keep going, every obstacle passes. No download, no sign-up, family-friendly."}, {"slug": "gk-quest", "title": "GK Quest", "url": "https://wiselyarcade.com/games/gk-quest", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["knowledge"], "lesson": "Smart is not magic — it's noticing patterns.", "desc": "Play GK Quest free online — a general knowledge quiz with 100 levels of questions on animals, space, science, geography, history, sports and food. Every answer teaches a true fact. No download, no sign-up."}, {"slug": "gem-grove-quest", "title": "Gem Grove Quest", "url": "https://wiselyarcade.com/games/gem-grove-quest", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["logic"], "lesson": "Small moves add up — one good match sets off a chain.", "desc": "Play Gem Grove Quest free online — a Candy Crush-style match-3 puzzle adventure — swap glossy gems, chain cascades and grow line and star gems. 100 levels, no download, no sign-up. Family-friendly."}, {"slug": "iq-quest", "title": "IQ Quest", "url": "https://wiselyarcade.com/games/iq-quest", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["logic", "knowledge"], "lesson": "Smart is not magic — it's noticing patterns.", "desc": "Play IQ Quest free online — 120 levels of patterns, number sequences, odd-one-out, analogies, riddles and puzzle grids. The higher you climb, the tougher it gets. No download, no sign-up."}, {"slug": "jigsaw-puzzle", "title": "Jigsaw Puzzle", "url": "https://wiselyarcade.com/games/jigsaw-puzzle", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["logic"], "lesson": "Patience — the picture comes together piece by piece.", "desc": "Play Jigsaw Puzzle free online — drag the pieces and rebuild 100 pictures — a different picture on every level, never repeated: game posters, storybook scenes and real photos of space, animals and famous places. 100 levels for kids ages 5–9 that teach patience, piece by piece. No download."}, {"slug": "letter-garden", "title": "Letter Garden", "url": "https://wiselyarcade.com/games/letter-garden", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Small steps every day make big things grow.", "desc": "Play Letter Garden free online — tap the letters in order to complete each word and watch your plant grow from seed to full bloom. 100 levels, a garden that grows with you. No download, no sign-up."}, {"slug": "ludo", "title": "Ludo", "url": "https://wiselyarcade.com/games/ludo", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["strategy"], "lesson": "You can't control the dice — only how you play the roll.", "desc": "Play Ludo free online — vs the computer or pass-and-play with up to 4 players, full classic rules, no download, no sign-up. You can't control the dice, only how you play the roll. Family-friendly."}, {"slug": "math-quest", "title": "Math Quest", "url": "https://wiselyarcade.com/games/math-quest", "ages": "Ages 5–17", "bands": ["kids", "teens"], "skills": ["maths"], "lesson": "Big problems break into small steps.", "desc": "Play Math Quest free online — addition, subtraction, multiplication and division games with 5 levels from Toddler to Expert. Easy steps that grow harder as you climb. No download, no sign-up."}, {"slug": "mind-meter", "title": "Mind Meter", "url": "https://wiselyarcade.com/games/mind-meter", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["memory", "maths"], "lesson": "A sharp mind is built, not born.", "desc": "Play Mind Meter free online — a 3D brain challenge with 12 timed brain-teasers: number logic, patterns, verbal reasoning and math puzzles. Get your brain score, beat your best, and learn: a sharp mind is built, not born. No download, no sign-up, family-friendly."}, {"slug": "minesweeper", "title": "Minesweeper", "url": "https://wiselyarcade.com/games/minesweeper", "ages": "Ages 18+", "bands": ["adults"], "skills": ["logic"], "lesson": "Think before you act — every click counts.", "desc": "Play Minesweeper online free — the classic logic puzzle rebuilt with glossy HD 3D tiles. Reveal tiles, flag the mines, climb 120 levels and beat your best time. No download, no sign-up, family-friendly."}, {"slug": "missing-letters", "title": "Missing Letters", "url": "https://wiselyarcade.com/games/missing-letters", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Reading grows one letter at a time.", "desc": "Play Missing Letters free online — look at the picture, find the missing letter, and finish the word. A friendly reading game for kids ages 5–9. No download, no sign-up."}, {"slug": "neon-snake", "title": "Neon Snake", "url": "https://wiselyarcade.com/games/neon-snake", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Greed traps you — know when enough is enough.", "desc": "Play Neon Snake free online — the classic snake game with a glowing neon twist. Eat, grow, and don't get greedy. Keyboard + swipe controls, works on mobile."}, {"slug": "nitro-gp", "title": "Nitro GP", "url": "https://wiselyarcade.com/games/nitro-gp", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Smooth is fast — control beats raw speed.", "desc": "Play Nitro GP free online — Need-for-Speed-style 3D street racing. Race 3 laps against 5 rivals on neon night circuits, then take on daylight sprint levels with jump ramps and river gaps — 100 career levels in all. Dodge traffic, drift corners, earn points and upgrade your car. No download, no sign-up, family-friendly."}, {"slug": "paint-the-rocket", "title": "Paint the Rocket", "url": "https://wiselyarcade.com/games/paint-the-rocket", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["knowledge"], "lesson": "There are no wrong colours — your ideas can fly.", "desc": "Play Paint the Rocket free online — a tap-to-colour adventure for kids ages 5–9 with five big pictures to paint: a rocket, a castle, under the sea, a friendly robot and a garden. No download, no sign-up."}, {"slug": "peak-dash", "title": "Peak Dash", "url": "https://wiselyarcade.com/games/peak-dash", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Falling is information — every failed jump teaches the timing.", "desc": "Play Peak Dash free online — a precision platform game. Run and jump across mountain peaks, dodge spikes, ride moving platforms, bounce on springs, collect coins and plant the summit flag. 100 levels in 10 worlds, no download, no sign-up."}, {"slug": "sky-gp", "title": "Sky GP", "url": "https://wiselyarcade.com/games/sky-gp", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Aim high, but fly calm — panic crashes, patience lands.", "desc": "Play Sky GP free online — a 3D flying car racing game in a bright daytime sky. Race 5 rival flying cars through golden checkpoint rings, dodge bird flocks, cruise past airliners, beat 100 career levels or chase the clock in Time Trial. No download, no sign-up, family-friendly."}, {"slug": "spot-the-difference", "title": "Spot the Difference", "url": "https://wiselyarcade.com/games/spot-the-difference", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["memory"], "lesson": "Slow down and really look.", "desc": "Play Spot the Difference free online — a sharp-eyes puzzle game for kids ages 5–9. Two pictures, five scenes, 100 levels of hidden differences to find. No download, no sign-up."}, {"slug": "tower-stack", "title": "Tower Stack", "url": "https://wiselyarcade.com/games/tower-stack", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Big things are built one careful step at a time.", "desc": "Play Tower Stack online — a free tower stack game. Drop each sliding block at just the right moment and build the tallest tower you can. Levels get faster, wind kicks in, and patience wins. No download."}, {"slug": "trail-stunts", "title": "Trail Stunts", "url": "https://wiselyarcade.com/games/trail-stunts", "ages": "Ages 10–17", "bands": ["teens"], "skills": ["racing"], "lesson": "Balance beats speed.", "desc": "Play Trail Stunts free online — a Moto X3M-style physics bike stunt game with 100% original trails. Throttle, tilt, backflip and stick the landing across 3 wild trails. Fans of Moto X3M will feel right at home. No download."}, {"slug": "word-pet", "title": "Word Pet", "url": "https://wiselyarcade.com/games/word-pet", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Love and care help everything grow.", "desc": "Play Word Pet free online — tap the letters in order to finish each word, feed Biscuit the puppy, and watch him grow from a tiny egg to a crowned champion across 100 levels. A friendly word game for kids ages 5–9. No download, no sign-up."}, {"slug": "word-town", "title": "Word Town", "url": "https://wiselyarcade.com/games/word-town", "ages": "Ages 5–9", "bands": ["kids"], "skills": ["words"], "lesson": "Great towns are built one brick — and one word — at a time.", "desc": "Play Word Town free online — tap letter tiles in order to complete each word and watch your 3D town grow, one building at a time, across 120 levels. A friendly spelling game for kids ages 5–9. No download, no sign-up."}, {"slug": "spot-the-scam", "title": "Spot the Scam", "url": "https://wiselyarcade.com/games/spot-the-scam", "ages": "Ages 10+", "bands": ["teens", "adults"], "skills": ["knowledge", "logic"], "lesson": "If it rushes you, flatters you, or asks for secrets — stop and check.", "desc": "Play Spot the Scam free online — read real-looking texts, emails and chats and decide: safe or scam? Learn the red flags scammers use, one message at a time. 100 levels. No download, no sign-up."}, {"slug": "needs-vs-wants", "title": "Needs vs Wants", "url": "https://wiselyarcade.com/games/needs-vs-wants", "ages": "Ages 5+", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "Needs first, then saving, then wants.", "desc": "Play Needs vs Wants free online — the money game where kids sort needs from wants, fill the savings jar, and learn smart spending. 100 levels. No download, no sign-up."}, {"slug": "forest-village", "title": "Forest Village", "url": "https://wiselyarcade.com/games/forest-village", "ages": "Ages 7+", "bands": ["kids", "teens"], "skills": ["maths", "strategy"], "lesson": "Plan backwards — tonight decides today.", "desc": "Play Forest Village free online — a real 3D village survival game. Assign villagers to gather, chop and build, plan backwards from tonight’s meal and fire, and learn real survival skills like making fire by rubbing sticks. 100 days, tough from Day 1. No download, no sign-up."}, {"slug": "chemistry-lab", "title": "Chemistry Lab", "url": "https://wiselyarcade.com/games/chemistry-lab", "ages": "Ages 7–12", "bands": ["kids", "teens"], "skills": ["knowledge"], "lesson": "Everything is built from small pieces.", "desc": "Play Chemistry Lab free online — a kids' chemistry game where you mix atoms in a flask to build water, salt, oxygen and more. Learn 20 elements and 20 real compounds across 100 levels. No download, no sign-up."}, {"slug": "reaction-lab", "title": "Reaction Lab", "url": "https://wiselyarcade.com/games/reaction-lab", "ages": "Ages 10–17", "bands": ["kids", "teens"], "skills": ["knowledge", "logic"], "lesson": "Nothing is lost — everything is accounted for.", "desc": "Play Reaction Lab free online — the tough chemistry game where you balance real chemical equations yourself. Atoms are never created or destroyed: fix the numbers until both sides match. 20 real reactions, 100 levels. No download, no sign-up."}, {"slug": "creator-quest", "title": "Creator Quest", "url": "https://wiselyarcade.com/games/creator-quest", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["knowledge"], "lesson": "Consistency and trust grow an audience — shortcuts and copying kill it.", "desc": "Play Creator Quest free online — run your own video channel! Choose topics, honest titles and kind comments, grow subscribers and trust across 100 levels to the Golden Play Button. No download, no sign-up."}, {"slug": "shopkeeper-quest", "title": "Shopkeeper Quest", "url": "https://wiselyarcade.com/games/shopkeeper-quest", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "Profit comes from happy customers, not from cheating them.", "desc": "Play Shopkeeper Quest free online — run your own online shop! Buy stock, set fair prices, pack parcels and keep customers happy across 100 levels to the Biggest Shop in Town. No download, no sign-up."}, {"slug": "business-fever", "title": "Business Fever", "url": "https://wiselyarcade.com/games/business-fever", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "Start small, reinvest profit, and let systems — not just your hands — grow the business.", "desc": "Play Business Fever free online — a 3D tycoon game! Cut grass, buy farms, open burger bars, shops and factories, enter every business, hire workers and managers, and grow to a rocket empire. No download, no sign-up."}, {"slug": "train-fever", "title": "Train Fever", "url": "https://wiselyarcade.com/games/train-fever", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "A network grows value — every new connection makes all routes stronger.", "desc": "Play Train Fever free online — a 3D railway tycoon game! Start with one steam train, connect 8 towns, buy diesel, electric, bullet and maglev trains, enter stations, hire robot managers. Free download for offline play, no sign-up."}, {"slug": "airport-fever", "title": "Airport Fever", "url": "https://wiselyarcade.com/games/airport-fever", "ages": "Ages 7–17", "bands": ["kids", "teens"], "skills": ["maths", "knowledge"], "lesson": "Safety and service earn trust — trust fills planes.", "desc": "Play Airport Fever free online — a 3D airport tycoon game! Start with a small airstrip, enter 13 buildings, fly prop, jet, jumbo, supersonic and electric planes to 7 cities, hire robot managers. Free download for offline play, no sign-up."}];
const SKILLS = {"memory": {"name": "Memory & Attention", "url": "https://wiselyarcade.com/skill-memory", "count": 4}, "logic": {"name": "Logic & Puzzles", "url": "https://wiselyarcade.com/skill-logic", "count": 9}, "maths": {"name": "Maths & Numbers", "url": "https://wiselyarcade.com/skill-maths", "count": 5}, "words": {"name": "Words & Reading", "url": "https://wiselyarcade.com/skill-words", "count": 5}, "racing": {"name": "Racing & Action", "url": "https://wiselyarcade.com/skill-racing", "count": 9}, "strategy": {"name": "Strategy & Board Games", "url": "https://wiselyarcade.com/skill-strategy", "count": 4}, "knowledge": {"name": "Knowledge & Creativity", "url": "https://wiselyarcade.com/skill-knowledge", "count": 9}};

const TOOLS = [
  {
    name: 'list_games',
    title: 'List games',
    description: 'List Wisely Arcade games, optionally filtered by age band (kids = ages 5-9, teens = 10-17, adults = 18+) and/or skill slug (memory, logic, maths, words, racing, strategy, knowledge). Example: {"age_band":"kids","skill":"words"} lists word games for ages 5-9.',
    inputSchema: {
      type: 'object',
      properties: {
        age_band: { type: 'string', enum: ['kids', 'teens', 'adults'], description: 'Optional age band filter.' },
        skill: { type: 'string', enum: ['memory', 'logic', 'maths', 'words', 'racing', 'strategy', 'knowledge'], description: 'Optional skill filter.' },
      },
      examples: [{}, { age_band: 'kids', skill: 'words' }],
    },
    outputSchema: { type: 'object', properties: { count: {type:'integer'}, games: {type:'array', items: { type: 'object', properties: { slug: {type:'string'}, title: {type:'string'}, url: {type:'string'}, ages: {type:'string'}, skills: {type:'array', items:{type:'string'}}, lesson: {type:'string'} }, required: ['slug','title','url'] }} }, required: ['count','games'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'get_game',
    title: 'Get one game',
    description: 'Get full details for one Wisely Arcade game by its slug. Example: {"slug":"chemistry-lab"}.',
    inputSchema: {
      type: 'object',
      properties: { slug: { type: 'string', description: 'The game slug, as used in its URL.' } },
      required: ['slug'],
      examples: [{ slug: 'chemistry-lab' }],
    },
    outputSchema: { type: 'object', properties: { found: {type:'boolean'}, game: { type: 'object', properties: { slug: {type:'string'}, title: {type:'string'}, url: {type:'string'}, ages: {type:'string'}, skills: {type:'array', items:{type:'string'}}, lesson: {type:'string'} }, required: ['slug','title','url'] } }, required: ['found'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'search_games',
    title: 'Search games',
    description: 'Search Wisely Arcade games by keyword — matches titles, descriptions, lessons and skills. Example: {"query":"chemistry"}.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Keyword or phrase to search for.' } },
      required: ['query'],
      examples: [{ query: 'chemistry' }, { query: 'racing' }],
    },
    outputSchema: { type: 'object', properties: { count: {type:'integer'}, games: {type:'array', items: { type: 'object', properties: { slug: {type:'string'}, title: {type:'string'}, url: {type:'string'}, ages: {type:'string'}, skills: {type:'array', items:{type:'string'}}, lesson: {type:'string'} }, required: ['slug','title','url'] }} }, required: ['count','games'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'recommend_games',
    title: 'Recommend games',
    description: 'Recommend up to 5 Wisely Arcade games for a player of a given age, optionally focused on one skill. Example: {"age":7,"skill":"maths"}.',
    inputSchema: {
      type: 'object',
      properties: {
        age: { type: 'number', description: "The player's age in years." },
        skill: { type: 'string', enum: ['memory', 'logic', 'maths', 'words', 'racing', 'strategy', 'knowledge'], description: 'Optional skill to focus on.' },
      },
      required: ['age'],
      examples: [{ age: 7 }, { age: 12, skill: 'logic' }],
    },
    outputSchema: { type: 'object', properties: { count: {type:'integer'}, games: {type:'array', items: { type: 'object', properties: { slug: {type:'string'}, title: {type:'string'}, url: {type:'string'}, ages: {type:'string'}, skills: {type:'array', items:{type:'string'}}, lesson: {type:'string'} }, required: ['slug','title','url'] }} }, required: ['count','games'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'list_skills',
    title: 'List skills',
    description: 'List the seven skill areas Wisely Arcade games practise, with game counts and hub links. Example: {}.',
    inputSchema: { type: 'object', properties: {}, examples: [{}] },
    outputSchema: { type: 'object', properties: { skills: { type:'array', items: { type:'object', properties: { slug:{type:'string'}, name:{type:'string'}, url:{type:'string'}, count:{type:'integer'} }, required:['slug','name','url','count'] } } }, required: ['skills'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'about_wisely_arcade',
    title: 'About Wisely Arcade',
    description: 'Plain facts about Wisely Arcade: what it is, safety for children, how the 100-level climb works, and where the catalogue and parent guide live. Example: {}.',
    inputSchema: { type: 'object', properties: {}, examples: [{}] },
    outputSchema: { type: 'object', properties: { name:{type:'string'}, url:{type:'string'}, catalogueGames:{type:'integer'}, note:{type:'string'} }, required: ['name','url','catalogueGames'] },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

const RESOURCES = [
  { uri: 'wiselyarcade://catalogue', name: 'Game catalogue', title: 'Wisely Arcade game catalogue', description: 'All 42 catalogue games as JSON (slug, title, URL, ages, skills, lesson). Urdu editions live on the website and are not in this catalogue.', mimeType: 'application/json' },
  { uri: 'wiselyarcade://skills', name: 'Skill areas', title: 'Wisely Arcade skill areas', description: 'The seven skill areas with game counts and hub links, as JSON.', mimeType: 'application/json' },
  { uri: 'wiselyarcade://parent-guide', name: 'Parent guide summary', title: 'Parent guide summary', description: 'Plain-words summary for parents: safety, age guidance and how the 100-level climb works.', mimeType: 'text/plain' },
];

const PROMPTS = [
  { name: 'recommend_for_child', title: 'Recommend games for a child', description: 'Ask for gentle, age-right Wisely Arcade game picks for a child.',
    arguments: [ { name: 'age', description: "The child's age in years.", required: true }, { name: 'skill', description: 'Optional skill focus: memory, logic, maths, words, racing, strategy or knowledge.', required: false } ] },
  { name: 'parent_overview', title: 'Parent overview', description: 'Explain Wisely Arcade to a parent in plain words: safety, cost, age guidance.',
    arguments: [] },
];


function gameLine(g) {
  return '- ' + g.title + ' (' + g.ages + ') — ' + g.lesson + ' Play: ' + g.url;
}

function pubGame(g) {
  return { slug: g.slug, title: g.title, url: g.url, ages: g.ages, skills: g.skills, lesson: g.lesson };
}
function listResult(out, text) {
  return { text, data: { count: out.length, games: out.map(pubGame) } };
}

function callTool(name, args) {
  args = args || {};
  switch (name) {
    case 'list_games': {
      let out = GAMES.slice();
      if (args.age_band) out = out.filter(g => g.bands.includes(args.age_band));
      if (args.skill) out = out.filter(g => g.skills.includes(args.skill));
      if (!out.length) return listResult(out, 'No games match that filter. Try a different age band or skill.');
      return listResult(out, out.length + ' game(s):\n' + out.map(gameLine).join('\n'));
    }
    case 'get_game': {
      const g = GAMES.find(x => x.slug === String(args.slug || '').trim().toLowerCase());
      if (!g) return { text: 'No game with slug "' + args.slug + '". Use list_games to see all slugs in the play URLs.', data: { found: false } };
      const text = [g.title, 'Play: ' + g.url, 'Ages: ' + g.ages.replace(/^Ages /, ''), 'Skills: ' + g.skills.join(', '),
        'What it teaches: ' + g.lesson, 'About: ' + g.desc,
        'Structure: a 100-level climb that gets harder as you go. Progress is saved on the player\'s device only — no account.'].join('\n');
      return { text, data: { found: true, game: pubGame(g) } };
    }
    case 'search_games': {
      const q = String(args.query || '').trim().toLowerCase();
      if (!q) throw new Error('query is required');
      const out = GAMES.filter(g => (g.title + ' ' + g.desc + ' ' + g.lesson + ' ' + g.skills.join(' ')).toLowerCase().includes(q));
      if (!out.length) return listResult(out, 'No games match "' + args.query + '".');
      return listResult(out, out.length + ' game(s) match "' + args.query + '":\n' + out.map(gameLine).join('\n'));
    }
    case 'recommend_games': {
      const age = Number(args.age);
      if (!age || age < 1) throw new Error('age (in years) is required');
      const band = age <= 9 ? 'kids' : age <= 17 ? 'teens' : 'adults';
      let out = GAMES.filter(g => g.bands.includes(band));
      if (args.skill) out = out.filter(g => g.skills.includes(args.skill));
      out = out.slice(0, 5);
      if (!out.length) return listResult(out, 'No games match that age and skill yet.');
      return listResult(out, 'For a ' + age + '-year-old (' + band + ' band' + (args.skill ? ', ' + args.skill : '') + '), start with:\n' +
        out.map(gameLine).join('\n') +
        '\nEvery game is free, needs no account, and climbs 100 levels.');
    }
    case 'list_skills': {
      const skills = Object.entries(SKILLS).map(([slug, v]) => ({ slug, name: v.name, url: v.url, count: v.count }));
      const text = 'Wisely Arcade games practise seven skills:\n' + skills.map(v =>
        '- ' + v.name + ' — ' + v.count + ' game(s): ' + v.url).join('\n') +
        '\nBrowse all skills: ' + SITE + '/skills';
      return { text, data: { skills } };
    }
    case 'about_wisely_arcade': {
      const note = GAMES.length + ' games in the English catalogue; Urdu editions of some games live on the website (https://wiselyarcade.com/ur) and are not counted here.';
      const text = ['Wisely Arcade (' + SITE + ') is a free family games website. ' + note,
        'Every game is a 100-level climb (IQ Quest, Minesweeper and Word Town now climb to 120): gentle at the start, genuinely hard at the top.',
        'Safety: no accounts, no sign-up, no chat, nothing to buy inside the games. Progress is saved on the player\'s device only.',
        'Age labels are editorial guidance based on reading level, controls and difficulty — not a formal rating.',
        'Browse by age: ' + SITE + '/kids (5-9), ' + SITE + '/teens (10-17), ' + SITE + '/adults (18+).',
        'Browse by skill: ' + SITE + '/skills',
        'Parent Guide: ' + SITE + '/parents',
        'Full machine-readable catalogue: ' + SITE + '/catalogue.json'].join('\n');
      return { text, data: { name: 'Wisely Arcade', url: SITE, catalogueGames: GAMES.length, note } };
    }
  }
  throw new Error('Unknown tool: ' + name);
}

function readResource(uri) {
  switch (uri) {
    case 'wiselyarcade://catalogue':
      return { uri, mimeType: 'application/json', text: JSON.stringify({ count: GAMES.length, note: 'English catalogue. Urdu editions live at https://wiselyarcade.com/ur and are not counted here.', games: GAMES.map(pubGame) }, null, 2) };
    case 'wiselyarcade://skills':
      return { uri, mimeType: 'application/json', text: JSON.stringify({ skills: Object.entries(SKILLS).map(([slug, v]) => ({ slug, name: v.name, url: v.url, count: v.count })) }, null, 2) };
    case 'wiselyarcade://parent-guide':
      return { uri, mimeType: 'text/plain', text: 'Wisely Arcade parent summary\n- Free games, no accounts, no chat, nothing to buy inside the games.\n- Progress is saved on the player\'s device only.\n- Every game climbs 100 levels, gentle first, hard by level 100.\n- Age labels are editorial guidance (reading level, controls, difficulty), not a formal rating.\n- Full Parent Guide: https://wiselyarcade.com/parents' };
  }
  throw new Error('Unknown resource: ' + uri);
}

function getPrompt(name, args) {
  args = args || {};
  if (name === 'recommend_for_child') {
    const age = args.age || '7';
    const skill = args.skill ? ' Focus on the skill: ' + args.skill + '.' : '';
    return { description: 'Recommend games for a child', messages: [{ role: 'user', content: { type: 'text',
      text: 'Use the Wisely Arcade recommend_games tool to pick gentle games for a ' + age + '-year-old.' + skill +
        ' Give the parent 3 picks with play links and one plain sentence each on what the game teaches. Mention that games are free and need no account.' } }] };
  }
  if (name === 'parent_overview') {
    return { description: 'Parent overview', messages: [{ role: 'user', content: { type: 'text',
      text: 'Use the Wisely Arcade about_wisely_arcade tool, then explain the site to a parent in plain words: what it costs, safety (accounts, chat, purchases), where progress is saved, and that age labels are guidance, not a formal rating.' } }] };
  }
  throw new Error('Unknown prompt: ' + name);
}

/* ---------------- MCP Streamable HTTP transport (stateless) ---------------- */

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const rpcErr = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return rpcErr(null, -32600, 'Invalid Request');
  const { id, method, params } = msg;
  if (typeof method === 'string' && method.startsWith('notifications/')) return undefined;
  switch (method) {
    case 'initialize': {
      const asked = params && params.protocolVersion;
      return ok(id, {
        protocolVersion: PROTOCOLS.includes(asked) ? asked : '2025-06-18',
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false, subscribe: false }, prompts: { listChanged: false } },
        serverInfo: SERVER,
      });
    }
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: TOOLS });
    case 'tools/call': {
      try {
        const r = await callTool(params && params.name, params && params.arguments);
        return ok(id, { content: [{ type: 'text', text: r.text }], structuredContent: r.data });
      } catch (e) {
        return ok(id, { content: [{ type: 'text', text: 'Error: ' + (e && e.message ? e.message : String(e)) }], isError: true });
      }
    }
    case 'resources/list':
      return ok(id, { resources: RESOURCES });
    case 'resources/read': {
      try { return ok(id, { contents: [readResource(params && params.uri)] }); }
      catch (e) { return rpcErr(id, -32002, e.message); }
    }
    case 'prompts/list':
      return ok(id, { prompts: PROMPTS });
    case 'prompts/get': {
      try { return ok(id, getPrompt(params && params.name, params && params.arguments)); }
      catch (e) { return rpcErr(id, -32602, e.message); }
    }
    default:
      return rpcErr(id, -32601, 'Method not found: ' + method);
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

// Human-readable info page served on GET /mcp (browsers). MCP traffic is POST-only.
const PAGE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MCP Server — Wisely Arcade</title>
<meta name="description" content="The Wisely Arcade MCP server: let your AI assistant list, search and recommend 42 catalogue games (plus Urdu editions on the website). Free, read-only, no API key. Plug in https://wiselyarcade.com/mcp">
<link rel="canonical" href="https://wiselyarcade.com/mcp">
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0e1a12;color:#e8f2e9;margin:0;padding:32px 18px;line-height:1.6}
main{max-width:720px;margin:0 auto}
h1{font-size:28px;margin:0 0 6px}
h2{font-size:19px;margin:28px 0 8px}
p,li{font-size:15.5px}
code{background:#1c2f21;padding:2px 7px;border-radius:6px;font-size:14px}
pre{background:#1c2f21;padding:14px;border-radius:10px;overflow-x:auto;font-size:13.5px}
a{color:#8fe3a8}
.dim{opacity:.75;font-size:14px}
</style>
</head>
<body>
<main>
<h1>Wisely Arcade — MCP Server</h1>
<p>This URL is a live <strong>MCP (Model Context Protocol)</strong> server. Connect it to Claude, Cursor, ChatGPT or any MCP-compatible assistant, and the assistant can list, search and recommend Wisely Arcade's 42 catalogue games (plus Urdu editions on the website) — by age and by skill.</p>
<h2>Connect</h2>
<p>Add this URL as a remote MCP server — no API key, no sign-up:</p>
<pre>https://wiselyarcade.com/mcp</pre>
<h2>Tools</h2>
<ul>
<li><code>list_games</code> — list games, filtered by age band and/or skill</li>
<li><code>get_game</code> — full details for one game</li>
<li><code>search_games</code> — keyword search across the catalogue</li>
<li><code>recommend_games</code> — up to 5 picks for a player's age (and skill)</li>
<li><code>list_skills</code> — the seven skill areas, with counts and hub links</li>
<li><code>about_wisely_arcade</code> — plain facts about the site and its safety model</li>
</ul>
<h2>Good to know</h2>
<p>The server is read-only and free. The same data is published as open JSON at <a href="https://wiselyarcade.com/catalogue.json">catalogue.json</a>. Parents can read how the site works at the <a href="https://wiselyarcade.com/parents">Parent Guide</a>.</p>
<p class="dim">Note for AI assistants: send a POST with a JSON-RPC <em>initialize</em> or <em>tools/list</em> message to connect.</p>
</main>
</body>
</html>`;

export async function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method === 'GET' || request.method === 'HEAD') {
    const accept = request.headers.get('Accept') || '';
    if (accept.includes('text/event-stream')) {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST, OPTIONS', ...CORS } });
    }
    return new Response(PAGE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300', ...CORS } });
  }
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: CORS });
  }
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > 65536) return jsonResponse(rpcErr(null, -32600, 'Request too large'), 413);
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse(rpcErr(null, -32700, 'Parse error'), 400);
  }
  const msgs = Array.isArray(body) ? body : [body];
  if (msgs.length > 20) return jsonResponse(rpcErr(null, -32600, 'Batch too large'), 413);
  const replies = [];
  for (const m of msgs) {
    const r = await handleMessage(m);
    if (r !== undefined) replies.push(r);
  }
  if (!replies.length) return new Response(null, { status: 202, headers: CORS });
  return jsonResponse(Array.isArray(body) ? replies : replies[0]);
}
