/* ADAPT 4.0 — Play data: chapters, playstyles, trials, money moves, mosaic levels.
 * All terminology here is original to ADAPT.
 */

/* Identity Chapters: a short story beat shown at each level-up. */
export const CHAPTERS = [
  { level: 1, title: 'Chapter 1 · The Blank Canvas', text: 'Every portrait starts with a rough sketch. You showed up, and that is the whole first step.' },
  { level: 2, title: 'Chapter 2 · The Gap Mapper', text: 'You stopped hiding your gaps and started mapping them. Honest gaps are where the fastest growth lives.' },
  { level: 3, title: 'Chapter 3 · The Pattern Spotter', text: 'You are noticing what triggers you and what helps you. You are no longer reacting, you are reading the game board.' },
  { level: 4, title: 'Chapter 4 · The Skill Borrower', text: 'You learn from everyone around you. Borrowing a good technique and making it yours is a superpower.' },
  { level: 5, title: 'Chapter 5 · The Steady Builder', text: 'Your routines now hold weight. Setbacks bend you but they no longer break the structure.' },
  { level: 6, title: 'Chapter 6 · The Flow Maker', text: 'You set up the right challenge at the right time, and focus follows more easily.' },
  { level: 7, title: 'Chapter 7 · The Redesigner', text: 'You rebuild what is not working without drama. Version after version, you keep getting sharper.' },
  { level: 8, title: 'Chapter 8 · The Guide', text: 'People notice the change. What you learned is now worth sharing with others.' },
  { level: 9, title: 'Chapter 9 · The Long Game Player', text: 'You think in seasons, not days. Consistency has become part of who you are.' },
  { level: 10, title: 'Chapter 10 · The Master Adapter', text: 'You adapt faster than the world changes. The next chapter is yours to write.' }
];

export function getChapter(level) {
  const found = CHAPTERS.find((c) => c.level === level);
  if (found) return found;
  if (level > 10) {
    return { level, title: `Chapter ${level} · Beyond the Map`, text: 'You are past the edge of the map. Choose your own next challenge and keep adapting.' };
  }
  return CHAPTERS[0];
}

/* Playstyle quiz */
export const PLAYSTYLES = {
  planner: {
    id: 'planner',
    name: 'The Planner',
    color: '#00D4FF',
    blurb: 'You do best with a clear map. You like to know the next three steps before you move.',
    tip: 'Break each Mosaic goal into one concrete first action. Schedule it, then protect that time.',
    mosaicStyle: 'Choose specific, scheduled goals such as "Study 25 minutes at 7 PM".'
  },
  sprinter: {
    id: 'sprinter',
    name: 'The Sprinter',
    color: '#FBBF24',
    blurb: 'You thrive on short bursts of energy and quick wins. Momentum is your fuel.',
    tip: 'Use short timers, then rest. Pick quick goals so pieces lock in often.',
    mosaicStyle: 'Choose small, fast goals you can finish in one sitting.'
  },
  builder: {
    id: 'builder',
    name: 'The Builder',
    color: '#34D399',
    blurb: 'You like steady daily progress that stacks up over time. Routine is your strength.',
    tip: 'Attach each goal to something you already do, such as after breakfast or after class.',
    mosaicStyle: 'Choose repeatable habits, then count each streak of 3 days as one piece.'
  },
  explorer: {
    id: 'explorer',
    name: 'The Explorer',
    color: '#A78BFA',
    blurb: 'You stay motivated by variety and curiosity. New experiments keep you engaged.',
    tip: 'Rotate your methods. Try one new approach per week and keep the ones that stick.',
    mosaicStyle: 'Mix categories across the pieces so every goal feels different.'
  }
};

export const PLAYSTYLE_QUIZ = [
  {
    q: 'A big goal lands on your plate. What do you do first?',
    options: [
      { t: 'Write a step-by-step plan', s: 'planner' },
      { t: 'Start right away with something small', s: 'sprinter' },
      { t: 'Set up a daily routine for it', s: 'builder' },
      { t: 'Look for a new way to approach it', s: 'explorer' }
    ]
  },
  {
    q: 'When your motivation drops, what helps most?',
    options: [
      { t: 'Re-checking the plan and the why', s: 'planner' },
      { t: 'A short, easy win', s: 'sprinter' },
      { t: 'Just following the routine', s: 'builder' },
      { t: 'Switching things up', s: 'explorer' }
    ]
  },
  {
    q: 'Your ideal work session looks like:',
    options: [
      { t: 'Organised, with a clear list', s: 'planner' },
      { t: 'Fast, intense, then done', s: 'sprinter' },
      { t: 'Same time, same place, every day', s: 'builder' },
      { t: 'Different each time, with variety', s: 'explorer' }
    ]
  },
  {
    q: 'Which reward feels best?',
    options: [
      { t: 'Seeing everything tick off a list', s: 'planner' },
      { t: 'A burst of progress right now', s: 'sprinter' },
      { t: 'A long unbroken chain of days', s: 'builder' },
      { t: 'Unlocking something new', s: 'explorer' }
    ]
  },
  {
    q: 'A setback hits. Your instinct is to:',
    options: [
      { t: 'Analyse what went wrong', s: 'planner' },
      { t: 'Shake it off and try again fast', s: 'sprinter' },
      { t: 'Get back to the routine tomorrow', s: 'builder' },
      { t: 'Try a totally different approach', s: 'explorer' }
    ]
  }
];

