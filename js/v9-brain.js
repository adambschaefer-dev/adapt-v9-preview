/* ADAPT 9.0 — Interactive Psychological Brain Lobes Explorer
 * Original medical-atlas-style SVG brain with clickable lobes, animated neural
 * pathway pulses, and 4 goal-functioning simulations linking psychology to action.
 * Educational self-reflection tool (not medical diagnosis).
 */
(function () {
  const LOBES = [
    {
      id: 'frontal',
      name: 'Frontal Lobe (Prefrontal & DLPFC)',
      color: '#d8b4d8',
      stroke: '#c084fc',
      role: 'Planning, focus, impulse control & decision-making',
      goalWork: 'When you set a goal, your Dorsolateral Prefrontal Cortex holds the plan in working memory while your Orbitofrontal Cortex weighs long-term rewards over instant scrolling.',
      tip: 'Shrink tasks to 5 minutes so your prefrontal cortex doesn’t burn out before starting.',
      actionTab: 'core',
      actionLabel: 'Verify Next Piece'
    },
    {
      id: 'motor',
      name: 'Primary Motor Cortex (Precentral Gyrus)',
      color: '#8b5cf6',
      stroke: '#a78bfa',
      role: 'Voluntary movement & turning intention into physical action',
      goalWork: 'Once you decide to move, the Motor Cortex fires signals down to your muscles—bridging the gap between "thinking about it" and actually standing up.',
      tip: 'The first 30 seconds of movement silence mental hesitation.',
      actionTab: 'core',
      actionLabel: 'Open Core'
    },
    {
      id: 'somatosensory',
      name: 'Primary Somatosensory Cortex (Postcentral)',
      color: '#f87171',
      stroke: '#fb7185',
      role: 'Body awareness, stress tension & physical feedback',
      goalWork: 'Tracks fatigue, tightness, and breathing rate while you work—warning you when you need recovery instead of pushing into burnout.',
      tip: 'Notice tight shoulders or low energy? Flip Low Battery Mode guilt-free.',
      actionTab: 'core',
      actionLabel: 'Check Energy / Core'
    },
    {
      id: 'parietal',
      name: 'Parietal Lobe',
      color: '#fb923c',
      stroke: '#fdba74',
      role: 'Spatial awareness, attention shifting & step-by-step sequencing',
      goalWork: 'Organizes multi-step tasks in order and helps your brain ignore room clutter so you stay locked on the single step in front of you.',
      tip: 'Use AI "Break Down" to feed your parietal lobe 3 clear steps instead of 1 vague goal.',
      actionTab: 'coach',
      actionLabel: 'Open AI Breakdown'
    },
    {
      id: 'temporal',
      name: 'Temporal Lobe & Auditory Cortex',
      color: '#f59e0b',
      stroke: '#fbbf24',
      role: 'Memory encoding, language, sound & emotional meaning',
      goalWork: 'Connects new habits to familiar cues, processes ambient sound/focus audio, and works with deeper limbic regions when stress or self-doubt hits.',
      tip: 'Pair study or focus with Soft Rain / Warm Drone so your temporal lobe builds a focus cue.',
      actionTab: 'rewards',
      actionLabel: 'Open Sound Mixer'
    },
    {
      id: 'occipital',
      name: 'Occipital Lobe & Visual Cortex',
      color: '#60a5fa',
      stroke: '#93c5fd',
      role: 'Visual processing, pattern recognition & mental imagery',
      goalWork: 'Turns abstract progress into visible proof—seeing your Face Mosaic fill tile-by-tile gives your visual cortex concrete evidence you are changing.',
      tip: 'Keep your next tool visible in your room; out of sight means out of mind.',
      actionTab: 'boss',
      actionLabel: 'Battle Distraction Boss'
    },
    {
      id: 'cerebellum',
      name: 'Cerebellum & Brainstem',
      color: '#a8a29e',
      stroke: '#d6d3d1',
      role: 'Habit automation, rhythm, balance & nervous system calm',
      goalWork: 'As you repeat a routine over days, the cerebellum automates the motion so it takes less willpower—while slow exhales calm brainstem arousal.',
      tip: 'Use the 60s Talk-Me-Down breath reset whenever stress spikes.',
      actionTab: 'reset',
      actionLabel: '60s SOS Reset'
    }
  ];

  const SCENARIOS = [
    { id: 'focus', label: 'Focus & Planning', active: ['frontal', 'parietal', 'occipital'], path: 'M125,112 Q205,78 272,110 T330,152', summary: 'Frontal Lobe locks onto the goal, Parietal sequences the steps, and Occipital tracks visual progress.' },
    { id: 'action', label: 'Taking Action', active: ['frontal', 'motor', 'cerebellum'], path: 'M125,112 Q165,70 194,85 T255,222', summary: 'Frontal decision triggers Motor Cortex movement, while Cerebellum smooths execution into a repeatable rhythm.' },
    { id: 'calm', label: 'Calm Overwhelm', active: ['frontal', 'somatosensory', 'cerebellum'], path: 'M112,138 Q185,120 220,96 T252,226', summary: 'Slow breathing calms Brainstem arousal and Somatosensory tension so Frontal Lobe clarity comes back online.' },
    { id: 'learn', label: 'Wiring New Habits', active: ['temporal', 'frontal', 'occipital'], path: 'M215,175 Q170,150 130,120 T328,160', summary: 'Temporal memory links your cue + soundscape to Frontal choices and Occipital visual rewards.' }
  ];

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderBrainHTML(selectedLobeId, activeScenarioId) {
    const lobe = LOBES.find((l) => l.id === selectedLobeId) || LOBES[0];
    const scen = activeScenarioId ? SCENARIOS.find((s) => s.id === activeScenarioId) : null;
    const litSet = new Set(scen ? scen.active : [lobe.id]);

    const cls = (id) => `v9-lobe ${litSet.has(id) ? 'is-lit' : 'is-dim'} ${lobe.id === id && !scen ? 'is-selected' : ''}`;

    return `
      <div class="v9-card" style="padding:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
          <strong style="font-size:0.84rem;">Interactive Brain Psychology</strong>
          <span style="font-size:0.7rem;opacity:0.72;">Tap any lobe or simulate a goal</span>
        </div>

        <div class="v9-scen-row">
          ${SCENARIOS.map((sc) => `<button type="button" class="v9-swatch ${activeScenarioId === sc.id ? 'active' : ''}" data-v9-scen="${sc.id}">${esc(sc.label)}</button>`).join('')}
        </div>

        <div class="v9-brain-stage">
          <svg viewBox="0 0 420 285" class="v9-brain-svg" role="img" aria-label="Interactive Lobes of the Brain diagram">
            <!-- Brainstem & Cerebellum -->
            <g class="${cls('cerebellum')}" data-v9-lobe="cerebellum">
              <path d="M214,195 C235,205 240,245 232,270 L205,270 C205,245 202,212 195,196 Z" fill="#a8a29e" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
              <path d="M224,184 C258,180 296,192 302,214 C306,232 280,244 248,238 C230,235 218,220 220,200 Z" fill="#b8a898" stroke="rgba(255,255,255,0.5)" stroke-width="1.6"/>
              <path d="M234,198 Q265,195 292,208 M232,212 Q264,210 290,222 M238,225 Q264,224 282,232" fill="none" stroke="rgba(40,30,20,0.35)" stroke-width="1.4"/>
            </g>

            <!-- Temporal Lobe -->
            <g class="${cls('temporal')}" data-v9-lobe="temporal">
              <path d="M138,150 C142,130 175,126 218,134 C258,142 282,155 278,180 C272,202 225,204 178,195 C145,188 134,170 138,150 Z" fill="#f59e0b" stroke="rgba(255,255,255,0.55)" stroke-width="1.6"/>
              <path d="M154,158 Q195,148 242,162 M162,175 Q205,168 254,180" fill="none" stroke="rgba(60,30,0,0.32)" stroke-width="1.6" stroke-linecap="round"/>
            </g>

            <!-- Occipital Lobe -->
            <g class="${cls('occipital')}" data-v9-lobe="occipital">
              <path d="M286,105 C326,112 356,142 350,175 C345,198 318,208 286,198 C272,193 266,172 272,146 Z" fill="#60a5fa" stroke="rgba(255,255,255,0.55)" stroke-width="1.6"/>
              <path d="M294,132 Q322,136 336,156 M290,164 Q318,168 334,182" fill="none" stroke="rgba(15,35,70,0.34)" stroke-width="1.6" stroke-linecap="round"/>
            </g>

            <!-- Parietal Lobe -->
            <g class="${cls('parietal')}" data-v9-lobe="parietal">
              <path d="M222,52 C264,52 308,74 324,112 C304,116 286,128 274,145 C248,142 224,138 206,132 C206,104 212,76 222,52 Z" fill="#fb923c" stroke="rgba(255,255,255,0.55)" stroke-width="1.6"/>
              <path d="M235,74 Q270,76 296,98 M224,106 Q256,106 284,122" fill="none" stroke="rgba(65,25,5,0.32)" stroke-width="1.6" stroke-linecap="round"/>
            </g>

            <!-- Somatosensory Cortex (Postcentral Gyrus) -->
            <g class="${cls('somatosensory')}" data-v9-lobe="somatosensory">
              <path d="M196,48 C208,48 218,49 224,52 C214,78 208,105 208,134 L188,132 C186,102 190,72 196,48 Z" fill="#f87171" stroke="rgba(255,255,255,0.6)" stroke-width="1.6"/>
            </g>

            <!-- Motor Cortex (Precentral Gyrus) -->
            <g class="${cls('motor')}" data-v9-lobe="motor">
              <path d="M170,50 C180,48 189,48 197,48 C191,72 187,102 189,132 L168,130 C165,102 166,74 170,50 Z" fill="#8b5cf6" stroke="rgba(255,255,255,0.6)" stroke-width="1.6"/>
            </g>

            <!-- Frontal Lobe (Prefrontal & DLPFC) -->
            <g class="${cls('frontal')}" data-v9-lobe="frontal">
              <path d="M68,132 C68,82 115,50 171,50 C167,74 166,102 169,130 C150,134 138,144 136,162 C104,164 70,158 68,132 Z" fill="#d8b4d8" stroke="rgba(255,255,255,0.6)" stroke-width="1.6"/>
              <path d="M92,102 Q122,86 152,98 M86,126 Q118,118 148,128 M104,76 Q132,68 156,78" fill="none" stroke="rgba(55,20,60,0.34)" stroke-width="1.6" stroke-linecap="round"/>
            </g>

            <!-- Animated Neural Signal Pulse along active pathway -->
            ${scen ? `
              <path d="${scen.path}" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linecap="round"/>
              <path d="${scen.path}" class="v9-neural-pulse" fill="none" stroke="#00d4ff" stroke-width="3.5" stroke-linecap="round"/>
            ` : ''}

            <!-- Clean Callout Labels -->
            <g class="v9-brain-labels" font-size="10.5" font-weight="600">
              <line x1="92" y1="90" x2="48" y2="58" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="8" y="54" fill="currentColor">Frontal / DLPFC</text>

              <line x1="184" y1="54" x2="170" y2="24" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="128" y="18" fill="currentColor">Motor</text>

              <line x1="210" y1="54" x2="232" y2="24" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="234" y="18" fill="currentColor">Sensory</text>

              <line x1="286" y1="86" x2="338" y2="56" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="342" y="58" fill="currentColor">Parietal</text>

              <line x1="335" y1="158" x2="365" y2="146" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="366" y="148" fill="currentColor">Occipital</text>

              <line x1="205" y1="188" x2="162" y2="246" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="95" y="258" fill="currentColor">Temporal</text>

              <line x1="278" y1="226" x2="328" y2="252" stroke="currentColor" stroke-opacity="0.45"/>
              <text x="330" y="256" fill="currentColor">Cerebellum</text>
            </g>
          </svg>
        </div>

        ${scen ? `
          <div class="v5-advice-box" style="margin-top:8px;">
            <strong>${esc(scen.label)}:</strong> ${esc(scen.summary)}
          </div>
        ` : ''}

        <div class="v9-swatch-row" style="margin-top:10px;">
          ${LOBES.map((lb) => `<button type="button" class="v9-swatch ${!scen && lobe.id === lb.id ? 'active' : ''}" data-v9-lobe="${lb.id}"><span class="v9-swatch-dot" style="background:${lb.color};"></span>${esc(lb.name.split(' ')[0])}</button>`).join('')}
        </div>
      </div>

      <div class="v9-card">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
          <span class="v9-swatch-dot" style="background:${lobe.color};"></span>
          <strong style="font-size:0.86rem;">${esc(lobe.name)}</strong>
        </div>
        <div style="font-size:0.78rem;color:var(--accent);margin-bottom:6px;">${esc(lobe.role)}</div>
        <div style="font-size:0.8rem;line-height:1.45;opacity:0.9;">${esc(lobe.goalWork)}</div>
        <div class="v5-advice-box" style="margin-top:8px;"><strong>ADAPT Tip:</strong> ${esc(lobe.tip)}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;flex-wrap:wrap;">
          <span style="font-size:0.68rem;opacity:0.62;">Educational neuroscience guide — not medical diagnosis.</span>
          <button type="button" class="v6-dock-btn is-primary" data-v9-brain-go="${lobe.actionTab}">${esc(lobe.actionLabel)}</button>
        </div>
      </div>
    `;
  }

  window.ADAPT_V9_BRAIN = { LOBES, SCENARIOS, renderBrainHTML };
})();