/* Weekly Trials: a themed set of real-life actions, no penalties. */
export const TRIAL_THEMES = [
  {
    id: 'slump',
    name: 'Beat the Slump',
    story: 'The Slump is a heavy fog that slows everything down. Break through it with three small moves.',
    tasks: [
      { id: 't1', title: 'Do something for 10 minutes before checking your phone', xp: 15, category: 'discipline' },
      { id: 't2', title: 'Take a 15-minute walk outside', xp: 15, category: 'body' },
      { id: 't3', title: 'Write down one thing you are proud of this week', xp: 15, category: 'emotional' }
    ]
  },
  {
    id: 'focus',
    name: 'The Focus Gauntlet',
    story: 'Distractions are everywhere this week. Protect your attention in three ways.',
    tasks: [
      { id: 't1', title: 'Finish one 25-minute focus session', xp: 15, category: 'mind' },
      { id: 't2', title: 'Silence notifications for one full hour', xp: 15, category: 'discipline' },
      { id: 't3', title: 'Plan tomorrow in under 5 minutes', xp: 15, category: 'discipline' }
    ]
  },
  {
    id: 'body',
    name: 'The Energy Run',
    story: 'Energy is the engine. Fuel it with three real actions.',
    tasks: [
      { id: 't1', title: 'Move your body for 20 minutes', xp: 15, category: 'body' },
      { id: 't2', title: 'Go to bed 30 minutes earlier once', xp: 15, category: 'body' },
      { id: 't3', title: 'Drink water with every meal for one day', xp: 15, category: 'body' }
    ]
  },
  {
    id: 'money',
    name: 'The Money Map',
    story: 'Clarity beats stress. Chart your money picture in three steps.',
    tasks: [
      { id: 't1', title: 'Write down everything you spent yesterday', xp: 15, category: 'finances' },
      { id: 't2', title: 'Cancel or pause one unused subscription', xp: 15, category: 'finances' },
      { id: 't3', title: 'Set one small savings goal', xp: 15, category: 'finances' }
    ]
  },
  {
    id: 'people',
    name: 'The Connection Quest',
    story: 'Growth is easier with people on your side. Reach out in three ways.',
    tasks: [
      { id: 't1', title: 'Message someone you have not talked to in a while', xp: 15, category: 'purpose' },
      { id: 't2', title: 'Thank someone for something specific', xp: 15, category: 'emotional' },
      { id: 't3', title: 'Ask someone you admire one question about how they work', xp: 15, category: 'mind' }
    ]
  },
  {
    id: 'reset',
    name: 'The Reset Week',
    story: 'Clear the clutter in your life and your head. Three fresh starts.',
    tasks: [
      { id: 't1', title: 'Tidy one small area for 10 minutes', xp: 15, category: 'discipline' },
      { id: 't2', title: 'Spend 5 minutes breathing or stretching', xp: 15, category: 'emotional' },
      { id: 't3', title: 'Pick the most important thing for tomorrow', xp: 15, category: 'purpose' }
    ]
  }
];

/* Daily Spark: 2-minute micro-wins. */
export const SPARKS = [
  'Stand up, stretch, and take 5 slow breaths.',
  'Write the single most important thing for today.',
  'Drink a full glass of water.',
  'Tidy your desk or one small corner for 2 minutes.',
  'Send one kind message to someone.',
  'Read two pages of something useful.',
  'Close every extra tab and app you do not need.',
  'Write one thing you are grateful for.',
  'Do 10 slow squats or a short walk around the room.',
  'Write down one tiny first step on your hardest task.'
];

/* Money Moves: decision scenarios. score: 2 = strong, 1 = okay, 0 = risky. */
export const MONEY_SCENARIOS = [
  { q: 'A flash sale pops up for something you do not need. You:', o: [
    { t: 'Wait 24 hours before deciding', sc: 2, fb: 'A short pause beats impulse buying almost every time.' },
    { t: 'Buy it, it is a great deal', sc: 0, fb: 'A discount on something unneeded is still spending.' },
    { t: 'Add it to a wish list', sc: 1, fb: 'A wish list is a good start. Add a price limit too.' } ] },
  { q: 'You just got paid. The first thing you do is:', o: [
    { t: 'Move a set amount to savings', sc: 2, fb: 'Paying yourself first makes saving automatic.' },
    { t: 'Treat yourself to something big', sc: 0, fb: 'Treats are fine, but after the essentials and savings.' },
    { t: 'Leave it and decide later', sc: 1, fb: 'Without a plan, money tends to drift away.' } ] },
  { q: 'You notice a subscription you have not used in months. You:', o: [
    { t: 'Cancel it now', sc: 2, fb: 'Unused subscriptions are a quiet monthly leak.' },
    { t: 'Keep it, I might use it', sc: 0, fb: 'You can always resubscribe later.' },
    { t: 'Set a reminder to review it next week', sc: 1, fb: 'Reviewing is good. Acting today is better.' } ] },
  { q: 'Your friends invite you to a pricey night out. You:', o: [
    { t: 'Suggest a cheaper plan', sc: 2, fb: 'Friends often prefer a good time over a big bill.' },
    { t: 'Go and put it on credit', sc: 0, fb: 'Spending that you cannot cover turns fun into stress.' },
    { t: 'Go but set a firm spending limit', sc: 1, fb: 'A limit works if you stick to it.' } ] },
  { q: 'You have a little extra money this month. You:', o: [
    { t: 'Split it between savings and fun', sc: 2, fb: 'A balanced split keeps you motivated and prepared.' },
    { t: 'Spend it all, I earned it', sc: 0, fb: 'Spending everything leaves no cushion for surprises.' },
    { t: 'Put it all in savings', sc: 1, fb: 'Saving is great, a small treat helps you stay consistent.' } ] },
  { q: 'An unexpected bill arrives. You:', o: [
    { t: 'Use your emergency fund, then rebuild it', sc: 2, fb: 'That is exactly what an emergency fund is for.' },
    { t: 'Ignore it for now', sc: 0, fb: 'Late fees make bills bigger.' },
    { t: 'Ask about a payment plan', sc: 1, fb: 'A payment plan can work. Check any extra fees.' } ] },
  { q: 'You want a new phone. The best first step is:', o: [
    { t: 'Set a target price and save towards it', sc: 2, fb: 'A target and a plan turn wants into goals.' },
    { t: 'Buy on a payment plan now', sc: 0, fb: 'Check the total cost before you commit to payments.' },
    { t: 'Compare prices for a week', sc: 1, fb: 'Comparing helps. Add a savings plan too.' } ] },
  { q: 'Tracking spending sounds boring. You:', o: [
    { t: 'Try it for just one week', sc: 2, fb: 'One week of tracking often shows surprising patterns.' },
    { t: 'Skip it, I know where my money goes', sc: 0, fb: 'Most people underestimate small daily spending.' },
    { t: 'Check your bank app once in a while', sc: 1, fb: 'Better than nothing. A routine works better.' } ] }
];

/* Borrow-a-skill prompts */
export const BORROW_IDEAS = [
  'How does someone you admire start their day?',
  'What does a great student, athlete, or worker do that you do not?',
  'What technique from a book or video could you try this week?',
  'How does a calm person handle stress?',
  'How does a focused person block distractions?'
];

/* Face Mosaic levels: bigger grids and tougher goals as you advance. */
export const MOSAIC_LEVELS = [
  { level: 1, name: 'Sketch', cols: 2, rows: 2, hint: 'Start with four quick wins you can finish this week.' },
  { level: 2, name: 'Outline', cols: 3, rows: 2, hint: 'Six small habits or tasks. Mix a few categories.' },
  { level: 3, name: 'Portrait', cols: 3, rows: 3, hint: 'Nine goals. Include one that stretches you.' },
  { level: 4, name: 'Gallery', cols: 4, rows: 3, hint: 'Twelve goals. Try a mix of daily habits and one-time wins.' },
  { level: 5, name: 'Masterwork', cols: 4, rows: 4, hint: 'Sixteen goals. Big bets welcome.' },
  { level: 6, name: 'Legacy', cols: 5, rows: 4, hint: 'Twenty goals. This is a long game.' }
];

export function getMosaicLevel(level) {
  const found = MOSAIC_LEVELS.find((l) => l.level === level);
  if (found) return found;
  const top = MOSAIC_LEVELS[MOSAIC_LEVELS.length - 1];
  return { ...top, level, name: `Legacy ${level - top.level + 1}` };
}

export const MOSAIC_GOAL_SUGGESTIONS = {
  mind: ['Finish a 25-minute focus session', 'Read for 15 minutes', 'Learn one new thing and write it down'],
  body: ['Walk for 20 minutes', 'Stretch for 10 minutes', 'Go to bed on time'],
  discipline: ['Plan tomorrow tonight', 'Start the hardest task first', 'Keep the phone away for one hour'],
  emotional: ['Journal for 5 minutes', 'Take 10 slow breaths', 'Talk to someone I trust'],
  finances: ['Track today\'s spending', 'Cancel one unused subscription', 'Move money into savings'],
  purpose: ['Write what matters to me most', 'Spend time on a meaningful project', 'Do something kind for someone']
};
