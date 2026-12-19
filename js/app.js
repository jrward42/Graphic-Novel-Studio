/**
 * Graphic Novel Studio - Core Application Logic
 * Standalone, high-compatibility script (fully compatible with local file:// and web servers)
 */

(function () {
  'use strict';

  /* ==========================================================================
     Constants & Presets
     ========================================================================== */
  const STORAGE_KEY = 'graphic_novel_studio_data_v1';
  const ASSETS_LOCAL_KEY = 'graphic_novel_studio_assets_fallback_v1';
  const DB_NAME = 'GraphicNovelStudioDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'assets';

  const SIZE_PRESETS = {
    'us-comic': {
      id: 'us-comic',
      name: 'US Comic (Standard)',
      width: 800,
      height: 1240,
      desc: '6.625" × 10.25" • Classic DC/Marvel ratio'
    },
    'manga': {
      id: 'manga',
      name: 'Manga (Tankōbon)',
      width: 800,
      height: 1200,
      desc: '5.0" × 7.5" • Japanese B6 format'
    },
    'european': {
      id: 'european',
      name: 'European Album (A4)',
      width: 850,
      height: 1200,
      desc: '8.3" × 11.7" • Franco-Belgian BD style'
    },
    'webtoon': {
      id: 'webtoon',
      name: 'Webtoon Strip',
      width: 800,
      height: 1600,
      desc: 'Vertical scrolling mobile format'
    },
    'square': {
      id: 'square',
      name: 'Square Novel',
      width: 900,
      height: 900,
      desc: '1:1 Ratio • Graphic memoir format'
    },
    'custom': {
      id: 'custom',
      name: 'Custom Dimensions',
      width: 800,
      height: 1240,
      desc: 'User-specified width & height'
    }
  };

  const BORDER_PRESETS = {
    'standard': {
      id: 'standard',
      name: 'Standard Comic',
      margin: 32,
      thickness: 2,
      style: 'solid',
      color: '#111827',
      radius: 0,
      desc: 'Classic 32px margin with 2px frame'
    },
    'wide': {
      id: 'wide',
      name: 'Wide European (BD)',
      margin: 48,
      thickness: 3,
      style: 'solid',
      color: '#111827',
      radius: 0,
      desc: 'Spacious 48px margin with 3px frame'
    },
    'narrow': {
      id: 'narrow',
      name: 'Narrow Modern',
      margin: 16,
      thickness: 2,
      style: 'solid',
      color: '#111827',
      radius: 0,
      desc: 'Compact 16px margin for high panel density'
    },
    'bold': {
      id: 'bold',
      name: 'Bold Noir Frame',
      margin: 32,
      thickness: 6,
      style: 'solid',
      color: '#111827',
      radius: 0,
      desc: 'Stylized 6px heavy graphic frame'
    },
    'double': {
      id: 'double',
      name: 'Double Vintage',
      margin: 36,
      thickness: 4,
      style: 'double',
      color: '#111827',
      radius: 0,
      desc: 'Decorative double-line vintage frame'
    },
    'bleed': {
      id: 'bleed',
      name: 'Full Bleed / Borderless',
      margin: 0,
      thickness: 0,
      style: 'none',
      color: 'transparent',
      radius: 0,
      desc: 'Edge-to-edge frame for splash pages'
    },
    'custom': {
      id: 'custom',
      name: 'Custom Border',
      margin: 32,
      thickness: 2,
      style: 'solid',
      color: '#111827',
      radius: 0,
      desc: 'User specified margins & frame'
    }
  };

  function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  }

  function createDefaultBorder(presetKey = 'standard') {
    const preset = BORDER_PRESETS[presetKey] || BORDER_PRESETS['standard'];
    return {
      preset: preset.id,
      margin: preset.margin,
      thickness: preset.thickness,
      style: preset.style,
      color: preset.color,
      radius: preset.radius
    };
  }

  const BACKGROUND_PRESETS = [
    { id: 'comic-white', name: 'Comic White', color: '#ffffff', desc: 'Standard comic paper' },
    { id: 'manga-warm', name: 'Manga Warm', color: '#fbf8f2', desc: 'Natural tankōbon off-white' },
    { id: 'newsprint', name: 'Newsprint', color: '#f5eee1', desc: 'Vintage newsprint pulp' },
    { id: 'muted-slate', name: 'Muted Slate', color: '#e2e8f0', desc: 'Neutral drawing gray' },
    { id: 'charcoal', name: 'Charcoal Dark', color: '#1e293b', desc: 'Twilight dark tone' },
    { id: 'noir-midnight', name: 'Noir Midnight', color: '#0b0f17', desc: 'Cinematic night scene' },
    { id: 'pure-black', name: 'Stark Black', color: '#000000', desc: 'Deep black splash/silhouette' },
    { id: 'vintage-sepia', name: 'Vintage Sepia', color: '#e8dcc4', desc: 'Flashback & aged paper' },
    { id: 'crimson-noir', name: 'Crimson Noir', color: '#450a0a', desc: 'Dramatic horror / tension' },
    { id: 'deep-navy', name: 'Deep Navy', color: '#0f172a', desc: 'Moody ocean & night sky' },
    { id: 'forest-shadow', name: 'Forest Shadow', color: '#052e16', desc: 'Dark emerald organic' },
    { id: 'cyber-violet', name: 'Cyber Violet', color: '#2e1065', desc: 'Sci-fi / neon dreamscape' }
  ];

  function createDefaultBackground() {
    return {
      target: 'full', // 'full' (full page sheet) | 'live' (live art area only)
      color: '#ffffff'
    };
  }

  function isColorDark(hex) {
    if (!hex || hex === 'transparent') return false;
    let c = hex.replace('#', '').trim();
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    if (c.length !== 6) return false;
    const r = parseInt(c.substr(0, 2), 16) || 0;
    const g = parseInt(c.substr(2, 2), 16) || 0;
    const b = parseInt(c.substr(4, 2), 16) || 0;
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b);
    return luminance < 140;
  }

  function createDefaultPublication() {
    return {
      target: 'digital', // 'digital', 'print'
      binding: 'none',   // 'none', 'left', 'right', 'top', 'alternating'
      gutterSize: 20,    // extra pixels on bound edge
      showBindingGuide: true
    };
  }

  const QUALITY_PRESETS = {
    draft: {
      preset: 'draft',
      name: 'Draft / Web',
      qualityPercent: 60,
      dpi: 72,
      format: 'jpeg',
      maxDimension: 1200
    },
    standard: {
      preset: 'standard',
      name: 'Standard HD',
      qualityPercent: 80,
      dpi: 150,
      format: 'webp',
      maxDimension: 2048
    },
    high: {
      preset: 'high',
      name: 'High Definition (Print Ready)',
      qualityPercent: 92,
      dpi: 300,
      format: 'auto',
      maxDimension: 4096
    },
    ultra: {
      preset: 'ultra',
      name: 'Ultra / Archival',
      qualityPercent: 100,
      dpi: 600,
      format: 'png',
      maxDimension: 0
    },
    custom: {
      preset: 'custom',
      name: 'Custom Quality',
      qualityPercent: 85,
      dpi: 300,
      format: 'auto',
      maxDimension: 3000
    }
  };

  function createDefaultImageQuality(presetKey = 'high') {
    const p = QUALITY_PRESETS[presetKey] || QUALITY_PRESETS.high;
    return {
      preset: p.preset,
      qualityPercent: p.qualityPercent,
      dpi: p.dpi,
      format: p.format,
      maxDimension: p.maxDimension
    };
  }

  function createDefaultPage(pageNumber = 1, options = {}) {
    const layout = options.layout || 'classic_6_grid';
    const gutterSize = options.gutterSize !== undefined ? options.gutterSize : 12;
    return {
      id: generateId('page'),
      pageNumber,
      title: options.title || `Page ${pageNumber}`,
      createdAt: Date.now(),
      useProjectDefaultBorder: options.useProjectDefaultBorder !== undefined ? options.useProjectDefaultBorder : true,
      border: options.border ? JSON.parse(JSON.stringify(options.border)) : null,
      useProjectDefaultBackground: options.useProjectDefaultBackground !== undefined ? options.useProjectDefaultBackground : true,
      background: options.background ? JSON.parse(JSON.stringify(options.background)) : null,
      layout,
      gutterSize,
      panels: options.panels ? JSON.parse(JSON.stringify(options.panels)) : []
    };
  }

  function getEffectivePageBorder(page, project) {
    if (page && page.useProjectDefaultBorder === false && page.border) {
      return page.border;
    }
    return project?.defaults?.border || createDefaultBorder('standard');
  }

  function getEffectivePageBackground(page, project) {
    if (page && page.useProjectDefaultBackground === false && page.background) {
      return page.background;
    }
    return project?.defaults?.background || createDefaultBackground();
  }

  /* ==========================================================================
     Comic Book Layout Templates Catalog
     18 Authentic Templates across American Classic, Modern Superhero,
     Japanese Manga, Franco-Belgian Bande Dessinée, and Digital Webcomics
     ========================================================================== */
  const COMIC_LAYOUT_CATALOG = [
    // --- 1. AMERICAN CLASSIC (UNIFORM & RHYTHMIC GRIDS) ---
    {
      id: 'classic_9_grid',
      name: 'Classic 9-Panel Grid',
      category: 'classic',
      categoryLabel: 'American Classic',
      badge: 'Watchmen / Ditko',
      panelCount: 9,
      subtitle: '3 columns × 3 rows uniform narrative matrix',
      desc: 'The legendary Ditko and Dave Gibbons pacing structure. Delivers unmatched dramatic rhythm, structural symmetry, and deep narrative tension.',
      pacing: 'Steady, methodical, theatrical',
      tags: ['Grid', 'Classic', 'Watchmen', 'Ditko', '9-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Establishing' }, { widthWeight: 1, label: 'Panel 2', role: 'Action' }, { widthWeight: 1, label: 'Panel 3', role: 'Reaction' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 4', role: 'Dialogue' }, { widthWeight: 1, label: 'Panel 5', role: 'Center Focus' }, { widthWeight: 1, label: 'Panel 6', role: 'Beat' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 7', role: 'Tension' }, { widthWeight: 1, label: 'Panel 8', role: 'Action' }, { widthWeight: 1, label: 'Panel 9', role: 'Cliffhanger' }] }
      ]
    },
    {
      id: 'classic_6_grid',
      name: 'Standard 6-Panel Grid',
      category: 'classic',
      categoryLabel: 'American Classic',
      badge: 'Silver Age Standard',
      panelCount: 6,
      subtitle: '2 columns × 3 rows standard storytelling workhorse',
      desc: 'The quintessential Silver Age grid perfected by Jack Kirby and Steve Ditko. Balances wide cinematic action panels with intimate dialogue beats.',
      pacing: 'Balanced, energetic, highly readable',
      tags: ['Grid', 'Classic', 'Silver Age', 'Kirby', '6-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Establishing' }, { widthWeight: 1, label: 'Panel 2', role: 'Setup' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 3', role: 'Action' }, { widthWeight: 1, label: 'Panel 4', role: 'Reaction' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 5', role: 'Climax' }, { widthWeight: 1, label: 'Panel 6', role: 'Turnaround' }] }
      ]
    },
    {
      id: 'classic_4_grid',
      name: '4-Panel Square Quad',
      category: 'classic',
      categoryLabel: 'American Classic',
      badge: 'Graphic Novel Quad',
      panelCount: 4,
      subtitle: '2 columns × 2 rows heavy deliberate pacing',
      desc: 'Four expansive square panels. Ideal for spacious character acting, detailed environment rendering, and literary graphic novels.',
      pacing: 'Deliberate, roomy, contemplative',
      tags: ['Grid', 'Quad', 'Square', 'Graphic Novel', '4-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Setup' }, { widthWeight: 1, label: 'Panel 2', role: 'Conflict' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 3', role: 'Development' }, { widthWeight: 1, label: 'Panel 4', role: 'Resolution' }] }
      ]
    },
    {
      id: 'golden_age_8_grid',
      name: 'Golden Age 8-Panel Grid',
      category: 'classic',
      categoryLabel: 'American Classic',
      badge: 'Golden Age Serial',
      panelCount: 8,
      subtitle: '2 columns × 4 tiers high-tempo serial strip',
      desc: 'Classic adventure comic strip format. Rapid-fire narrative transitions with four distinct storytelling tiers.',
      pacing: 'Rapid, episodic, serial',
      tags: ['Grid', 'Golden Age', 'Pulp', 'Serial', '8-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Intro' }, { widthWeight: 1, label: 'Panel 2', role: 'Beat' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 3', role: 'Dialogue' }, { widthWeight: 1, label: 'Panel 4', role: 'Motion' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 5', role: 'Encounter' }, { widthWeight: 1, label: 'Panel 6', role: 'Peril' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 7', role: 'Clash' }, { widthWeight: 1, label: 'Panel 8', role: 'Hook' }] }
      ]
    },

    // --- 2. MODERN SUPERHERO & DYNAMIC ---
    {
      id: 'splash_page',
      name: 'Full-Page Hero Splash',
      category: 'superhero',
      categoryLabel: 'Modern Superhero',
      badge: 'Epic Climax',
      panelCount: 1,
      subtitle: 'Monolithic single-panel impact spectacle',
      desc: 'One full-bleed showcase panel spanning the entire live art area. Designed for pivotal battle entrances, epic explosions, and chapter title pages.',
      pacing: 'Maximum impact, show-stopping reveal',
      tags: ['Splash', 'Climax', 'Heroic', 'Reveal', 'Full-Page'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Full Splash', role: 'Monolithic Key Art' }] }
      ]
    },
    {
      id: 'splash_inset_2',
      name: 'Hero Splash with 2 Insets',
      category: 'superhero',
      categoryLabel: 'Modern Superhero',
      badge: 'Climax & Reaction',
      panelCount: 3,
      subtitle: 'Full dominant canvas with 2 floating reaction insets',
      desc: 'A colossal key art background framed by two narrative closeup insets anchored at the bottom right. Combines grand scale with character emotion.',
      pacing: 'Spectacular scale with intimate detail',
      tags: ['Splash', 'Insets', 'Heroic', 'Reaction', '3-Panel'],
      customLayout: 'splash_inset_2'
    },
    {
      id: 'widescreen_3_tier',
      name: 'Cinematic 3-Tier Widescreen',
      category: 'superhero',
      categoryLabel: 'Modern Superhero',
      badge: 'Cinematic Vista',
      panelCount: 3,
      subtitle: 'Three panoramic 16:9 widescreen horizontals',
      desc: 'Ultra-wide cinematic panels that pull the reader’s eye across dramatic horizons. Perfect for sci-fi cityscapes, medieval sieges, and tracking shots.',
      pacing: 'Expansive, cinematic, majestic',
      tags: ['Cinematic', 'Landscape', 'Epic', 'Widescreen', '3-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Establishing Vista' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 2', role: 'Midfield Action' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 3', role: 'Foreground Climax' }] }
      ]
    },
    {
      id: 'action_diagonal',
      name: 'Dynamic Action Clash',
      category: 'superhero',
      categoryLabel: 'Modern Superhero',
      badge: 'Combat & Chase',
      panelCount: 5,
      subtitle: 'Slanted gutters & speed burst cuts',
      desc: 'Diagonal gutters cut across the center tier, conveying explosive kinetic energy, speed, and spatial disruption during combat.',
      pacing: 'Kinetic, adrenaline-fueled, fractured',
      tags: ['Action', 'Diagonal', 'Dynamic', 'Combat', '5-Panel'],
      customLayout: 'action_diagonal'
    },
    {
      id: 'l_shaped_anchor',
      name: 'L-Anchor Establishing Spread',
      category: 'superhero',
      categoryLabel: 'Modern Superhero',
      badge: 'Dramatic Anchor',
      panelCount: 4,
      subtitle: 'Tall full-height vertical panel + 3 stacked beats',
      desc: 'A tall left vertical panel for full-length character figure showcases or towering architecture, complemented by three narrative beats on the right.',
      pacing: 'Iconic, asymmetrical, structured',
      tags: ['Anchor', 'L-Shape', 'Vertical', 'Hero Portrait', '4-Panel'],
      customLayout: 'l_shaped_anchor'
    },
    {
      id: 'widescreen_top_grid_bottom',
      name: 'Establishing Wide + 4-Grid',
      category: 'superhero',
      categoryLabel: 'Modern Superhero',
      badge: 'Setting & Dialogue',
      panelCount: 5,
      subtitle: 'Panoramic top tier with 4 conversational beats',
      desc: 'Establishes the location or mood with a wide banner panel across the top, followed by four square panels below for dialogue and character interaction.',
      pacing: 'Atmospheric opening with rapid dialogue',
      tags: ['Establishing', 'Grid', 'Dialogue', 'Panorama', '5-Panel'],
      tiers: [
        { heightWeight: 1.25, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Wide Establishing' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 2', role: 'Dialogue A' }, { widthWeight: 1, label: 'Panel 3', role: 'Dialogue B' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 4', role: 'Reaction' }, { widthWeight: 1, label: 'Panel 5', role: 'Decision' }] }
      ]
    },

    // --- 3. JAPANESE MANGA ---
    {
      id: 'manga_kishotenketsu_4',
      name: 'Manga 4-Tier Kishōtenketsu',
      category: 'manga',
      categoryLabel: 'Japanese Manga',
      badge: 'Kishōtenketsu Traditional',
      panelCount: 4,
      subtitle: 'Ki (Intro) • Shō (Dev) • Ten (Twist) • Ketsu (Resolve)',
      desc: 'The time-honored 4-act structural rhythm of Japanese manga: Introduction, Development, Surprising Twist, and Harmony/Conclusion.',
      pacing: 'Philosophical, narrative arc, clean rhythm',
      tags: ['Manga', 'Kishotenketsu', 'Japanese', 'Traditional', '4-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: '1: Ki (起)', role: 'Introduction / Setup' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: '2: Shō (承)', role: 'Development / Progression' }] },
        { heightWeight: 1.15, panels: [{ widthWeight: 1, label: '3: Ten (転)', role: 'Twist / Crisis' }] },
        { heightWeight: 0.95, panels: [{ widthWeight: 1, label: '4: Ketsu (結)', role: 'Resolution / Harmony' }] }
      ]
    },
    {
      id: 'manga_shonen_burst',
      name: 'Shonen Action Slash',
      category: 'manga',
      categoryLabel: 'Japanese Manga',
      badge: 'Battle Shonen',
      panelCount: 5,
      subtitle: 'Sharp diagonal sword slash cut across center tier',
      desc: 'Inspired by climactic battle shonen manga (Dragon Ball, Naruto, Demon Slayer). A diagonal slash slices the page with high visual velocity.',
      pacing: 'High-speed, decisive, explosive',
      tags: ['Manga', 'Shonen', 'Slash', 'Action', 'Battle', '5-Panel'],
      customLayout: 'manga_shonen_burst'
    },
    {
      id: 'manga_vertical_focus',
      name: 'Seinen Dramatic Tension',
      category: 'manga',
      categoryLabel: 'Japanese Manga',
      badge: 'Psychological Seinen',
      panelCount: 4,
      subtitle: 'Two tall portrait face-offs framed by wide anchors',
      desc: 'Twin vertical central panels focus on intense character stares and psychological tension, framed by widescreen context panels top and bottom.',
      pacing: 'Intense, psychological, focused',
      tags: ['Manga', 'Seinen', 'Psychological', 'Face-off', '4-Panel'],
      tiers: [
        { heightWeight: 0.85, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Context Establishing' }] },
        { heightWeight: 1.45, panels: [{ widthWeight: 1, label: 'Panel 2', role: 'Protagonist Gaze' }, { widthWeight: 1, label: 'Panel 3', role: 'Antagonist Stare' }] },
        { heightWeight: 0.85, panels: [{ widthWeight: 1, label: 'Panel 4', role: 'Reaction Resolution' }] }
      ]
    },
    {
      id: 'manga_shojo_cascade',
      name: 'Shojo Emotional Cascade',
      category: 'manga',
      categoryLabel: 'Japanese Manga',
      badge: 'Shojo Romance',
      panelCount: 4,
      subtitle: 'Asymmetric floating panels with poetic breathing room',
      desc: 'Organic staggered panels with varying heights and soft breathing room. Ideal for heartfelt confessions, memory echoes, and gentle pacing.',
      pacing: 'Lyrical, emotive, flowing',
      tags: ['Manga', 'Shojo', 'Romance', 'Poetic', 'Emotional', '4-Panel'],
      customLayout: 'manga_shojo_cascade'
    },

    // --- 4. FRANCO-BELGIAN BANDE DESSINÉE (LIGNE CLAIRE) ---
    {
      id: 'bande_dessinee_4_tier',
      name: 'Bande Dessinée 4-Tier Classic',
      category: 'european',
      categoryLabel: 'Bande Dessinée',
      badge: 'Hergé / Tintin Album',
      panelCount: 10,
      subtitle: '4 dense tiers alternating 2 and 3 subdivisions',
      desc: 'The gold standard of Franco-Belgian comic albums (Tintin, Blake & Mortimer). 10 clean panels in strict horizontal harmony with clear reading lines.',
      pacing: 'Dense, rich, architectural, clear line',
      tags: ['Bande Dessinee', 'European', 'Ligne Claire', 'Tintin', 'Album', '10-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Scene' }, { widthWeight: 1, label: 'Panel 2', role: 'Movement' }, { widthWeight: 1, label: 'Panel 3', role: 'Dialogue' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1.25, label: 'Panel 4', role: 'Action Wide' }, { widthWeight: 0.75, label: 'Panel 5', role: 'Close' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 6', role: 'Beat' }, { widthWeight: 1, label: 'Panel 7', role: 'Observation' }, { widthWeight: 1, label: 'Panel 8', role: 'Discovery' }] },
        { heightWeight: 1, panels: [{ widthWeight: 0.8, label: 'Panel 9', role: 'Peril' }, { widthWeight: 1.2, label: 'Panel 10', role: 'Cliffhanger' }] }
      ]
    },
    {
      id: 'clear_line_3_tier',
      name: 'Ligne Claire 3-Tier Adventure',
      category: 'european',
      categoryLabel: 'Bande Dessinée',
      badge: 'Moebius / Spirou',
      panelCount: 7,
      subtitle: 'Spacious 3 tiers with wide environmental panels',
      desc: 'A breathable European layout with room for lavish background art, architecture, and expressive character acting.',
      pacing: 'Expansive, fluid, richly detailed',
      tags: ['European', 'Ligne Claire', 'Moebius', 'Adventure', '7-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1.15, label: 'Panel 1', role: 'Wide Establishing' }, { widthWeight: 0.85, label: 'Panel 2', role: 'Detail' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 3', role: 'Action A' }, { widthWeight: 1, label: 'Panel 4', role: 'Reaction' }, { widthWeight: 1, label: 'Panel 5', role: 'Action B' }] },
        { heightWeight: 1, panels: [{ widthWeight: 0.85, label: 'Panel 6', role: 'Tension' }, { widthWeight: 1.15, label: 'Panel 7', role: 'Resolution' }] }
      ]
    },

    // --- 5. WEBCOMIC & DIGITAL ---
    {
      id: 'webcomic_vertical_stack',
      name: 'Vertical Webtoon Scroll Stack',
      category: 'webcomic',
      categoryLabel: 'Webcomic & Digital',
      badge: 'Digital Scroll',
      panelCount: 4,
      subtitle: '4 single-column panels tuned for vertical reading',
      desc: 'Streamlined single-column vertical flow with generous gutters. Tailored for mobile screens, webtoons, and tap-to-read platforms.',
      pacing: 'Smooth, downward eye-glide, focused',
      tags: ['Webcomic', 'Webtoon', 'Mobile', 'Scroll', 'Digital', '4-Panel'],
      tiers: [
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 1', role: 'Scroll Hook' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 2', role: 'Dialogue Beat' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 3', role: 'Focal Climax' }] },
        { heightWeight: 1, panels: [{ widthWeight: 1, label: 'Panel 4', role: 'Next Scroll Prompt' }] }
      ]
    },
    {
      id: 'asymmetric_dialogue',
      name: 'Asymmetric Dialogue & Detail',
      category: 'webcomic',
      categoryLabel: 'Webcomic & Digital',
      badge: 'Indie Graphic Novel',
      panelCount: 5,
      subtitle: 'Primary conversational master + 4 reactive beats',
      desc: 'Modern indie graphic novel favorite. One dominant narrative room panel alongside complementary tight detail panels.',
      pacing: 'Dynamic, conversational, cinematic intimacy',
      tags: ['Indie', 'Dialogue', 'Asymmetric', 'Graphic Novel', '5-Panel'],
      customLayout: 'asymmetric_dialogue'
    }
  ];

  function getLayoutPanels(layoutId, w, h, gutter = 12) {
    const template = COMIC_LAYOUT_CATALOG.find(t => t.id === layoutId) || COMIC_LAYOUT_CATALOG[1]; // default standard 6
    if (!template) return [];

    // Custom layout handlers:
    if (template.customLayout === 'splash_inset_2') {
      const insetW = Math.round(w * 0.28);
      const insetH = Math.round(h * 0.22);
      const margin = Math.round(gutter * 1.2);
      return [
        { x: 0, y: 0, w: w, h: h, label: 'Full Splash', role: 'Climax Key Art' },
        { x: w - insetW * 2 - margin - gutter, y: h - insetH - margin, w: insetW, h: insetH, label: 'Inset 1', role: 'Reaction Closeup' },
        { x: w - insetW - margin, y: h - insetH - margin, w: insetW, h: insetH, label: 'Inset 2', role: 'Dialogue Beat' }
      ];
    }

    if (template.customLayout === 'l_shaped_anchor') {
      const leftW = Math.round((w - gutter) * 0.42);
      const rightW = w - gutter - leftW;
      const rightTierH = (h - 2 * gutter) / 3;
      return [
        { x: 0, y: 0, w: leftW, h: h, label: 'Panel 1', role: 'Tall Anchor Figure' },
        { x: leftW + gutter, y: 0, w: rightW, h: rightTierH, label: 'Panel 2', role: 'Narrative Beat A' },
        { x: leftW + gutter, y: rightTierH + gutter, w: rightW, h: rightTierH, label: 'Panel 3', role: 'Dialogue B' },
        { x: leftW + gutter, y: 2 * (rightTierH + gutter), w: rightW, h: rightTierH, label: 'Panel 4', role: 'Action C' }
      ];
    }

    if (template.customLayout === 'action_diagonal') {
      const topH = (h - 2 * gutter) * 0.28;
      const midH = (h - 2 * gutter) * 0.44;
      const botH = (h - 2 * gutter) * 0.28;
      const midW1 = (w - gutter) * 0.54;
      const midW2 = w - gutter - midW1;
      const botW = (w - gutter) * 0.5;
      return [
        { x: 0, y: 0, w: w, h: topH, label: 'Panel 1', role: 'Establishing Wide' },
        { x: 0, y: topH + gutter, w: midW1, h: midH, label: 'Panel 2', role: 'Kinetic Strike' },
        { x: midW1 + gutter, y: topH + gutter, w: midW2, h: midH, label: 'Panel 3', role: 'Counter Attack' },
        { x: 0, y: topH + midH + 2 * gutter, w: botW, h: botH, label: 'Panel 4', role: 'Aftermath A' },
        { x: botW + gutter, y: topH + midH + 2 * gutter, w: botW, h: botH, label: 'Panel 5', role: 'Aftermath B' }
      ];
    }

    if (template.customLayout === 'manga_shonen_burst') {
      const topH = (h - 2 * gutter) * 0.26;
      const midH = (h - 2 * gutter) * 0.48;
      const botH = (h - 2 * gutter) * 0.26;
      const topW1 = (w - gutter) * 0.62;
      const topW2 = w - gutter - topW1;
      const botW1 = (w - gutter) * 0.38;
      const botW2 = w - gutter - botW1;
      return [
        { x: 0, y: 0, w: topW1, h: topH, label: 'Panel 1', role: 'Combat Setup' },
        { x: topW1 + gutter, y: 0, w: topW2, h: topH, label: 'Panel 2', role: 'Eye Stare' },
        { x: 0, y: topH + gutter, w: w, h: midH, label: 'Panel 3', role: 'Shonen Slash Climax' },
        { x: 0, y: topH + midH + 2 * gutter, w: botW1, h: botH, label: 'Panel 4', role: 'Impact Shock' },
        { x: botW1 + gutter, y: topH + midH + 2 * gutter, w: botW2, h: botH, label: 'Panel 5', role: 'Landing Stance' }
      ];
    }

    if (template.customLayout === 'manga_shojo_cascade') {
      const p1W = (w - gutter) * 0.62;
      const p2W = (w - gutter) * 0.38;
      const p3W = (w - gutter) * 0.42;
      const p4W = (w - gutter) * 0.58;
      const topH = (h - gutter) * 0.52;
      const botH = (h - gutter) * 0.48;
      return [
        { x: 0, y: 0, w: p1W, h: topH, label: 'Panel 1', role: 'Emotional Gaze' },
        { x: p1W + gutter, y: 0, w: p2W, h: topH, label: 'Panel 2', role: 'Flutter / Detail' },
        { x: 0, y: topH + gutter, w: p3W, h: botH, label: 'Panel 3', role: 'Inner Monologue' },
        { x: p3W + gutter, y: topH + gutter, w: p4W, h: botH, label: 'Panel 4', role: 'Gentle Horizon' }
      ];
    }

    if (template.customLayout === 'asymmetric_dialogue') {
      const topH = (h - gutter) * 0.58;
      const botH = (h - gutter) * 0.42;
      const topW1 = (w - gutter) * 0.64;
      const topW2 = w - gutter - topW1;
      const botW1 = (w - 2 * gutter) * 0.33;
      const botW2 = (w - 2 * gutter) * 0.34;
      const botW3 = (w - 2 * gutter) * 0.33;
      return [
        { x: 0, y: 0, w: topW1, h: topH, label: 'Panel 1', role: 'Master Room Shot' },
        { x: topW1 + gutter, y: 0, w: topW2, h: topH, label: 'Panel 2', role: 'Intimate Reaction' },
        { x: 0, y: topH + gutter, w: botW1, h: botH, label: 'Panel 3', role: 'Beat A' },
        { x: botW1 + gutter, y: topH + gutter, w: botW2, h: botH, label: 'Panel 4', role: 'Beat B' },
        { x: botW1 + botW2 + 2 * gutter, y: topH + gutter, w: botW3, h: botH, label: 'Panel 5', role: 'Closer' }
      ];
    }

    // Standard Tier-based calculation:
    const numTiers = template.tiers.length;
    const totalGutterV = (numTiers - 1) * gutter;
    const availH = Math.max(10, h - totalGutterV);
    const sumHeightWeight = template.tiers.reduce((acc, t) => acc + (t.heightWeight || 1), 0);

    const panels = [];
    let curY = 0;

    template.tiers.forEach((tier, tIdx) => {
      const tierH = Math.round(( (tier.heightWeight || 1) / sumHeightWeight ) * availH);
      const numPanels = tier.panels.length;
      const totalGutterH = (numPanels - 1) * gutter;
      const availW = Math.max(10, w - totalGutterH);
      const sumWidthWeight = tier.panels.reduce((acc, p) => acc + (p.widthWeight || 1), 0);

      let curX = 0;
      tier.panels.forEach((p, pIdx) => {
        const isLast = (pIdx === numPanels - 1);
        const panelW = isLast ? (w - curX) : Math.round(( (p.widthWeight || 1) / sumWidthWeight ) * availW);

        panels.push({
          x: curX,
          y: curY,
          w: Math.max(4, panelW),
          h: Math.max(4, tierH),
          label: p.label || `Panel ${panels.length + 1}`,
          role: p.role || 'Narrative Beat'
        });

        curX += panelW + gutter;
      });

      curY += tierH + gutter;
    });

    return panels;
  }

  function getPagePanels(page, targetW, targetH, gutter = 12) {
    if (!page) return [];
    const aspect = targetH / targetW;
    const refW = 1000;
    const refH = Math.round(refW * aspect);

    // If page has customized panels:
    if (Array.isArray(page.panels) && page.panels.length > 0) {
      const scaleX = targetW / refW;
      const scaleY = targetH / refH;
      return page.panels.map(p => ({
        id: p.id,
        x: Math.round(p.x * scaleX),
        y: Math.round(p.y * scaleY),
        w: Math.max(4, Math.round(p.w * scaleX)),
        h: Math.max(4, Math.round(p.h * scaleY)),
        label: p.label,
        role: p.role,
        bgColor: p.bgColor || null,
        borderColor: p.borderColor || null,
        shape: p.shape || 'rect',
        cornerRadius: p.cornerRadius || 16,
        texts: Array.isArray(p.texts) ? p.texts : [],
        characters: Array.isArray(p.characters) ? p.characters : []
      }));
    }

    // Otherwise calculate dynamically from layout catalog:
    const layoutId = page.layout || 'classic_6_grid';
    const rawPanels = getLayoutPanels(layoutId, targetW, targetH, gutter);
    return rawPanels.map(p => ({
      ...p,
      bgColor: null,
      borderColor: null,
      shape: 'rect',
      cornerRadius: 16,
      texts: [],
      characters: []
    }));
  }

  function findNeighborPanels(targetIdx, panels, gutter = 12) {
    const target = panels[targetIdx];
    if (!target) return [];
    const tol = Math.max(gutter * 2.8, 32);
    const neighbors = [];

    panels.forEach((p, idx) => {
      if (idx === targetIdx) return;

      // Horizontal overlap
      const hOverlap = Math.min(target.x + target.w, p.x + p.w) - Math.max(target.x, p.x);
      // Vertical overlap
      const vOverlap = Math.min(target.y + target.h, p.y + p.h) - Math.max(target.y, p.y);

      // Right neighbor
      if (Math.abs(p.x - (target.x + target.w)) <= tol && vOverlap > 5) {
        neighbors.push({ index: idx, panel: p, direction: 'Right', label: `Merge Right with ${p.label || ('Panel ' + (idx + 1))}` });
      }
      // Left neighbor
      else if (Math.abs(target.x - (p.x + p.w)) <= tol && vOverlap > 5) {
        neighbors.push({ index: idx, panel: p, direction: 'Left', label: `Merge Left with ${p.label || ('Panel ' + (idx + 1))}` });
      }
      // Below neighbor
      else if (Math.abs(p.y - (target.y + target.h)) <= tol && hOverlap > 5) {
        neighbors.push({ index: idx, panel: p, direction: 'Below', label: `Merge Down with ${p.label || ('Panel ' + (idx + 1))}` });
      }
      // Above neighbor
      else if (Math.abs(target.y - (p.y + p.h)) <= tol && hOverlap > 5) {
        neighbors.push({ index: idx, panel: p, direction: 'Above', label: `Merge Up with ${p.label || ('Panel ' + (idx + 1))}` });
      }
    });

    // Fallback: If no strict adjacent edge found (e.g. diagonal/asymmetric), allow merging with any candidate panel
    if (neighbors.length === 0 && panels.length > 1) {
      panels.forEach((p, idx) => {
        if (idx === targetIdx) return;
        neighbors.push({ index: idx, panel: p, direction: 'Adjacent', label: `Merge with ${p.label || ('Panel ' + (idx + 1))}` });
      });
    }

    return neighbors;
  }

  function getLayoutPreviewSvg(layoutId, w = 160, h = 224) {
    const panels = getLayoutPanels(layoutId, w - 16, h - 16, 4);
    const template = COMIC_LAYOUT_CATALOG.find(t => t.id === layoutId) || COMIC_LAYOUT_CATALOG[1];
    const cat = template ? template.category : 'classic';

    // Distinct accent colors per style category
    let strokeColor = '#818cf8'; // classic
    if (cat === 'superhero') strokeColor = '#38bdf8';
    else if (cat === 'manga') strokeColor = '#ec4899';
    else if (cat === 'european') strokeColor = '#10b981';
    else if (cat === 'webcomic') strokeColor = '#f59e0b';

    let panelShapes = '';
    panels.forEach((p, idx) => {
      panelShapes += `
        <rect x="${(p.x + 8).toFixed(1)}" y="${(p.y + 8).toFixed(1)}" width="${p.w.toFixed(1)}" height="${p.h.toFixed(1)}" rx="2" fill="#1e293b" stroke="${strokeColor}" stroke-width="1.4" opacity="0.9"/>
        <text x="${(p.x + 8 + p.w / 2).toFixed(1)}" y="${(p.y + 8 + p.h / 2 + 3).toFixed(1)}" font-family="system-ui, -apple-system, sans-serif" font-size="${Math.min(9, Math.max(6, Math.round(p.h * 0.22)))}" font-weight="700" fill="#94a3b8" text-anchor="middle" opacity="0.85">${idx + 1}</text>
      `;
    });

    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" style="background:#090d16; border-radius:4px; box-sizing:border-box;">
      <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="3" fill="#0f172a" stroke="#334155" stroke-width="1"/>
      ${panelShapes}
    </svg>`;
  }

  /* ==========================================================================
     System Library Assets Definition (Built-in Assets & Human Models)
     ========================================================================== */
  const SYSTEM_LIBRARY_ASSETS = [
    // --- Category: Human Models (European Graphic Novel Blank-Slate Models • Zero Generative AI) ---
    {
      id: 'sys_model_female',
      category: 'human-models',
      name: 'Female',
      subtitle: 'European graphic novel blank-slate female model (Frontal • Neutral)',
      archetype: 'slender',
      gender: 'female',
      heightCm: 168,
      legLength: 100,
      armLength: 100,
      headLength: 100,
      headWidth: 100,
      earLength: 100,
      earWidth: 100,
      neckLength: 100,
      neckWidth: 100,
      upperArmLength: 100,
      upperArmWidth: 100,
      forearmLength: 100,
      forearmWidth: 100,
      handLength: 100,
      handWidth: 100,
      chestSize: 100,
      breastSize: 100,
      waistSize: 100,
      lowerAbdomenSize: 100,
      hipSize: 100,
      thighSize: 100,
      calfSize: 100,
      footSize: 100,
      skinColor: '#f3cfb6',
      eyeColor: '#3b82f6',
      pose: 'frontal_neutral',
      proportions: '7.5 Heads • Adjustable Proportions & Body Details (20%–300%)',
      themeColor: '#ec4899',
      tags: ['Female', 'European BD', 'Blank Slate', 'Adjustable Proportions', 'Human-Made'],
      description: 'Blank-slate 2D female human model in European graphic novel (Bande Dessinée) style. Standing straight forward with hands by her sides and a calm neutral expression. Fully adjustable height, leg/arm length, head, ear, neck, upper arm, forearm, hand, chest, breast, waist, lower abdomen, hip, thigh, calf, foot size (20%–300%), skin color, and eye color.',
      anatomicalNotes: 'Pose: Frontal Orthographic • Hands by Sides • Neutral Expression. Adjustable stature, limb lengths, and granular body part details (20%–300%).',
      specs: { build: 'Female Blank Slate', style: 'European Graphic Novel (BD)', pose: 'Frontal • Hands by Sides • Neutral', engine: 'Algorithmic Vector (No AI)' }
    },
    {
      id: 'sys_model_male',
      category: 'human-models',
      name: 'Male',
      subtitle: 'European graphic novel blank-slate male model (Frontal • Neutral)',
      archetype: 'athletic',
      gender: 'male',
      heightCm: 180,
      legLength: 100,
      armLength: 100,
      headLength: 100,
      headWidth: 100,
      earLength: 100,
      earWidth: 100,
      neckLength: 100,
      neckWidth: 100,
      upperArmLength: 100,
      upperArmWidth: 100,
      forearmLength: 100,
      forearmWidth: 100,
      handLength: 100,
      handWidth: 100,
      chestSize: 100,
      breastSize: 100,
      waistSize: 100,
      lowerAbdomenSize: 100,
      hipSize: 100,
      thighSize: 100,
      calfSize: 100,
      footSize: 100,
      skinColor: '#e5b899',
      eyeColor: '#5c4033',
      pose: 'frontal_neutral',
      proportions: '7.8 Heads • Adjustable Proportions & Body Details (20%–300%)',
      themeColor: '#6366f1',
      tags: ['Male', 'European BD', 'Blank Slate', 'Adjustable Proportions', 'Human-Made'],
      description: 'Blank-slate 2D male human model in European graphic novel (Bande Dessinée) style. Standing straight forward with hands by his sides and a calm neutral expression. Fully adjustable height, leg/arm length, head, ear, upper arm, forearm, hand, chest, breast/pectoral, waist, lower abdomen, hip, thigh, calf, foot size (20%–300%), skin color, and eye color.',
      anatomicalNotes: 'Pose: Frontal Orthographic • Hands by Sides • Neutral Expression. Adjustable stature, limb lengths, and granular body part details (20%–300%).',
      specs: { build: 'Male Blank Slate', style: 'European Graphic Novel (BD)', pose: 'Frontal • Hands by Sides • Neutral', engine: 'Algorithmic Vector (No AI)' }
    },
    // --- Category: Layout Templates (18 Authentic Comic Traditions) ---
    ...COMIC_LAYOUT_CATALOG.map(t => ({
      id: `sys_layout_${t.id}`,
      layoutId: t.id,
      category: 'layouts',
      name: t.name,
      subtitle: t.subtitle,
      badge: t.badge,
      panelCount: t.panelCount,
      tags: [t.categoryLabel, `${t.panelCount} Panels`, ...(t.tags || [])],
      description: t.desc
    })),
    // --- Category: Comic SFX & Speech Bubbles ---
    {
      id: 'sys_sfx_boom',
      category: 'sfx',
      name: 'Action SFX: BOOM!',
      subtitle: 'Explosive impact lettering with blast burst',
      tags: ['SFX', 'Explosion', 'Action', 'Lettering'],
      description: 'High-impact explosive sound effect vector with jagged starburst backing.'
    },
    {
      id: 'sys_sfx_crash',
      category: 'sfx',
      name: 'Impact SFX: CRASH!',
      subtitle: 'Shatter impact with debris lines',
      tags: ['SFX', 'Impact', 'Debris', 'Action'],
      description: 'Dynamic comic collision sound effect with directional speed lines.'
    },
    {
      id: 'sys_bubble_dialogue',
      category: 'sfx',
      name: 'Standard Dialogue Oval Bubble',
      subtitle: 'Clean vector speech oval with tail pointer',
      tags: ['Dialogue', 'Bubble', 'Speech', 'Clean'],
      description: 'Hand-tailored vector comic dialogue balloon with directional tail.'
    },
    {
      id: 'sys_bubble_shout',
      category: 'sfx',
      name: 'Jagged Shout / Burst Balloon',
      subtitle: 'High intensity shouting / battle cry bubble',
      tags: ['Shout', 'Action', 'Yell', 'Intense'],
      description: 'Multi-point starburst speech balloon for shouting, announcements, or shock.'
    },
    // --- Category: Backgrounds & Scenery ---
    {
      id: 'sys_bg_speedlines',
      category: 'backgrounds',
      name: 'Manga Radial Speedlines',
      subtitle: 'Focus burst lines for high-velocity action',
      tags: ['Manga', 'Speed', 'Action', 'Focus'],
      description: 'Dramatic converging focus lines drawing the reader\'s eye directly to the focal subject.'
    },
    {
      id: 'sys_bg_city_skyline',
      category: 'backgrounds',
      name: 'Noir Metropolis Skyline',
      subtitle: 'Silhouette skyscrapers with lit window grids',
      tags: ['City', 'Noir', 'Metropolis', 'Urban'],
      description: 'Moody architectural silhouette skyline for urban crime, superhero patrols, and night scenes.'
    },
    {
      id: 'sys_bg_galaxy',
      category: 'backgrounds',
      name: 'Deep Cosmos & Nebula Burst',
      subtitle: 'Starfield with interstellar nebula glow',
      tags: ['Cosmic', 'Space', 'Sci-Fi', 'Starfield'],
      description: 'Deep space vector backdrop with twinkling stars and vibrant interstellar gradients.'
    },
    // --- Category: Textures & Screentones ---
    {
      id: 'sys_tex_halftone_dot',
      category: 'textures',
      name: 'Classic Halftone 40% Screentone',
      subtitle: 'Authentic comic print dot matrix pattern',
      tags: ['Screentone', 'Halftone', 'Vintage', 'Print'],
      description: 'Authentic 40% dot density screentone pattern replicating vintage comic mechanical printing.'
    },
    {
      id: 'sys_tex_crosshatch',
      category: 'textures',
      name: 'Cross-Hatch Noir Shading',
      subtitle: 'Dynamic ink shadow rendering texture',
      tags: ['Crosshatch', 'Noir', 'Ink', 'Shadow'],
      description: 'Dense architectural cross-hatching for dramatic shadows, noir lighting, and depth.'
    }
  ];

  function createDefaultProject(title = 'My Graphic Novel', presetKey = 'us-comic', customWidth = 800, customHeight = 1240) {
    const preset = SIZE_PRESETS[presetKey] || SIZE_PRESETS['us-comic'];
    const width = presetKey === 'custom' ? (parseInt(customWidth, 10) || 800) : preset.width;
    const height = presetKey === 'custom' ? (parseInt(customHeight, 10) || 1240) : preset.height;

    const initialPage = createDefaultPage(1);
    return {
      id: generateId('proj'),
      title,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      settings: {
        preset: presetKey,
        width,
        height,
        unit: 'px'
      },
      defaults: {
        border: createDefaultBorder('standard'),
        background: createDefaultBackground()
      },
      publication: createDefaultPublication(),
      imageQuality: createDefaultImageQuality('high'),
      characters: [],
      pages: [initialPage]
    };
  }

  /* ==========================================================================
     Database Layer (IndexedDB with LocalStorage Fallback)
     ========================================================================== */
  let dbPromise = null;
  let useFallbackStorage = false;

  function openDB() {
    if (useFallbackStorage || !window.indexedDB) {
      return Promise.reject(new Error('IndexedDB not supported or failed'));
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('projectId', 'projectId', { unique: false });
            store.createIndex('category', 'category', { unique: false });
            store.createIndex('createdAt', 'createdAt', { unique: false });
          }
        };
        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = (event) => {
          console.warn('IndexedDB unavailable, falling back to localStorage:', event.target.error);
          useFallbackStorage = true;
          reject(event.target.error);
        };
      } catch (err) {
        useFallbackStorage = true;
        reject(err);
      }
    });

    return dbPromise;
  }

  function getFallbackAssets() {
    try {
      const data = localStorage.getItem(ASSETS_LOCAL_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  function saveFallbackAssets(list) {
    try {
      localStorage.setItem(ASSETS_LOCAL_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('LocalStorage quota exceeded for fallback assets:', e);
    }
  }

  async function dbSaveAsset(asset) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(asset);
        request.onsuccess = () => resolve(asset);
        request.onerror = (e) => reject(e.target.error);
      });
    } catch (err) {
      const all = getFallbackAssets();
      const existingIdx = all.findIndex(a => a.id === asset.id);
      if (existingIdx !== -1) {
        all[existingIdx] = asset;
      } else {
        all.push(asset);
      }
      saveFallbackAssets(all);
      return asset;
    }
  }

  async function dbGetProjectAssets(projectId) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const index = store.index('projectId');
        const request = index.getAll(IDBKeyRange.only(projectId));
        request.onsuccess = () => {
          const items = request.result || [];
          items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          resolve(items);
        };
        request.onerror = (e) => reject(e.target.error);
      });
    } catch (err) {
      const all = getFallbackAssets();
      const filtered = all.filter(a => a.projectId === projectId);
      filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      return filtered;
    }
  }

  async function dbDeleteAsset(assetId) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(assetId);
        request.onsuccess = () => resolve(true);
        request.onerror = (e) => reject(e.target.error);
      });
    } catch (err) {
      const all = getFallbackAssets().filter(a => a.id !== assetId);
      saveFallbackAssets(all);
      return true;
    }
  }

  async function dbDeleteProjectAssets(projectId) {
    try {
      const db = await openDB();
      const assets = await dbGetProjectAssets(projectId);
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        assets.forEach(a => store.delete(a.id));
        tx.oncomplete = () => resolve(true);
      });
    } catch (err) {
      const all = getFallbackAssets().filter(a => a.projectId !== projectId);
      saveFallbackAssets(all);
      return true;
    }
  }

  /* ==========================================================================
     Store / State Layer
     ========================================================================== */
  class NovelStore {
    constructor() {
      this.listeners = new Set();
      this.state = this.loadState();
    }

    loadState() {
      try {
        const serialized = localStorage.getItem(STORAGE_KEY);
        if (serialized) {
          const parsed = JSON.parse(serialized);
          if (parsed.projects && parsed.projects.length > 0) {
            parsed.projects.forEach(p => {
              if (!p.settings) {
                p.settings = {
                  preset: 'us-comic',
                  width: 800,
                  height: 1240,
                  unit: 'px'
                };
              }
              if (!p.defaults) {
                p.defaults = {
                  border: createDefaultBorder('standard'),
                  background: createDefaultBackground()
                };
              }
              if (!p.publication) {
                p.publication = createDefaultPublication();
              }
              if (!p.imageQuality) {
                p.imageQuality = createDefaultImageQuality('high');
              }
              if (!Array.isArray(p.characters)) {
                p.characters = [];
              }
              if (p.pages) {
                p.pages.forEach(pg => {
                  if (pg.useProjectDefaultBorder === undefined) {
                    pg.useProjectDefaultBorder = true;
                  }
                  if (pg.useProjectDefaultBackground === undefined) {
                    pg.useProjectDefaultBackground = true;
                  }
                });
              }
            });
            return parsed;
          }
        }
      } catch (e) {
        console.warn('Initializing default project state:', e);
      }

      const defaultProj = createDefaultProject('Chronicles of Tomorrow', 'us-comic');
      return {
        activeProjectId: defaultProj.id,
        activePageId: defaultProj.pages[0].id,
        projects: [defaultProj]
      };
    }

    saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        this.notify();
      } catch (e) {
        console.error('Error saving state:', e);
      }
    }

    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }

    notify() {
      for (const listener of this.listeners) {
        try {
          listener(this.state);
        } catch (err) {
          console.error('Listener error:', err);
        }
      }
    }

    getProjects() {
      return this.state.projects;
    }

    getActiveProject() {
      const proj = this.state.projects.find(p => p.id === this.state.activeProjectId);
      return proj || this.state.projects[0];
    }

    getActivePage() {
      const project = this.getActiveProject();
      if (!project || !project.pages || project.pages.length === 0) return null;
      const page = project.pages.find(p => p.id === this.state.activePageId);
      return page || project.pages[0];
    }

    setActiveProject(projectId) {
      const target = this.state.projects.find(p => p.id === projectId);
      if (!target) return;
      this.state.activeProjectId = projectId;
      this.state.activePageId = target.pages[0]?.id || null;
      this.saveState();
    }

    createProject(title = 'Untitled Graphic Novel', presetKey = 'us-comic', customWidth = 800, customHeight = 1240) {
      const trimmedTitle = title.trim() || 'Untitled Graphic Novel';
      const newProj = createDefaultProject(trimmedTitle, presetKey, customWidth, customHeight);
      this.state.projects.unshift(newProj);
      this.state.activeProjectId = newProj.id;
      this.state.activePageId = newProj.pages[0].id;
      this.saveState();
      return newProj;
    }

    updateProjectSettingsAndDefaults(projectId, { defaults, settings, publication, imageQuality } = {}) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project) return;

      if (!project.defaults) {
        project.defaults = {
          border: createDefaultBorder('standard'),
          background: createDefaultBackground()
        };
      }

      if (defaults) {
        if (defaults.border) {
          project.defaults.border = JSON.parse(JSON.stringify(defaults.border));
        }
        if (defaults.background) {
          project.defaults.background = JSON.parse(JSON.stringify(defaults.background));
        }
      }

      if (settings) {
        project.settings = {
          ...project.settings,
          ...settings
        };
      }

      if (publication) {
        project.publication = {
          ...project.publication,
          ...publication
        };
      }

      if (imageQuality) {
        project.imageQuality = JSON.parse(JSON.stringify(imageQuality));
      }

      // CRITICAL INHERITANCE RULE:
      // When project settings are applied, they are NOT applied to pages that have an option selected (overridden).
      // Pages with useProjectDefaultBorder: true and useProjectDefaultBackground: true dynamically reflect
      // project.defaults via getEffectivePageBorder() and getEffectivePageBackground().
      // Pages with useProjectDefaultBorder: false or useProjectDefaultBackground: false retain their custom settings.
      project.updatedAt = Date.now();
      this.saveState();
    }

    updatePageSettings(pageId, pageSettings) {
      const project = this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;

      // Setting Type 1: Page Border
      if (pageSettings.useProjectDefaultBorder !== undefined) {
        page.useProjectDefaultBorder = !!pageSettings.useProjectDefaultBorder;
        if (page.useProjectDefaultBorder) {
          page.border = null; // matches project default
        } else if (pageSettings.border) {
          page.border = JSON.parse(JSON.stringify(pageSettings.border));
        }
      }

      // Setting Type 2: Page Background Color
      if (pageSettings.useProjectDefaultBackground !== undefined) {
        page.useProjectDefaultBackground = !!pageSettings.useProjectDefaultBackground;
        if (page.useProjectDefaultBackground) {
          page.background = null; // matches project default
        } else if (pageSettings.background) {
          page.background = JSON.parse(JSON.stringify(pageSettings.background));
        }
      }

      project.updatedAt = Date.now();
      this.saveState();
    }

    matchPageToProjectDefaults(pageId) {
      const project = this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;

      page.useProjectDefaultBorder = true;
      page.border = null;
      page.useProjectDefaultBackground = true;
      page.background = null;

      project.updatedAt = Date.now();
      this.saveState();
    }

    clearPageSettingOverrides(projectId, settingType = 'all', newDefaults = null) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return { borderCleared: 0, bgCleared: 0 };

      if (!project.defaults) {
        project.defaults = {
          border: createDefaultBorder('standard'),
          background: createDefaultBackground()
        };
      }

      if (newDefaults) {
        if ((settingType === 'border' || settingType === 'all') && newDefaults.border) {
          project.defaults.border = JSON.parse(JSON.stringify(newDefaults.border));
        }
        if ((settingType === 'background' || settingType === 'all') && newDefaults.background) {
          project.defaults.background = JSON.parse(JSON.stringify(newDefaults.background));
        }
      }

      let borderCleared = 0;
      let bgCleared = 0;

      project.pages.forEach(page => {
        if (settingType === 'border' || settingType === 'all') {
          if (page.useProjectDefaultBorder === false || page.border !== null) {
            page.useProjectDefaultBorder = true;
            page.border = null;
            borderCleared++;
          }
        }
        if (settingType === 'background' || settingType === 'all') {
          if (page.useProjectDefaultBackground === false || page.background !== null) {
            page.useProjectDefaultBackground = true;
            page.background = null;
            bgCleared++;
          }
        }
      });

      project.updatedAt = Date.now();
      this.saveState();
      return { borderCleared, bgCleared };
    }

    renameProject(projectId, newTitle) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project) return;
      const cleanTitle = newTitle.trim();
      if (!cleanTitle) return;
      project.title = cleanTitle;
      project.updatedAt = Date.now();
      this.saveState();
    }

    async deleteProject(projectId) {
      try {
        await dbDeleteProjectAssets(projectId);
      } catch (e) {
        console.warn('Asset deletion error:', e);
      }

      if (this.state.projects.length <= 1) {
        const fresh = createDefaultProject('Untitled Graphic Novel');
        this.state.projects = [fresh];
        this.state.activeProjectId = fresh.id;
        this.state.activePageId = fresh.pages[0].id;
      } else {
        this.state.projects = this.state.projects.filter(p => p.id !== projectId);
        if (this.state.activeProjectId === projectId) {
          this.state.activeProjectId = this.state.projects[0].id;
          this.state.activePageId = this.state.projects[0].pages[0]?.id || null;
        }
      }
      this.saveState();
    }

    duplicateProject(projectId) {
      const source = this.state.projects.find(p => p.id === projectId);
      if (!source) return null;
      const copy = JSON.parse(JSON.stringify(source));
      copy.id = generateId('proj');
      copy.title = `${source.title} (Copy)`;
      copy.createdAt = Date.now();
      copy.updatedAt = Date.now();
      if (copy.pages) {
        copy.pages.forEach((pg, idx) => {
          pg.id = generateId('page');
          pg.pageNumber = idx + 1;
        });
      }
      if (copy.characters) {
        copy.characters.forEach(char => {
          char.id = generateId('char');
          char.assetId = null;
        });
      }
      this.state.projects.unshift(copy);
      this.saveState();
      return copy;
    }

    getProjectStats() {
      const totalProjects = this.state.projects.length;
      let totalPages = 0;
      let totalCharacters = 0;
      this.state.projects.forEach(p => {
        totalPages += (p.pages ? p.pages.length : 0);
        totalCharacters += (p.characters ? p.characters.length : 0);
      });
      return { totalProjects, totalPages, totalCharacters };
    }

    addPage(projectId = this.state.activeProjectId, options = {}) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project) return null;

      let newPage;
      if (options.duplicatePageId) {
        const sourcePage = project.pages.find(p => p.id === options.duplicatePageId);
        newPage = createDefaultPage(1, {
          title: `${sourcePage ? sourcePage.title : 'Page'} (Copy)`,
          useProjectDefaultBorder: sourcePage ? sourcePage.useProjectDefaultBorder : true,
          border: (sourcePage && !sourcePage.useProjectDefaultBorder && sourcePage.border) ? JSON.parse(JSON.stringify(sourcePage.border)) : null,
          useProjectDefaultBackground: sourcePage ? sourcePage.useProjectDefaultBackground : true,
          background: (sourcePage && !sourcePage.useProjectDefaultBackground && sourcePage.background) ? JSON.parse(JSON.stringify(sourcePage.background)) : null,
          panels: sourcePage?.panels || []
        });
      } else {
        newPage = createDefaultPage(project.pages.length + 1, {
          useProjectDefaultBorder: true,
          useProjectDefaultBackground: true
        });
      }

      if (options.insertAfterId) {
        const insertIndex = project.pages.findIndex(p => p.id === options.insertAfterId);
        if (insertIndex !== -1) {
          project.pages.splice(insertIndex + 1, 0, newPage);
        } else {
          project.pages.push(newPage);
        }
      } else {
        project.pages.push(newPage);
      }

      project.pages.forEach((p, idx) => {
        p.pageNumber = idx + 1;
        p.title = `Page ${idx + 1}`;
      });

      project.updatedAt = Date.now();
      this.state.activePageId = newPage.id;
      this.saveState();
      return newPage;
    }

    deletePage(pageId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project || project.pages.length <= 1) return false;

      const deleteIndex = project.pages.findIndex(p => p.id === pageId);
      if (deleteIndex === -1) return false;

      project.pages.splice(deleteIndex, 1);

      project.pages.forEach((page, idx) => {
        page.pageNumber = idx + 1;
        page.title = `Page ${idx + 1}`;
      });

      project.updatedAt = Date.now();

      if (this.state.activePageId === pageId) {
        const nextIndex = Math.min(deleteIndex, project.pages.length - 1);
        this.state.activePageId = project.pages[nextIndex].id;
      }

      this.saveState();
      return true;
    }

    reorderPage(fromIndex, toIndex, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project || !Array.isArray(project.pages) || project.pages.length <= 1) return false;
      if (
        fromIndex < 0 || fromIndex >= project.pages.length ||
        toIndex < 0 || toIndex >= project.pages.length ||
        fromIndex === toIndex
      ) {
        return false;
      }

      const [movedPage] = project.pages.splice(fromIndex, 1);
      project.pages.splice(toIndex, 0, movedPage);

      project.pages.forEach((page, idx) => {
        page.pageNumber = idx + 1;
        page.title = `Page ${idx + 1}`;
      });

      project.updatedAt = Date.now();
      this.saveState();
      return true;
    }

    setActivePage(pageId) {
      const project = this.getActiveProject();
      if (!project) return;
      const exists = project.pages.some(p => p.id === pageId);
      if (exists) {
        this.state.activePageId = pageId;
        this.saveState();
      }
    }

    setPageLayout(pageId, layoutId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      page.layout = layoutId;
      page.panels = [];
      project.updatedAt = Date.now();
      this.saveState();
    }

    setPageGutter(pageId, gutterSize, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      page.gutterSize = parseInt(gutterSize, 10);
      if (isNaN(page.gutterSize)) page.gutterSize = 12;
      project.updatedAt = Date.now();
      this.saveState();
    }

    setAllPagesLayout(layoutId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      project.pages.forEach(p => {
        p.layout = layoutId;
        p.panels = [];
      });
      project.updatedAt = Date.now();
      this.saveState();
    }

    ensurePagePanels(page, refW = 1000, refH = 1550, gutter = 12) {
      if (!page) return [];
      if (!Array.isArray(page.panels) || page.panels.length === 0) {
        const layoutId = page.layout || 'classic_6_grid';
        const rawPanels = getLayoutPanels(layoutId, refW, refH, gutter);
        page.panels = rawPanels.map((p, idx) => ({
          id: generateId('pnl'),
          x: p.x,
          y: p.y,
          w: p.w,
          h: p.h,
          label: p.label || `Panel ${idx + 1}`,
          role: p.role || 'Narrative Beat',
          bgColor: null,
          borderColor: null,
          shape: 'rect',
          cornerRadius: 16,
          texts: []
        }));
      }
      return page.panels;
    }

    setPanelBgColor(pageId, panelIndex, bgColor, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      if (page.panels[panelIndex]) {
        page.panels[panelIndex].bgColor = bgColor || '';
        project.updatedAt = Date.now();
        this.saveState();
      }
    }

    setPanelBorderColor(pageId, panelIndex, borderColor, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      if (page.panels[panelIndex]) {
        page.panels[panelIndex].borderColor = borderColor || '';
        project.updatedAt = Date.now();
        this.saveState();
      }
    }

    setPanelShape(pageId, panelIndex, shape, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      if (page.panels[panelIndex]) {
        page.panels[panelIndex].shape = shape || 'rect';
        project.updatedAt = Date.now();
        this.saveState();
      }
    }

    splitPanel(pageId, panelIndex, splitType, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      const gutter = page.gutterSize !== undefined ? page.gutterSize : 12;
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), gutter);
      const target = page.panels[panelIndex];
      if (!target) return;

      const subPanels = [];
      const parentLabel = target.label || `Panel ${panelIndex + 1}`;
      const parentShape = target.shape || 'rect';
      const parentBg = target.bgColor || null;

      if (splitType === 'half-vertical') {
        const w1 = Math.max(10, Math.floor((target.w - gutter) / 2));
        const w2 = Math.max(10, target.w - gutter - w1);
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y,
          w: w1,
          h: target.h,
          label: `${parentLabel} L`,
          role: 'Left Split',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x + w1 + gutter,
          y: target.y,
          w: w2,
          h: target.h,
          label: `${parentLabel} R`,
          role: 'Right Split',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
      } else if (splitType === 'half-horizontal') {
        const h1 = Math.max(10, Math.floor((target.h - gutter) / 2));
        const h2 = Math.max(10, target.h - gutter - h1);
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y,
          w: target.w,
          h: h1,
          label: `${parentLabel} Top`,
          role: 'Top Split',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y + h1 + gutter,
          w: target.w,
          h: h2,
          label: `${parentLabel} Bot`,
          role: 'Bottom Split',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
      } else if (splitType === 'thirds-vertical') {
        const availW = Math.max(30, target.w - 2 * gutter);
        const colW = Math.max(10, Math.floor(availW / 3));
        const w3 = Math.max(10, target.w - 2 * gutter - 2 * colW);
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y,
          w: colW,
          h: target.h,
          label: `${parentLabel} A`,
          role: 'Tier 1/3',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x + colW + gutter,
          y: target.y,
          w: colW,
          h: target.h,
          label: `${parentLabel} B`,
          role: 'Tier 2/3',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x + 2 * (colW + gutter),
          y: target.y,
          w: w3,
          h: target.h,
          label: `${parentLabel} C`,
          role: 'Tier 3/3',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
      } else if (splitType === 'thirds-horizontal') {
        const availH = Math.max(30, target.h - 2 * gutter);
        const rowH = Math.max(10, Math.floor(availH / 3));
        const h3 = Math.max(10, target.h - 2 * gutter - 2 * rowH);
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y,
          w: target.w,
          h: rowH,
          label: `${parentLabel} A`,
          role: 'Tier 1/3',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y + rowH + gutter,
          w: target.w,
          h: rowH,
          label: `${parentLabel} B`,
          role: 'Tier 2/3',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y + 2 * (rowH + gutter),
          w: target.w,
          h: h3,
          label: `${parentLabel} C`,
          role: 'Tier 3/3',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
      } else if (splitType === 'grid-2x2') {
        const w1 = Math.max(10, Math.floor((target.w - gutter) / 2));
        const w2 = Math.max(10, target.w - gutter - w1);
        const h1 = Math.max(10, Math.floor((target.h - gutter) / 2));
        const h2 = Math.max(10, target.h - gutter - h1);
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y,
          w: w1,
          h: h1,
          label: `${parentLabel} TL`,
          role: 'Quad Top-Left',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x + w1 + gutter,
          y: target.y,
          w: w2,
          h: h1,
          label: `${parentLabel} TR`,
          role: 'Quad Top-Right',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x,
          y: target.y + h1 + gutter,
          w: w1,
          h: h2,
          label: `${parentLabel} BL`,
          role: 'Quad Bottom-Left',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
        subPanels.push({
          id: generateId('pnl'),
          x: target.x + w1 + gutter,
          y: target.y + h1 + gutter,
          w: w2,
          h: h2,
          label: `${parentLabel} BR`,
          role: 'Quad Bottom-Right',
          bgColor: parentBg,
          shape: parentShape,
          cornerRadius: target.cornerRadius || 16
        });
      }

      if (subPanels.length > 0) {
        page.panels.splice(panelIndex, 1, ...subPanels);
        page.panels.forEach((p, idx) => {
          p.label = `Panel ${idx + 1}`;
        });
        project.updatedAt = Date.now();
        this.saveState();
      }
    }

    mergePanels(pageId, targetIdx, neighborIdx, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      const p1 = page.panels[targetIdx];
      const p2 = page.panels[neighborIdx];
      if (!p1 || !p2) return;

      const minX = Math.min(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxX = Math.max(p1.x + p1.w, p2.x + p2.w);
      const maxY = Math.max(p1.y + p1.h, p2.y + p2.h);

      const mergedPanel = {
        id: generateId('pnl'),
        x: minX,
        y: minY,
        w: maxX - minX,
        h: maxY - minY,
        label: p1.label,
        role: 'Merged Panel',
        bgColor: p1.bgColor || p2.bgColor || null,
        shape: p1.shape || p2.shape || 'rect',
        cornerRadius: p1.cornerRadius || p2.cornerRadius || 16
      };

      const highIdx = Math.max(targetIdx, neighborIdx);
      const lowIdx = Math.min(targetIdx, neighborIdx);
      page.panels.splice(highIdx, 1);
      page.panels.splice(lowIdx, 1, mergedPanel);

      page.panels.forEach((p, idx) => {
        p.label = `Panel ${idx + 1}`;
      });

      project.updatedAt = Date.now();
      this.saveState();
    }

    deletePanel(pageId, panelIndex, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      if (page.panels.length <= 1) return;
      page.panels.splice(panelIndex, 1);
      page.panels.forEach((p, idx) => {
        p.label = `Panel ${idx + 1}`;
      });
      project.updatedAt = Date.now();
      this.saveState();
    }

    resetPagePanels(pageId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return;
      page.panels = [];
      project.updatedAt = Date.now();
      this.saveState();
    }

    addPanelText(pageId, panelIndex, textOptions = {}, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return null;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return null;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      const panel = page.panels[panelIndex];
      if (!panel) return null;
      if (!Array.isArray(panel.texts)) panel.texts = [];

      const newText = {
        id: generateId('txt'),
        text: textOptions.text || 'Dialogue text...',
        x: (textOptions.x !== undefined) ? textOptions.x : 20,
        y: (textOptions.y !== undefined) ? textOptions.y : 20,
        fontFamily: textOptions.fontFamily || 'Comic Neue',
        fontSize: textOptions.fontSize || 16,
        fontColor: textOptions.fontColor || '#000000',
        bgColor: (textOptions.bgColor !== undefined) ? textOptions.bgColor : '#ffffff',
        shape: textOptions.shape || 'balloon',
        tailPosition: textOptions.tailPosition || 'bottom-left'
      };

      panel.texts.push(newText);
      project.updatedAt = Date.now();
      this.saveState();
      return newText;
    }

    updatePanelText(pageId, panelIndex, textId, patch, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page || !Array.isArray(page.panels)) return;
      const panel = page.panels[panelIndex];
      if (!panel || !Array.isArray(panel.texts)) return;
      const t = panel.texts.find(x => x.id === textId);
      if (!t) return;

      Object.assign(t, patch);
      project.updatedAt = Date.now();
      this.saveState();
    }

    deletePanelText(pageId, panelIndex, textId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page || !Array.isArray(page.panels)) return;
      const panel = page.panels[panelIndex];
      if (!panel || !Array.isArray(panel.texts)) return;

      panel.texts = panel.texts.filter(x => x.id !== textId);
      project.updatedAt = Date.now();
      this.saveState();
    }

    movePanelText(pageId, fromPanelIndex, toPanelIndex, textId, newX, newY, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return false;
      const page = project.pages.find(p => p.id === pageId);
      if (!page || !Array.isArray(page.panels)) return false;
      const fromPanel = page.panels[fromPanelIndex];
      const toPanel = page.panels[toPanelIndex];
      if (!fromPanel || !toPanel || fromPanel === toPanel || !Array.isArray(fromPanel.texts)) return false;

      const idx = fromPanel.texts.findIndex(x => x.id === textId);
      if (idx === -1) return false;
      const [item] = fromPanel.texts.splice(idx, 1);
      item.x = newX;
      item.y = newY;
      if (!Array.isArray(toPanel.texts)) toPanel.texts = [];
      toPanel.texts.push(item);

      project.updatedAt = Date.now();
      this.saveState();
      return true;
    }

    movePanelCharacter(pageId, fromPanelIndex, toPanelIndex, pCharId, newX, newY, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return false;
      const page = project.pages.find(p => p.id === pageId);
      if (!page || !Array.isArray(page.panels)) return false;
      const fromPanel = page.panels[fromPanelIndex];
      const toPanel = page.panels[toPanelIndex];
      if (!fromPanel || !toPanel || fromPanel === toPanel || !Array.isArray(fromPanel.characters)) return false;

      const idx = fromPanel.characters.findIndex(x => x.id === pCharId);
      if (idx === -1) return false;
      const [item] = fromPanel.characters.splice(idx, 1);
      item.x = newX;
      item.y = newY;
      if (!Array.isArray(toPanel.characters)) toPanel.characters = [];
      toPanel.characters.push(item);

      project.updatedAt = Date.now();
      this.saveState();
      return true;
    }

    addPanelCharacter(pageId, panelIndex, charOptions = {}, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return null;
      const page = project.pages.find(p => p.id === pageId);
      if (!page) return null;
      const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
      this.ensurePagePanels(page, 1000, Math.round(1000 * aspect), page.gutterSize || 12);
      const panel = page.panels[panelIndex];
      if (!panel) return null;
      if (!Array.isArray(panel.characters)) panel.characters = [];

      const newChar = {
        id: generateId('pchar'),
        charId: charOptions.charId || (project.characters?.[0]?.id || '__default_male'),
        expression: charOptions.expression || 'neutral',
        viewAngle: Number.isFinite(Number(charOptions.viewAngle)) ? Number(charOptions.viewAngle) : 0,
        x: (charOptions.x !== undefined) ? charOptions.x : 50,
        y: (charOptions.y !== undefined) ? charOptions.y : 56,
        scale: charOptions.scale || 100
      };

      panel.characters.push(newChar);
      project.updatedAt = Date.now();
      this.saveState();
      return newChar;
    }

    updatePanelCharacter(pageId, panelIndex, pCharId, patch, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page || !Array.isArray(page.panels)) return;
      const panel = page.panels[panelIndex];
      if (!panel || !Array.isArray(panel.characters)) return;
      const pc = panel.characters.find(x => x.id === pCharId);
      if (!pc) return;

      Object.assign(pc, patch);
      project.updatedAt = Date.now();
      this.saveState();
    }

    deletePanelCharacter(pageId, panelIndex, pCharId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId) || this.getActiveProject();
      if (!project) return;
      const page = project.pages.find(p => p.id === pageId);
      if (!page || !Array.isArray(page.panels)) return;
      const panel = page.panels[panelIndex];
      if (!panel || !Array.isArray(panel.characters)) return;

      panel.characters = panel.characters.filter(x => x.id !== pCharId);
      project.updatedAt = Date.now();
      this.saveState();
    }

    getCharacters(projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project) return [];
      if (!Array.isArray(project.characters)) project.characters = [];
      return project.characters;
    }

    saveCharacter(projectId = this.state.activeProjectId, charData) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project) return null;
      if (!Array.isArray(project.characters)) project.characters = [];

      let character = null;
      if (charData.id) {
        character = project.characters.find(c => c.id === charData.id);
      }

      if (character) {
        Object.assign(character, charData, { updatedAt: Date.now() });
      } else {
        const isFem = String(charData.gender || 'male').toLowerCase() === 'female';
        character = {
          ...createDefaultCharacter(isFem ? 'female' : 'male'),
          ...JSON.parse(JSON.stringify(charData)),
          id: charData.id || generateId('char'),
          name: (charData.name || '').trim() || 'New Character',
          gender: isFem ? 'female' : 'male',
          heightCm: parseInt(charData.heightCm, 10) || 178,
          viewAngle: parseInt(charData.viewAngle, 10) || 0,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        project.characters.push(character);
      }

      project.updatedAt = Date.now();
      this.saveState();
      return character;
    }

    deleteCharacter(charId, projectId = this.state.activeProjectId) {
      const project = this.state.projects.find(p => p.id === projectId);
      if (!project || !Array.isArray(project.characters)) return false;

      const idx = project.characters.findIndex(c => c.id === charId);
      if (idx === -1) return false;

      project.characters.splice(idx, 1);
      project.updatedAt = Date.now();
      this.saveState();
      return true;
    }
  }

  const store = new NovelStore();
  window.__novelStore = store;

  /* ==========================================================================
     DOM Elements
     ========================================================================== */
  const projectTitleInput = document.getElementById('projectTitleInput');
  const renameProjectBtn = document.getElementById('renameProjectBtn');
  const saveStatus = document.getElementById('saveStatus');
  const projectSettingsBtn = document.getElementById('projectSettingsBtn');
  const projectSettingsBadgeLabel = document.getElementById('projectSettingsBadgeLabel');
  const manageProjectsBtn = document.getElementById('manageProjectsBtn');
  const newProjectBtn = document.getElementById('newProjectBtn');

  const tabPagesBtn = document.getElementById('tabPagesBtn');
  const tabLayoutsBtn = document.getElementById('tabLayoutsBtn');
  const tabAssetsBtn = document.getElementById('tabAssetsBtn');
  const pagesSidebarPanel = document.getElementById('pagesSidebarPanel');
  const layoutsSidebarPanel = document.getElementById('layoutsSidebarPanel');
  const assetsSidebarPanel = document.getElementById('assetsSidebarPanel');
  const pageCountBadge = document.getElementById('pageCountBadge');
  const layoutCountBadge = document.getElementById('layoutCountBadge');
  const assetCountBadge = document.getElementById('assetCountBadge');

  // Layout Sidebar Elements
  const layoutTemplatesList = document.getElementById('layoutTemplatesList');
  const layoutFilterChips = document.getElementById('layoutFilterChips');
  const layoutSearchInput = document.getElementById('layoutSearchInput');
  const activePageLayoutIndicator = document.getElementById('activePageLayoutIndicator');
  const openLayoutModalQuickBtn = document.getElementById('openLayoutModalQuickBtn');

  // Add Page Dropdown Elements
  const addPageDropdownContainer = document.getElementById('addPageDropdownContainer');
  const addPageBtn = document.getElementById('addPageBtn');
  const addPageMenu = document.getElementById('addPageMenu');
  const addBlankPageAction = document.getElementById('addBlankPageAction');
  const insertAfterPageAction = document.getElementById('insertAfterPageAction');
  const insertAfterPageDesc = document.getElementById('insertAfterPageDesc');
  const duplicatePageAction = document.getElementById('duplicatePageAction');
  const pagesList = document.getElementById('pagesList');

  // Viewport & Toolbar
  const currentPageHeading = document.getElementById('currentPageHeading');
  const currentPageMeta = document.getElementById('currentPageMeta');
  const prevSpreadBtn = document.getElementById('prevSpreadBtn');
  const nextSpreadBtn = document.getElementById('nextSpreadBtn');
  const singlePageViewBtn = document.getElementById('singlePageViewBtn');
  const spreadViewBtn = document.getElementById('spreadViewBtn');
  const pageLayoutBtn = document.getElementById('pageLayoutBtn');
  const pageLayoutBadgeLabel = document.getElementById('pageLayoutBadgeLabel');
  const pageSettingsBtn = document.getElementById('pageSettingsBtn');
  const pageSettingsBadgeLabel = document.getElementById('pageSettingsBadgeLabel');
  const pageSettingsStatusPill = document.getElementById('pageSettingsStatusPill');
  const pageSettingsSwatchPreview = document.getElementById('pageSettingsSwatchPreview');
  const toolbarAddPageBtn = document.getElementById('toolbarAddPageBtn');
  const deleteCurrentPageBtn = document.getElementById('deleteCurrentPageBtn');

  // Stage & Comic Page Elements
  const stageContainer = document.getElementById('stageContainer');
  const stageWrapper = document.getElementById('stageWrapper');
  const spreadStage = document.getElementById('spreadStage');

  // Left Page Elements (Spread View)
  const leftComicPage = document.getElementById('leftComicPage');
  const leftBindingGuideOverlay = document.getElementById('leftBindingGuideOverlay');
  const leftBindingGuideTag = document.getElementById('leftBindingGuideTag');
  const leftPageCornerTag = document.getElementById('leftPageCornerTag');
  const leftPageBorderFrame = document.getElementById('leftPageBorderFrame');
  const leftPageCanvasBody = document.getElementById('leftPageCanvasBody');
  const leftPageHeading = document.getElementById('leftPageHeading');
  const leftBorderPillText = document.getElementById('leftBorderPillText');
  const leftComicNumbering = document.getElementById('leftComicNumbering');

  // Spine Divider
  const spreadSpineCrease = document.getElementById('spreadSpineCrease');

  // Right Page / Single Page Elements
  const comicPage = document.getElementById('comicPage');
  const bindingGuideOverlay = document.getElementById('bindingGuideOverlay');
  const bindingGuideTag = document.getElementById('bindingGuideTag');
  const pageBorderFrame = document.getElementById('pageBorderFrame');
  const pageCanvasBody = document.getElementById('pageCanvasBody');
  const rightPageTitleHeading = document.getElementById('rightPageTitleHeading');
  const pageContextDescription = document.getElementById('pageContextDescription');
  const borderInfoPill = document.getElementById('borderInfoPill');
  const pageCornerTag = document.getElementById('pageCornerTag');
  const comicNumbering = document.getElementById('comicNumbering');

  const zoomInBtn = document.getElementById('zoomInBtn');
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  const zoomFitBtn = document.getElementById('zoomFitBtn');
  const zoomLevelText = document.getElementById('zoomLevel');

  // Assets Elements
  const uploadAssetBtn = document.getElementById('uploadAssetBtn');
  const assetFileInput = document.getElementById('assetFileInput');
  const assetSearchInput = document.getElementById('assetSearchInput');
  const assetCategoryPills = document.getElementById('assetCategoryPills');
  const assetDropzone = document.getElementById('assetDropzone');
  const assetsGrid = document.getElementById('assetsGrid');
  const emptyAssetsState = document.getElementById('emptyAssetsState');

  // App Header & Top Navigation
  const appHeader = document.querySelector('.app-header');
  const headerBrandHome = document.getElementById('headerBrandHome');
  const headerHomeBtn = document.getElementById('headerHomeBtn');
  const charStudioHomeBtn = document.getElementById('charStudioHomeBtn');

  // Studio Home Workspace Elements
  const studioHomeWorkspace = document.getElementById('studioHomeWorkspace');
  const homeTopBrandBtn = document.getElementById('homeTopBrandBtn');
  const homeTabProjectsBtn = document.getElementById('homeTabProjectsBtn');
  const homeTabLibraryBtn = document.getElementById('homeTabLibraryBtn');
  const homeTabCharStudioBtn = document.getElementById('homeTabCharStudioBtn');
  const homeFullscreenBtn = document.getElementById('homeFullscreenBtn');
  const homeOpenDiskBtn = document.getElementById('homeOpenDiskBtn');
  const homeDiskFileInput = document.getElementById('homeDiskFileInput');
  const homeNewProjectQuickBtn = document.getElementById('homeNewProjectQuickBtn');
  const homeResumeProjectBtn = document.getElementById('homeResumeProjectBtn');
  const homeResumeProjectTitle = document.getElementById('homeResumeProjectTitle');

  const homeStatProjectsCount = document.getElementById('homeStatProjectsCount') || document.getElementById('homeStatProjects');
  const homeStatPagesCount = document.getElementById('homeStatPagesCount') || document.getElementById('homeStatPages');
  const homeStatCharactersCount = document.getElementById('homeStatCharactersCount') || document.getElementById('homeStatChars');
  const homeStatModelsCount = document.getElementById('homeStatModelsCount') || document.getElementById('homeStatModels');
  const homeStatModelsCard = document.getElementById('homeStatModelsCard') || document.querySelector('.home-stat-card.highlight');

  const homeLaunchCharStudioBtn = document.getElementById('homeLaunchCharStudioBtn');
  const homeLaunchSystemLibraryBtn = document.getElementById('homeLaunchSystemLibraryBtn');
  const spotlightCharStudioCard = document.getElementById('spotlightCharStudioCard');
  const spotlightSystemLibraryCard = document.getElementById('spotlightSystemLibraryCard');

  const homeProjectsSection = document.getElementById('homeProjectsSection') || document.getElementById('homeProjectsView');
  const homeLibrarySection = document.getElementById('homeLibrarySection') || document.getElementById('homeSystemLibraryView');

  const homeProjectSearchInput = document.getElementById('homeProjectSearchInput');
  const homeFormatFilterPills = document.getElementById('homeFormatFilterPills');
  const homeProjectsGrid = document.getElementById('homeProjectsGrid');

  const homeSysLibrarySearchInput = document.getElementById('homeSysLibrarySearchInput');
  const sysLibraryCategoryBar = document.getElementById('sysLibraryCategoryBar');
  const sysLibraryGrid = document.getElementById('sysLibraryGrid');

  // Assets Sidebar Source Toggle (Project Assets vs System Library)
  const assetsSourceToggle = document.getElementById('assetsSourceToggle');
  const sourceProjectAssetsBtn = document.getElementById('sourceProjectAssetsBtn');
  const sourceSystemLibraryBtn = document.getElementById('sourceSystemLibraryBtn');

  // System Asset Modal Elements
  const sysAssetModal = document.getElementById('sysAssetModal');
  const closeSysAssetModalBtn = document.getElementById('closeSysAssetModalBtn');
  const cancelSysAssetModalBtn = document.getElementById('cancelSysAssetModalBtn');
  const sysAssetModalTitle = document.getElementById('sysAssetModalTitle');
  const sysAssetModalCategoryBadge = document.getElementById('sysAssetModalCategoryBadge');
  const sysAssetModalFormatBadge = document.getElementById('sysAssetModalFormatBadge');
  const sysAssetModalPreviewContainer = document.getElementById('sysAssetModalPreviewContainer');
  const sysAssetModalDesc = document.getElementById('sysAssetModalDesc');
  const sysAssetModalArchetype = document.getElementById('sysAssetModalArchetype');
  const sysAssetModalHeight = document.getElementById('sysAssetModalHeight');
  const sysAssetModalDimensions = document.getElementById('sysAssetModalDimensions');
  const sysAssetModalTags = document.getElementById('sysAssetModalTags');
  const sysAssetModalAnatomyBox = document.getElementById('sysAssetModalAnatomyBox');
  const sysAssetModalAnatomy = document.getElementById('sysAssetModalAnatomy');
  const sysAssetModalSpecsBox = document.getElementById('sysAssetModalSpecsBox');
  const sysAssetModalSpecs = document.getElementById('sysAssetModalSpecs');
  const sysAssetModalAddToProjectBtn = document.getElementById('sysAssetModalAddToProjectBtn');
  const sysAssetModalCustomizeBtn = document.getElementById('sysAssetModalCustomizeBtn');

  // Character Creator Studio Elements
  const comicStudioWorkspace = document.getElementById('comicStudioWorkspace');
  const characterStudioWorkspace = document.getElementById('characterStudioWorkspace');
  const openCharacterStudioBtn = document.getElementById('openCharacterStudioBtn');
  const exitCharStudioBtn = document.getElementById('exitCharStudioBtn');
  const charStudioSaveBtn = document.getElementById('charStudioSaveBtn');
  const charStudioSaveAndReturnBtn = document.getElementById('charStudioSaveAndReturnBtn');
  const charStudioNewBtn = document.getElementById('charStudioNewBtn');
  const charStudioActivePill = document.getElementById('charStudioActivePill');
  const charStudioRosterCount = document.getElementById('charStudioRosterCount');
  const charStudioProjectCrumb = document.getElementById('charStudioProjectCrumb');
  const charStudioFullscreenBtn = document.getElementById('charStudioFullscreenBtn');
  const topCharacterSheetBtn = document.getElementById('topCharacterSheetBtn');

  // Character Sidebar Controls
  const charNameInput = document.getElementById('charNameInput');
  const charBaseGenderToggle = document.getElementById('charBaseGenderToggle');
  const charArtStyleToggle = document.getElementById('charArtStyleToggle');
  const charArtStyleBadge = document.getElementById('charArtStyleBadge');
  const charArtStyleDesc = document.getElementById('charArtStyleDesc');
  const charViewAngleSlider = document.getElementById('charViewAngleSlider');
  const charViewAngleVal = document.getElementById('charViewAngleVal');
  const charAnglePrevBtn = document.getElementById('charAnglePrevBtn');
  const charAngleNextBtn = document.getElementById('charAngleNextBtn');
  const sidebarCharacterSheetBtn = document.getElementById('sidebarCharacterSheetBtn');

  // Hair Library Controls
  const charHairSectionCard = document.getElementById('charHairSectionCard');
  const charHairFilterChips = document.getElementById('charHairFilterChips');
  const charHairStyleGrid = document.getElementById('charHairStyleGrid');
  const charHairColorPicker = document.getElementById('charHairColorPicker');
  const charHairColorHex = document.getElementById('charHairColorHex');
  const charHairColorSwatches = document.getElementById('charHairColorSwatches');
  const charActiveHairNameLabel = document.getElementById('charActiveHairNameLabel');
  const charClearHairBtn = document.getElementById('charClearHairBtn');
  const charHairStyleBadge = document.getElementById('charHairStyleBadge');

  // Style Menu Mode Tabs & Clothing Controls
  const charStudioTabBar = document.getElementById('charStudioTabBar');
  const charTabBtnAnatomy = document.getElementById('charTabBtnAnatomy');
  const charTabBtnStyle = document.getElementById('charTabBtnStyle');
  const charTabBtnFeatures = document.getElementById('charTabBtnFeatures');
  const charTabPanelAnatomy = document.getElementById('charTabPanelAnatomy');
  const charTabPanelStyle = document.getElementById('charTabPanelStyle');
  const charTabPanelFeatures = document.getElementById('charTabPanelFeatures');
  const charFeaturesCountBadge = document.getElementById('charFeaturesCountBadge');
  const charClothingSectionCard = document.getElementById('charClothingSectionCard');
  const charClothingFilterChips = document.getElementById('charClothingFilterChips');
  const charClothingStyleGrid = document.getElementById('charClothingStyleGrid');
  const charClothingColorPicker = document.getElementById('charClothingColorPicker');
  const charClothingColorHex = document.getElementById('charClothingColorHex');
  const charClothingColorSwatches = document.getElementById('charClothingColorSwatches');
  const charClothingSecondaryPicker = document.getElementById('charClothingSecondaryPicker');
  const charClothingSecondaryHex = document.getElementById('charClothingSecondaryHex');
  const charClothingSecondarySwatches = document.getElementById('charClothingSecondarySwatches');
  const charActiveClothingNameLabel = document.getElementById('charActiveClothingNameLabel');
  const charClearClothingBtn = document.getElementById('charClearClothingBtn');
  const charClothingStyleBadge = document.getElementById('charClothingStyleBadge');

  const charHeightCategoryBadge = document.getElementById('charHeightCategoryBadge');
  const charHeightImperialDisplay = document.getElementById('charHeightImperialDisplay');
  const charHeightMetricDisplay = document.getElementById('charHeightMetricDisplay');
  const charHeightSlider = document.getElementById('charHeightSlider');
  const charHeightSliderVal = document.getElementById('charHeightSliderVal');
  const charHeightCmInput = document.getElementById('charHeightCmInput');
  const charHeightFtInput = document.getElementById('charHeightFtInput');
  const charHeightInInput = document.getElementById('charHeightInInput');
  const charHeightPresetChips = document.getElementById('charHeightPresetChips');
  const charLegLengthSlider = document.getElementById('charLegLengthSlider');
  const charLegLengthVal = document.getElementById('charLegLengthVal');
  const charArmLengthSlider = document.getElementById('charArmLengthSlider');
  const charArmLengthVal = document.getElementById('charArmLengthVal');
  const resetLimbProportionsBtn = document.getElementById('resetLimbProportionsBtn');

  // Details Settings: Body Part Sliders
  const charHeadLengthSlider = document.getElementById('charHeadLengthSlider');
  const charHeadLengthVal = document.getElementById('charHeadLengthVal');
  const charHeadWidthSlider = document.getElementById('charHeadWidthSlider');
  const charHeadWidthVal = document.getElementById('charHeadWidthVal');
  const charEarLengthSlider = document.getElementById('charEarLengthSlider');
  const charEarLengthVal = document.getElementById('charEarLengthVal');
  const charEarWidthSlider = document.getElementById('charEarWidthSlider');
  const charEarWidthVal = document.getElementById('charEarWidthVal');
  const charNeckLengthSlider = document.getElementById('charNeckLengthSlider');
  const charNeckLengthVal = document.getElementById('charNeckLengthVal');
  const charNeckWidthSlider = document.getElementById('charNeckWidthSlider');
  const charNeckWidthVal = document.getElementById('charNeckWidthVal');
  const charUpperArmLengthSlider = document.getElementById('charUpperArmLengthSlider');
  const charUpperArmLengthVal = document.getElementById('charUpperArmLengthVal');
  const charUpperArmWidthSlider = document.getElementById('charUpperArmWidthSlider');
  const charUpperArmWidthVal = document.getElementById('charUpperArmWidthVal');
  const charForearmLengthSlider = document.getElementById('charForearmLengthSlider');
  const charForearmLengthVal = document.getElementById('charForearmLengthVal');
  const charForearmWidthSlider = document.getElementById('charForearmWidthSlider');
  const charForearmWidthVal = document.getElementById('charForearmWidthVal');
  const charHandLengthSlider = document.getElementById('charHandLengthSlider');
  const charHandLengthVal = document.getElementById('charHandLengthVal');
  const charHandWidthSlider = document.getElementById('charHandWidthSlider');
  const charHandWidthVal = document.getElementById('charHandWidthVal');
  const charChestSizeSlider = document.getElementById('charChestSizeSlider');
  const charChestSizeVal = document.getElementById('charChestSizeVal');
  const charBreastSizeSlider = document.getElementById('charBreastSizeSlider');
  const charBreastSizeVal = document.getElementById('charBreastSizeVal');
  const charWaistSizeSlider = document.getElementById('charWaistSizeSlider');
  const charWaistSizeVal = document.getElementById('charWaistSizeVal');
  const charLowerAbdomenSizeSlider = document.getElementById('charLowerAbdomenSizeSlider');
  const charLowerAbdomenSizeVal = document.getElementById('charLowerAbdomenSizeVal');
  const charHipSizeSlider = document.getElementById('charHipSizeSlider');
  const charHipSizeVal = document.getElementById('charHipSizeVal');
  const charThighSizeSlider = document.getElementById('charThighSizeSlider');
  const charThighSizeVal = document.getElementById('charThighSizeVal');
  const charCalfSizeSlider = document.getElementById('charCalfSizeSlider');
  const charCalfSizeVal = document.getElementById('charCalfSizeVal');
  const charFootSizeSlider = document.getElementById('charFootSizeSlider');
  const charFootSizeVal = document.getElementById('charFootSizeVal');
  const resetBodyDetailsBtn = document.getElementById('resetBodyDetailsBtn');

  const charSkinColorPicker = document.getElementById('charSkinColorPicker');
  const charSkinColorHex = document.getElementById('charSkinColorHex');
  const charSkinColorSwatches = document.getElementById('charSkinColorSwatches');
  const charEyeColorPicker = document.getElementById('charEyeColorPicker');
  const charEyeColorHex = document.getElementById('charEyeColorHex');
  const charEyeColorSwatches = document.getElementById('charEyeColorSwatches');
  const charArchetypeSelect = document.getElementById('charArchetypeSelect');
  const charThemeColorSwatches = document.getElementById('charThemeColorSwatches');
  const charThemeColorPicker = document.getElementById('charThemeColorPicker');
  const deleteCurrentCharBtn = document.getElementById('deleteCurrentCharBtn');

  // Character Stage Controls
  const stageModeSingleBtn = document.getElementById('stageModeSingleBtn');
  const stageModeLineupBtn = document.getElementById('stageModeLineupBtn');
  const stageModeSheetBtn = document.getElementById('stageModeSheetBtn');
  const charStageZoomControls = document.getElementById('charStageZoomControls');
  const charStageZoomOutBtn = document.getElementById('charStageZoomOutBtn');
  const charStageZoomInBtn = document.getElementById('charStageZoomInBtn');
  const charStageZoomResetBtn = document.getElementById('charStageZoomResetBtn');
  const charStageZoomReadout = document.getElementById('charStageZoomReadout');
  const charStageGuideToggles = document.getElementById('charStageGuideToggles');
  const toggleAverageShadowCheckbox = document.getElementById('toggleAverageShadowCheckbox');
  const toggleHeadGuidesCheckbox = document.getElementById('toggleHeadGuidesCheckbox');
  const charStageViewport = document.getElementById('charStageViewport');
  const charHeightStage = document.getElementById('charHeightStage');
  const charStageRuler = document.getElementById('charStageRuler');
  const charStageDisplayArea = document.getElementById('charStageDisplayArea');
  const charReferenceGhost = document.getElementById('charReferenceGhost');
  const charActiveFigureWrapper = document.getElementById('charActiveFigureWrapper');
  const charFigureHeightTag = document.getElementById('charFigureHeightTag');
  const charFigureTagBadge = document.getElementById('charFigureTagBadge');
  const charFigureContainer = document.getElementById('charFigureContainer');
  const charFigureNameplate = document.getElementById('charFigureNameplate');
  const charNameplateName = document.getElementById('charNameplateName');
  const charNameplateMeta = document.getElementById('charNameplateMeta');
  const charLineupContainer = document.getElementById('charLineupContainer');

  // Character Sheet Section Elements
  const characterSheetSection = document.getElementById('characterSheetSection');
  const closeCharacterSheetBtn = document.getElementById('closeCharacterSheetBtn');
  const charSheetTitleName = document.getElementById('charSheetTitleName');
  const charSheetSpecsSubtitle = document.getElementById('charSheetSpecsSubtitle');
  const charSheetFilterPills = document.getElementById('charSheetFilterPills');
  const charSheetAnglesGrid = document.getElementById('charSheetAnglesGrid');

  // Character Roster Elements
  const charRosterTotalBadge = document.getElementById('charRosterTotalBadge');
  const charRosterList = document.getElementById('charRosterList');
  const rosterAddCharBtn = document.getElementById('rosterAddCharBtn');

  // Chrome Browser Optimizations & PWA Controls
  const installAppBtn = document.getElementById('installAppBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const toolbarFullscreenBtn = document.getElementById('toolbarFullscreenBtn');
  const openProjectFromDiskBtn = document.getElementById('openProjectFromDiskBtn');
  const chromeStorageQuotaInfo = document.getElementById('chromeStorageQuotaInfo');
  const chromeStorageText = document.getElementById('chromeStorageText');
  const appToastContainer = document.getElementById('appToastContainer');

  // Project Settings Modal Elements
  const projectSettingsModal = document.getElementById('projectSettingsModal');
  const closeProjectSettingsModalBtn = document.getElementById('closeProjectSettingsModalBtn');
  const cancelProjectSettingsBtn = document.getElementById('cancelProjectSettingsBtn');
  const applyProjectSettingsBtn = document.getElementById('applyProjectSettingsBtn');
  const tabProjDefaultsBtn = document.getElementById('tabProjDefaultsBtn');
  const tabProjSizeBtn = document.getElementById('tabProjSizeBtn');
  const tabProjPubBtn = document.getElementById('tabProjPubBtn');
  const tabProjQualityBtn = document.getElementById('tabProjQualityBtn');
  const panelProjDefaults = document.getElementById('panelProjDefaults');
  const panelProjSize = document.getElementById('panelProjSize');
  const panelProjPub = document.getElementById('panelProjPub');
  const panelProjQuality = document.getElementById('panelProjQuality');

  // Tab 1: Project Defaults Elements
  const projDefaultBorderPresetsGrid = document.getElementById('projDefaultBorderPresetsGrid');
  const projDefaultBorderMarginSlider = document.getElementById('projDefaultBorderMarginSlider');
  const projDefaultBorderMarginVal = document.getElementById('projDefaultBorderMarginVal');
  const projDefaultBorderThicknessSlider = document.getElementById('projDefaultBorderThicknessSlider');
  const projDefaultBorderThicknessVal = document.getElementById('projDefaultBorderThicknessVal');
  const projDefaultBorderStyleSelect = document.getElementById('projDefaultBorderStyleSelect');
  const projDefaultBorderRadiusSlider = document.getElementById('projDefaultBorderRadiusSlider');
  const projDefaultBorderRadiusVal = document.getElementById('projDefaultBorderRadiusVal');
  const projDefaultBorderColorSwatches = document.getElementById('projDefaultBorderColorSwatches');
  const projDefaultBorderColorPicker = document.getElementById('projDefaultBorderColorPicker');

  const projDefaultBgTargetCards = document.getElementById('projDefaultBgTargetCards');
  const projTargetFullCard = document.getElementById('projTargetFullCard');
  const projTargetLiveCard = document.getElementById('projTargetLiveCard');
  const projDefaultBgPaletteGrid = document.getElementById('projDefaultBgPaletteGrid');
  const projDefaultBgColorPicker = document.getElementById('projDefaultBgColorPicker');
  const projDefaultBgHexInput = document.getElementById('projDefaultBgHexInput');
  const projDefaultBgResetBtn = document.getElementById('projDefaultBgResetBtn');

  const projDefaultPreviewSheet = document.getElementById('projDefaultPreviewSheet');
  const projDefaultPreviewLive = document.getElementById('projDefaultPreviewLive');
  const projDefaultPreviewTag = document.getElementById('projDefaultPreviewTag');
  const projDefaultPreviewCaption = document.getElementById('projDefaultPreviewCaption');
  const projInheritanceCountVal = document.getElementById('projInheritanceCountVal');
  const projInheritanceNote = document.getElementById('projInheritanceNote');
  const projBorderOverrideStatus = document.getElementById('projBorderOverrideStatus');
  const projClearBorderOverridesBtn = document.getElementById('projClearBorderOverridesBtn');
  const projBgOverrideStatus = document.getElementById('projBgOverrideStatus');
  const projClearBgOverridesBtn = document.getElementById('projClearBgOverridesBtn');
  const projBorderOverrideStatVal = document.getElementById('projBorderOverrideStatVal');
  const projBgOverrideStatVal = document.getElementById('projBgOverrideStatVal');
  const projClearAllOverridesBtn = document.getElementById('projClearAllOverridesBtn');

  // Tab 2: Project Size Elements
  const projSizePresetsGrid = document.getElementById('projSizePresetsGrid');
  const projCustomWidthInput = document.getElementById('projCustomWidthInput');
  const projCustomHeightInput = document.getElementById('projCustomHeightInput');
  const projAspectRatioBadge = document.getElementById('projAspectRatioBadge');

  // Tab 3: Publication & Binding Elements
  const projPubTargetDigitalCard = document.getElementById('projPubTargetDigitalCard');
  const projPubTargetPrintCard = document.getElementById('projPubTargetPrintCard');
  const projBindingOptionsGrid = document.getElementById('projBindingOptionsGrid');
  const projGutterConfigBox = document.getElementById('projGutterConfigBox');
  const projGutterWidthSlider = document.getElementById('projGutterWidthSlider');
  const projGutterWidthVal = document.getElementById('projGutterWidthVal');
  const projShowBindingGuideCheckbox = document.getElementById('projShowBindingGuideCheckbox');

  // Tab 4: Image Quality Elements (Project Settings Only)
  const projQualityPresetsGrid = document.getElementById('projQualityPresetsGrid');
  const projQualityCardDraft = document.getElementById('projQualityCardDraft');
  const projQualityCardStandard = document.getElementById('projQualityCardStandard');
  const projQualityCardHigh = document.getElementById('projQualityCardHigh');
  const projQualityCardUltra = document.getElementById('projQualityCardUltra');

  const projQualityPercentSlider = document.getElementById('projQualityPercentSlider');
  const projQualityPercentVal = document.getElementById('projQualityPercentVal');
  const projQualityDpiSelect = document.getElementById('projQualityDpiSelect');
  const projQualityFormatSelect = document.getElementById('projQualityFormatSelect');
  const projQualityMaxDimSelect = document.getElementById('projQualityMaxDimSelect');

  const projQualityPreviewVisual = document.getElementById('projQualityPreviewVisual');
  const projQualityVisualBadge = document.getElementById('projQualityVisualBadge');
  const projQualityFidelityVal = document.getElementById('projQualityFidelityVal');
  const projQualityDpiVal = document.getElementById('projQualityDpiVal');
  const projQualityCompressionVal = document.getElementById('projQualityCompressionVal');
  const projQualityStorageVal = document.getElementById('projQualityStorageVal');
  const projQualityRecommendedVal = document.getElementById('projQualityRecommendedVal');

  // Page Settings Modal Elements
  const pageSettingsModal = document.getElementById('pageSettingsModal');
  const closePageSettingsModalBtn = document.getElementById('closePageSettingsModalBtn');
  const cancelPageSettingsBtn = document.getElementById('cancelPageSettingsBtn');
  const applyPageSettingsBtn = document.getElementById('applyPageSettingsBtn');
  const pageSettingsMatchAllBtn = document.getElementById('pageSettingsMatchAllBtn');
  const pageSettingsMatchDefaultsFooterBtn = document.getElementById('pageSettingsMatchDefaultsFooterBtn');
  const pageSettingsModalTitle = document.getElementById('pageSettingsModalTitle');
  const pageSettingsModalPageTag = document.getElementById('pageSettingsModalPageTag');

  // Comic Layout Library Modal Elements
  const layoutLibraryModal = document.getElementById('layoutLibraryModal');
  const closeLayoutLibraryModalBtn = document.getElementById('closeLayoutLibraryModalBtn');
  const closeLayoutLibraryModalFooterBtn = document.getElementById('closeLayoutLibraryModalFooterBtn');
  const modalLayoutFilterChips = document.getElementById('modalLayoutFilterChips');
  const modalLayoutSearchInput = document.getElementById('modalLayoutSearchInput');
  const modalLayoutGrid = document.getElementById('modalLayoutGrid');
  const modalActivePageTarget = document.getElementById('modalActivePageTarget');
  const modalGutterSizeSelect = document.getElementById('modalGutterSizeSelect');
  const applyLayoutToAllPagesBtn = document.getElementById('applyLayoutToAllPagesBtn');

  // Page Border Mode & Controls
  const pageBorderStatusBadge = document.getElementById('pageBorderStatusBadge');
  const pageBorderModeDefaultCard = document.getElementById('pageBorderModeDefaultCard');
  const pageBorderModeCustomCard = document.getElementById('pageBorderModeCustomCard');
  const pageBorderDefaultDesc = document.getElementById('pageBorderDefaultDesc');
  const pageBorderCustomFields = document.getElementById('pageBorderCustomFields');
  const pageBorderCustomPresetsGrid = document.getElementById('pageBorderCustomPresetsGrid');
  const pageBorderCustomMarginSlider = document.getElementById('pageBorderCustomMarginSlider');
  const pageBorderCustomMarginVal = document.getElementById('pageBorderCustomMarginVal');
  const pageBorderCustomThicknessSlider = document.getElementById('pageBorderCustomThicknessSlider');
  const pageBorderCustomThicknessVal = document.getElementById('pageBorderCustomThicknessVal');
  const pageBorderCustomStyleSelect = document.getElementById('pageBorderCustomStyleSelect');
  const pageBorderCustomRadiusSlider = document.getElementById('pageBorderCustomRadiusSlider');
  const pageBorderCustomRadiusVal = document.getElementById('pageBorderCustomRadiusVal');
  const pageBorderCustomColorSwatches = document.getElementById('pageBorderCustomColorSwatches');
  const pageBorderCustomColorPicker = document.getElementById('pageBorderCustomColorPicker');

  // Page Background Mode & Controls
  const pageBgStatusBadge = document.getElementById('pageBgStatusBadge');
  const pageBgModeDefaultCard = document.getElementById('pageBgModeDefaultCard');
  const pageBgModeCustomCard = document.getElementById('pageBgModeCustomCard');
  const pageBgDefaultDesc = document.getElementById('pageBgDefaultDesc');
  const pageBgCustomFields = document.getElementById('pageBgCustomFields');
  const pageBgCustomTargetCards = document.getElementById('pageBgCustomTargetCards');
  const pageCustomTargetFullCard = document.getElementById('pageCustomTargetFullCard');
  const pageCustomTargetLiveCard = document.getElementById('pageCustomTargetLiveCard');
  const pageBgCustomPaletteGrid = document.getElementById('pageBgCustomPaletteGrid');
  const pageBgCustomColorPicker = document.getElementById('pageBgCustomColorPicker');
  const pageBgCustomHexInput = document.getElementById('pageBgCustomHexInput');
  const pageBgCustomResetBtn = document.getElementById('pageBgCustomResetBtn');

  // Page Settings Preview Column
  const pageSettingsPreviewSheet = document.getElementById('pageSettingsPreviewSheet');
  const pageSettingsPreviewLive = document.getElementById('pageSettingsPreviewLive');
  const pageSettingsPreviewTag = document.getElementById('pageSettingsPreviewTag');
  const pageSettingsPreviewCaption = document.getElementById('pageSettingsPreviewCaption');
  const pageBorderSummaryVal = document.getElementById('pageBorderSummaryVal');
  const pageBgSummaryVal = document.getElementById('pageBgSummaryVal');
  const pageStatusNote = document.getElementById('pageStatusNote');

  const projectsModal = document.getElementById('projectsModal');
  const closeProjectsModalBtn = document.getElementById('closeProjectsModalBtn');
  const closeProjectsModalFooterBtn = document.getElementById('closeProjectsModalFooterBtn');
  const newProjectTitleInput = document.getElementById('newProjectTitleInput');
  const newProjectSizePresetSelect = document.getElementById('newProjectSizePresetSelect');
  const createProjectConfirmBtn = document.getElementById('createProjectConfirmBtn');
  const projectsList = document.getElementById('projectsList');

  const assetDetailModal = document.getElementById('assetDetailModal');
  const closeAssetDetailBtn = document.getElementById('closeAssetDetailBtn');
  const closeAssetDetailFooterBtn = document.getElementById('closeAssetDetailFooterBtn');
  const assetDetailTitle = document.getElementById('assetDetailTitle');
  const assetDetailSubtitle = document.getElementById('assetDetailSubtitle');
  const assetDetailImg = document.getElementById('assetDetailImg');
  const assetNameInput = document.getElementById('assetNameInput');
  const assetCategorySelect = document.getElementById('assetCategorySelect');
  const assetDetailMeta = document.getElementById('assetDetailMeta');
  const deleteAssetBtn = document.getElementById('deleteAssetBtn');
  const saveAssetDetailBtn = document.getElementById('saveAssetDetailBtn');

  const confirmModal = document.getElementById('confirmModal');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmMessage = document.getElementById('confirmMessage');
  const confirmCancelBtn = document.getElementById('confirmCancelBtn');
  const confirmOkBtn = document.getElementById('confirmOkBtn');

  // Export Modal Elements
  const exportProjectBtn = document.getElementById('exportProjectBtn');
  const exportModal = document.getElementById('exportModal');
  const closeExportModalBtn = document.getElementById('closeExportModalBtn');
  const cancelExportBtn = document.getElementById('cancelExportBtn');
  const startExportBtn = document.getElementById('startExportBtn');
  const startExportBtnLabel = document.getElementById('startExportBtnLabel');
  const exportFormatCards = document.getElementById('exportFormatCards');
  const formatCardPdf = document.getElementById('formatCardPdf');
  const formatCardCbz = document.getElementById('formatCardCbz');
  const formatCardZip = document.getElementById('formatCardZip');
  const formatCardSingle = document.getElementById('formatCardSingle');
  const formatCardBackup = document.getElementById('formatCardBackup');

  const exportPageRangeSelect = document.getElementById('exportPageRangeSelect');
  const exportCustomRangeRow = document.getElementById('exportCustomRangeRow');
  const exportCustomRangeInput = document.getElementById('exportCustomRangeInput');
  const exportLayoutRow = document.getElementById('exportLayoutRow');
  const exportLayoutSelect = document.getElementById('exportLayoutSelect');
  const exportQualityRow = document.getElementById('exportQualityRow');
  const exportQualitySelect = document.getElementById('exportQualitySelect');
  const exportImgFormatRow = document.getElementById('exportImgFormatRow');
  const exportImgFormatSelect = document.getElementById('exportImgFormatSelect');
  const exportIncludeGutterCheckbox = document.getElementById('exportIncludeGutterCheckbox');
  const exportIncludeNumberingCheckbox = document.getElementById('exportIncludeNumberingCheckbox');

  const exportTargetFormatVal = document.getElementById('exportTargetFormatVal');
  const exportPageCountVal = document.getElementById('exportPageCountVal');
  const exportDimensionsVal = document.getElementById('exportDimensionsVal');
  const exportEstimatedSizeVal = document.getElementById('exportEstimatedSizeVal');
  const exportBrowserPrintBtn = document.getElementById('exportBrowserPrintBtn');

  const exportProgressContainer = document.getElementById('exportProgressContainer');
  const exportProgressStatusText = document.getElementById('exportProgressStatusText');
  const exportProgressPercentText = document.getElementById('exportProgressPercentText');
  const exportProgressBarFill = document.getElementById('exportProgressBarFill');

  // App State Variables
  let viewMode = 'single'; // 'single' | 'spread'
  let currentZoom = 1.0;
  let pendingConfirmAction = null;
  let workingExportFormat = 'pdf'; // 'pdf' | 'cbz' | 'zip' | 'single' | 'backup'
  let isExporting = false;
  let currentAssetCategory = 'all';
  let currentAssetSearchQuery = '';
  let selectedSizePreset = 'us-comic';
  let activeEditingAsset = null;
  let projectAssetsCache = [];

  // Studio Homepage & System Library State
  let homeActiveTab = 'projects'; // 'projects' | 'library'
  let homeProjectFilterPreset = 'all';
  let homeProjectSearchQuery = '';
  let homeSysLibraryCategory = 'human-models'; // default category: 'human-models' | 'layouts' | 'sfx' | 'backgrounds' | 'textures'
  let homeSysLibrarySearchQuery = '';
  let sidebarAssetSource = 'project'; // 'project' | 'system'
  let lastWorkspaceBeforeCharStudio = 'home'; // 'comic' | 'home'
  let activeViewingSysAsset = null;

  // Working Configuration for Project Settings Modal
  let workingProjTab = 'defaults'; // 'defaults' | 'size' | 'publication'
  let workingProjBorder = createDefaultBorder('standard');
  let selectedProjBorderPresetId = 'standard';
  let workingProjBg = createDefaultBackground();
  let selectedProjSizePreset = 'us-comic';
  let workingProjWidth = 800;
  let workingProjHeight = 1240;
  let workingProjPublication = createDefaultPublication();
  let workingProjQuality = createDefaultImageQuality('high');

  // Working Configuration for Page Settings Modal
  let workingPageBorderMode = 'default'; // 'default' | 'custom'
  let workingCustomBorder = createDefaultBorder('standard');
  let selectedPageBorderPresetId = 'standard';
  let workingPageBgMode = 'default'; // 'default' | 'custom'
  let workingCustomBg = createDefaultBackground();

  // Layout Templates Library State
  let layoutSidebarFilter = 'all';
  let layoutSidebarSearch = '';
  let layoutModalFilter = 'all';
  let layoutModalSearch = '';

  /* ==========================================================================
     Dropdown Helpers
     ========================================================================== */
  function openAddPageMenu() {
    const activePage = store.getActivePage();
    if (activePage && insertAfterPageDesc) {
      insertAfterPageDesc.textContent = `Place right after Page ${activePage.pageNumber}`;
    }
    addPageMenu.hidden = false;
    addPageDropdownContainer.classList.add('open');
    addPageBtn.setAttribute('aria-expanded', 'true');
  }

  function closeAddPageMenu() {
    addPageMenu.hidden = true;
    addPageDropdownContainer.classList.remove('open');
    addPageBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleAddPageMenu(e) {
    if (e) e.stopPropagation();
    if (addPageMenu.hidden) {
      openAddPageMenu();
    } else {
      closeAddPageMenu();
    }
  }

  /* ==========================================================================
     Render Functions
     ========================================================================== */
  async function render() {
    const activeProject = store.getActiveProject();
    if (!activeProject) return;

    const activePage = store.getActivePage();
    const totalPages = activeProject.pages.length;
    const settings = activeProject.settings || {
      preset: 'us-comic',
      width: 800,
      height: 1240,
      unit: 'px'
    };
    const publication = activeProject.publication || createDefaultPublication();

    // 1. Project Title
    if (document.activeElement !== projectTitleInput) {
      projectTitleInput.value = activeProject.title;
    }
    document.title = `${activeProject.title} — Graphic Novel Studio`;

    // 2. Project Settings Badge & Dimensions
    const presetConfig = SIZE_PRESETS[settings.preset] || SIZE_PRESETS['custom'];
    if (projectSettingsBadgeLabel) {
      projectSettingsBadgeLabel.textContent = `Project Settings`;
    }
    applyPageDimensions(settings.width, settings.height);

    // 3. Page Count Badge
    pageCountBadge.textContent = totalPages;

    // 4. Update dropdown description
    if (activePage && insertAfterPageDesc) {
      insertAfterPageDesc.textContent = `Place right after Page ${activePage.pageNumber}`;
    }

    // 5. View Mode Toggles UI State
    singlePageViewBtn.classList.toggle('active', viewMode === 'single');
    spreadViewBtn.classList.toggle('active', viewMode === 'spread');
    spreadStage.classList.toggle('spread-mode', viewMode === 'spread');

    // 6. Apply View Mode (Single Page vs Two-Page Spread)
    if (viewMode === 'single') {
      // Single Page View Mode
      leftComicPage.hidden = true;
      spreadSpineCrease.hidden = true;
      comicPage.hidden = false;
      comicPage.classList.remove('active-page-focus');

      if (activePage) {
        const pageBorder = getEffectivePageBorder(activePage, activeProject);
        const pageBg = getEffectivePageBackground(activePage, activeProject);

        applyPageBorderAndBinding(pageBorder, publication, activePage.pageNumber);
        applyBackgroundToPage(comicPage, pageBorderFrame, pageBg);
        renderLiveArtPanels(pageCanvasBody, activePage, activeProject, false);

        if (borderInfoPill) {
          let bindingInfoText = '';
          if (publication.target === 'print' && publication.binding !== 'none') {
            const boundEdge = getEffectiveBoundEdge(publication.binding, activePage.pageNumber);
            bindingInfoText = ` • ${boundEdge ? boundEdge.toUpperCase() : ''} Bind (+${publication.gutterSize}px)`;
          }
          const inheritText = (activePage.useProjectDefaultBorder !== false) ? ' (Project Default)' : ' (Custom Page)';
          if (pageBorder.margin === 0 && pageBorder.thickness === 0) {
            borderInfoPill.textContent = `Border: Full Bleed${inheritText}${bindingInfoText}`;
          } else {
            borderInfoPill.textContent = `Border: ${pageBorder.margin}px Margin • ${pageBorder.thickness}px Frame${inheritText}${bindingInfoText}`;
          }
        }

        currentPageHeading.textContent = `Page ${activePage.pageNumber}`;
        currentPageMeta.textContent = `Page ${activePage.pageNumber} of ${totalPages} • ${presetConfig.name} (${settings.width} × ${settings.height} px)`;
        pageCornerTag.textContent = `PAGE ${activePage.pageNumber}`;
        comicNumbering.textContent = `- ${activePage.pageNumber} -`;
        rightPageTitleHeading.textContent = `Page Live Art Area`;
        pageContextDescription.textContent = `Framed by page borders and publication binding margins.`;

        prevSpreadBtn.disabled = activePage.pageNumber <= 1;
        nextSpreadBtn.disabled = activePage.pageNumber >= totalPages;
        prevSpreadBtn.title = activePage.pageNumber > 1 ? `Previous Page (Page ${activePage.pageNumber - 1})` : 'First page reached';
        nextSpreadBtn.title = activePage.pageNumber < totalPages ? `Next Page (Page ${activePage.pageNumber + 1})` : 'Last page reached';
      }
    } else {
      // Two-Page Spread View Mode: Page 1 is Standalone Cover; Spreads start at Page 2 & 3, 4 & 5...
      if (activePage) {
        if (activePage.pageNumber === 1) {
          // Page 1 is Standalone (Cover / Title Page) - Never paired
          leftComicPage.hidden = true;
          spreadSpineCrease.hidden = true;
          comicPage.hidden = false;
          comicPage.classList.add('active-page-focus');

          const pageBorder = getEffectivePageBorder(activePage, activeProject);
          const pageBg = getEffectivePageBackground(activePage, activeProject);

          applyPageBorderAndBinding(pageBorder, publication, 1);
          applyBackgroundToPage(comicPage, pageBorderFrame, pageBg);
          renderLiveArtPanels(pageCanvasBody, activePage, activeProject, false);

          if (borderInfoPill) {
            borderInfoPill.textContent = `Standalone First Page • Cover / Title`;
          }

          currentPageHeading.textContent = `Page 1 (Cover / Standalone)`;
          currentPageMeta.textContent = `Standalone Cover • Spreads start on Page 2 • ${totalPages} ${totalPages === 1 ? 'page' : 'pages'} total`;
          pageCornerTag.textContent = `PAGE 1 • COVER`;
          comicNumbering.textContent = `- 1 -`;
          rightPageTitleHeading.textContent = `Page 1 (Cover / Title Page)`;
          pageContextDescription.textContent = `Page 1 is standalone and not part of a spread. Facing two-page spreads begin on Page 2.`;

          prevSpreadBtn.disabled = true;
          prevSpreadBtn.title = 'Cover page (First page)';
          nextSpreadBtn.disabled = totalPages < 2;
          nextSpreadBtn.title = totalPages >= 2 ? 'Go to Spread 1 (Pages 2 & 3)' : 'Add a page to start spreads';
        } else {
          // Spreads start at Page 2: Spread 1 (2 & 3), Spread 2 (4 & 5), etc.
          const isEven = (activePage.pageNumber % 2 === 0);
          const leftPageNum = isEven ? activePage.pageNumber : activePage.pageNumber - 1;
          const rightPageNum = leftPageNum + 1;
          const spreadIndex = Math.floor(leftPageNum / 2);

          const leftPage = activeProject.pages.find(p => p.pageNumber === leftPageNum);
          const rightPage = activeProject.pages.find(p => p.pageNumber === rightPageNum);

          leftComicPage.hidden = false;
          spreadSpineCrease.hidden = false;
          comicPage.hidden = false;

          // Focus indicator for active selected page
          if (activePage.pageNumber === leftPageNum) {
            leftComicPage.classList.add('active-page-focus');
            comicPage.classList.remove('active-page-focus');
          } else {
            leftComicPage.classList.remove('active-page-focus');
            comicPage.classList.add('active-page-focus');
          }

          // Left Page Rendering
          if (leftPage) {
            const leftBorder = getEffectivePageBorder(leftPage, activeProject);
            const leftBg = getEffectivePageBackground(leftPage, activeProject);

            applyLeftPageBorderAndBinding(leftBorder, publication, leftPage.pageNumber);
            applyBackgroundToPage(leftComicPage, leftPageBorderFrame, leftBg);
            renderLiveArtPanels(leftPageCanvasBody, leftPage, activeProject, true);
            leftPageCornerTag.textContent = `PAGE ${leftPage.pageNumber}`;
            leftComicNumbering.textContent = `- ${leftPage.pageNumber} -`;
            leftPageHeading.textContent = `Page ${leftPage.pageNumber} (Left)`;
            leftBorderPillText.textContent = (activePage.id === leftPage.id) ? 'Active Focused Page' : `Page ${leftPage.pageNumber}`;
          } else {
            renderLiveArtPanels(leftPageCanvasBody, null, activeProject, true);
          }

          // Right Page Rendering
          if (rightPage) {
            const rightBorder = getEffectivePageBorder(rightPage, activeProject);
            const rightBg = getEffectivePageBackground(rightPage, activeProject);

            applyPageBorderAndBinding(rightBorder, publication, rightPage.pageNumber);
            applyBackgroundToPage(comicPage, pageBorderFrame, rightBg);
            renderLiveArtPanels(pageCanvasBody, rightPage, activeProject, false);
            pageCornerTag.textContent = `PAGE ${rightPage.pageNumber}`;
            comicNumbering.textContent = `- ${rightPage.pageNumber} -`;
            rightPageTitleHeading.textContent = `Page ${rightPage.pageNumber} (Right)`;
            pageContextDescription.textContent = `Right facing page of Spread ${spreadIndex}.`;
            borderInfoPill.textContent = (activePage.id === rightPage.id) ? 'Active Focused Page' : `Page ${rightPage.pageNumber}`;
          } else {
            // Unassigned facing right page (e.g. project ends on an even page)
            const defaultBorder = activeProject?.defaults?.border || createDefaultBorder('standard');
            const defaultBg = activeProject?.defaults?.background || createDefaultBackground();
            applyPageBorderAndBinding(defaultBorder, publication, rightPageNum);
            applyBackgroundToPage(comicPage, pageBorderFrame, defaultBg);
            renderLiveArtPanels(pageCanvasBody, null, activeProject, false);
            pageCornerTag.textContent = `PAGE ${rightPageNum} (FACING BLANK)`;
            comicNumbering.textContent = `- ${rightPageNum} -`;
            rightPageTitleHeading.textContent = `Page ${rightPageNum} (Facing Page)`;
            pageContextDescription.textContent = `This spread does not have a right page yet. Click "Add Page" to complete this spread.`;
            borderInfoPill.textContent = `Add page to complete spread`;
          }

          // Spread Heading & Meta in Toolbar
          currentPageHeading.textContent = rightPage ? `Pages ${leftPageNum} – ${rightPageNum} (Spread ${spreadIndex})` : `Page ${leftPageNum} (Spread ${spreadIndex} Left)`;
          currentPageMeta.textContent = `Two-Page Spread • Facing Pages ${leftPageNum} & ${rightPageNum} • ${totalPages} pages total`;

          // Spread Navigation Buttons
          prevSpreadBtn.disabled = false;
          prevSpreadBtn.title = (leftPageNum === 2) ? 'Go to Page 1 (Cover)' : `Go to Spread (Pages ${leftPageNum - 2} – ${leftPageNum - 1})`;
          if (rightPageNum < totalPages) {
            nextSpreadBtn.disabled = false;
            nextSpreadBtn.title = `Go to Spread (Pages ${rightPageNum + 1} – ${Math.min(rightPageNum + 2, totalPages)})`;
          } else {
            nextSpreadBtn.disabled = true;
            nextSpreadBtn.title = 'Last spread reached';
          }
        }
      }
    }

    // 7. Toolbar Page Settings Button & Badges
    if (activePage) {
      pageSettingsBadgeLabel.textContent = `Page ${activePage.pageNumber} Settings`;

      const activeBg = getEffectivePageBackground(activePage, activeProject);
      if (pageSettingsSwatchPreview) {
        pageSettingsSwatchPreview.style.backgroundColor = activeBg.color;
      }

      const hasBorderOverride = (activePage.useProjectDefaultBorder === false);
      const hasBgOverride = (activePage.useProjectDefaultBackground === false);

      if (hasBorderOverride && hasBgOverride) {
        pageSettingsStatusPill.textContent = 'Custom Overrides';
        pageSettingsStatusPill.className = 'page-settings-status-pill pill-override';
      } else if (hasBorderOverride) {
        pageSettingsStatusPill.textContent = 'Border Override';
        pageSettingsStatusPill.className = 'page-settings-status-pill pill-override';
      } else if (hasBgOverride) {
        pageSettingsStatusPill.textContent = 'Bg Override';
        pageSettingsStatusPill.className = 'page-settings-status-pill pill-override';
      } else {
        pageSettingsStatusPill.textContent = 'Default';
        pageSettingsStatusPill.className = 'page-settings-status-pill';
      }
    }

    // 8. Toolbar Page Layout Button & Badges
    if (activePage) {
      const activeLayoutTemplate = COMIC_LAYOUT_CATALOG.find(t => t.id === (activePage.layout || 'classic_6_grid')) || COMIC_LAYOUT_CATALOG[1];
      if (pageLayoutBadgeLabel) {
        pageLayoutBadgeLabel.textContent = activeLayoutTemplate.badge || activeLayoutTemplate.name;
      }
      if (activePageLayoutIndicator) {
        activePageLayoutIndicator.textContent = `Target: Page ${activePage.pageNumber}`;
      }
      if (modalActivePageTarget) {
        modalActivePageTarget.textContent = `Target: Page ${activePage.pageNumber}`;
      }
      if (modalGutterSizeSelect) {
        modalGutterSizeSelect.value = (activePage.gutterSize !== undefined) ? String(activePage.gutterSize) : '12';
      }
    }
    renderLayoutsLibrary();

    // 9. Render Pages List (dynamically formatted for single or spread mode)
    renderPagesList(activeProject.pages, activePage?.id, publication);


    // Delete Button State
    if (totalPages <= 1) {
      deleteCurrentPageBtn.disabled = true;
      deleteCurrentPageBtn.style.opacity = '0.4';
      deleteCurrentPageBtn.style.cursor = 'not-allowed';
      deleteCurrentPageBtn.title = 'A project must have at least one page';
    } else {
      deleteCurrentPageBtn.disabled = false;
      deleteCurrentPageBtn.style.opacity = '1';
      deleteCurrentPageBtn.style.cursor = 'pointer';
      deleteCurrentPageBtn.title = 'Delete current page';
    }

    // 10. Refresh Assets
    await refreshProjectAssets();

    // 10b. Update Character Studio Roster Count in Assets Sidebar
    const charList = store.getCharacters(activeProject.id);
    if (charStudioRosterCount) {
      charStudioRosterCount.textContent = `${charList.length} Character${charList.length === 1 ? '' : 's'}`;
    }

    // 10c. Update Chrome storage quota status
    updateChromeStorageQuota();

    // 11. Projects list in modal if open
    if (projectsModal.open) {
      renderProjectsList();
    }
  }

  function applyBackgroundToPage(pageEl, frameEl, bgConfig) {
    if (!pageEl || !frameEl) return;
    const bg = bgConfig || createDefaultBackground();
    const color = bg.color || '#ffffff';
    const target = bg.target || 'full';
    const dark = isColorDark(color);

    if (target === 'full') {
      pageEl.style.backgroundColor = color;
      frameEl.style.backgroundColor = 'transparent';
      pageEl.classList.toggle('theme-dark-page', dark);
      frameEl.classList.toggle('theme-dark-live', false);
    } else {
      pageEl.style.backgroundColor = 'var(--comic-sheet-bg)';
      frameEl.style.backgroundColor = color;
      pageEl.classList.toggle('theme-dark-page', false);
      frameEl.classList.toggle('theme-dark-live', dark);
    }
  }

  function activateSidebarTab(tabName) {
    const isPages = (tabName === 'pages');
    const isLayouts = (tabName === 'layouts');
    const isAssets = (tabName === 'assets');

    tabPagesBtn?.classList.toggle('active', isPages);
    tabPagesBtn?.setAttribute('aria-selected', isPages ? 'true' : 'false');
    pagesSidebarPanel?.classList.toggle('active', isPages);
    if (pagesSidebarPanel) pagesSidebarPanel.hidden = !isPages;

    tabLayoutsBtn?.classList.toggle('active', isLayouts);
    tabLayoutsBtn?.setAttribute('aria-selected', isLayouts ? 'true' : 'false');
    layoutsSidebarPanel?.classList.toggle('active', isLayouts);
    if (layoutsSidebarPanel) layoutsSidebarPanel.hidden = !isLayouts;

    tabAssetsBtn?.classList.toggle('active', isAssets);
    tabAssetsBtn?.setAttribute('aria-selected', isAssets ? 'true' : 'false');
    assetsSidebarPanel?.classList.toggle('active', isAssets);
    if (assetsSidebarPanel) assetsSidebarPanel.hidden = !isAssets;

    if (isLayouts) {
      renderLayoutsLibrary();
    } else if (isAssets) {
      closeAddPageMenu();
      renderAssetsGallery();
    }
  }

  function openLayoutModal() {
    const activePage = store.getActivePage();
    if (activePage) {
      if (modalActivePageTarget) {
        modalActivePageTarget.textContent = `Target: Page ${activePage.pageNumber}`;
      }
      if (modalGutterSizeSelect) {
        modalGutterSizeSelect.value = (activePage.gutterSize !== undefined) ? String(activePage.gutterSize) : '12';
      }
    }
    renderLayoutsLibrary();
    layoutLibraryModal?.showModal();
  }

  let activePanelMenuTarget = null; // { pageId, panelIndex }
  let selectedPanelIndex = 0;

  let activePanelCharTarget = null; // { pageId, panelIndex, pCharId }

  function handleAddCharacterToPanel(pageId, panelIndex) {
    const newChar = store.addPanelCharacter(pageId, panelIndex, {
      expression: 'neutral',
      viewAngle: 0,
      x: 50,
      y: 56,
      scale: 100
    });
    closeAddContentMenu();
    closePanelContextMenu();
    if (newChar) {
      showToast(`Character placed into Panel ${panelIndex + 1}! Pick an expression.`, 'success');
      setTimeout(() => {
        openPanelCharInspector(pageId, panelIndex, newChar.id);
      }, 60);
    }
  }

  function closePanelCharInspector() {
    const pop = document.getElementById('panelCharInspectorPopover');
    if (pop) pop.hidden = true;
    activePanelCharTarget = null;
  }

  function openPanelCharInspector(pageId, panelIndex, pCharId) {
    const pop = document.getElementById('panelCharInspectorPopover');
    if (!pop) return;
    const project = store.getActiveProject();
    const page = project?.pages?.find(p => p.id === pageId);
    const panel = page?.panels?.[panelIndex];
    const pChar = panel?.characters?.find(c => c.id === pCharId);
    if (!pChar) return;

    activePanelCharTarget = { pageId, panelIndex, pCharId };

    const badge = document.getElementById('panelCharPanelBadge');
    if (badge) badge.textContent = `Panel ${panelIndex + 1}`;

    const charSel = document.getElementById('panelCharSelect');
    if (charSel) {
      const chars = Array.isArray(project.characters) ? project.characters : [];
      if (chars.length === 0) {
        charSel.innerHTML = '<option value="__default_male">Default Character</option>';
      } else {
        charSel.innerHTML = chars.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name || 'Unnamed Character')}</option>`).join('');
      }
      charSel.value = pChar.charId || (chars[0]?.id || '__default_male');
    }

    const exprCatBar = document.getElementById('panelCharExpressionCatBar');
    const exprGrid = document.getElementById('panelCharExpressionGrid');
    if (exprGrid) {
      const curExpr = pChar.expression || 'neutral';
      renderExpressionGridWithFilter(exprCatBar, exprGrid, curExpr);
    }

    const angleSlider = document.getElementById('panelCharAngleSlider');
    const angleVal = document.getElementById('panelCharAngleVal');
    if (angleSlider) angleSlider.value = pChar.viewAngle || 0;
    if (angleVal) angleVal.textContent = `${pChar.viewAngle || 0}°`;

    const scaleSlider = document.getElementById('panelCharScaleSlider');
    const scaleVal = document.getElementById('panelCharScaleVal');
    if (scaleSlider) scaleSlider.value = pChar.scale || 100;
    if (scaleVal) scaleVal.textContent = `${pChar.scale || 100}%`;

    const el = document.querySelector(`.panel-character-item[data-pchar-id="${pCharId}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      const popW = 300;
      const popH = 420;
      let left = rect.right + 10;
      let top = rect.top;
      if (left + popW > window.innerWidth - 12) left = Math.max(12, rect.left - popW - 10);
      if (top + popH > window.innerHeight - 12) top = Math.max(12, window.innerHeight - popH - 12);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    } else {
      pop.style.left = '80px';
      pop.style.top = '100px';
    }
    pop.hidden = false;
  }

  function findPanelAtPoint(pageId, clientX, clientY) {
    const boxes = document.querySelectorAll(`.live-panel-box[data-page-id="${pageId}"]`);
    for (const box of boxes) {
      const rect = box.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return {
          box,
          panelIndex: parseInt(box.getAttribute('data-panel-index'), 10),
          rect
        };
      }
    }
    return null;
  }

  function makePanelCharDraggable(charEl, pageId, panelIndex, pCharId) {
    charEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.char-item-controls') || e.target.closest('button')) return;
      e.stopPropagation();
      e.preventDefault();
      const panelBox = charEl.closest('.live-panel-box');
      if (!panelBox) return;

      charEl.classList.add('dragging', 'selected');
      document.querySelectorAll('.panel-character-item.selected').forEach(el => {
        if (el !== charEl) el.classList.remove('selected');
      });

      const panelRect = panelBox.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const initX = parseFloat(charEl.style.left) || 50;
      const initY = parseFloat(charEl.style.top) || 56;
      let finalX = initX;
      let finalY = initY;
      let moved = false;
      const prevOverflow = panelBox.style.overflow;
      const prevZIndex = panelBox.style.zIndex;

      const onMove = (me) => {
        const dx = me.clientX - startX;
        const dy = me.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          moved = true;
          panelBox.style.overflow = 'visible';
          panelBox.style.zIndex = '50';
        }
        if (!panelRect.width || !panelRect.height) return;
        finalX = initX + (dx / panelRect.width) * 100;
        finalY = initY + (dy / panelRect.height) * 100;
        charEl.style.left = `${finalX.toFixed(1)}%`;
        charEl.style.top = `${finalY.toFixed(1)}%`;

        const target = findPanelAtPoint(pageId, me.clientX, me.clientY);
        document.querySelectorAll(`.live-panel-box[data-page-id="${pageId}"].drop-target-panel`).forEach(b => {
          if (!target || b !== target.box) b.classList.remove('drop-target-panel');
        });
        if (target && target.panelIndex !== panelIndex) {
          target.box.classList.add('drop-target-panel');
        }
      };

      const onUp = (upEvt) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        charEl.classList.remove('dragging');
        panelBox.style.overflow = prevOverflow;
        panelBox.style.zIndex = prevZIndex;
        document.querySelectorAll(`.live-panel-box[data-page-id="${pageId}"].drop-target-panel`).forEach(b => {
          b.classList.remove('drop-target-panel');
        });

        if (moved) {
          const target = findPanelAtPoint(pageId, upEvt.clientX, upEvt.clientY);
          if (target && target.panelIndex !== panelIndex && target.rect.width > 0 && target.rect.height > 0) {
            const cRect = charEl.getBoundingClientRect();
            const centerX = cRect.left + cRect.width / 2;
            const centerY = cRect.top + cRect.height / 2;
            const tx = Math.max(5, Math.min(95, ((centerX - target.rect.left) / target.rect.width) * 100));
            const ty = Math.max(5, Math.min(95, ((centerY - target.rect.top) / target.rect.height) * 100));
            if (store.movePanelCharacter(pageId, panelIndex, target.panelIndex, pCharId, Number(tx.toFixed(1)), Number(ty.toFixed(1)))) {
              if (activePanelCharTarget && activePanelCharTarget.pCharId === pCharId) {
                activePanelCharTarget.panelIndex = target.panelIndex;
              }
              showToast(`Moved character to Panel ${target.panelIndex + 1}`, 'info');
            }
          } else {
            const clampedX = Math.max(5, Math.min(95, finalX));
            const clampedY = Math.max(5, Math.min(95, finalY));
            store.updatePanelCharacter(pageId, panelIndex, pCharId, {
              x: Number(clampedX.toFixed(1)),
              y: Number(clampedY.toFixed(1))
            });
          }
        } else {
          openPanelCharInspector(pageId, panelIndex, pCharId);
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  }

  function setupPanelCharInspectorHandlers() {
    const closeBtn = document.getElementById('closePanelCharInspectorBtn');
    const doneBtn = document.getElementById('donePanelCharInspectorBtn');
    const delBtn = document.getElementById('deletePanelCharBtn');
    const charSel = document.getElementById('panelCharSelect');
    const exprCatBar = document.getElementById('panelCharExpressionCatBar');
    const exprGrid = document.getElementById('panelCharExpressionGrid');
    const angleSlider = document.getElementById('panelCharAngleSlider');
    const scaleSlider = document.getElementById('panelCharScaleSlider');

    if (closeBtn) closeBtn.addEventListener('click', closePanelCharInspector);
    if (doneBtn) doneBtn.addEventListener('click', closePanelCharInspector);

    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (!activePanelCharTarget) return;
        const { pageId, panelIndex, pCharId } = activePanelCharTarget;
        store.deletePanelCharacter(pageId, panelIndex, pCharId);
        closePanelCharInspector();
        showToast('Character removed from panel', 'info');
      });
    }

    if (charSel) {
      charSel.addEventListener('change', () => {
        if (!activePanelCharTarget) return;
        const { pageId, panelIndex, pCharId } = activePanelCharTarget;
        store.updatePanelCharacter(pageId, panelIndex, pCharId, { charId: charSel.value });
      });
    }

    bindExpressionCategoryBar(
      exprCatBar,
      exprGrid,
      () => {
        if (!activePanelCharTarget) return 'neutral';
        const { pageId, panelIndex, pCharId } = activePanelCharTarget;
        const page = store.getPage(pageId);
        const panel = page?.panels?.[panelIndex];
        const pChar = (panel?.characters || []).find(c => c.id === pCharId);
        return pChar?.expression || 'neutral';
      },
      (exprId, btn) => {
        if (!activePanelCharTarget) return;
        const { pageId, panelIndex, pCharId } = activePanelCharTarget;
        exprGrid?.querySelectorAll('.expr-btn').forEach(b => b.classList.toggle('active', b === btn));
        store.updatePanelCharacter(pageId, panelIndex, pCharId, { expression: exprId });
      }
    );

    if (angleSlider) {
      angleSlider.addEventListener('input', () => {
        if (!activePanelCharTarget) return;
        const val = parseInt(angleSlider.value, 10) || 0;
        const angleVal = document.getElementById('panelCharAngleVal');
        if (angleVal) angleVal.textContent = `${val}°`;
        const { pageId, panelIndex, pCharId } = activePanelCharTarget;
        store.updatePanelCharacter(pageId, panelIndex, pCharId, { viewAngle: val });
      });
    }

    if (scaleSlider) {
      scaleSlider.addEventListener('input', () => {
        if (!activePanelCharTarget) return;
        const val = parseInt(scaleSlider.value, 10) || 100;
        const scaleVal = document.getElementById('panelCharScaleVal');
        if (scaleVal) scaleVal.textContent = `${val}%`;
        const { pageId, panelIndex, pCharId } = activePanelCharTarget;
        store.updatePanelCharacter(pageId, panelIndex, pCharId, { scale: val });
      });
    }
  }

  function setupPanelActionToolbarHandlers() {
    const addContentBtn = document.getElementById('toolbarAddContentBtn');
    const addTextBtn = document.getElementById('toolbarAddTextBtn');
    const addCharBtn = document.getElementById('toolbarAddCharacterBtn');
    const panelSettingsBtn = document.getElementById('toolbarPanelSettingsBtn');

    if (addContentBtn) {
      addContentBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const activePage = store.getActivePage();
        if (!activePage) return;
        openAddContentMenu(activePage.id, selectedPanelIndex, addContentBtn);
      });
    }

    if (addTextBtn) {
      addTextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const activePage = store.getActivePage();
        if (!activePage) return;
        handleAddTextToPanel(activePage.id, selectedPanelIndex);
      });
    }

    if (addCharBtn) {
      addCharBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const activePage = store.getActivePage();
        if (!activePage) return;
        handleAddCharacterToPanel(activePage.id, selectedPanelIndex);
      });
    }

    if (panelSettingsBtn) {
      panelSettingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const activePage = store.getActivePage();
        if (!activePage) return;
        const rect = panelSettingsBtn.getBoundingClientRect();
        openPanelSettingsMenu(activePage.id, selectedPanelIndex, rect.left, rect.bottom + 6);
      });
    }

    setupPanelCharInspectorHandlers();
  }

  function renderLiveArtPanels(containerEl, page, project, isLeftPage = false) {
    if (!containerEl) return;
    if (!page) {
      containerEl.innerHTML = `
        <div class="canvas-placeholder">
          <div class="placeholder-graphic">
            <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="6" y="6" width="36" height="36" rx="3"/>
              <line x1="6" y1="18" x2="42" y2="18"/>
              <line x1="20" y1="18" x2="20" y2="42"/>
            </svg>
          </div>
          <span class="placeholder-text">Facing Page Blank</span>
          <span class="placeholder-sub">Click "Add Page" to complete this spread</span>
        </div>
      `;
      return;
    }

    const layoutId = page.layout || 'classic_6_grid';
    const template = COMIC_LAYOUT_CATALOG.find(t => t.id === layoutId) || COMIC_LAYOUT_CATALOG[1];
    const gutter = (page.gutterSize !== undefined) ? page.gutterSize : 12;
    const refW = 1000;
    const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
    const refH = Math.round(refW * aspect);
    const panels = getPagePanels(page, refW, refH, gutter);

    const pageBg = getEffectivePageBackground(page, project);
    const isDark = isColorDark(pageBg.color);
    const frameEl = containerEl.closest('.page-border-frame');
    if (frameEl) {
      frameEl.classList.toggle('theme-dark-live', isDark);
    }

    let panelsHtml = '';
    panels.forEach((p, idx) => {
      const leftPct = (p.x / refW * 100).toFixed(2);
      const topPct = (p.y / refH * 100).toFixed(2);
      const widthPct = (p.w / refW * 100).toFixed(2);
      const heightPct = (p.h / refH * 100).toFixed(2);

      const shapeClass = 'shape-' + (p.shape || 'rect');
      const hasCustomBg = Boolean(p.bgColor);
      const isCustomBgDark = hasCustomBg ? isColorDark(p.bgColor) : isDark;
      const bgClass = hasCustomBg ? (isCustomBgDark ? 'panel-dark-bg' : 'panel-light-bg') : '';
      const bgStyle = hasCustomBg ? `background-color: ${p.bgColor};` : '';
      const borderStyle = p.borderColor ? `border-color: ${p.borderColor};` : '';

      let textsHtml = '';
      if (Array.isArray(p.texts) && p.texts.length > 0) {
        textsHtml = p.texts.map(t => {
          const posX = (t.x !== undefined) ? t.x : 20;
          const posY = (t.y !== undefined) ? t.y : 20;
          const shape = t.shape || 'balloon';
          const bg = (t.bgColor !== undefined) ? t.bgColor : '#ffffff';
          const color = t.fontColor || '#000000';
          const size = t.fontSize || 16;
          const font = t.fontFamily || 'Comic Neue';
          const tail = t.tailPosition || 'bottom-left';

          let tailSvg = '';
          if ((shape === 'balloon' || shape === 'whisper') && tail !== 'none') {
            const tailFill = (bg === 'transparent') ? '#ffffff' : bg;
            const dashAttr = shape === 'whisper' ? ' stroke-dasharray="3,2"' : '';
            tailSvg = `
              <svg class="bubble-tail-svg tail-${tail}" width="14" height="12" viewBox="0 0 14 12" fill="none">
                <path d="M0 0 L14 0 L2 12 Z" fill="${tailFill}" stroke="#000000" stroke-width="2"${dashAttr}/>
                <line x1="0" y1="0" x2="14" y2="0" stroke="${tailFill}" stroke-width="3"/>
              </svg>
            `;
          } else if (shape === 'thought' && tail !== 'none') {
            const tailFill = (bg === 'transparent') ? '#ffffff' : bg;
            tailSvg = `
              <svg class="thought-bubbles-tail tail-${tail}" width="18" height="14" viewBox="0 0 18 14" fill="none">
                <circle cx="5" cy="4" r="3.5" fill="${tailFill}" stroke="#000000" stroke-width="1.8"/>
                <circle cx="12" cy="11" r="2" fill="${tailFill}" stroke="#000000" stroke-width="1.5"/>
              </svg>
            `;
          }

          const bgStyle = (bg === 'transparent') ? 'background: transparent;' : `background-color: ${bg};`;
          const fontStyle = `font-family: '${font}', cursive, sans-serif; font-size: ${size}px; color: ${color};`;

          return `
            <div class="panel-text-item text-shape-${shape}" 
                 data-text-id="${t.id}" 
                 data-panel-index="${idx}" 
                 data-page-id="${page.id}"
                 style="left: ${posX}%; top: ${posY}%; ${bgStyle} ${fontStyle}">
              <div class="text-item-controls">
                <button type="button" class="btn-text-ctrl btn-text-edit" title="Edit Text Settings">✎</button>
                <button type="button" class="btn-text-ctrl btn-text-del" title="Delete Text">✕</button>
              </div>
              <div class="text-item-body">${escapeHtml(t.text || 'Text...')}</div>
              ${tailSvg}
            </div>
          `;
        }).join('');
      }

      let charsHtml = '';
      if (Array.isArray(p.characters) && p.characters.length > 0) {
        const projChars = Array.isArray(project?.characters) ? project.characters : [];
        charsHtml = p.characters.map(pc => {
          const baseChar = projChars.find(c => c.id === pc.charId) || projChars[0] || createDefaultCharacter('male');
          const posX = (pc.x !== undefined) ? pc.x : 50;
          const posY = (pc.y !== undefined) ? pc.y : 56;
          const sc = (pc.scale || 100) / 100;
          const exprObj = EXPRESSIONS_LIBRARY.find(e => e.id === (pc.expression || 'neutral')) || EXPRESSIONS_LIBRARY[0];
          const svgMarkup = getCharacterMannequinSvg(baseChar, baseChar.themeColor || '#6366f1', false, pc.viewAngle || 0, exprObj.id);
          return `
            <div class="panel-character-item"
                 data-pchar-id="${pc.id}"
                 data-panel-index="${idx}"
                 data-page-id="${page.id}"
                 data-expression="${exprObj.id}"
                 style="left: ${posX}%; top: ${posY}%; transform: translate(-50%, -50%) scale(${sc});"
                 title="${escapeHtml(baseChar.name || 'Character')} • ${escapeHtml(exprObj.name)} (Drag to move, click ✎ to change expression)">
              <div class="char-item-controls">
                <button type="button" class="btn-text-ctrl btn-pchar-edit" title="Change Expression &amp; Angle">${exprObj.icon} ✎</button>
                <button type="button" class="btn-text-ctrl btn-pchar-del" title="Remove Character">✕</button>
              </div>
              ${svgMarkup}
            </div>
          `;
        }).join('');
      }

      const isSel = idx === Math.min(selectedPanelIndex, Math.max(0, panels.length - 1));
      panelsHtml += `
        <div class="live-panel-box ${shapeClass} ${bgClass} ${isSel ? 'is-selected' : ''}" 
             style="left: ${leftPct}%; top: ${topPct}%; width: ${widthPct}%; height: ${heightPct}%; ${bgStyle} ${borderStyle}" 
             data-panel-index="${idx}" 
             data-panel-id="${p.id || ('pnl_' + idx)}"
             data-page-id="${page.id}"
             tabindex="0"
             title="Click to select panel • Right-click for panel menu">
          <div class="live-panel-content-area">
            <div class="panel-character-layer">
              ${charsHtml}
            </div>
            <div class="panel-text-layer">
              ${textsHtml}
            </div>
          </div>
        </div>
      `;
    });

    selectedPanelIndex = Math.max(0, Math.min(selectedPanelIndex, Math.max(0, panels.length - 1)));
    const targetLabelEl = document.getElementById('activePanelTargetLabel');
    if (targetLabelEl) {
      targetLabelEl.textContent = `Panel ${selectedPanelIndex + 1}`;
    }

    containerEl.innerHTML = `
      <div class="live-art-wrapper">
        <div class="live-art-panel-grid" style="--gutter-px: ${gutter}px;">
          ${panelsHtml}
        </div>
      </div>
    `;

    // Attach draggable behavior & controls for each panel character
    containerEl.querySelectorAll('.panel-character-item').forEach(charEl => {
      const pIdx = parseInt(charEl.getAttribute('data-panel-index'), 10);
      const pCharId = charEl.getAttribute('data-pchar-id');
      makePanelCharDraggable(charEl, page.id, pIdx, pCharId);

      const editBtn = charEl.querySelector('.btn-pchar-edit');
      if (editBtn) {
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openPanelCharInspector(page.id, pIdx, pCharId);
        });
      }
      const delBtn = charEl.querySelector('.btn-pchar-del');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          store.deletePanelCharacter(page.id, pIdx, pCharId);
          closePanelCharInspector();
          showToast('Character removed from panel', 'info');
        });
      }
    });

    // Attach draggable behavior & controls for each text item
    const textItems = containerEl.querySelectorAll('.panel-text-item');
    textItems.forEach(textEl => {
      const pIdx = parseInt(textEl.getAttribute('data-panel-index'), 10);
      const textId = textEl.getAttribute('data-text-id');
      makeTextItemDraggable(textEl, page.id, pIdx, textId);

      const editBtn = textEl.querySelector('.btn-text-edit');
      if (editBtn) {
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openTextInspector(page.id, pIdx, textId);
        });
      }

      const delBtn = textEl.querySelector('.btn-text-del');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          store.deletePanelText(page.id, pIdx, textId);
          showToast('Text removed from panel', 'info');
          closeTextInspector();
        });
      }
    });

    // Attach click selection & right-click contextmenu listeners
    const panelBoxes = containerEl.querySelectorAll('.live-panel-box');
    panelBoxes.forEach(box => {
      const pIdx = parseInt(box.getAttribute('data-panel-index'), 10);

      box.addEventListener('click', () => {
        selectedPanelIndex = pIdx;
        panelBoxes.forEach(b => b.classList.toggle('is-selected', b === box));
        const lbl = document.getElementById('activePanelTargetLabel');
        if (lbl) lbl.textContent = `Panel ${pIdx + 1}`;
      });

      box.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        selectedPanelIndex = pIdx;
        panelBoxes.forEach(b => b.classList.toggle('is-selected', b === box));
        const lbl = document.getElementById('activePanelTargetLabel');
        if (lbl) lbl.textContent = `Panel ${pIdx + 1}`;
        openPanelSettingsMenu(page.id, pIdx, e.clientX, e.clientY);
      });
    });
  }

  function openPanelSettingsMenu(pageId, panelIndex, clickX, clickY) {
    const project = store.getActiveProject();
    if (!project) return;
    const page = project.pages.find(p => p.id === pageId);
    if (!page) return;

    const aspect = (project?.settings?.height || 1240) / (project?.settings?.width || 800);
    const gutter = (page.gutterSize !== undefined) ? page.gutterSize : 12;
    store.ensurePagePanels(page, 1000, Math.round(1000 * aspect), gutter);

    const panel = page.panels[panelIndex];
    if (!panel) return;

    activePanelMenuTarget = { pageId, panelIndex };

    // Update Header
    const panelMenuBadge = document.getElementById('panelMenuBadge');
    if (panelMenuBadge) {
      panelMenuBadge.textContent = panel.label || `Panel ${panelIndex + 1}`;
    }

    // Update Background Color Swatches & Custom Picker
    const panelBgSwatches = document.getElementById('panelBgSwatches');
    const panelCustomColorPicker = document.getElementById('panelCustomColorPicker');
    const panelColorHex = document.getElementById('panelColorHex');
    const curColor = panel.bgColor || '';

    if (panelBgSwatches) {
      panelBgSwatches.querySelectorAll('.panel-swatch').forEach(swatch => {
        const swColor = swatch.getAttribute('data-color') || '';
        swatch.classList.toggle('active', swColor.toLowerCase() === curColor.toLowerCase());
      });
    }

    if (panelCustomColorPicker) {
      panelCustomColorPicker.value = (curColor.startsWith('#') && curColor.length === 7) ? curColor : '#ffffff';
    }
    if (panelColorHex) {
      panelColorHex.textContent = curColor || 'Transparent';
    }

    // Update Border Color Swatches & Custom Picker
    const panelBorderSwatches = document.getElementById('panelBorderSwatches');
    const panelCustomBorderColorPicker = document.getElementById('panelCustomBorderColorPicker');
    const panelBorderColorHex = document.getElementById('panelBorderColorHex');
    const curBorderColor = panel.borderColor || '';

    if (panelBorderSwatches) {
      panelBorderSwatches.querySelectorAll('.panel-swatch').forEach(swatch => {
        const swColor = swatch.getAttribute('data-color') || '';
        swatch.classList.toggle('active', swColor.toLowerCase() === curBorderColor.toLowerCase());
      });
    }
    if (panelCustomBorderColorPicker) {
      panelCustomBorderColorPicker.value = (curBorderColor.startsWith('#') && curBorderColor.length === 7) ? curBorderColor : '#111827';
    }
    if (panelBorderColorHex) {
      panelBorderColorHex.textContent = curBorderColor === 'transparent' ? 'Transparent' : (curBorderColor || 'Default');
    }
    document.querySelectorAll('.panel-border-preset-btn').forEach(btn => {
      btn.classList.toggle('active', (btn.getAttribute('data-border-preset') || '').toLowerCase() === curBorderColor.toLowerCase());
    });

    // Update Shape Buttons
    const panelShapeOptions = document.getElementById('panelShapeOptions');
    if (panelShapeOptions) {
      const curShape = panel.shape || 'rect';
      panelShapeOptions.querySelectorAll('.panel-shape-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-shape') === curShape);
      });
    }

    // Update Merge Neighbors List
    const panelMergeList = document.getElementById('panelMergeList');
    if (panelMergeList) {
      const neighbors = findNeighborPanels(panelIndex, page.panels, gutter);
      if (neighbors.length === 0) {
        panelMergeList.innerHTML = `<div class="panel-merge-empty">No neighboring panels available to merge</div>`;
      } else {
        panelMergeList.innerHTML = neighbors.map(n => `
          <button type="button" class="btn-merge-neighbor" data-neighbor-index="${n.index}">
            <span>${escapeHtml(n.label)}</span>
            <span class="merge-dir-pill">${escapeHtml(n.direction)}</span>
          </button>
        `).join('');

        panelMergeList.querySelectorAll('.btn-merge-neighbor').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nIdx = parseInt(btn.getAttribute('data-neighbor-index'), 10);
            store.mergePanels(page.id, panelIndex, nIdx);
            showToast(`Merged ${panel.label || 'panel'} successfully!`, 'success');
            closePanelContextMenu();
          });
        });
      }
    }

    // Update Delete button state
    const deleteCurrentPanelBtn = document.getElementById('deleteCurrentPanelBtn');
    if (deleteCurrentPanelBtn) {
      deleteCurrentPanelBtn.disabled = page.panels.length <= 1;
      deleteCurrentPanelBtn.style.opacity = page.panels.length <= 1 ? '0.4' : '1';
    }

    // Position menu within viewport
    const menuEl = document.getElementById('panelContextMenu');
    if (!menuEl) return;
    menuEl.hidden = false;

    const menuW = 310;
    const menuH = 460;
    const pad = 12;
    let posX = clickX;
    let posY = clickY;

    if (posX + menuW > window.innerWidth - pad) {
      posX = Math.max(pad, window.innerWidth - menuW - pad);
    }
    if (posY + menuH > window.innerHeight - pad) {
      posY = Math.max(pad, window.innerHeight - menuH - pad);
    }

    menuEl.style.left = `${Math.round(posX)}px`;
    menuEl.style.top = `${Math.round(posY)}px`;
  }

  function closePanelContextMenu() {
    const menuEl = document.getElementById('panelContextMenu');
    if (menuEl) {
      menuEl.hidden = true;
    }
    activePanelMenuTarget = null;
  }

  window.openPanelSettingsMenu = openPanelSettingsMenu;
  window.closePanelContextMenu = closePanelContextMenu;
  window.findNeighborPanels = findNeighborPanels;

  function setupPanelSettingsMenuHandlers() {
    const menuEl = document.getElementById('panelContextMenu');
    if (!menuEl) return;

    // 0. Quick Add Text Button
    const contextAddTextBtn = document.getElementById('panelContextMenuAddTextBtn');
    if (contextAddTextBtn) {
      contextAddTextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        const { pageId, panelIndex } = activePanelMenuTarget;
        handleAddTextToPanel(pageId, panelIndex);
      });
    }

    // 1. Close button
    const closeBtn = document.getElementById('closePanelContextMenuBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closePanelContextMenu();
      });
    }

    // 2. Background Color Swatches
    const swatchesContainer = document.getElementById('panelBgSwatches');
    if (swatchesContainer) {
      swatchesContainer.addEventListener('click', (e) => {
        const swatch = e.target.closest('.panel-swatch');
        if (!swatch || !activePanelMenuTarget) return;
        const color = swatch.dataset.color || '';
        store.setPanelBgColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, color);

        // Update active swatch UI
        swatchesContainer.querySelectorAll('.panel-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');

        const colorHex = document.getElementById('panelColorHex');
        if (colorHex) {
          colorHex.textContent = color || 'Transparent';
        }
        const picker = document.getElementById('panelCustomColorPicker');
        if (picker && color.startsWith('#')) {
          picker.value = color;
        }

        showToast(color ? `Panel color updated to ${color}` : 'Panel background set to transparent', 'info');
      });
    }

    // 3. Reset Background Color Button
    const resetBgBtn = document.getElementById('resetPanelBgColorBtn');
    if (resetBgBtn) {
      resetBgBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        store.setPanelBgColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, '');

        if (swatchesContainer) {
          swatchesContainer.querySelectorAll('.panel-swatch').forEach(s => {
            s.classList.toggle('active', (s.dataset.color || '') === '');
          });
        }
        const colorHex = document.getElementById('panelColorHex');
        if (colorHex) colorHex.textContent = 'Transparent';

        showToast('Panel background reset to transparent', 'info');
      });
    }

    // 4. Custom Color Picker
    const customColorPicker = document.getElementById('panelCustomColorPicker');
    if (customColorPicker) {
      customColorPicker.addEventListener('input', (e) => {
        if (!activePanelMenuTarget) return;
        const color = e.target.value;
        store.setPanelBgColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, color);
        const colorHex = document.getElementById('panelColorHex');
        if (colorHex) colorHex.textContent = color;
        if (swatchesContainer) {
          swatchesContainer.querySelectorAll('.panel-swatch').forEach(s => {
            s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === color.toLowerCase());
          });
        }
      });
    }

    // 4.5. Border Color Swatches, Transparent, Reset & Custom Picker
    const borderSwatchesContainer = document.getElementById('panelBorderSwatches');
    const customBorderPicker = document.getElementById('panelCustomBorderColorPicker');
    const transparentBorderBtn = document.getElementById('transparentPanelBorderColorBtn');
    const resetBorderBtn = document.getElementById('resetPanelBorderColorBtn');
    const syncBorderColorUI = (color) => {
      if (borderSwatchesContainer) {
        borderSwatchesContainer.querySelectorAll('.panel-swatch').forEach(s => {
          s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === color.toLowerCase());
        });
      }
      const hexEl = document.getElementById('panelBorderColorHex');
      if (hexEl) hexEl.textContent = color === 'transparent' ? 'Transparent' : (color || 'Default');
      document.querySelectorAll('.panel-border-preset-btn').forEach(btn => {
        btn.classList.toggle('active', (btn.getAttribute('data-border-preset') || '').toLowerCase() === color.toLowerCase());
      });
      if (customBorderPicker && color.startsWith('#')) {
        customBorderPicker.value = color;
      }
    };

    document.querySelectorAll('.panel-border-preset-btn').forEach(btn => {
      if (btn === transparentBorderBtn) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        const color = btn.getAttribute('data-border-preset') || '';
        store.setPanelBorderColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, color);
        syncBorderColorUI(color);
        showToast(color ? `Panel border color updated to ${color}` : 'Panel border color reset to default', 'info');
      });
    });

    if (borderSwatchesContainer) {
      borderSwatchesContainer.addEventListener('click', (e) => {
        const swatch = e.target.closest('.panel-swatch');
        if (!swatch || !activePanelMenuTarget) return;
        const color = swatch.dataset.color || '';
        store.setPanelBorderColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, color);
        syncBorderColorUI(color);
        const msg = color === 'transparent'
          ? 'Panel border set to transparent'
          : (color ? `Panel border color updated to ${color}` : 'Panel border color reset to default');
        showToast(msg, 'info');
      });
    }

    if (transparentBorderBtn) {
      transparentBorderBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        store.setPanelBorderColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, 'transparent');
        syncBorderColorUI('transparent');
        showToast('Panel border set to transparent', 'info');
      });
    }

    if (resetBorderBtn) {
      resetBorderBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        store.setPanelBorderColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, '');
        syncBorderColorUI('');
        showToast('Panel border color reset to default', 'info');
      });
    }

    if (customBorderPicker) {
      customBorderPicker.addEventListener('input', (e) => {
        if (!activePanelMenuTarget) return;
        const color = e.target.value;
        store.setPanelBorderColor(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, color);
        syncBorderColorUI(color);
      });
    }

    // 5. Split Panel Buttons
    const splitBtns = menuEl.querySelectorAll('.panel-split-grid .panel-action-btn');
    splitBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        const splitType = btn.dataset.split;
        if (!splitType) return;
        const targetPageId = activePanelMenuTarget.pageId;
        const targetPanelIdx = activePanelMenuTarget.panelIndex;
        store.splitPanel(targetPageId, targetPanelIdx, splitType);
        const splitTitle = btn.querySelector('span')?.textContent || 'sub-panels';
        showToast(`Split panel into ${splitTitle}!`, 'success');
        closePanelContextMenu();
      });
    });

    // 6. Panel Shape Options
    const shapeBtns = menuEl.querySelectorAll('.panel-shape-options .panel-shape-btn');
    shapeBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        const shape = btn.dataset.shape || 'rect';
        store.setPanelShape(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex, shape);
        shapeBtns.forEach(b => b.classList.toggle('active', b === btn));
        showToast(`Panel shape set to ${shape}!`, 'info');
      });
    });

    // 7. Delete Panel Button
    const deletePanelBtn = document.getElementById('deleteCurrentPanelBtn');
    if (deletePanelBtn) {
      deletePanelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        store.deletePanel(activePanelMenuTarget.pageId, activePanelMenuTarget.panelIndex);
        showToast('Panel removed from page', 'info');
        closePanelContextMenu();
      });
    }

    // 8. Reset Page Panels Button
    const resetPanelsBtn = document.getElementById('resetPagePanelsBtn');
    if (resetPanelsBtn) {
      resetPanelsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activePanelMenuTarget) return;
        store.resetPagePanels(activePanelMenuTarget.pageId);
        showToast('Reset panels to layout template grid', 'info');
        closePanelContextMenu();
      });
    }

    // 9. Close on outside pointer click or Escape
    document.addEventListener('pointerdown', (e) => {
      if (!menuEl || menuEl.hidden) return;
      if (menuEl.contains(e.target)) return;
      if (e.target.closest && (e.target.closest('.btn-panel-settings') || e.target.closest('#panelContextMenuAddTextBtn'))) return;
      closePanelContextMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuEl && !menuEl.hidden) {
        closePanelContextMenu();
      }
    });
  }

  /* ==========================================================================
     Add Content Popover Menu & Panel Text Management
     ========================================================================== */
  let activeAddContentTarget = null; // { pageId, panelIndex }
  let activeTextInspectorTarget = null; // { pageId, panelIndex, textId }

  function openAddContentMenu(pageId, panelIndex, anchorEl) {
    const menuEl = document.getElementById('addContentMenu');
    if (!menuEl) return;
    activeAddContentTarget = { pageId, panelIndex };

    const badge = document.getElementById('addContentPanelBadge');
    if (badge) {
      badge.textContent = `Panel ${panelIndex + 1}`;
    }

    const rect = anchorEl.getBoundingClientRect();
    const menuW = 290;
    const menuH = 200;
    const pad = 12;

    let left = rect.left;
    let top = rect.bottom + 6;

    if (left + menuW > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - menuW - pad);
    }
    if (top + menuH > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - menuH - 6);
    }

    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = `${Math.round(top)}px`;
    menuEl.hidden = false;
  }

  function closeAddContentMenu() {
    const menuEl = document.getElementById('addContentMenu');
    if (menuEl) menuEl.hidden = true;
    activeAddContentTarget = null;
  }

  function handleAddTextToPanel(pageId, panelIndex) {
    const newText = store.addPanelText(pageId, panelIndex, {
      text: 'Enter dialogue...',
      x: 25,
      y: 25,
      fontFamily: 'Comic Neue',
      fontSize: 16,
      fontColor: '#000000',
      bgColor: '#ffffff',
      shape: 'balloon',
      tailPosition: 'bottom-left'
    });
    closeAddContentMenu();
    closePanelContextMenu();
    showToast(`Added text bubble to Panel ${panelIndex + 1}! Drag to position.`, 'success');

    if (newText) {
      setTimeout(() => {
        openTextInspector(pageId, panelIndex, newText.id);
      }, 60);
    }
  }

  function makeTextItemDraggable(textEl, pageId, panelIndex, textId) {
    textEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.text-item-controls') || e.target.closest('button')) return;
      e.stopPropagation();
      e.preventDefault();

      const panelBox = textEl.closest('.live-panel-box');
      if (!panelBox) return;

      try {
        textEl.setPointerCapture(e.pointerId);
      } catch (_) {}

      textEl.classList.add('dragging');
      textEl.classList.add('selected');

      document.querySelectorAll('.panel-text-item.selected').forEach(el => {
        if (el !== textEl) el.classList.remove('selected');
      });

      const panelRect = panelBox.getBoundingClientRect();
      const textRect = textEl.getBoundingClientRect();

      const startPointerX = e.clientX;
      const startPointerY = e.clientY;

      const initialLeftPx = textRect.left - panelRect.left;
      const initialTopPx = textRect.top - panelRect.top;

      let finalPctX = parseFloat(textEl.style.left) || 20;
      let finalPctY = parseFloat(textEl.style.top) || 20;
      let hasMoved = false;
      const prevOverflow = panelBox.style.overflow;
      const prevZIndex = panelBox.style.zIndex;

      const onPointerMove = (moveEvt) => {
        const deltaX = moveEvt.clientX - startPointerX;
        const deltaY = moveEvt.clientY - startPointerY;

        if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
          hasMoved = true;
          panelBox.style.overflow = 'visible';
          panelBox.style.zIndex = '50';
        }

        const newLeftPx = initialLeftPx + deltaX;
        const newTopPx = initialTopPx + deltaY;

        finalPctX = (panelRect.width > 0) ? (newLeftPx / panelRect.width) * 100 : 0;
        finalPctY = (panelRect.height > 0) ? (newTopPx / panelRect.height) * 100 : 0;

        textEl.style.left = `${finalPctX.toFixed(2)}%`;
        textEl.style.top = `${finalPctY.toFixed(2)}%`;

        const target = findPanelAtPoint(pageId, moveEvt.clientX, moveEvt.clientY);
        document.querySelectorAll(`.live-panel-box[data-page-id="${pageId}"].drop-target-panel`).forEach(b => {
          if (!target || b !== target.box) b.classList.remove('drop-target-panel');
        });
        if (target && target.panelIndex !== panelIndex) {
          target.box.classList.add('drop-target-panel');
        }
      };

      const onPointerUp = (upEvt) => {
        try {
          textEl.releasePointerCapture(upEvt.pointerId);
        } catch (_) {}
        textEl.classList.remove('dragging');
        panelBox.style.overflow = prevOverflow;
        panelBox.style.zIndex = prevZIndex;
        document.querySelectorAll(`.live-panel-box[data-page-id="${pageId}"].drop-target-panel`).forEach(b => {
          b.classList.remove('drop-target-panel');
        });
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);

        if (hasMoved) {
          const target = findPanelAtPoint(pageId, upEvt.clientX, upEvt.clientY);
          if (target && target.panelIndex !== panelIndex && target.rect.width > 0 && target.rect.height > 0) {
            const curRect = textEl.getBoundingClientRect();
            const relLeft = curRect.left - target.rect.left;
            const relTop = curRect.top - target.rect.top;
            const maxLeft = Math.max(0, target.rect.width - curRect.width);
            const maxTop = Math.max(0, target.rect.height - curRect.height);
            const tx = (Math.max(0, Math.min(relLeft, maxLeft)) / target.rect.width) * 100;
            const ty = (Math.max(0, Math.min(relTop, maxTop)) / target.rect.height) * 100;
            if (store.movePanelText(pageId, panelIndex, target.panelIndex, textId, parseFloat(tx.toFixed(2)), parseFloat(ty.toFixed(2)))) {
              if (activeTextInspectorTarget && activeTextInspectorTarget.textId === textId) {
                activeTextInspectorTarget.panelIndex = target.panelIndex;
              }
              showToast(`Moved text to Panel ${target.panelIndex + 1}`, 'info');
            }
          } else {
            const curRect = textEl.getBoundingClientRect();
            const relLeft = curRect.left - panelRect.left;
            const relTop = curRect.top - panelRect.top;
            const maxLeft = Math.max(0, panelRect.width - curRect.width);
            const maxTop = Math.max(0, panelRect.height - curRect.height);
            const clampedX = (panelRect.width > 0) ? (Math.max(0, Math.min(relLeft, maxLeft)) / panelRect.width) * 100 : 0;
            const clampedY = (panelRect.height > 0) ? (Math.max(0, Math.min(relTop, maxTop)) / panelRect.height) * 100 : 0;
            store.updatePanelText(pageId, panelIndex, textId, {
              x: parseFloat(clampedX.toFixed(2)),
              y: parseFloat(clampedY.toFixed(2))
            });
          }
        } else {
          openTextInspector(pageId, panelIndex, textId);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    });

    textEl.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      openTextInspector(pageId, panelIndex, textId);
    });
  }

  function openTextInspector(pageId, panelIndex, textId) {
    const project = store.getActiveProject();
    if (!project) return;
    const page = project.pages.find(p => p.id === pageId);
    if (!page) return;
    const panel = page.panels?.[panelIndex];
    if (!panel || !Array.isArray(panel.texts)) return;
    const textItem = panel.texts.find(t => t.id === textId);
    if (!textItem) return;

    activeTextInspectorTarget = { pageId, panelIndex, textId };

    const inspectorEl = document.getElementById('panelTextInspector');
    if (!inspectorEl) return;

    // Header badge
    const badge = document.getElementById('textInspectorBadge');
    if (badge) {
      badge.textContent = `${panel.label || ('Panel ' + (panelIndex + 1))} • Text`;
    }

    // Text content
    const textarea = document.getElementById('textInspectorContent');
    if (textarea) {
      textarea.value = textItem.text || '';
    }

    // Font Type buttons
    const fontGrid = document.getElementById('fontFamilyGrid');
    const activeFontLabel = document.getElementById('activeFontLabel');
    if (fontGrid) {
      const curFont = textItem.fontFamily || 'Comic Neue';
      fontGrid.querySelectorAll('.font-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.font === curFont);
      });
      if (activeFontLabel) activeFontLabel.textContent = curFont;
    }

    // Font Size slider and presets
    const sizeSlider = document.getElementById('textFontSizeSlider');
    const sizeReadout = document.getElementById('textFontSizeReadout');
    const curSize = textItem.fontSize || 16;
    if (sizeSlider) sizeSlider.value = curSize;
    if (sizeReadout) sizeReadout.textContent = `${curSize}px`;
    const sizePresets = inspectorEl.querySelectorAll('.btn-size-preset');
    sizePresets.forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.size, 10) === curSize);
    });

    // Text Color
    const curColor = textItem.fontColor || '#000000';
    const colorHex = document.getElementById('textColorHex');
    const colorPicker = document.getElementById('textColorPicker');
    if (colorHex) colorHex.textContent = curColor;
    if (colorPicker) colorPicker.value = (curColor.startsWith('#') && curColor.length === 7) ? curColor : '#000000';
    const colorSwatches = document.getElementById('textColorSwatches');
    if (colorSwatches) {
      colorSwatches.querySelectorAll('.panel-swatch').forEach(s => {
        s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === curColor.toLowerCase());
      });
    }

    // Bubble Shape
    const curShape = textItem.shape || 'balloon';
    const shapeGrid = document.getElementById('textShapeGrid');
    if (shapeGrid) {
      shapeGrid.querySelectorAll('.text-shape-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.shape === curShape);
      });
    }

    // Tail Section visibility & active button
    const tailSec = document.getElementById('tailDirectionSection');
    if (tailSec) {
      tailSec.style.display = (curShape === 'balloon' || curShape === 'thought' || curShape === 'whisper') ? 'flex' : 'none';
    }
    const tailGrid = document.getElementById('tailDirectionGrid');
    if (tailGrid) {
      const curTail = textItem.tailPosition || 'bottom-left';
      tailGrid.querySelectorAll('.btn-tail-dir').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tail === curTail);
      });
    }

    // Background Color
    const curBg = (textItem.bgColor !== undefined) ? textItem.bgColor : '#ffffff';
    const bgHex = document.getElementById('textBgColorHex');
    const bgPicker = document.getElementById('textBgColorPicker');
    if (bgHex) bgHex.textContent = curBg;
    if (bgPicker) bgPicker.value = (curBg.startsWith('#') && curBg.length === 7) ? curBg : '#ffffff';
    const bgSwatches = document.getElementById('textBgSwatches');
    if (bgSwatches) {
      bgSwatches.querySelectorAll('.panel-swatch').forEach(s => {
        s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === curBg.toLowerCase());
      });
    }

    // Position inspector nicely near panel or center-right
    inspectorEl.hidden = false;
    const menuW = 330;
    const pad = 16;
    let posX = window.innerWidth - menuW - pad;
    let posY = 80;

    inspectorEl.style.left = `${Math.round(posX)}px`;
    inspectorEl.style.top = `${Math.round(posY)}px`;
  }

  function closeTextInspector() {
    const inspectorEl = document.getElementById('panelTextInspector');
    if (inspectorEl) inspectorEl.hidden = true;
    activeTextInspectorTarget = null;
  }

  function setupAddContentMenuHandlers() {
    const menuEl = document.getElementById('addContentMenu');
    if (!menuEl) return;

    // Add Text Option button
    const addTextBtn = document.getElementById('addContentTextBtn');
    if (addTextBtn) {
      addTextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeAddContentTarget) return;
        const { pageId, panelIndex } = activeAddContentTarget;
        handleAddTextToPanel(pageId, panelIndex);
      });
    }

    // Add Art Option button
    const addAssetBtn = document.getElementById('addContentAssetBtn');
    if (addAssetBtn) {
      addAssetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeAddContentTarget) return;
        const { pageId, panelIndex } = activeAddContentTarget;
        closeAddContentMenu();
        showToast(`Selected Panel ${panelIndex + 1}. Choose an asset from the library.`, 'info');
        activateSidebarTab('assets');
      });
    }

    // Add Character Option button
    const addCharBtn = document.getElementById('addContentCharBtn');
    if (addCharBtn) {
      addCharBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeAddContentTarget) return;
        const { pageId, panelIndex } = activeAddContentTarget;
        handleAddCharacterToPanel(pageId, panelIndex);
      });
    }

    // Outside pointerdown closes add content popover
    document.addEventListener('pointerdown', (e) => {
      if (!menuEl || menuEl.hidden) return;
      if (menuEl.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.btn-panel-add-slot')) return;
      closeAddContentMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuEl && !menuEl.hidden) {
        closeAddContentMenu();
      }
    });
  }

  function setupTextInspectorHandlers() {
    const inspectorEl = document.getElementById('panelTextInspector');
    if (!inspectorEl) return;

    // Close button & Done button
    const closeBtn = document.getElementById('closeTextInspectorBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTextInspector();
      });
    }
    const doneBtn = document.getElementById('doneTextInspectorBtn');
    if (doneBtn) {
      doneBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTextInspector();
      });
    }

    // Text content textarea
    const contentTextarea = document.getElementById('textInspectorContent');
    if (contentTextarea) {
      contentTextarea.addEventListener('input', (e) => {
        if (!activeTextInspectorTarget) return;
        const val = e.target.value;
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { text: val }
        );
        const activeDomText = document.querySelector(`.panel-text-item[data-text-id="${activeTextInspectorTarget.textId}"] .text-item-body`);
        if (activeDomText) activeDomText.textContent = val;
      });
    }

    // Font Family buttons
    const fontGrid = document.getElementById('fontFamilyGrid');
    if (fontGrid) {
      fontGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.font-btn');
        if (!btn || !activeTextInspectorTarget) return;
        const font = btn.dataset.font;
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { fontFamily: font }
        );
        fontGrid.querySelectorAll('.font-btn').forEach(b => b.classList.toggle('active', b === btn));
        const activeFontLabel = document.getElementById('activeFontLabel');
        if (activeFontLabel) activeFontLabel.textContent = font;
      });
    }

    // Font Size slider & presets
    const sizeSlider = document.getElementById('textFontSizeSlider');
    const sizeReadout = document.getElementById('textFontSizeReadout');
    if (sizeSlider) {
      sizeSlider.addEventListener('input', (e) => {
        if (!activeTextInspectorTarget) return;
        const sz = parseInt(e.target.value, 10);
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { fontSize: sz }
        );
        if (sizeReadout) sizeReadout.textContent = `${sz}px`;
        inspectorEl.querySelectorAll('.btn-size-preset').forEach(b => {
          b.classList.toggle('active', parseInt(b.dataset.size, 10) === sz);
        });
      });
    }

    inspectorEl.querySelectorAll('.btn-size-preset').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeTextInspectorTarget) return;
        const sz = parseInt(btn.dataset.size, 10);
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { fontSize: sz }
        );
        if (sizeSlider) sizeSlider.value = sz;
        if (sizeReadout) sizeReadout.textContent = `${sz}px`;
        inspectorEl.querySelectorAll('.btn-size-preset').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    // Text Color swatches & custom picker
    const textColorSwatches = document.getElementById('textColorSwatches');
    const textColorHex = document.getElementById('textColorHex');
    const textColorPicker = document.getElementById('textColorPicker');

    if (textColorSwatches) {
      textColorSwatches.addEventListener('click', (e) => {
        const swatch = e.target.closest('.panel-swatch');
        if (!swatch || !activeTextInspectorTarget) return;
        const color = swatch.dataset.color || '#000000';
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { fontColor: color }
        );
        textColorSwatches.querySelectorAll('.panel-swatch').forEach(s => s.classList.toggle('active', s === swatch));
        if (textColorHex) textColorHex.textContent = color;
        if (textColorPicker && color.startsWith('#')) textColorPicker.value = color;
      });
    }

    if (textColorPicker) {
      textColorPicker.addEventListener('input', (e) => {
        if (!activeTextInspectorTarget) return;
        const color = e.target.value;
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { fontColor: color }
        );
        if (textColorHex) textColorHex.textContent = color;
        if (textColorSwatches) {
          textColorSwatches.querySelectorAll('.panel-swatch').forEach(s => {
            s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === color.toLowerCase());
          });
        }
      });
    }

    // Shape buttons
    const shapeGrid = document.getElementById('textShapeGrid');
    const tailSection = document.getElementById('tailDirectionSection');
    if (shapeGrid) {
      shapeGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.text-shape-btn');
        if (!btn || !activeTextInspectorTarget) return;
        const shape = btn.dataset.shape;
        const updates = { shape };
        if (shape === 'transparent_box') {
          updates.bgColor = 'transparent';
          const bgHexEl = document.getElementById('textBgColorHex');
          if (bgHexEl) bgHexEl.textContent = 'Transparent';
          const bgSwatches = document.getElementById('textBgSwatches');
          if (bgSwatches) {
            bgSwatches.querySelectorAll('.panel-swatch').forEach(s => {
              s.classList.toggle('active', s.dataset.color === 'transparent');
            });
          }
        }
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          updates
        );
        shapeGrid.querySelectorAll('.text-shape-btn').forEach(b => b.classList.toggle('active', b === btn));
        if (tailSection) {
          tailSection.style.display = (shape === 'balloon' || shape === 'thought' || shape === 'whisper') ? 'flex' : 'none';
        }
      });
    }

    // Tail direction buttons
    const tailGrid = document.getElementById('tailDirectionGrid');
    if (tailGrid) {
      tailGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-tail-dir');
        if (!btn || !activeTextInspectorTarget) return;
        const tail = btn.dataset.tail;
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { tailPosition: tail }
        );
        tailGrid.querySelectorAll('.btn-tail-dir').forEach(b => b.classList.toggle('active', b === btn));
      });
    }

    // Background Color swatches & custom picker
    const textBgSwatches = document.getElementById('textBgSwatches');
    const textBgColorHex = document.getElementById('textBgColorHex');
    const textBgColorPicker = document.getElementById('textBgColorPicker');

    if (textBgSwatches) {
      textBgSwatches.addEventListener('click', (e) => {
        const swatch = e.target.closest('.panel-swatch');
        if (!swatch || !activeTextInspectorTarget) return;
        const color = swatch.dataset.color;
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { bgColor: color }
        );
        textBgSwatches.querySelectorAll('.panel-swatch').forEach(s => s.classList.toggle('active', s === swatch));
        if (textBgColorHex) textBgColorHex.textContent = color;
        if (textBgColorPicker && color.startsWith('#')) textBgColorPicker.value = color;
      });
    }

    if (textBgColorPicker) {
      textBgColorPicker.addEventListener('input', (e) => {
        if (!activeTextInspectorTarget) return;
        const color = e.target.value;
        store.updatePanelText(
          activeTextInspectorTarget.pageId,
          activeTextInspectorTarget.panelIndex,
          activeTextInspectorTarget.textId,
          { bgColor: color }
        );
        if (textBgColorHex) textBgColorHex.textContent = color;
        if (textBgSwatches) {
          textBgSwatches.querySelectorAll('.panel-swatch').forEach(s => {
            s.classList.toggle('active', (s.dataset.color || '').toLowerCase() === color.toLowerCase());
          });
        }
      });
    }

    // Delete current text button
    const deleteBtn = document.getElementById('deleteCurrentTextBtn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!activeTextInspectorTarget) return;
        const { pageId, panelIndex, textId } = activeTextInspectorTarget;
        store.deletePanelText(pageId, panelIndex, textId);
        showToast('Text removed from panel', 'info');
        closeTextInspector();
      });
    }

    // Outside pointerdown closes inspector
    document.addEventListener('pointerdown', (e) => {
      if (!inspectorEl || inspectorEl.hidden) return;
      if (inspectorEl.contains(e.target)) return;
      if (e.target.closest && (e.target.closest('.panel-text-item') || e.target.closest('.btn-text-ctrl'))) return;
      closeTextInspector();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && inspectorEl && !inspectorEl.hidden) {
        closeTextInspector();
      }
    });
  }

  window.openAddContentMenu = openAddContentMenu;
  window.closeAddContentMenu = closeAddContentMenu;
  window.openTextInspector = openTextInspector;
  window.closeTextInspector = closeTextInspector;
  window.handleAddTextToPanel = handleAddTextToPanel;

  function renderLayoutsLibrary() {
    const activePage = store.getActivePage();
    const activeLayoutId = activePage?.layout || 'classic_6_grid';

    // 1. Sidebar layouts list
    if (layoutTemplatesList) {
      const q = layoutSidebarSearch.toLowerCase().trim();
      const filtered = COMIC_LAYOUT_CATALOG.filter(item => {
        const matchesCategory = (layoutSidebarFilter === 'all' || item.category === layoutSidebarFilter);
        if (!matchesCategory) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q) ||
          item.tags.some(tag => tag.toLowerCase().includes(q))
        );
      });

      if (filtered.length === 0) {
        layoutTemplatesList.innerHTML = `
          <div class="empty-state" style="padding: 2rem 1rem;">
            <p>No comic layouts match "${escapeHtml(layoutSidebarSearch)}".</p>
          </div>
        `;
      } else {
        layoutTemplatesList.innerHTML = filtered.map(t => {
          const isActive = (t.id === activeLayoutId);
          return `
            <div class="layout-template-card ${isActive ? 'active' : ''}" data-layout-id="${t.id}" role="listitem" tabindex="0">
              <div class="layout-card-preview">
                ${getLayoutPreviewSvg(t.id, 140, 196)}
              </div>
              <div class="layout-card-info">
                <div class="layout-card-top-row">
                  <span class="layout-card-badge">${escapeHtml(t.badge || t.categoryLabel)}</span>
                  <span class="layout-card-panel-count">${t.panelCount} panels</span>
                </div>
                <div class="layout-card-name">${escapeHtml(t.name)}</div>
                <div class="layout-card-desc">${escapeHtml(t.subtitle)}</div>
              </div>
            </div>
          `;
        }).join('');

        layoutTemplatesList.querySelectorAll('.layout-template-card').forEach(card => {
          const lid = card.dataset.layoutId;
          const applyHandler = () => {
            if (activePage) {
              store.setPageLayout(activePage.id, lid);
              const applied = COMIC_LAYOUT_CATALOG.find(x => x.id === lid);
              showToast(`Applied ${applied?.name || 'layout'} to Page ${activePage.pageNumber}`, 'success');
            }
          };
          card.addEventListener('click', applyHandler);
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              applyHandler();
            }
          });
        });
      }
    }

    // 2. Modal layouts grid
    if (modalLayoutGrid) {
      const q = layoutModalSearch.toLowerCase().trim();
      const filteredModal = COMIC_LAYOUT_CATALOG.filter(item => {
        const matchesCategory = (layoutModalFilter === 'all' || item.category === layoutModalFilter);
        if (!matchesCategory) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q) ||
          item.tags.some(tag => tag.toLowerCase().includes(q))
        );
      });

      if (filteredModal.length === 0) {
        modalLayoutGrid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; padding: 3rem 1rem;">
            <p>No comic layouts match "${escapeHtml(layoutModalSearch)}".</p>
          </div>
        `;
      } else {
        modalLayoutGrid.innerHTML = filteredModal.map(t => {
          const isActive = (t.id === activeLayoutId);
          const tagsHtml = t.tags.slice(0, 3).map(tg => `<span class="layout-modal-tag">${escapeHtml(tg)}</span>`).join('');
          return `
            <div class="layout-modal-card ${isActive ? 'active' : ''}" data-layout-id="${t.id}">
              <div class="layout-modal-preview">
                ${getLayoutPreviewSvg(t.id, 180, 252)}
              </div>
              <div class="layout-modal-info">
                <div class="layout-modal-header">
                  <span class="layout-card-badge">${escapeHtml(t.badge || t.categoryLabel)}</span>
                  <span class="layout-card-panel-count">${t.panelCount} panels</span>
                </div>
                <h3 class="layout-modal-title">${escapeHtml(t.name)}</h3>
                <p class="layout-modal-subtitle">${escapeHtml(t.subtitle)}</p>
                <p class="layout-modal-desc">${escapeHtml(t.desc)}</p>
                <div class="layout-modal-pacing">
                  <strong>Pacing:</strong> <span>${escapeHtml(t.pacing)}</span>
                </div>
                <div class="layout-modal-tags">
                  ${tagsHtml}
                </div>
                <div class="layout-modal-actions">
                  <button type="button" class="btn btn-sm ${isActive ? 'btn-secondary' : 'btn-primary'} btn-apply-modal-layout" data-layout-id="${t.id}">
                    ${isActive ? '✓ Active on Page' : 'Apply to This Page'}
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('');

        modalLayoutGrid.querySelectorAll('.btn-apply-modal-layout, .layout-modal-card').forEach(target => {
          const lid = target.dataset.layoutId;
          const applyHandler = (e) => {
            e.stopPropagation();
            if (activePage) {
              store.setPageLayout(activePage.id, lid);
              const applied = COMIC_LAYOUT_CATALOG.find(x => x.id === lid);
              showToast(`Applied ${applied?.name || 'layout'} to Page ${activePage.pageNumber}`, 'success');
              layoutLibraryModal?.close();
            }
          };
          if (target.classList.contains('btn-apply-modal-layout')) {
            target.addEventListener('click', applyHandler);
          } else {
            target.addEventListener('click', (e) => {
              if (e.target.closest('.btn-apply-modal-layout')) return;
              applyHandler(e);
            });
          }
        });
      }
    }
  }

  function applyPageDimensions(width, height) {
    const baseDisplayWidth = 580;
    const aspectRatio = height / width;
    const displayHeight = Math.round(baseDisplayWidth * aspectRatio);

    document.documentElement.style.setProperty('--page-width', `${baseDisplayWidth}px`);
    document.documentElement.style.setProperty('--page-height', `${displayHeight}px`);
  }

  function getEffectiveBoundEdge(binding, pageNumber = 1) {
    if (binding === 'none') return null;
    if (binding === 'left') return 'left';
    if (binding === 'right') return 'right';
    if (binding === 'top') return 'top';
    if (binding === 'alternating') {
      // In facing book spreads:
      // Odd pages (1, 3, 5...) are on the right side of the spread, spine is on the LEFT.
      // Even pages (2, 4, 6...) are on the left side of the spread, spine is on the RIGHT.
      return pageNumber % 2 !== 0 ? 'left' : 'right';
    }
    return null;
  }

  function applyPageBorderAndBinding(border, publication, pageNumber) {
    const baseMargin = border.margin;
    let marginTop = baseMargin;
    let marginBottom = baseMargin;
    let marginLeft = baseMargin;
    let marginRight = baseMargin;

    const boundEdge = (publication.target === 'print') ? getEffectiveBoundEdge(publication.binding, pageNumber) : null;
    const gutter = boundEdge ? (publication.gutterSize || 20) : 0;

    if (boundEdge === 'left') marginLeft += gutter;
    else if (boundEdge === 'right') marginRight += gutter;
    else if (boundEdge === 'top') marginTop += gutter;

    document.documentElement.style.setProperty('--border-margin-top', `${marginTop}px`);
    document.documentElement.style.setProperty('--border-margin-right', `${marginRight}px`);
    document.documentElement.style.setProperty('--border-margin-bottom', `${marginBottom}px`);
    document.documentElement.style.setProperty('--border-margin-left', `${marginLeft}px`);
    document.documentElement.style.setProperty('--border-thickness', `${border.thickness}px`);
    document.documentElement.style.setProperty('--border-color', border.color || '#111827');
    document.documentElement.style.setProperty('--border-style', border.style || 'solid');
    document.documentElement.style.setProperty('--border-radius', `${border.radius || 0}px`);
    document.documentElement.style.setProperty('--binding-gutter-width', `${gutter}px`);

    // Update Visual Spine Binding Guide Overlay
    if (boundEdge && publication.showBindingGuide && gutter > 0) {
      bindingGuideOverlay.hidden = false;
      bindingGuideOverlay.className = `binding-guide-overlay bind-${boundEdge}`;
      bindingGuideTag.textContent = `${boundEdge.toUpperCase()} BINDING (${gutter}px)`;
    } else {
      bindingGuideOverlay.hidden = true;
    }
  }

  function applyLeftPageBorderAndBinding(border, publication, pageNumber) {
    const baseMargin = border.margin;
    let marginTop = baseMargin;
    let marginBottom = baseMargin;
    let marginLeft = baseMargin;
    let marginRight = baseMargin;

    const boundEdge = (publication.target === 'print') ? getEffectiveBoundEdge(publication.binding, pageNumber) : null;
    const gutter = boundEdge ? (publication.gutterSize || 20) : 0;

    if (boundEdge === 'left') marginLeft += gutter;
    else if (boundEdge === 'right') marginRight += gutter;
    else if (boundEdge === 'top') marginTop += gutter;

    document.documentElement.style.setProperty('--left-border-margin-top', `${marginTop}px`);
    document.documentElement.style.setProperty('--left-border-margin-right', `${marginRight}px`);
    document.documentElement.style.setProperty('--left-border-margin-bottom', `${marginBottom}px`);
    document.documentElement.style.setProperty('--left-border-margin-left', `${marginLeft}px`);
    document.documentElement.style.setProperty('--left-border-thickness', `${border.thickness}px`);
    document.documentElement.style.setProperty('--left-border-color', border.color || '#111827');
    document.documentElement.style.setProperty('--left-border-style', border.style || 'solid');
    document.documentElement.style.setProperty('--left-border-radius', `${border.radius || 0}px`);

    // Left Page Binding Guide Overlay
    if (boundEdge && publication.showBindingGuide && gutter > 0) {
      leftBindingGuideOverlay.hidden = false;
      leftBindingGuideOverlay.className = `binding-guide-overlay bind-${boundEdge}`;
      leftBindingGuideTag.textContent = `${boundEdge.toUpperCase()} BINDING (${gutter}px)`;
    } else {
      leftBindingGuideOverlay.hidden = true;
    }
  }

  function createThumbnailPreviewHtml(border, publication, pageNumber, background) {
    const boundEdge = (publication.target === 'print') ? getEffectiveBoundEdge(publication.binding, pageNumber) : null;
    const gutter = boundEdge ? (publication.gutterSize || 20) : 0;
    const bg = background || createDefaultBackground();
    const bgColor = bg.color || '#ffffff';
    const isFull = (bg.target === 'full');

    const baseThumbMargin = Math.round((border.margin || 32) * 0.16);
    const thumbGutter = Math.round(gutter * 0.16);

    const pTop = baseThumbMargin + (boundEdge === 'top' ? thumbGutter : 0);
    const pRight = baseThumbMargin + (boundEdge === 'right' ? thumbGutter : 0);
    const pBottom = baseThumbMargin;
    const pLeft = baseThumbMargin + (boundEdge === 'left' ? thumbGutter : 0);

    const thumbBorderWidth = border.thickness > 0 ? Math.max(1, Math.round(border.thickness * 0.5)) : 0;
    const thumbBorderStyle = border.style === 'none' ? 'none' : 'solid';
    const thumbBorderColor = border.color || '#111827';

    const sheetBg = isFull ? bgColor : '#ffffff';
    const liveBg = isFull ? 'transparent' : bgColor;
    const isDarkBg = isColorDark(liveBg === 'transparent' ? sheetBg : liveBg);

    return `
      <div class="page-item-thumb-preview" style="padding: ${pTop}px ${pRight}px ${pBottom}px ${pLeft}px; height: 100%; background-color: ${sheetBg};">
        <div class="page-thumb-border-box" style="border-width: ${thumbBorderWidth}px; border-style: ${thumbBorderStyle}; border-color: ${thumbBorderColor}; border-radius: ${Math.round((border.radius || 0) * 0.25)}px; background-color: ${liveBg};">
          <div class="page-mini-panel" style="${isDarkBg ? 'background-color: rgba(255,255,255,0.2); border-color: rgba(255,255,255,0.35);' : ''}"></div>
          <div style="display: flex; gap: 3px; flex: 1.2;">
            <div class="page-mini-panel" style="${isDarkBg ? 'background-color: rgba(255,255,255,0.2); border-color: rgba(255,255,255,0.35);' : ''}"></div>
            <div class="page-mini-panel" style="${isDarkBg ? 'background-color: rgba(255,255,255,0.2); border-color: rgba(255,255,255,0.35);' : ''}"></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderPagesList(pages, activePageId, publication) {
    pagesList.innerHTML = '';

    const sidebarHint = document.getElementById('sidebarHintText');
    const sidebarPanelTitle = document.getElementById('sidebarPanelTitle');
    const activeProject = store.getActiveProject();

    if (viewMode === 'single') {
      if (sidebarPanelTitle) sidebarPanelTitle.textContent = 'Pages';
      if (sidebarHint) sidebarHint.innerHTML = '<span>Tip: Drag or use ↑/↓ to reorder • Click page to view</span>';

      let draggedPageIndex = null;

      // Standard Single Page List
      pages.forEach((page, idx) => {
        const isActive = page.id === activePageId;
        const pageItem = document.createElement('div');
        pageItem.className = `page-item ${isActive ? 'active' : ''}`;
        pageItem.setAttribute('role', 'listitem');
        pageItem.setAttribute('tabindex', '0');
        pageItem.dataset.pageIndex = String(idx);
        pageItem.dataset.pageId = page.id;
        if (pages.length > 1) {
          pageItem.draggable = true;
        }

        const border = getEffectivePageBorder(page, activeProject);
        const background = getEffectivePageBackground(page, activeProject);
        const hasOverride = (page.useProjectDefaultBorder === false || page.useProjectDefaultBackground === false);

        pageItem.innerHTML = `
          <div class="page-item-thumb-wrapper">
            ${createThumbnailPreviewHtml(border, publication, page.pageNumber, background)}
          </div>
          <div class="page-item-info">
            <span class="page-item-name">Page ${page.pageNumber}${hasOverride ? '<span class="page-item-override-dot" title="Custom override"></span>' : ''}</span>
            ${
              pages.length > 1
                ? `<div class="page-item-actions">
                    <button type="button" class="page-item-move-btn" data-move="-1" title="Move page up" aria-label="Move page ${page.pageNumber} up" ${idx === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="page-item-move-btn" data-move="1" title="Move page down" aria-label="Move page ${page.pageNumber} down" ${idx === pages.length - 1 ? 'disabled' : ''}>↓</button>
                    <button type="button" class="page-item-delete-btn" title="Delete page ${page.pageNumber}" aria-label="Delete page ${page.pageNumber}">
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                    </button>
                  </div>`
                : ''
            }
          </div>
        `;

        pageItem.addEventListener('click', (e) => {
          const moveBtn = e.target.closest('.page-item-move-btn');
          if (moveBtn) {
            e.stopPropagation();
            const delta = parseInt(moveBtn.dataset.move, 10);
            if (store.reorderPage(idx, idx + delta)) {
              showToast(`Moved Page ${page.pageNumber} to Page ${idx + delta + 1}`, 'info');
            }
            return;
          }
          if (e.target.closest('.page-item-delete-btn')) {
            e.stopPropagation();
            confirmDeletePage(page);
            return;
          }
          store.setActivePage(page.id);
        });

        if (pages.length > 1) {
          pageItem.addEventListener('dragstart', (e) => {
            draggedPageIndex = idx;
            pageItem.classList.add('is-dragging');
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(idx));
            }
          });
          pageItem.addEventListener('dragover', (e) => {
            if (draggedPageIndex === null || draggedPageIndex === idx) return;
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
            const rect = pageItem.getBoundingClientRect();
            const isAbove = e.clientY < rect.top + rect.height / 2;
            pageItem.classList.toggle('drag-over-above', isAbove);
            pageItem.classList.toggle('drag-over-below', !isAbove);
          });
          pageItem.addEventListener('dragleave', () => {
            pageItem.classList.remove('drag-over-above', 'drag-over-below');
          });
          pageItem.addEventListener('drop', (e) => {
            e.preventDefault();
            pageItem.classList.remove('drag-over-above', 'drag-over-below');
            if (draggedPageIndex === null || draggedPageIndex === idx) return;
            const rect = pageItem.getBoundingClientRect();
            const isAbove = e.clientY < rect.top + rect.height / 2;
            let targetIdx = isAbove ? idx : idx + 1;
            if (draggedPageIndex < targetIdx) targetIdx -= 1;
            const fromIdx = draggedPageIndex;
            draggedPageIndex = null;
            if (store.reorderPage(fromIdx, targetIdx)) {
              showToast(`Moved page to Page ${targetIdx + 1}`, 'info');
            }
          });
          pageItem.addEventListener('dragend', () => {
            draggedPageIndex = null;
            pageItem.classList.remove('is-dragging');
            pagesList.querySelectorAll('.page-item').forEach((el) => {
              el.classList.remove('drag-over-above', 'drag-over-below', 'is-dragging');
            });
          });
        }

        pageItem.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            store.setActivePage(page.id);
          }
        });

        pagesList.appendChild(pageItem);
      });
    } else {
      // Spread Mode: Page 1 is Standalone Cover, Spreads begin at Pages 2 & 3, 4 & 5...
      if (sidebarPanelTitle) sidebarPanelTitle.textContent = 'Spreads';
      if (sidebarHint) sidebarHint.innerHTML = '<span>Spread View: Page 1 is Cover • Spreads start on Page 2</span>';

      // 1. Standalone Page 1 (Cover) Group
      const page1 = pages.find(p => p.pageNumber === 1);
      if (page1) {
        const isP1Active = (page1.id === activePageId);
        const p1Border = getEffectivePageBorder(page1, activeProject);
        const p1Background = getEffectivePageBackground(page1, activeProject);

        const coverGroup = document.createElement('div');
        coverGroup.className = `spread-thumb-group ${isP1Active ? 'active' : ''}`;
        coverGroup.setAttribute('role', 'listitem');
        coverGroup.setAttribute('tabindex', '0');

        coverGroup.innerHTML = `
          <div class="spread-thumb-header">
            <span class="spread-thumb-title">Page 1 (Cover / Standalone)</span>
            ${
              pages.length > 1
                ? `<button class="page-item-delete-btn" data-page-id="${page1.id}" title="Delete Page 1" aria-label="Delete Page 1">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                  </button>`
                : ''
            }
          </div>
          <div class="spread-thumb-pair" style="justify-content: center;">
            <div class="spread-mini-sheet ${isP1Active ? 'active-mini' : ''}" style="max-width: 100px; height: 120px; background-color: ${p1Background.target === 'full' ? p1Background.color : '#ffffff'};" data-page-id="${page1.id}">
              ${createThumbnailPreviewHtml(p1Border, publication, 1, p1Background)}
              <span class="spread-mini-label">Cover (Page 1)</span>
            </div>
          </div>
        `;

        coverGroup.addEventListener('click', (e) => {
          const delBtn = e.target.closest('.page-item-delete-btn');
          if (delBtn) {
            e.stopPropagation();
            confirmDeletePage(page1);
            return;
          }
          store.setActivePage(page1.id);
        });

        pagesList.appendChild(coverGroup);
      }

      // 2. Facing Spreads: 2 & 3, 4 & 5, etc.
      const maxPage = Math.max(...pages.map(p => p.pageNumber), 1);
      for (let leftNum = 2; leftNum <= maxPage; leftNum += 2) {
        const rightNum = leftNum + 1;
        const spreadIndex = Math.floor(leftNum / 2);
        const leftPage = pages.find(p => p.pageNumber === leftNum);
        const rightPage = pages.find(p => p.pageNumber === rightNum);

        const isLeftActive = (leftPage && leftPage.id === activePageId);
        const isRightActive = (rightPage && rightPage.id === activePageId);
        const isSpreadActive = isLeftActive || isRightActive;

        const spreadGroup = document.createElement('div');
        spreadGroup.className = `spread-thumb-group ${isSpreadActive ? 'active' : ''}`;
        spreadGroup.setAttribute('role', 'listitem');
        spreadGroup.setAttribute('tabindex', '0');

        let spreadTitle = rightPage
          ? `Spread ${spreadIndex}: Pages ${leftNum} – ${rightNum}`
          : `Spread ${spreadIndex}: Page ${leftNum} (Facing Blank)`;

        const leftBorder = leftPage ? getEffectivePageBorder(leftPage, activeProject) : (activeProject?.defaults?.border || createDefaultBorder('standard'));
        const leftBg = leftPage ? getEffectivePageBackground(leftPage, activeProject) : (activeProject?.defaults?.background || createDefaultBackground());
        const rightBorder = rightPage ? getEffectivePageBorder(rightPage, activeProject) : (activeProject?.defaults?.border || createDefaultBorder('standard'));
        const rightBg = rightPage ? getEffectivePageBackground(rightPage, activeProject) : (activeProject?.defaults?.background || createDefaultBackground());

        spreadGroup.innerHTML = `
          <div class="spread-thumb-header">
            <span class="spread-thumb-title">${spreadTitle}</span>
          </div>
          <div class="spread-thumb-pair">
            <!-- Left Page Mini -->
            <div class="spread-mini-sheet ${isLeftActive ? 'active-mini' : ''}" style="height: 110px; background-color: ${leftBg.target === 'full' ? leftBg.color : '#ffffff'};" data-page-id="${leftPage ? leftPage.id : ''}">
              ${leftPage ? createThumbnailPreviewHtml(leftBorder, publication, leftNum, leftBg) : ''}
              <span class="spread-mini-label">Page ${leftNum}</span>
            </div>

            <!-- Spine Fold Crease Mini -->
            <div style="width: 2px; height: 100px; background: rgba(255,255,255,0.15); border-radius: 1px;"></div>

            <!-- Right Page Mini -->
            <div class="spread-mini-sheet ${isRightActive ? 'active-mini' : ''}" style="height: 110px; ${!rightPage ? 'background: rgba(255,255,255,0.03); display: flex; align-items: center; justify-content: center; border: 1px dashed rgba(255,255,255,0.15);' : `background-color: ${rightBg.target === 'full' ? rightBg.color : '#ffffff'};`}" data-page-id="${rightPage ? rightPage.id : ''}">
              ${rightPage ? createThumbnailPreviewHtml(rightBorder, publication, rightNum, rightBg) : '<span style="font-size: 0.65rem; color: var(--text-dim);">(Blank)</span>'}
              <span class="spread-mini-label">${rightPage ? `Page ${rightNum}` : `Blank`}</span>
            </div>
          </div>
        `;

        spreadGroup.addEventListener('click', (e) => {
          const sheet = e.target.closest('.spread-mini-sheet');
          if (sheet && sheet.dataset.pageId) {
            store.setActivePage(sheet.dataset.pageId);
            return;
          }
          // Default click on group: open left page (or active if already in spread)
          if (leftPage) {
            store.setActivePage(leftPage.id);
          }
        });

        pagesList.appendChild(spreadGroup);
      }
    }
  }

  function renderProjectsList() {
    const projects = store.getProjects();
    const activeProj = store.getActiveProject();

    projectsList.innerHTML = '';

    projects.forEach((proj) => {
      const isActive = proj.id === activeProj.id;
      const row = document.createElement('div');
      row.className = `project-row ${isActive ? 'active' : ''}`;

      const dateStr = new Date(proj.updatedAt || proj.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const formatPreset = SIZE_PRESETS[proj.settings?.preset]?.name || 'US Comic';

      row.innerHTML = `
        <div class="project-row-left">
          <div class="project-row-title">
            <span>${escapeHtml(proj.title)}</span>
            ${isActive ? '<span class="active-pill">Active</span>' : ''}
          </div>
          <div class="project-row-meta">
            ${proj.pages.length} ${proj.pages.length === 1 ? 'page' : 'pages'} • ${formatPreset} • Updated ${dateStr}
          </div>
        </div>
        <div class="project-row-actions">
          ${
            projects.length > 1
              ? `<button class="icon-btn project-delete-btn" title="Delete project" aria-label="Delete project">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                </button>`
              : ''
          }
        </div>
      `;

      row.addEventListener('click', (e) => {
        if (e.target.closest('.project-delete-btn')) {
          e.stopPropagation();
          confirmDeleteProject(proj);
          return;
        }
        store.setActiveProject(proj.id);
        projectsModal.close();
      });

      projectsList.appendChild(row);
    });
  }

  /* ==========================================================================
     Project Settings Modal Controller (Defaults, Size & Publication)
     ========================================================================== */
  function openProjectSettingsModal(initialTab = 'defaults') {
    const activeProj = store.getActiveProject();
    if (!activeProj) return;

    // 1. Initialize working project defaults
    if (!activeProj.defaults) {
      activeProj.defaults = {
        border: createDefaultBorder('standard'),
        background: createDefaultBackground()
      };
    }
    workingProjBorder = JSON.parse(JSON.stringify(activeProj.defaults.border || createDefaultBorder('standard')));
    selectedProjBorderPresetId = workingProjBorder.preset || 'standard';
    workingProjBg = JSON.parse(JSON.stringify(activeProj.defaults.background || createDefaultBackground()));

    // 2. Initialize working size & dimensions
    const currentSettings = activeProj.settings || { preset: 'us-comic', width: 800, height: 1240 };
    selectedProjSizePreset = currentSettings.preset || 'us-comic';
    workingProjWidth = currentSettings.width || 800;
    workingProjHeight = currentSettings.height || 1240;

    // 3. Initialize working publication
    workingProjPublication = activeProj.publication ? JSON.parse(JSON.stringify(activeProj.publication)) : createDefaultPublication();

    // 4. Initialize working image quality (Project Settings Only)
    workingProjQuality = activeProj.imageQuality ? JSON.parse(JSON.stringify(activeProj.imageQuality)) : createDefaultImageQuality('high');

    // 5. Switch to initial tab and sync UI
    switchProjectSettingsTab(initialTab);
    updateProjectSettingsModalUI();

    projectSettingsModal.showModal();
  }

  function switchProjectSettingsTab(tabName) {
    workingProjTab = tabName;

    tabProjDefaultsBtn.classList.toggle('active', tabName === 'defaults');
    tabProjDefaultsBtn.setAttribute('aria-selected', tabName === 'defaults' ? 'true' : 'false');
    panelProjDefaults.hidden = (tabName !== 'defaults');

    tabProjSizeBtn.classList.toggle('active', tabName === 'size');
    tabProjSizeBtn.setAttribute('aria-selected', tabName === 'size' ? 'true' : 'false');
    panelProjSize.hidden = (tabName !== 'size');

    tabProjPubBtn.classList.toggle('active', tabName === 'publication');
    tabProjPubBtn.setAttribute('aria-selected', tabName === 'publication' ? 'true' : 'false');
    panelProjPub.hidden = (tabName !== 'publication');

    tabProjQualityBtn.classList.toggle('active', tabName === 'quality');
    tabProjQualityBtn.setAttribute('aria-selected', tabName === 'quality' ? 'true' : 'false');
    panelProjQuality.hidden = (tabName !== 'quality');
  }

  function updateProjectSettingsModalUI() {
    // --- TAB 1: Defaults UI ---
    projDefaultBorderMarginSlider.value = workingProjBorder.margin;
    projDefaultBorderMarginVal.textContent = `${workingProjBorder.margin}px`;

    projDefaultBorderThicknessSlider.value = workingProjBorder.thickness;
    projDefaultBorderThicknessVal.textContent = `${workingProjBorder.thickness}px`;

    projDefaultBorderStyleSelect.value = workingProjBorder.style || 'solid';

    projDefaultBorderRadiusSlider.value = workingProjBorder.radius || 0;
    projDefaultBorderRadiusVal.textContent = `${workingProjBorder.radius || 0}px`;

    updateProjDefaultBorderColorSwatches(workingProjBorder.color || '#111827');
    renderProjDefaultBorderPresetsGrid();

    // Bg Target
    projTargetFullCard.classList.toggle('active', workingProjBg.target === 'full');
    projTargetLiveCard.classList.toggle('active', workingProjBg.target === 'live');

    // Bg Colors
    projDefaultBgColorPicker.value = (workingProjBg.color.startsWith('#') && workingProjBg.color.length === 7) ? workingProjBg.color : '#ffffff';
    projDefaultBgHexInput.value = workingProjBg.color.replace('#', '');
    renderProjDefaultBgPaletteGrid();

    // Defaults Live Preview
    updateProjectDefaultsPreview();

    // --- TAB 2: Size UI ---
    projCustomWidthInput.value = workingProjWidth;
    projCustomHeightInput.value = workingProjHeight;
    updateProjAspectBadge();
    renderProjSizePresetsGrid();

    // --- TAB 3: Publication UI ---
    updateProjPublicationModalUI();

    // --- TAB 4: Image Quality UI (Project Settings Only) ---
    updateProjQualityModalUI();
  }

  function updateProjQualityModalUI() {
    // 1. Highlight preset cards
    const preset = workingProjQuality.preset || 'high';
    const cards = [
      { id: 'draft', el: projQualityCardDraft },
      { id: 'standard', el: projQualityCardStandard },
      { id: 'high', el: projQualityCardHigh },
      { id: 'ultra', el: projQualityCardUltra }
    ];
    cards.forEach(c => {
      if (c.el) c.el.classList.toggle('active', c.id === preset);
    });

    // 2. Fine-tuning inputs
    if (projQualityPercentSlider) {
      projQualityPercentSlider.value = workingProjQuality.qualityPercent;
    }
    if (projQualityPercentVal) {
      let qText = 'Medium';
      if (workingProjQuality.qualityPercent >= 98) qText = 'Lossless / Ultra';
      else if (workingProjQuality.qualityPercent >= 88) qText = 'High (Print Ready)';
      else if (workingProjQuality.qualityPercent >= 75) qText = 'Standard HD';
      else qText = 'Draft / Compressed';
      projQualityPercentVal.textContent = `${workingProjQuality.qualityPercent}% (${qText})`;
    }
    if (projQualityDpiSelect) {
      projQualityDpiSelect.value = String(workingProjQuality.dpi || 300);
    }
    if (projQualityFormatSelect) {
      projQualityFormatSelect.value = workingProjQuality.format || 'auto';
    }
    if (projQualityMaxDimSelect) {
      projQualityMaxDimSelect.value = String(workingProjQuality.maxDimension !== undefined ? workingProjQuality.maxDimension : 4096);
    }

    // 3. Inspection Spec Card
    if (projQualityVisualBadge) {
      projQualityVisualBadge.textContent = `${workingProjQuality.dpi} DPI • ${workingProjQuality.qualityPercent}%`;
    }
    if (projQualityFidelityVal) {
      if (workingProjQuality.dpi >= 600) projQualityFidelityVal.textContent = 'Archival Lossless (Ultra)';
      else if (workingProjQuality.dpi >= 300) projQualityFidelityVal.textContent = 'Print Ready (High)';
      else if (workingProjQuality.dpi >= 150) projQualityFidelityVal.textContent = 'Standard HD (Medium)';
      else projQualityFidelityVal.textContent = 'Draft / Screen (Low)';
    }
    if (projQualityDpiVal) {
      projQualityDpiVal.textContent = `${workingProjQuality.dpi} DPI`;
    }
    if (projQualityCompressionVal) {
      const fmt = (workingProjQuality.format || 'auto').toUpperCase();
      projQualityCompressionVal.textContent = `${workingProjQuality.qualityPercent}% (${fmt})`;
    }
    if (projQualityStorageVal) {
      if (workingProjQuality.dpi >= 600) projQualityStorageVal.textContent = '~4.5 MB / page';
      else if (workingProjQuality.dpi >= 300) projQualityStorageVal.textContent = '~1.6 MB / page';
      else if (workingProjQuality.dpi >= 150) projQualityStorageVal.textContent = '~850 KB / page';
      else projQualityStorageVal.textContent = '~350 KB / page';
    }
    if (projQualityRecommendedVal) {
      if (workingProjQuality.dpi >= 600) projQualityRecommendedVal.textContent = 'Fine Manga Screentones & Gallery Prints';
      else if (workingProjQuality.dpi >= 300) projQualityRecommendedVal.textContent = 'Physical Print & ComiXology';
      else if (workingProjQuality.dpi >= 150) projQualityRecommendedVal.textContent = 'Tablets & Web Publishing';
      else projQualityRecommendedVal.textContent = 'Webcomic Drafts & Fast Web Previews';
    }
  }

  function updateProjectDefaultsPreview() {
    const activeProj = store.getActiveProject();
    const margin = workingProjBorder.margin;
    const thickness = workingProjBorder.thickness;
    const style = workingProjBorder.style === 'none' ? 'none' : workingProjBorder.style;
    const color = workingProjBorder.color || '#111827';
    const radius = workingProjBorder.radius || 0;

    const previewMargin = Math.round(margin * 0.22);
    const previewThickness = thickness > 0 ? Math.max(1, Math.round(thickness * 0.6)) : 0;
    const previewRadius = Math.round(radius * 0.35);

    projDefaultPreviewSheet.style.padding = `${previewMargin}px`;
    projDefaultPreviewLive.style.borderWidth = `${previewThickness}px`;
    projDefaultPreviewLive.style.borderStyle = style;
    projDefaultPreviewLive.style.borderColor = color;
    projDefaultPreviewLive.style.borderRadius = `${previewRadius}px`;

    // Background preview
    const dark = isColorDark(workingProjBg.color);
    if (workingProjBg.target === 'full') {
      projDefaultPreviewSheet.style.backgroundColor = workingProjBg.color;
      projDefaultPreviewLive.style.backgroundColor = 'transparent';
      projDefaultPreviewLive.style.borderColor = dark ? 'rgba(255,255,255,0.45)' : color;
      projDefaultPreviewTag.style.color = dark ? '#ffffff' : '#64748b';
    } else {
      projDefaultPreviewSheet.style.backgroundColor = '#ffffff';
      projDefaultPreviewLive.style.backgroundColor = workingProjBg.color;
      projDefaultPreviewLive.style.borderColor = color;
      projDefaultPreviewTag.style.color = dark ? '#ffffff' : '#64748b';
    }

    const preset = BACKGROUND_PRESETS.find(p => p.color.toLowerCase() === workingProjBg.color.toLowerCase());
    const bgName = preset ? preset.name : workingProjBg.color.toUpperCase();
    const borderDesc = (margin === 0 && thickness === 0) ? 'Full Bleed' : `${margin}px margin • ${thickness}px frame`;
    projDefaultPreviewCaption.textContent = `${borderDesc} • ${bgName}`;

    // Inheritance and Overrides breakdown
    if (activeProj) {
      const total = activeProj.pages.length;
      const borderOverrides = activeProj.pages.filter(p => p.useProjectDefaultBorder === false && p.border !== null).length;
      const bgOverrides = activeProj.pages.filter(p => p.useProjectDefaultBackground === false && p.background !== null).length;
      const allInheritingCount = activeProj.pages.filter(p => p.useProjectDefaultBorder !== false && p.useProjectDefaultBackground !== false).length;
      const totalOverridePages = total - allInheritingCount;

      projInheritanceCountVal.textContent = `${allInheritingCount} of ${total}`;

      if (totalOverridePages === 0) {
        projInheritanceNote.textContent = 'All pages in this project currently inherit these defaults.';
      } else {
        projInheritanceNote.textContent = `${totalOverridePages} page(s) have custom overrides and will preserve their unique settings.`;
      }

      // 1. Border Overrides Status & Action Button
      if (projBorderOverrideStatus && projClearBorderOverridesBtn) {
        if (borderOverrides > 0) {
          projBorderOverrideStatus.textContent = `${borderOverrides} page(s) have custom border overrides`;
          projBorderOverrideStatus.className = 'clear-override-status has-overrides';
          projClearBorderOverridesBtn.disabled = false;
          projClearBorderOverridesBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
            <span>Clear Page Borders (${borderOverrides})</span>
          `;
        } else {
          projBorderOverrideStatus.textContent = 'All pages match project default border';
          projBorderOverrideStatus.className = 'clear-override-status no-overrides';
          projClearBorderOverridesBtn.disabled = true;
          projClearBorderOverridesBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>All Pages Use Default Border</span>
          `;
        }
      }

      // 2. Background Overrides Status & Action Button
      if (projBgOverrideStatus && projClearBgOverridesBtn) {
        if (bgOverrides > 0) {
          projBgOverrideStatus.textContent = `${bgOverrides} page(s) have custom background overrides`;
          projBgOverrideStatus.className = 'clear-override-status has-overrides';
          projClearBgOverridesBtn.disabled = false;
          projClearBgOverridesBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
            <span>Clear Page Backgrounds (${bgOverrides})</span>
          `;
        } else {
          projBgOverrideStatus.textContent = 'All pages match project default background';
          projBgOverrideStatus.className = 'clear-override-status no-overrides';
          projClearBgOverridesBtn.disabled = true;
          projClearBgOverridesBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>All Pages Use Default Background</span>
          `;
        }
      }

      // 3. Summary Box Stats & Global Reset
      if (projBorderOverrideStatVal) {
        projBorderOverrideStatVal.textContent = borderOverrides === 0 ? 'None (All match)' : `${borderOverrides} page(s)`;
        projBorderOverrideStatVal.style.color = borderOverrides > 0 ? '#fbbf24' : '#34d399';
      }
      if (projBgOverrideStatVal) {
        projBgOverrideStatVal.textContent = bgOverrides === 0 ? 'None (All match)' : `${bgOverrides} page(s)`;
        projBgOverrideStatVal.style.color = bgOverrides > 0 ? '#fbbf24' : '#34d399';
      }
      if (projClearAllOverridesBtn) {
        projClearAllOverridesBtn.disabled = (borderOverrides === 0 && bgOverrides === 0);
      }
    }
  }

  function renderProjDefaultBorderPresetsGrid() {
    projDefaultBorderPresetsGrid.innerHTML = '';
    Object.values(BORDER_PRESETS).forEach((preset) => {
      const isSelected = (preset.id === selectedProjBorderPresetId);
      const card = document.createElement('div');
      card.className = `border-preset-card ${isSelected ? 'active' : ''}`;
      card.innerHTML = `
        <div class="border-preset-card-title">${preset.name}</div>
        <div class="border-preset-card-meta">${preset.margin}px Margin • ${preset.thickness}px Frame</div>
        <div class="border-preset-card-desc">${preset.desc}</div>
      `;
      card.addEventListener('click', () => {
        selectedProjBorderPresetId = preset.id;
        workingProjBorder.preset = preset.id;
        workingProjBorder.margin = preset.margin;
        workingProjBorder.thickness = preset.thickness;
        workingProjBorder.style = preset.style;
        workingProjBorder.color = preset.color;
        workingProjBorder.radius = preset.radius;

        projDefaultBorderMarginSlider.value = preset.margin;
        projDefaultBorderMarginVal.textContent = `${preset.margin}px`;
        projDefaultBorderThicknessSlider.value = preset.thickness;
        projDefaultBorderThicknessVal.textContent = `${preset.thickness}px`;
        projDefaultBorderStyleSelect.value = preset.style;
        projDefaultBorderRadiusSlider.value = preset.radius;
        projDefaultBorderRadiusVal.textContent = `${preset.radius}px`;

        updateProjDefaultBorderColorSwatches(preset.color);
        renderProjDefaultBorderPresetsGrid();
        updateProjectDefaultsPreview();
      });
      projDefaultBorderPresetsGrid.appendChild(card);
    });
  }

  function updateProjDefaultBorderColorSwatches(color) {
    projDefaultBorderColorSwatches.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.classList.toggle('active', swatch.dataset.color.toLowerCase() === color.toLowerCase());
    });
    if (projDefaultBorderColorPicker) {
      projDefaultBorderColorPicker.value = color.startsWith('#') ? color : '#111827';
    }
  }

  function renderProjDefaultBgPaletteGrid() {
    projDefaultBgPaletteGrid.innerHTML = '';
    BACKGROUND_PRESETS.forEach(preset => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = `bg-palette-swatch ${workingProjBg.color.toLowerCase() === preset.color.toLowerCase() ? 'active' : ''}`;
      swatch.style.backgroundColor = preset.color;
      swatch.title = `${preset.name} (${preset.color})\n${preset.desc}`;
      swatch.addEventListener('click', () => {
        workingProjBg.color = preset.color;
        projDefaultBgColorPicker.value = preset.color;
        projDefaultBgHexInput.value = preset.color.replace('#', '');
        renderProjDefaultBgPaletteGrid();
        updateProjectDefaultsPreview();
      });
      projDefaultBgPaletteGrid.appendChild(swatch);
    });
  }

  function renderProjSizePresetsGrid() {
    projSizePresetsGrid.innerHTML = '';
    Object.values(SIZE_PRESETS).forEach((preset) => {
      const isSelected = preset.id === selectedProjSizePreset;
      const card = document.createElement('div');
      card.className = `preset-card ${isSelected ? 'active' : ''}`;
      card.innerHTML = `
        <div class="preset-card-title">${preset.name}</div>
        <div class="preset-card-dims">${preset.width} × ${preset.height} px</div>
        <div class="preset-card-desc">${preset.desc}</div>
      `;
      card.addEventListener('click', () => {
        selectedProjSizePreset = preset.id;
        if (preset.id !== 'custom') {
          workingProjWidth = preset.width;
          workingProjHeight = preset.height;
          projCustomWidthInput.value = preset.width;
          projCustomHeightInput.value = preset.height;
          updateProjAspectBadge();
        }
        renderProjSizePresetsGrid();
      });
      projSizePresetsGrid.appendChild(card);
    });
  }

  function updateProjAspectBadge() {
    const ratio = (workingProjHeight / workingProjWidth).toFixed(2);
    projAspectRatioBadge.textContent = `Ratio: 1 : ${ratio}`;
  }

  function updateProjPublicationModalUI() {
    // Target Cards (Digital vs Print)
    projPubTargetDigitalCard.classList.toggle('active', workingProjPublication.target === 'digital');
    projPubTargetPrintCard.classList.toggle('active', workingProjPublication.target === 'print');

    // Binding cards
    projBindingOptionsGrid.querySelectorAll('.binding-card').forEach(card => {
      card.classList.toggle('active', card.dataset.binding === workingProjPublication.binding);
    });

    // Gutter Slider & readout
    projGutterWidthSlider.value = workingProjPublication.gutterSize || 20;
    projGutterWidthVal.textContent = `+${workingProjPublication.gutterSize || 20}px`;

    // Gutter preset chips
    projGutterPresetChips.querySelectorAll('.chip-btn').forEach(chip => {
      chip.classList.toggle('active', parseInt(chip.dataset.val, 10) === workingProjPublication.gutterSize);
    });

    // Checkbox
    projShowBindingGuideCheckbox.checked = workingProjPublication.showBindingGuide !== false;

    // Dim gutter settings if digital or no binding
    if (workingProjPublication.target === 'digital' || workingProjPublication.binding === 'none') {
      projGutterConfigBox.style.opacity = '0.45';
      projGutterConfigBox.style.pointerEvents = 'none';
    } else {
      projGutterConfigBox.style.opacity = '1';
      projGutterConfigBox.style.pointerEvents = 'auto';
    }
  }

  function setupProjectSettingsHandlers() {
    projectSettingsBtn.addEventListener('click', () => openProjectSettingsModal('defaults'));
    closeProjectSettingsModalBtn.addEventListener('click', () => projectSettingsModal.close());
    cancelProjectSettingsBtn.addEventListener('click', () => projectSettingsModal.close());

    // Tab buttons
    tabProjDefaultsBtn.addEventListener('click', () => switchProjectSettingsTab('defaults'));
    tabProjSizeBtn.addEventListener('click', () => switchProjectSettingsTab('size'));
    tabProjPubBtn.addEventListener('click', () => switchProjectSettingsTab('publication'));
    tabProjQualityBtn.addEventListener('click', () => switchProjectSettingsTab('quality'));

    // --- Tab 1: Defaults Listeners ---
    projDefaultBorderMarginSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingProjBorder.margin = val;
      projDefaultBorderMarginVal.textContent = `${val}px`;
      selectedProjBorderPresetId = 'custom';
      workingProjBorder.preset = 'custom';
      renderProjDefaultBorderPresetsGrid();
      updateProjectDefaultsPreview();
    });

    projDefaultBorderThicknessSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingProjBorder.thickness = val;
      projDefaultBorderThicknessVal.textContent = `${val}px`;
      selectedProjBorderPresetId = 'custom';
      workingProjBorder.preset = 'custom';
      renderProjDefaultBorderPresetsGrid();
      updateProjectDefaultsPreview();
    });

    projDefaultBorderStyleSelect.addEventListener('change', (e) => {
      workingProjBorder.style = e.target.value;
      selectedProjBorderPresetId = 'custom';
      workingProjBorder.preset = 'custom';
      renderProjDefaultBorderPresetsGrid();
      updateProjectDefaultsPreview();
    });

    projDefaultBorderRadiusSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingProjBorder.radius = val;
      projDefaultBorderRadiusVal.textContent = `${val}px`;
      selectedProjBorderPresetId = 'custom';
      workingProjBorder.preset = 'custom';
      renderProjDefaultBorderPresetsGrid();
      updateProjectDefaultsPreview();
    });

    projDefaultBorderColorSwatches.addEventListener('click', (e) => {
      const swatch = e.target.closest('.color-swatch');
      if (!swatch) return;
      const color = swatch.dataset.color;
      workingProjBorder.color = color;
      updateProjDefaultBorderColorSwatches(color);
      selectedProjBorderPresetId = 'custom';
      workingProjBorder.preset = 'custom';
      renderProjDefaultBorderPresetsGrid();
      updateProjectDefaultsPreview();
    });

    projDefaultBorderColorPicker.addEventListener('input', (e) => {
      const color = e.target.value;
      workingProjBorder.color = color;
      updateProjDefaultBorderColorSwatches(color);
      selectedProjBorderPresetId = 'custom';
      workingProjBorder.preset = 'custom';
      renderProjDefaultBorderPresetsGrid();
      updateProjectDefaultsPreview();
    });

    // Default Bg Target Cards
    projTargetFullCard.addEventListener('click', () => {
      workingProjBg.target = 'full';
      updateProjectSettingsModalUI();
    });

    projTargetLiveCard.addEventListener('click', () => {
      workingProjBg.target = 'live';
      updateProjectSettingsModalUI();
    });

    projDefaultBgColorPicker.addEventListener('input', (e) => {
      workingProjBg.color = e.target.value;
      projDefaultBgHexInput.value = workingProjBg.color.replace('#', '');
      renderProjDefaultBgPaletteGrid();
      updateProjectDefaultsPreview();
    });

    projDefaultBgHexInput.addEventListener('input', (e) => {
      let val = e.target.value.trim().replace('#', '');
      if (val.length === 6 || val.length === 3) {
        workingProjBg.color = `#${val}`;
        if (val.length === 6) {
          projDefaultBgColorPicker.value = workingProjBg.color;
        }
        renderProjDefaultBgPaletteGrid();
        updateProjectDefaultsPreview();
      }
    });

    projDefaultBgResetBtn.addEventListener('click', () => {
      workingProjBg.color = '#ffffff';
      projDefaultBgColorPicker.value = '#ffffff';
      projDefaultBgHexInput.value = 'ffffff';
      renderProjDefaultBgPaletteGrid();
      updateProjectDefaultsPreview();
    });

    // Clear Individual Page Overrides for each setting type
    projClearBorderOverridesBtn.addEventListener('click', () => {
      const activeProj = store.getActiveProject();
      if (!activeProj) return;

      const result = store.clearPageSettingOverrides(activeProj.id, 'border', { border: workingProjBorder });
      updateProjectDefaultsPreview();
      saveStatus.textContent = `Cleared borders on ${result.borderCleared} page(s). All pages set to default border.`;
      setTimeout(() => {
        saveStatus.textContent = 'All changes saved locally';
      }, 2500);
    });

    projClearBgOverridesBtn.addEventListener('click', () => {
      const activeProj = store.getActiveProject();
      if (!activeProj) return;

      const result = store.clearPageSettingOverrides(activeProj.id, 'background', { background: workingProjBg });
      updateProjectDefaultsPreview();
      saveStatus.textContent = `Cleared backgrounds on ${result.bgCleared} page(s). All pages set to default background.`;
      setTimeout(() => {
        saveStatus.textContent = 'All changes saved locally';
      }, 2500);
    });

    projClearAllOverridesBtn.addEventListener('click', () => {
      const activeProj = store.getActiveProject();
      if (!activeProj) return;

      const result = store.clearPageSettingOverrides(activeProj.id, 'all', {
        border: workingProjBorder,
        background: workingProjBg
      });
      updateProjectDefaultsPreview();
      saveStatus.textContent = `All page settings cleared. All pages set to project defaults.`;
      setTimeout(() => {
        saveStatus.textContent = 'All changes saved locally';
      }, 2500);
    });

    // --- Tab 2: Size Listeners ---
    projCustomWidthInput.addEventListener('input', (e) => {
      workingProjWidth = parseInt(e.target.value, 10) || 800;
      selectedProjSizePreset = 'custom';
      renderProjSizePresetsGrid();
      updateProjAspectBadge();
    });

    projCustomHeightInput.addEventListener('input', (e) => {
      workingProjHeight = parseInt(e.target.value, 10) || 1240;
      selectedProjSizePreset = 'custom';
      renderProjSizePresetsGrid();
      updateProjAspectBadge();
    });

    // --- Tab 3: Publication Listeners ---
    projPubTargetDigitalCard.addEventListener('click', () => {
      workingProjPublication.target = 'digital';
      workingProjPublication.binding = 'none';
      updateProjPublicationModalUI();
    });

    projPubTargetPrintCard.addEventListener('click', () => {
      workingProjPublication.target = 'print';
      if (workingProjPublication.binding === 'none') {
        workingProjPublication.binding = 'left';
      }
      updateProjPublicationModalUI();
    });

    projBindingOptionsGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.binding-card');
      if (!card) return;
      const binding = card.dataset.binding;
      workingProjPublication.binding = binding;
      if (binding !== 'none') {
        workingProjPublication.target = 'print';
      }
      updateProjPublicationModalUI();
    });

    projGutterWidthSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingProjPublication.gutterSize = val;
      projGutterWidthVal.textContent = `+${val}px`;
      projGutterPresetChips.querySelectorAll('.chip-btn').forEach(chip => {
        chip.classList.toggle('active', parseInt(chip.dataset.val, 10) === val);
      });
    });

    projGutterPresetChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip-btn');
      if (!chip) return;
      const val = parseInt(chip.dataset.val, 10);
      workingProjPublication.gutterSize = val;
      projGutterWidthSlider.value = val;
      projGutterWidthVal.textContent = `+${val}px`;
      projGutterPresetChips.querySelectorAll('.chip-btn').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    });

    projShowBindingGuideCheckbox.addEventListener('change', (e) => {
      workingProjPublication.showBindingGuide = e.target.checked;
    });

    // --- Tab 4: Image Quality Listeners (Project Settings Only) ---
    const setupQualityCard = (cardEl, presetKey) => {
      if (!cardEl) return;
      cardEl.addEventListener('click', () => {
        const p = QUALITY_PRESETS[presetKey];
        if (!p) return;
        workingProjQuality = {
          preset: p.preset,
          qualityPercent: p.qualityPercent,
          dpi: p.dpi,
          format: p.format,
          maxDimension: p.maxDimension
        };
        updateProjQualityModalUI();
      });
    };
    setupQualityCard(projQualityCardDraft, 'draft');
    setupQualityCard(projQualityCardStandard, 'standard');
    setupQualityCard(projQualityCardHigh, 'high');
    setupQualityCard(projQualityCardUltra, 'ultra');

    projQualityPercentSlider.addEventListener('input', (e) => {
      workingProjQuality.qualityPercent = parseInt(e.target.value, 10);
      workingProjQuality.preset = 'custom';
      updateProjQualityModalUI();
    });

    projQualityDpiSelect.addEventListener('change', (e) => {
      workingProjQuality.dpi = parseInt(e.target.value, 10);
      workingProjQuality.preset = 'custom';
      updateProjQualityModalUI();
    });

    projQualityFormatSelect.addEventListener('change', (e) => {
      workingProjQuality.format = e.target.value;
      workingProjQuality.preset = 'custom';
      updateProjQualityModalUI();
    });

    projQualityMaxDimSelect.addEventListener('change', (e) => {
      workingProjQuality.maxDimension = parseInt(e.target.value, 10);
      workingProjQuality.preset = 'custom';
      updateProjQualityModalUI();
    });

    // --- APPLY BUTTON ---
    applyProjectSettingsBtn.addEventListener('click', () => {
      const activeProj = store.getActiveProject();
      if (!activeProj) return;

      let width, height;
      if (selectedProjSizePreset === 'custom') {
        width = parseInt(projCustomWidthInput.value, 10) || 800;
        height = parseInt(projCustomHeightInput.value, 10) || 1240;
      } else {
        const preset = SIZE_PRESETS[selectedProjSizePreset] || SIZE_PRESETS['us-comic'];
        width = preset.width;
        height = preset.height;
      }

      // CRITICAL REQUIREMENT:
      // When project settings are applied, they are NOT applied to pages that have an option selected (overridden).
      // Pages using project default (useProjectDefaultBorder: true / useProjectDefaultBackground: true)
      // dynamically and automatically resolve to the new project.defaults!
      store.updateProjectSettingsAndDefaults(activeProj.id, {
        defaults: {
          border: workingProjBorder,
          background: workingProjBg
        },
        settings: {
          preset: selectedProjSizePreset,
          width,
          height
        },
        publication: workingProjPublication,
        imageQuality: workingProjQuality
      });

      projectSettingsModal.close();
      setTimeout(() => fitZoom(), 50);
    });
  }

  /* ==========================================================================
     Page Settings Modal Controller (Active Page Overrides & Inheritance)
     ========================================================================== */
  function openPageSettingsModal() {
    const activeProj = store.getActiveProject();
    const activePage = store.getActivePage();
    if (!activeProj || !activePage) return;

    // Header & Badge
    pageSettingsModalTitle.textContent = `Page ${activePage.pageNumber} Settings`;
    pageSettingsModalPageTag.textContent = `Page ${activePage.pageNumber}`;

    // 1. Working Border State
    const hasCustomBorder = (activePage.useProjectDefaultBorder === false && activePage.border);
    workingPageBorderMode = hasCustomBorder ? 'custom' : 'default';
    if (hasCustomBorder) {
      workingCustomBorder = JSON.parse(JSON.stringify(activePage.border));
    } else {
      // Default initial custom values copy project defaults
      workingCustomBorder = JSON.parse(JSON.stringify(activeProj.defaults?.border || createDefaultBorder('standard')));
    }
    selectedPageBorderPresetId = workingCustomBorder.preset || 'standard';

    // 2. Working Background State
    const hasCustomBg = (activePage.useProjectDefaultBackground === false && activePage.background);
    workingPageBgMode = hasCustomBg ? 'custom' : 'default';
    if (hasCustomBg) {
      workingCustomBg = JSON.parse(JSON.stringify(activePage.background));
    } else {
      // Default initial custom values copy project defaults
      workingCustomBg = JSON.parse(JSON.stringify(activeProj.defaults?.background || createDefaultBackground()));
    }

    // 3. Populate Project Default summaries on the Default cards
    const defBorder = activeProj.defaults?.border || createDefaultBorder('standard');
    const borderPresetName = BORDER_PRESETS[defBorder.preset]?.name || 'Standard Comic';
    pageBorderDefaultDesc.textContent = `${borderPresetName} (${defBorder.margin}px margin • ${defBorder.thickness}px frame)`;

    const defBg = activeProj.defaults?.background || createDefaultBackground();
    const bgPreset = BACKGROUND_PRESETS.find(p => p.color.toLowerCase() === defBg.color.toLowerCase());
    const bgPresetName = bgPreset ? bgPreset.name : defBg.color.toUpperCase();
    pageBgDefaultDesc.textContent = `${defBg.target === 'full' ? 'Full Page' : 'Live Art Area'} • ${bgPresetName} (${defBg.color})`;

    updatePageSettingsModalUI();
    pageSettingsModal.showModal();
  }

  function updatePageSettingsModalUI() {
    // --- 1. Border Section UI ---
    const isBorderDefault = (workingPageBorderMode === 'default');
    pageBorderModeDefaultCard.classList.toggle('active', isBorderDefault);
    pageBorderModeCustomCard.classList.toggle('active', !isBorderDefault);
    pageBorderCustomFields.hidden = isBorderDefault;

    if (isBorderDefault) {
      pageBorderStatusBadge.textContent = 'Using Project Default';
      pageBorderStatusBadge.className = 'setting-status-badge status-default';
    } else {
      pageBorderStatusBadge.textContent = 'Custom Override';
      pageBorderStatusBadge.className = 'setting-status-badge status-custom';
    }

    // Custom Border Controls
    pageBorderCustomMarginSlider.value = workingCustomBorder.margin;
    pageBorderCustomMarginVal.textContent = `${workingCustomBorder.margin}px`;

    pageBorderCustomThicknessSlider.value = workingCustomBorder.thickness;
    pageBorderCustomThicknessVal.textContent = `${workingCustomBorder.thickness}px`;

    pageBorderCustomStyleSelect.value = workingCustomBorder.style || 'solid';

    pageBorderCustomRadiusSlider.value = workingCustomBorder.radius || 0;
    pageBorderCustomRadiusVal.textContent = `${workingCustomBorder.radius || 0}px`;

    updatePageBorderCustomColorSwatches(workingCustomBorder.color || '#111827');
    renderPageBorderCustomPresetsGrid();

    // --- 2. Background Section UI ---
    const isBgDefault = (workingPageBgMode === 'default');
    pageBgModeDefaultCard.classList.toggle('active', isBgDefault);
    pageBgModeCustomCard.classList.toggle('active', !isBgDefault);
    pageBgCustomFields.hidden = isBgDefault;

    if (isBgDefault) {
      pageBgStatusBadge.textContent = 'Using Project Default';
      pageBgStatusBadge.className = 'setting-status-badge status-default';
    } else {
      pageBgStatusBadge.textContent = 'Custom Override';
      pageBgStatusBadge.className = 'setting-status-badge status-custom';
    }

    // Custom Background Controls
    pageCustomTargetFullCard.classList.toggle('active', workingCustomBg.target === 'full');
    pageCustomTargetLiveCard.classList.toggle('active', workingCustomBg.target === 'live');

    pageBgCustomColorPicker.value = (workingCustomBg.color.startsWith('#') && workingCustomBg.color.length === 7) ? workingCustomBg.color : '#ffffff';
    pageBgCustomHexInput.value = workingCustomBg.color.replace('#', '');
    renderPageBgCustomPaletteGrid();

    // --- 3. Preview & Status Summary ---
    updatePageSettingsPreview();
  }

  function updatePageSettingsPreview() {
    const activeProj = store.getActiveProject();
    const effectiveBorder = (workingPageBorderMode === 'default')
      ? (activeProj?.defaults?.border || createDefaultBorder('standard'))
      : workingCustomBorder;

    const effectiveBg = (workingPageBgMode === 'default')
      ? (activeProj?.defaults?.background || createDefaultBackground())
      : workingCustomBg;

    const margin = effectiveBorder.margin;
    const thickness = effectiveBorder.thickness;
    const style = effectiveBorder.style === 'none' ? 'none' : effectiveBorder.style;
    const color = effectiveBorder.color || '#111827';
    const radius = effectiveBorder.radius || 0;

    const previewMargin = Math.round(margin * 0.22);
    const previewThickness = thickness > 0 ? Math.max(1, Math.round(thickness * 0.6)) : 0;
    const previewRadius = Math.round(radius * 0.35);

    pageSettingsPreviewSheet.style.padding = `${previewMargin}px`;
    pageSettingsPreviewLive.style.borderWidth = `${previewThickness}px`;
    pageSettingsPreviewLive.style.borderStyle = style;
    pageSettingsPreviewLive.style.borderColor = color;
    pageSettingsPreviewLive.style.borderRadius = `${previewRadius}px`;

    // Background
    const dark = isColorDark(effectiveBg.color);
    if (effectiveBg.target === 'full') {
      pageSettingsPreviewSheet.style.backgroundColor = effectiveBg.color;
      pageSettingsPreviewLive.style.backgroundColor = 'transparent';
      pageSettingsPreviewLive.style.borderColor = dark ? 'rgba(255,255,255,0.45)' : color;
      pageSettingsPreviewTag.style.color = dark ? '#ffffff' : '#64748b';
    } else {
      pageSettingsPreviewSheet.style.backgroundColor = '#ffffff';
      pageSettingsPreviewLive.style.backgroundColor = effectiveBg.color;
      pageSettingsPreviewLive.style.borderColor = color;
      pageSettingsPreviewTag.style.color = dark ? '#ffffff' : '#64748b';
    }

    const preset = BACKGROUND_PRESETS.find(p => p.color.toLowerCase() === effectiveBg.color.toLowerCase());
    const bgName = preset ? preset.name : effectiveBg.color.toUpperCase();
    const borderDesc = (margin === 0 && thickness === 0) ? 'Full Bleed' : `${margin}px margin • ${thickness}px frame`;
    pageSettingsPreviewCaption.textContent = `${borderDesc} • ${bgName}`;

    // Summary block
    const isBorderDef = (workingPageBorderMode === 'default');
    const isBgDef = (workingPageBgMode === 'default');

    pageBorderSummaryVal.textContent = isBorderDef ? 'Project default (Inherited)' : 'Custom Page Override';
    pageBorderSummaryVal.style.color = isBorderDef ? '#34d399' : '#fbbf24';

    pageBgSummaryVal.textContent = isBgDef ? 'Project default (Inherited)' : 'Custom Page Override';
    pageBgSummaryVal.style.color = isBgDef ? '#34d399' : '#fbbf24';

    if (isBorderDef && isBgDef) {
      pageStatusNote.textContent = 'This page matches all project defaults and will dynamically update when project settings change.';
    } else if (!isBorderDef && !isBgDef) {
      pageStatusNote.textContent = 'This page has custom overrides for both border and background and will not be changed by project settings.';
    } else {
      pageStatusNote.textContent = 'This page has mixed settings: inherited options will update with project settings, while custom overrides remain fixed.';
    }
  }

  function renderPageBorderCustomPresetsGrid() {
    pageBorderCustomPresetsGrid.innerHTML = '';
    Object.values(BORDER_PRESETS).forEach((preset) => {
      const isSelected = (preset.id === selectedPageBorderPresetId);
      const card = document.createElement('div');
      card.className = `border-preset-card ${isSelected ? 'active' : ''}`;
      card.innerHTML = `
        <div class="border-preset-card-title">${preset.name}</div>
        <div class="border-preset-card-meta">${preset.margin}px Margin • ${preset.thickness}px Frame</div>
        <div class="border-preset-card-desc">${preset.desc}</div>
      `;
      card.addEventListener('click', () => {
        selectedPageBorderPresetId = preset.id;
        workingCustomBorder.preset = preset.id;
        workingCustomBorder.margin = preset.margin;
        workingCustomBorder.thickness = preset.thickness;
        workingCustomBorder.style = preset.style;
        workingCustomBorder.color = preset.color;
        workingCustomBorder.radius = preset.radius;

        pageBorderCustomMarginSlider.value = preset.margin;
        pageBorderCustomMarginVal.textContent = `${preset.margin}px`;
        pageBorderCustomThicknessSlider.value = preset.thickness;
        pageBorderCustomThicknessVal.textContent = `${preset.thickness}px`;
        pageBorderCustomStyleSelect.value = preset.style;
        pageBorderCustomRadiusSlider.value = preset.radius;
        pageBorderCustomRadiusVal.textContent = `${preset.radius}px`;

        updatePageBorderCustomColorSwatches(preset.color);
        renderPageBorderCustomPresetsGrid();
        updatePageSettingsPreview();
      });
      pageBorderCustomPresetsGrid.appendChild(card);
    });
  }

  function updatePageBorderCustomColorSwatches(color) {
    pageBorderCustomColorSwatches.querySelectorAll('.color-swatch').forEach(swatch => {
      swatch.classList.toggle('active', swatch.dataset.color.toLowerCase() === color.toLowerCase());
    });
    if (pageBorderCustomColorPicker) {
      pageBorderCustomColorPicker.value = color.startsWith('#') ? color : '#111827';
    }
  }

  function renderPageBgCustomPaletteGrid() {
    pageBgCustomPaletteGrid.innerHTML = '';
    BACKGROUND_PRESETS.forEach(preset => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = `bg-palette-swatch ${workingCustomBg.color.toLowerCase() === preset.color.toLowerCase() ? 'active' : ''}`;
      swatch.style.backgroundColor = preset.color;
      swatch.title = `${preset.name} (${preset.color})\n${preset.desc}`;
      swatch.addEventListener('click', () => {
        workingCustomBg.color = preset.color;
        pageBgCustomColorPicker.value = preset.color;
        pageBgCustomHexInput.value = preset.color.replace('#', '');
        renderPageBgCustomPaletteGrid();
        updatePageSettingsPreview();
      });
      pageBgCustomPaletteGrid.appendChild(swatch);
    });
  }

  function matchAllDefaultsInModal() {
    workingPageBorderMode = 'default';
    workingPageBgMode = 'default';
    updatePageSettingsModalUI();
  }

  function setupPageSettingsHandlers() {
    pageSettingsBtn.addEventListener('click', openPageSettingsModal);
    closePageSettingsModalBtn.addEventListener('click', () => pageSettingsModal.close());
    cancelPageSettingsBtn.addEventListener('click', () => pageSettingsModal.close());

    // Match All Defaults buttons
    pageSettingsMatchAllBtn.addEventListener('click', matchAllDefaultsInModal);
    pageSettingsMatchDefaultsFooterBtn.addEventListener('click', matchAllDefaultsInModal);

    // Border Mode Cards
    pageBorderModeDefaultCard.addEventListener('click', () => {
      workingPageBorderMode = 'default';
      updatePageSettingsModalUI();
    });

    pageBorderModeCustomCard.addEventListener('click', () => {
      workingPageBorderMode = 'custom';
      updatePageSettingsModalUI();
    });

    // Custom Border Sliders & Inputs
    pageBorderCustomMarginSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingCustomBorder.margin = val;
      pageBorderCustomMarginVal.textContent = `${val}px`;
      selectedPageBorderPresetId = 'custom';
      workingCustomBorder.preset = 'custom';
      renderPageBorderCustomPresetsGrid();
      updatePageSettingsPreview();
    });

    pageBorderCustomThicknessSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingCustomBorder.thickness = val;
      pageBorderCustomThicknessVal.textContent = `${val}px`;
      selectedPageBorderPresetId = 'custom';
      workingCustomBorder.preset = 'custom';
      renderPageBorderCustomPresetsGrid();
      updatePageSettingsPreview();
    });

    pageBorderCustomStyleSelect.addEventListener('change', (e) => {
      workingCustomBorder.style = e.target.value;
      selectedPageBorderPresetId = 'custom';
      workingCustomBorder.preset = 'custom';
      renderPageBorderCustomPresetsGrid();
      updatePageSettingsPreview();
    });

    pageBorderCustomRadiusSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      workingCustomBorder.radius = val;
      pageBorderCustomRadiusVal.textContent = `${val}px`;
      selectedPageBorderPresetId = 'custom';
      workingCustomBorder.preset = 'custom';
      renderPageBorderCustomPresetsGrid();
      updatePageSettingsPreview();
    });

    pageBorderCustomColorSwatches.addEventListener('click', (e) => {
      const swatch = e.target.closest('.color-swatch');
      if (!swatch) return;
      const color = swatch.dataset.color;
      workingCustomBorder.color = color;
      updatePageBorderCustomColorSwatches(color);
      selectedPageBorderPresetId = 'custom';
      workingCustomBorder.preset = 'custom';
      renderPageBorderCustomPresetsGrid();
      updatePageSettingsPreview();
    });

    pageBorderCustomColorPicker.addEventListener('input', (e) => {
      const color = e.target.value;
      workingCustomBorder.color = color;
      updatePageBorderCustomColorSwatches(color);
      selectedPageBorderPresetId = 'custom';
      workingCustomBorder.preset = 'custom';
      renderPageBorderCustomPresetsGrid();
      updatePageSettingsPreview();
    });

    // Background Mode Cards
    pageBgModeDefaultCard.addEventListener('click', () => {
      workingPageBgMode = 'default';
      updatePageSettingsModalUI();
    });

    pageBgModeCustomCard.addEventListener('click', () => {
      workingPageBgMode = 'custom';
      updatePageSettingsModalUI();
    });

    // Custom Background Target Cards
    pageCustomTargetFullCard.addEventListener('click', () => {
      workingCustomBg.target = 'full';
      updatePageSettingsModalUI();
    });

    pageCustomTargetLiveCard.addEventListener('click', () => {
      workingCustomBg.target = 'live';
      updatePageSettingsModalUI();
    });

    pageBgCustomColorPicker.addEventListener('input', (e) => {
      workingCustomBg.color = e.target.value;
      pageBgCustomHexInput.value = workingCustomBg.color.replace('#', '');
      renderPageBgCustomPaletteGrid();
      updatePageSettingsPreview();
    });

    pageBgCustomHexInput.addEventListener('input', (e) => {
      let val = e.target.value.trim().replace('#', '');
      if (val.length === 6 || val.length === 3) {
        workingCustomBg.color = `#${val}`;
        if (val.length === 6) {
          pageBgCustomColorPicker.value = workingCustomBg.color;
        }
        renderPageBgCustomPaletteGrid();
        updatePageSettingsPreview();
      }
    });

    pageBgCustomResetBtn.addEventListener('click', () => {
      workingCustomBg.color = '#ffffff';
      pageBgCustomColorPicker.value = '#ffffff';
      pageBgCustomHexInput.value = 'ffffff';
      renderPageBgCustomPaletteGrid();
      updatePageSettingsPreview();
    });

    // --- APPLY BUTTON ---
    applyPageSettingsBtn.addEventListener('click', () => {
      const activePage = store.getActivePage();
      if (!activePage) return;

      store.updatePageSettings(activePage.id, {
        useProjectDefaultBorder: (workingPageBorderMode === 'default'),
        border: workingCustomBorder,
        useProjectDefaultBackground: (workingPageBgMode === 'default'),
        background: workingCustomBg
      });

      pageSettingsModal.close();
    });
  }

  /* ==========================================================================
     Assets Management
     ========================================================================== */
  async function refreshProjectAssets() {
    const activeProj = store.getActiveProject();
    if (!activeProj) return;

    try {
      projectAssetsCache = await dbGetProjectAssets(activeProj.id);
      assetCountBadge.textContent = projectAssetsCache.length;
      renderAssetsGallery();
    } catch (err) {
      console.error('Failed to load project assets:', err);
    }
  }

  function renderAssetsGallery() {
    assetsGrid.innerHTML = '';

    if (sourceProjectAssetsBtn && sourceSystemLibraryBtn) {
      sourceProjectAssetsBtn.classList.toggle('active', sidebarAssetSource === 'project');
      sourceSystemLibraryBtn.classList.toggle('active', sidebarAssetSource === 'system');
    }

    if (sidebarAssetSource === 'system') {
      const filtered = SYSTEM_LIBRARY_ASSETS.filter((asset) => {
        let matchesCat = (currentAssetCategory === 'all');
        if (!matchesCat) {
          if (currentAssetCategory === 'characters' && asset.category === 'human-models') matchesCat = true;
          else if (asset.category === currentAssetCategory) matchesCat = true;
        }
        const q = (currentAssetSearchQuery || '').toLowerCase();
        const matchesSearch = !q ||
          asset.name.toLowerCase().includes(q) ||
          (asset.subtitle && asset.subtitle.toLowerCase().includes(q)) ||
          (asset.tags && asset.tags.some(t => t.toLowerCase().includes(q)));
        return matchesCat && matchesSearch;
      });

      if (filtered.length === 0) {
        emptyAssetsState.classList.add('visible');
      } else {
        emptyAssetsState.classList.remove('visible');
        filtered.forEach((asset) => {
          const card = document.createElement('div');
          card.className = 'asset-card sys-library-source-card';
          card.title = `${asset.name} (Click to inspect or add to project)`;

          const isHuman = (asset.category === 'human-models');
          const previewHtml = isHuman
            ? `<div class="asset-card-thumb-mannequin" style="width:100%; height:80px; display:flex; align-items:center; justify-content:center; background:#0c101c; overflow:hidden;">${getCharacterMannequinSvg(asset, asset.themeColor, false)}</div>`
            : `<div class="asset-card-thumb-svg" style="width:100%; height:80px; display:flex; align-items:center; justify-content:center; background:#0c101c; overflow:hidden;">${getSystemAssetPreviewSvg(asset)}</div>`;

          card.innerHTML = `
            ${previewHtml}
            <div class="asset-card-info">
              <span class="asset-card-name">${escapeHtml(asset.name)}</span>
              <span class="asset-card-badge">${isHuman ? 'Human Model' : escapeHtml(asset.category)}</span>
            </div>
          `;

          card.addEventListener('click', () => {
            openSystemAssetModal(asset.id);
          });

          assetsGrid.appendChild(card);
        });
      }
      return;
    }

    // Default: Project Assets
    const filtered = projectAssetsCache.filter((asset) => {
      const matchesCategory = currentAssetCategory === 'all' || asset.category === currentAssetCategory;
      const matchesSearch = !currentAssetSearchQuery || 
        asset.name.toLowerCase().includes(currentAssetSearchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
      emptyAssetsState.classList.add('visible');
    } else {
      emptyAssetsState.classList.remove('visible');
      filtered.forEach((asset) => {
        const card = document.createElement('div');
        card.className = 'asset-card';
        card.title = `${asset.name} (${asset.category})`;

        card.innerHTML = `
          <img src="${asset.dataUrl}" alt="${escapeHtml(asset.name)}" class="asset-card-thumb" loading="lazy">
          <div class="asset-card-info">
            <span class="asset-card-name">${escapeHtml(asset.name)}</span>
            <span class="asset-card-badge">${escapeHtml(asset.category)}</span>
          </div>
        `;

        card.addEventListener('click', () => {
          openAssetDetail(asset);
        });

        assetsGrid.appendChild(card);
      });
    }
  }

  function openAssetDetail(asset) {
    activeEditingAsset = asset;
    assetDetailTitle.textContent = asset.name;
    assetDetailSubtitle.textContent = `${asset.category.toUpperCase()} • ${asset.width || '?'} × ${asset.height || '?'} px`;
    assetDetailImg.src = asset.dataUrl;
    assetNameInput.value = asset.name;
    assetCategorySelect.value = asset.category;

    const sizeKb = Math.round((asset.size || 0) / 1024);
    const dateStr = new Date(asset.createdAt).toLocaleDateString();
    assetDetailMeta.innerHTML = `
      <strong>Format:</strong> ${escapeHtml(asset.type || 'Image')}<br>
      <strong>File Size:</strong> ${sizeKb} KB<br>
      <strong>Added:</strong> ${dateStr}
    `;

    assetDetailModal.showModal();
  }

  async function optimizeImageDataUrl(dataUrl, imageQuality) {
    if (!imageQuality) return dataUrl;
    const maxDim = imageQuality.maxDimension;
    const quality = (imageQuality.qualityPercent || 92) / 100;
    const format = imageQuality.format || 'auto';

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        let needsResize = false;
        if (maxDim > 0 && (width > maxDim || height > maxDim)) {
          needsResize = true;
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        // If no downscaling needed and high quality lossless PNG/auto, keep original
        if (!needsResize && quality >= 0.98 && (format === 'png' || format === 'auto')) {
          resolve(dataUrl);
          return;
        }

        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          let mimeType = 'image/jpeg';
          if (format === 'webp') mimeType = 'image/webp';
          else if (format === 'png') mimeType = 'image/png';
          else if (format === 'auto') {
            mimeType = dataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
          }

          const optimized = canvas.toDataURL(mimeType, quality);
          resolve(optimized || dataUrl);
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function handleFilesUpload(files) {
    const activeProj = store.getActiveProject();
    if (!activeProj) return;

    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    for (const file of imageFiles) {
      const rawDataUrl = await readFileAsDataUrl(file);
      const dataUrl = await optimizeImageDataUrl(rawDataUrl, activeProj.imageQuality);
      const dimensions = await getImageDimensions(dataUrl);
      const approxSize = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);

      let defaultCat = 'characters';
      const lowerName = file.name.toLowerCase();
      if (lowerName.includes('bg') || lowerName.includes('back') || lowerName.includes('scene')) {
        defaultCat = 'backgrounds';
      } else if (lowerName.includes('prop') || lowerName.includes('item') || lowerName.includes('object')) {
        defaultCat = 'props';
      } else if (lowerName.includes('sfx') || lowerName.includes('sound') || lowerName.includes('effect') || lowerName.includes('texture')) {
        defaultCat = 'sfx';
      }

      const assetRecord = {
        id: generateId('asset'),
        projectId: activeProj.id,
        name: file.name.replace(/\.[^/.]+$/, ''),
        category: defaultCat,
        dataUrl,
        type: dataUrl.startsWith('data:image/webp') ? 'image/webp' : (dataUrl.startsWith('data:image/png') ? 'image/png' : 'image/jpeg'),
        size: approxSize,
        width: dimensions.width,
        height: dimensions.height,
        createdAt: Date.now()
      };

      await dbSaveAsset(assetRecord);
    }

    await refreshProjectAssets();
    tabAssetsBtn.click();
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function getImageDimensions(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({ width: 0, height: 0 });
      img.src = dataUrl;
    });
  }

  /* ==========================================================================
     Zoom & Viewport
     ========================================================================== */
  function setZoom(scale) {
    currentZoom = Math.min(Math.max(scale, 0.3), 2.0);
    stageWrapper.style.transform = `scale(${currentZoom})`;
    zoomLevelText.textContent = `${Math.round(currentZoom * 100)}%`;
  }

  function fitZoom() {
    const containerWidth = stageContainer.clientWidth - 80;
    const containerHeight = stageContainer.clientHeight - 80;

    const activeProj = store.getActiveProject();
    const activePage = store.getActivePage();
    const isSpread = (viewMode === 'spread' && activePage && activePage.pageNumber > 1);

    const baseDisplayWidth = 580;
    // In spread view with facing pages, width is two pages plus center spine crease
    const width = isSpread ? (baseDisplayWidth * 2 + 14) : baseDisplayWidth;
    const height = activeProj?.settings ? Math.round(baseDisplayWidth * (activeProj.settings.height / activeProj.settings.width)) : 899;

    const scaleX = containerWidth / width;
    const scaleY = containerHeight / height;
    const bestFit = Math.min(scaleX, scaleY, 1.0);

    setZoom(Math.max(bestFit, 0.25));
  }

  /* ==========================================================================
     Confirm Dialog
     ========================================================================== */
  function openConfirmDialog({ title, message, okText = 'Delete', onConfirm }) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOkBtn.textContent = okText;
    pendingConfirmAction = onConfirm;
    confirmModal.showModal();
  }

  function confirmDeletePage(page) {
    const activeProj = store.getActiveProject();
    if (!activeProj || activeProj.pages.length <= 1) return;

    openConfirmDialog({
      title: `Delete Page ${page.pageNumber}?`,
      message: `Are you sure you want to delete Page ${page.pageNumber}? This action cannot be undone.`,
      okText: 'Delete Page',
      onConfirm: () => {
        store.deletePage(page.id);
      }
    });
  }

  function confirmDeleteProject(project) {
    openConfirmDialog({
      title: `Delete "${project.title}"?`,
      message: `Are you sure you want to delete this graphic novel project with all its pages and saved assets? This action cannot be undone.`,
      okText: 'Delete Project',
      onConfirm: async () => {
        await store.deleteProject(project.id);
        renderProjectsList();
      }
    });
  }

  /* ==========================================================================
     Export Engine (PDF 1.4, CBZ Comic Archive, ZIP Images, Single Page, Backup)
     Zero external dependencies - 100% pure client-side standard formats
     ========================================================================== */

  function drawRoundedRectPath(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawComicPanelsTemplate(ctx, x, y, w, h, scale, isDark, pageOrLayoutId = 'classic_6_grid', gutterSize = 12) {
    ctx.save();
    const effectiveGutter = Math.max(2, Math.round(gutterSize * scale));
    const defaultStroke = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(17, 24, 39, 0.18)';
    const defaultFill = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)';
    const defaultTextFill = isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(100, 116, 139, 0.45)';
    const defaultRoleFill = isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(100, 116, 139, 0.3)';

    let rawPanels = [];
    if (typeof pageOrLayoutId === 'object' && pageOrLayoutId !== null) {
      rawPanels = getPagePanels(pageOrLayoutId, w, h, effectiveGutter);
    } else {
      rawPanels = getLayoutPanels(pageOrLayoutId, w, h, effectiveGutter).map(p => ({
        ...p,
        bgColor: null,
        shape: 'rect',
        cornerRadius: 16
      }));
    }

    ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    rawPanels.forEach((p, idx) => {
      const px = x + p.x;
      const py = y + p.y;
      const pw = p.w;
      const ph = p.h;
      const shape = p.shape || 'rect';
      const hasCustomBg = Boolean(p.bgColor);
      const isCustomBgDark = hasCustomBg ? isColorDark(p.bgColor) : isDark;

      const fillStyle = hasCustomBg ? p.bgColor : defaultFill;
      const strokeStyle = hasCustomBg
        ? (isCustomBgDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(17, 24, 39, 0.35)')
        : defaultStroke;
      const textFill = hasCustomBg
        ? (isCustomBgDark ? '#ffffff' : '#0f172a')
        : defaultTextFill;
      const roleFill = hasCustomBg
        ? (isCustomBgDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(15, 23, 42, 0.65)')
        : defaultRoleFill;

      ctx.fillStyle = fillStyle;
      ctx.strokeStyle = strokeStyle;

      if (shape === 'circle') {
        const radius = Math.min(pw, ph) / 2;
        const cx = px + pw / 2;
        const cy = py + ph / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (shape === 'oval') {
        const rx = pw / 2;
        const ry = ph / 2;
        const cx = px + rx;
        const cy = py + ry;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (shape === 'rounded') {
        const rad = Math.min(Math.round(16 * scale), pw / 2, ph / 2);
        drawRoundedRectPath(ctx, px, py, pw, ph, rad);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeRect(px, py, pw, ph);
      }

      if (Array.isArray(p.texts) && p.texts.length > 0) {
        p.texts.forEach(t => {
          const tx = px + ((t.x !== undefined ? t.x : 20) / 100) * pw;
          const ty = py + ((t.y !== undefined ? t.y : 20) / 100) * ph;
          const textShape = t.shape || 'balloon';
          const fontSize = Math.max(9, Math.round((t.fontSize || 16) * scale * (pw / 350)));
          const fontFamily = t.fontFamily || 'Comic Neue';
          const fontColor = t.fontColor || '#000000';
          const bgColor = (t.bgColor !== undefined) ? t.bgColor : '#ffffff';

          ctx.save();
          ctx.font = `600 ${fontSize}px "${fontFamily}", "Comic Neue", "Comic Sans MS", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const textContent = t.text || '';
          const lines = textContent.split('\n');
          let maxLineW = 0;
          lines.forEach(line => {
            const m = ctx.measureText(line);
            if (m.width > maxLineW) maxLineW = m.width;
          });

          const padH = Math.max(8, Math.round(10 * scale));
          const padV = Math.max(5, Math.round(6 * scale));
          const boxW = Math.max(30, maxLineW + padH * 2);
          const lineH = Math.round(fontSize * 1.25);
          const boxH = Math.max(20, lines.length * lineH + padV * 2);

          const bx = Math.max(px, Math.min(tx, px + pw - boxW));
          const by = Math.max(py, Math.min(ty, py + ph - boxH));

          if (textShape !== 'plain') {
            ctx.fillStyle = (bgColor === 'transparent') ? 'transparent' : bgColor;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));

            if (textShape === 'caption') {
              ctx.fillRect(bx, by, boxW, boxH);
              ctx.strokeRect(bx, by, boxW, boxH);
            } else if (textShape === 'transparent_box') {
              drawRoundedRectPath(ctx, bx, by, boxW, boxH, Math.round(6 * scale));
              ctx.stroke();
            } else if (textShape === 'borderless_box') {
              if (bgColor !== 'transparent') {
                drawRoundedRectPath(ctx, bx, by, boxW, boxH, Math.round(4 * scale));
                ctx.fill();
              }
            } else if (textShape === 'banner') {
              const notch = Math.min(10 * scale, boxW * 0.12);
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.lineTo(bx + boxW, by);
              ctx.lineTo(bx + boxW - notch, by + boxH / 2);
              ctx.lineTo(bx + boxW, by + boxH);
              ctx.lineTo(bx, by + boxH);
              ctx.lineTo(bx + notch, by + boxH / 2);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            } else if (textShape === 'oval') {
              drawRoundedRectPath(ctx, bx, by, boxW, boxH, boxH / 2);
              ctx.fill();
              ctx.stroke();
            } else {
              if (textShape === 'whisper') {
                ctx.setLineDash([4 * scale, 3 * scale]);
              }
              const r = (textShape === 'cloud' || textShape === 'thought')
                ? Math.min(Math.round(20 * scale), boxH / 2)
                : Math.min(Math.round(14 * scale), boxH / 2);
              drawRoundedRectPath(ctx, bx, by, boxW, boxH, r);
              ctx.fill();
              ctx.stroke();
              ctx.setLineDash([]);
            }
          }

          ctx.fillStyle = fontColor;
          const startTextY = by + padV + lineH / 2;
          lines.forEach((line, lineIdx) => {
            ctx.fillText(line, bx + boxW / 2, startTextY + lineIdx * lineH);
          });

          ctx.restore();
        });
      } else {
        const fontSize = Math.max(8, Math.min(14, Math.round(11 * scale)));
        ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = textFill;
        const labelText = p.label || `Panel ${idx + 1}`;
        const hasRole = Boolean(p.role && ph > 40 * scale && pw > 60 * scale);
        ctx.fillText(labelText, px + pw / 2, py + ph / 2 - (hasRole ? 6 * scale : 0));

        if (hasRole) {
          ctx.font = `500 ${Math.max(7, Math.round(8.5 * scale))}px system-ui, -apple-system, sans-serif`;
          ctx.fillStyle = roleFill;
          ctx.fillText(p.role, px + pw / 2, py + ph / 2 + 8 * scale);
        }
      }
    });

    ctx.restore();
  }

  function renderPageToCanvas(page, project, options = {}) {
    const scale = options.scale || 1.0;
    const baseW = project.settings?.width || 800;
    const baseH = project.settings?.height || 1240;

    const canvasWidth = Math.round(baseW * scale);
    const canvasHeight = Math.round(baseH * scale);

    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');

    const border = getEffectivePageBorder(page, project);
    const bg = getEffectivePageBackground(page, project);
    const publication = project.publication || createDefaultPublication();

    const boundEdge = (publication.target === 'print' && options.includeGutter !== false) 
      ? getEffectiveBoundEdge(publication.binding, page.pageNumber) 
      : null;
    const gutter = boundEdge ? (publication.gutterSize || 20) : 0;

    let mTop = border.margin;
    let mRight = border.margin;
    let mBottom = border.margin;
    let mLeft = border.margin;

    if (boundEdge === 'left') mLeft += gutter;
    else if (boundEdge === 'right') mRight += gutter;
    else if (boundEdge === 'top') mTop += gutter;

    mTop = Math.round(mTop * scale);
    mRight = Math.round(mRight * scale);
    mBottom = Math.round(mBottom * scale);
    mLeft = Math.round(mLeft * scale);
    const scaledThickness = Math.round((border.thickness || 2) * scale);
    const scaledRadius = Math.round((border.radius || 0) * scale);

    // 1. Background Fill
    const bgColor = bg.color || '#ffffff';
    if (bg.target === 'full') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      const liveX = mLeft;
      const liveY = mTop;
      const liveW = canvasWidth - mLeft - mRight;
      const liveH = canvasHeight - mTop - mBottom;
      if (liveW > 0 && liveH > 0) {
        ctx.fillStyle = bgColor;
        if (scaledRadius > 0) {
          drawRoundedRectPath(ctx, liveX, liveY, liveW, liveH, scaledRadius);
          ctx.fill();
        } else {
          ctx.fillRect(liveX, liveY, liveW, liveH);
        }
      }
    }

    // 2. Live Art Area & Comic Panels Placeholder
    const liveX = mLeft;
    const liveY = mTop;
    const liveW = canvasWidth - mLeft - mRight;
    const liveH = canvasHeight - mTop - mBottom;

    if (liveW > 0 && liveH > 0) {
      const gutterSize = (page?.gutterSize !== undefined) ? page.gutterSize : 12;
      drawComicPanelsTemplate(ctx, liveX, liveY, liveW, liveH, scale, isColorDark(bgColor), page, gutterSize);

      // Border Frame
      if (border.style !== 'none' && scaledThickness > 0) {
        ctx.strokeStyle = border.color || '#111827';
        ctx.lineWidth = scaledThickness;
        if (border.style === 'dashed') {
          ctx.setLineDash([Math.round(8 * scale), Math.round(4 * scale)]);
        } else {
          ctx.setLineDash([]);
        }

        if (scaledRadius > 0) {
          drawRoundedRectPath(ctx, liveX, liveY, liveW, liveH, scaledRadius);
          ctx.stroke();
        } else {
          ctx.strokeRect(liveX, liveY, liveW, liveH);
        }

        if (border.style === 'double' && scaledThickness >= 2) {
          const doubleInset = Math.max(3, Math.round(4 * scale));
          ctx.strokeRect(liveX + doubleInset, liveY + doubleInset, liveW - 2 * doubleInset, liveH - 2 * doubleInset);
        }
        ctx.setLineDash([]);
      }
    }

    // 3. Page Number Footer
    if (options.includeNumbering !== false) {
      const isDark = (bg.target === 'full' && isColorDark(bgColor));
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.font = `600 ${Math.max(10, Math.round(12 * scale))}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const numY = canvasHeight - Math.max(Math.round(16 * scale), Math.round(mBottom / 2));
      ctx.fillText(`- ${page.pageNumber} -`, canvasWidth / 2, numY);
    }

    return canvas;
  }
  window.renderPageToCanvas = renderPageToCanvas;

  function renderSpreadToCanvas(leftPage, rightPage, project, options = {}) {
    const leftCanvas = leftPage ? renderPageToCanvas(leftPage, project, options) : null;
    const rightCanvas = rightPage ? renderPageToCanvas(rightPage, project, options) : null;

    const baseW = project.settings?.width || 800;
    const baseH = project.settings?.height || 1240;
    const scale = options.scale || 1.0;

    const pageW = leftCanvas ? leftCanvas.width : Math.round(baseW * scale);
    const pageH = leftCanvas ? leftCanvas.height : Math.round(baseH * scale);

    const spreadCanvas = document.createElement('canvas');
    spreadCanvas.width = pageW * 2;
    spreadCanvas.height = pageH;
    const sCtx = spreadCanvas.getContext('2d');

    if (leftCanvas) {
      sCtx.drawImage(leftCanvas, 0, 0);
    } else {
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(0, 0, pageW, pageH);
    }

    if (rightCanvas) {
      sCtx.drawImage(rightCanvas, pageW, 0);
    } else {
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(pageW, 0, pageW, pageH);
    }

    // Subtle spine crease line
    sCtx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    sCtx.lineWidth = Math.max(1, Math.round(1 * scale));
    sCtx.beginPath();
    sCtx.moveTo(pageW, 0);
    sCtx.lineTo(pageW, pageH);
    sCtx.stroke();

    return spreadCanvas;
  }

  function canvasToJpegBytes(canvas, quality = 0.88) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  function buildPdfDocument(pagesCanvasList, options = {}) {
    const totalPages = pagesCanvasList.length;
    const totalObjects = 2 + totalPages * 3;
    const offsets = new Array(totalObjects + 1);

    const chunks = [];
    let currentOffset = 0;
    const encoder = new TextEncoder();

    function appendText(str) {
      const bytes = encoder.encode(str);
      chunks.push(bytes);
      currentOffset += bytes.length;
    }

    function appendBytes(bytes) {
      chunks.push(bytes);
      currentOffset += bytes.length;
    }

    // PDF Header
    appendText('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    // Object 1: Catalog
    offsets[1] = currentOffset;
    appendText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Object 2: Pages root
    offsets[2] = currentOffset;
    const kids = [];
    for (let i = 0; i < totalPages; i++) {
      kids.push(`${3 + i * 3} 0 R`);
    }
    appendText(`2 0 obj\n<< /Type /Pages /Kids [ ${kids.join(' ')} ] /Count ${totalPages} >>\nendobj\n`);

    // For each page
    for (let i = 0; i < totalPages; i++) {
      const canvas = pagesCanvasList[i];
      const pageObjId = 3 + i * 3;
      const contentObjId = 3 + i * 3 + 1;
      const imgObjId = 3 + i * 3 + 2;

      const ptW = (canvas.width * 72 / 96).toFixed(2);
      const ptH = (canvas.height * 72 / 96).toFixed(2);

      const jpegQuality = options.jpegQuality || 0.88;
      const jpegBytes = canvasToJpegBytes(canvas, jpegQuality);

      // Page Object
      offsets[pageObjId] = currentOffset;
      appendText(`${pageObjId} 0 obj\n<<\n  /Type /Page\n  /Parent 2 0 R\n  /MediaBox [0 0 ${ptW} ${ptH}]\n  /Resources <<\n    /XObject << /Im1 ${imgObjId} 0 R >>\n    /ProcSet [/PDF /ImageC]\n  >>\n  /Contents ${contentObjId} 0 R\n>>\nendobj\n`);

      // Content Stream Object
      const streamText = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im1 Do\nQ\n`;
      offsets[contentObjId] = currentOffset;
      appendText(`${contentObjId} 0 obj\n<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream\nendobj\n`);

      // Image XObject
      offsets[imgObjId] = currentOffset;
      appendText(`${imgObjId} 0 obj\n<<\n  /Type /XObject\n  /Subtype /Image\n  /Width ${canvas.width}\n  /Height ${canvas.height}\n  /ColorSpace /DeviceRGB\n  /BitsPerComponent 8\n  /Filter /DCTDecode\n  /Length ${jpegBytes.length}\n>>\nstream\n`);
      appendBytes(jpegBytes);
      appendText('\nendstream\nendobj\n');
    }

    // Cross-Reference Table
    const xrefOffset = currentOffset;
    appendText(`xref\n0 ${totalObjects + 1}\n0000000000 65535 f \r\n`);
    for (let i = 1; i <= totalObjects; i++) {
      const off = offsets[i] || 0;
      const offStr = off.toString().padStart(10, '0');
      appendText(`${offStr} 00000 n \r\n`);
    }

    // Trailer
    appendText(`trailer\n<<\n  /Size ${totalObjects + 1}\n  /Root 1 0 R\n>>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    return new Blob(chunks, { type: 'application/pdf' });
  }

  // Standard CRC-32 Table for ZIP / CBZ Archiving
  const crc32Table = (function () {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c;
    }
    return table;
  })();

  function calculateCrc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = (crc >>> 8) ^ crc32Table[(crc ^ bytes[i]) & 0xff];
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function createZipArchive(files, mimeType = 'application/zip') {
    const encoder = new TextEncoder();
    const localHeaders = [];
    const centralEntries = [];
    let currentOffset = 0;

    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (Math.floor(now.getSeconds() / 2));
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    files.forEach(file => {
      const nameBytes = encoder.encode(file.name);
      const dataBytes = file.data instanceof Uint8Array ? file.data : encoder.encode(file.data || '');
      const crc = calculateCrc32(dataBytes);
      const size = dataBytes.length;

      // Local Header (30 bytes + name)
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      const localOffset = currentOffset;
      localHeaders.push(localHeader, dataBytes);
      currentOffset += localHeader.length + dataBytes.length;

      // Central Directory Header (46 bytes + name)
      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, localOffset, true);
      centralHeader.set(nameBytes, 46);

      centralEntries.push(centralHeader);
    });

    const centralDirOffset = currentOffset;
    let centralDirSize = 0;
    centralEntries.forEach(entry => { centralDirSize += entry.length; });

    // End of Central Directory Record (22 bytes)
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralDirSize, true);
    ev.setUint32(16, centralDirOffset, true);
    ev.setUint16(20, 0, true);

    const allParts = [...localHeaders, ...centralEntries, eocd];
    return new Blob(allParts, { type: mimeType });
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function createCbzArchive(pageCanvases, project, options = {}) {
    const files = [];
    const jpegQuality = options.jpegQuality || 0.88;

    pageCanvases.forEach((canvas, idx) => {
      const pageNumStr = String(idx + 1).padStart(3, '0');
      const jpegData = canvasToJpegBytes(canvas, jpegQuality);
      files.push({
        name: `page_${pageNumStr}.jpg`,
        data: jpegData
      });
    });

    const comicInfoXml = `<?xml version="1.0" encoding="utf-8"?>
<ComicInfo xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <Title>${escapeXml(project.title || 'Untitled Graphic Novel')}</Title>
  <Series>${escapeXml(project.title || 'Graphic Novel Series')}</Series>
  <PageCount>${pageCanvases.length}</PageCount>
  <Format>Digital Comic</Format>
  <Genre>Graphic Novel</Genre>
  <LanguageISO>en</LanguageISO>
  <Writer>Graphic Novel Studio</Writer>
  <Manga>No</Manga>
</ComicInfo>`;

    files.push({
      name: 'ComicInfo.xml',
      data: new TextEncoder().encode(comicInfoXml)
    });

    return createZipArchive(files, 'application/vnd.comicbook+zip');
  }

  async function createZipImageArchive(pageCanvases, project, options = {}) {
    const imgFormat = options.imgFormat || 'png';
    const ext = imgFormat === 'jpeg' ? 'jpg' : imgFormat;
    const mime = imgFormat === 'jpeg' ? 'image/jpeg' : (imgFormat === 'webp' ? 'image/webp' : 'image/png');
    const quality = options.jpegQuality || 0.90;

    const files = [];
    for (let idx = 0; idx < pageCanvases.length; idx++) {
      const canvas = pageCanvases[idx];
      const pageNumStr = String(idx + 1).padStart(3, '0');
      const dataUrl = canvas.toDataURL(mime, quality);
      const base64 = dataUrl.split(',')[1];
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      files.push({
        name: `page_${pageNumStr}.${ext}`,
        data: bytes
      });
    }

    return createZipArchive(files, 'application/zip');
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('appToastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `app-toast toast-${type}`;

    let icon = `
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="16" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12.01" y2="8"/>
      </svg>
    `;
    if (type === 'success') {
      icon = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#10b981" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      `;
    } else if (type === 'warn') {
      icon = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#f59e0b" stroke-width="2">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      `;
    }

    toast.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastFadeOut 0.25s forwards';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  async function triggerBlobDownload(blob, filename, mimeTypeHint = '') {
    // Chrome Native File System Access API: direct save to chosen folder!
    if (window.showSaveFilePicker) {
      try {
        const ext = '.' + filename.split('.').pop().toLowerCase();
        let mime = mimeTypeHint || blob.type || 'application/octet-stream';
        if (ext === '.pdf') mime = 'application/pdf';
        else if (ext === '.cbz' || ext === '.zip') mime = 'application/zip';
        else if (ext === '.json' || ext === '.gnstudio') mime = 'application/json';
        else if (ext === '.png') mime = 'image/png';
        else if (ext === '.jpg' || ext === '.jpeg') mime = 'image/jpeg';
        else if (ext === '.webp') mime = 'image/webp';

        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: `${ext.toUpperCase().replace('.', '')} Document / File`,
            accept: { [mime]: [ext] }
          }]
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        showToast(`Saved ${filename} directly to local disk ✓`, 'success');
        return;
      } catch (err) {
        if (err.name === 'AbortError') return; // User cancelled the picker
        console.warn('Chrome showSaveFilePicker fallback:', err);
      }
    }

    // Standard fallback via anchor download
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(`Downloaded ${filename} ✓`, 'success');
  }

  window.showToast = showToast;
  window.triggerBlobDownload = triggerBlobDownload;

  function parseCustomPageRange(rangeStr, totalPages) {
    if (!rangeStr || !rangeStr.trim()) return [];
    const parts = rangeStr.split(',');
    const selected = new Set();

    parts.forEach(part => {
      const trimmed = part.trim();
      if (!trimmed) return;
      if (trimmed.includes('-')) {
        const [startStr, endStr] = trimmed.split('-');
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (!isNaN(start) && !isNaN(end)) {
          const min = Math.max(1, Math.min(start, end));
          const max = Math.min(totalPages, Math.max(start, end));
          for (let p = min; p <= max; p++) {
            selected.add(p);
          }
        }
      } else {
        const num = parseInt(trimmed, 10);
        if (!isNaN(num) && num >= 1 && num <= totalPages) {
          selected.add(num);
        }
      }
    });

    return Array.from(selected).sort((a, b) => a - b);
  }

  function getTargetPagesForExport(project) {
    if (!project || !project.pages) return [];
    const range = exportPageRangeSelect.value;
    const activePage = store.getActivePage();

    if (workingExportFormat === 'single') {
      return activePage ? [activePage] : [project.pages[0]];
    }

    if (range === 'all') {
      return [...project.pages];
    } else if (range === 'current') {
      return activePage ? [activePage] : [project.pages[0]];
    } else if (range === 'spread') {
      if (!activePage || activePage.pageNumber <= 1) {
        const p1 = project.pages.find(p => p.pageNumber === 1);
        return p1 ? [p1] : [project.pages[0]];
      }
      const leftNum = (activePage.pageNumber % 2 === 0) ? activePage.pageNumber : activePage.pageNumber - 1;
      const rightNum = leftNum + 1;
      const leftP = project.pages.find(p => p.pageNumber === leftNum);
      const rightP = project.pages.find(p => p.pageNumber === rightNum);
      const pages = [];
      if (leftP) pages.push(leftP);
      if (rightP) pages.push(rightP);
      return pages.length > 0 ? pages : [activePage];
    } else if (range === 'custom') {
      const pageNums = parseCustomPageRange(exportCustomRangeInput.value, project.pages.length);
      const pages = project.pages.filter(p => pageNums.includes(p.pageNumber));
      return pages.length > 0 ? pages : [...project.pages];
    }
    return [...project.pages];
  }

  function updateExportSummary() {
    const project = store.getActiveProject();
    if (!project) return;

    const targetPages = getTargetPagesForExport(project);
    const layout = exportLayoutSelect.value;
    const isSpreadLayout = (layout === 'spreads' && workingExportFormat !== 'single');
    const baseW = project.settings?.width || 800;
    const baseH = project.settings?.height || 1240;

    const qualityMode = exportQualitySelect.value;
    let scale = 1.0;
    let dpi = 150;
    let estBytesPerPage = 220000;

    if (qualityMode === 'project') {
      const pq = project.imageQuality || { preset: 'high' };
      if (pq.preset === 'draft') { scale = 0.75; dpi = 72; estBytesPerPage = 120000; }
      else if (pq.preset === 'standard') { scale = 1.0; dpi = 150; estBytesPerPage = 220000; }
      else if (pq.preset === 'high') { scale = 1.25; dpi = 300; estBytesPerPage = 380000; }
      else if (pq.preset === 'ultra') { scale = 1.5; dpi = 600; estBytesPerPage = 650000; }
    } else if (qualityMode === 'draft') {
      scale = 0.75; dpi = 72; estBytesPerPage = 120000;
    } else if (qualityMode === 'standard') {
      scale = 1.0; dpi = 150; estBytesPerPage = 220000;
    } else if (qualityMode === 'print') {
      scale = 1.25; dpi = 300; estBytesPerPage = 380000;
    } else if (qualityMode === 'lossless') {
      scale = 1.5; dpi = 600; estBytesPerPage = 750000;
    }

    const renderW = isSpreadLayout ? Math.round(baseW * scale * 2) : Math.round(baseW * scale);
    const renderH = Math.round(baseH * scale);

    const formatNames = {
      pdf: 'PDF Document (.pdf)',
      cbz: 'CBZ Comic Archive (.cbz)',
      zip: 'ZIP Image Archive (.zip)',
      single: 'Active Page Image (' + (exportImgFormatSelect.value.toUpperCase()) + ')',
      backup: 'Project Data Backup (.gnstudio)'
    };

    exportTargetFormatVal.textContent = formatNames[workingExportFormat] || 'PDF Document (.pdf)';
    exportPageCountVal.textContent = `${targetPages.length} ${targetPages.length === 1 ? 'page' : 'pages'}${isSpreadLayout ? ' (Facing Spreads)' : ''}`;
    exportDimensionsVal.textContent = `${renderW} × ${renderH} px (${dpi} DPI)`;

    if (workingExportFormat === 'backup') {
      const jsonLen = JSON.stringify(project).length;
      exportEstimatedSizeVal.textContent = `~${(jsonLen / 1024).toFixed(1)} KB`;
    } else {
      const pageFactor = isSpreadLayout ? Math.ceil(targetPages.length / 2) * 1.8 : targetPages.length;
      const totalEst = pageFactor * estBytesPerPage;
      if (totalEst < 1024 * 1024) {
        exportEstimatedSizeVal.textContent = `~${Math.round(totalEst / 1024)} KB`;
      } else {
        exportEstimatedSizeVal.textContent = `~${(totalEst / (1024 * 1024)).toFixed(1)} MB`;
      }
    }
  }

  function selectExportFormat(format) {
    workingExportFormat = format;

    exportFormatCards.querySelectorAll('.export-format-card').forEach(card => {
      card.classList.toggle('active', card.dataset.format === format);
    });

    const isBackup = (format === 'backup');
    const isSingle = (format === 'single');
    const isZipOrSingle = (format === 'zip' || format === 'single');

    exportPageRangeSelect.parentElement.hidden = isSingle || isBackup;
    exportCustomRangeRow.hidden = (isSingle || isBackup || exportPageRangeSelect.value !== 'custom');
    exportLayoutRow.hidden = (isSingle || isBackup);
    exportQualityRow.hidden = isBackup;
    exportImgFormatRow.hidden = !isZipOrSingle;
    exportIncludeGutterCheckbox.parentElement.hidden = isBackup;
    exportIncludeNumberingCheckbox.parentElement.hidden = isBackup;

    const labels = {
      pdf: 'Export PDF Document',
      cbz: 'Export CBZ Comic Archive',
      zip: 'Export Image ZIP Archive',
      single: 'Export Active Page Image',
      backup: 'Download Project Backup'
    };
    startExportBtnLabel.textContent = labels[format] || 'Export';

    updateExportSummary();
  }

  function openExportModal() {
    const project = store.getActiveProject();
    if (!project) return;

    isExporting = false;
    startExportBtn.disabled = false;
    exportProgressContainer.hidden = true;

    exportQualitySelect.value = 'project';
    exportPageRangeSelect.value = 'all';
    exportLayoutSelect.value = 'single';
    exportCustomRangeRow.hidden = true;

    selectExportFormat(workingExportFormat || 'pdf');
    updateExportSummary();
    exportModal.showModal();
  }

  async function executeExport() {
    if (isExporting) return;
    const project = store.getActiveProject();
    if (!project) return;

    isExporting = true;
    startExportBtn.disabled = true;
    startExportBtnLabel.textContent = 'Preparing export...';
    exportProgressContainer.hidden = false;
    exportProgressBarFill.style.width = '0%';
    exportProgressPercentText.textContent = '0%';
    exportProgressStatusText.textContent = 'Initializing pages...';

    const cleanTitle = (project.title || 'GraphicNovel').replace(/[/\\?%*:|"<>]/g, '_').trim() || 'GraphicNovel';

    const qualityMode = exportQualitySelect.value;
    let scale = 1.0;
    let jpegQuality = 0.88;
    if (qualityMode === 'project') {
      const pq = project.imageQuality || { preset: 'high' };
      if (pq.preset === 'draft') { scale = 0.75; jpegQuality = 0.65; }
      else if (pq.preset === 'standard') { scale = 1.0; jpegQuality = 0.80; }
      else if (pq.preset === 'high') { scale = 1.25; jpegQuality = 0.90; }
      else if (pq.preset === 'ultra') { scale = 1.5; jpegQuality = 0.98; }
    } else if (qualityMode === 'draft') {
      scale = 0.75; jpegQuality = 0.65;
    } else if (qualityMode === 'standard') {
      scale = 1.0; jpegQuality = 0.80;
    } else if (qualityMode === 'print') {
      scale = 1.25; jpegQuality = 0.92;
    } else if (qualityMode === 'lossless') {
      scale = 1.5; jpegQuality = 1.0;
    }

    const renderOpts = {
      scale,
      quality: qualityMode,
      jpegQuality,
      includeGutter: exportIncludeGutterCheckbox.checked,
      includeNumbering: exportIncludeNumberingCheckbox.checked,
      imgFormat: exportImgFormatSelect.value
    };

    try {
      if (workingExportFormat === 'backup') {
        exportProgressBarFill.style.width = '50%';
        exportProgressPercentText.textContent = '50%';
        exportProgressStatusText.textContent = 'Packing project state...';
        await new Promise(r => setTimeout(r, 60));

        const backupData = JSON.stringify(project, null, 2);
        const blob = new Blob([backupData], { type: 'application/json' });
        triggerBlobDownload(blob, `${cleanTitle}_backup.gnstudio`);

        exportProgressBarFill.style.width = '100%';
        exportProgressPercentText.textContent = '100%';
        exportProgressStatusText.textContent = 'Download started!';
      } else if (workingExportFormat === 'single') {
        const activePage = store.getActivePage();
        if (!activePage) throw new Error('No active page found');

        exportProgressBarFill.style.width = '40%';
        exportProgressPercentText.textContent = '40%';
        exportProgressStatusText.textContent = `Rendering Page ${activePage.pageNumber}...`;
        await new Promise(r => setTimeout(r, 40));

        const pageCanvas = renderPageToCanvas(activePage, project, renderOpts);
        exportProgressBarFill.style.width = '80%';
        exportProgressPercentText.textContent = '80%';
        exportProgressStatusText.textContent = 'Encoding image...';
        await new Promise(r => setTimeout(r, 40));

        const imgFmt = exportImgFormatSelect.value || 'png';
        const mime = imgFmt === 'jpeg' ? 'image/jpeg' : (imgFmt === 'webp' ? 'image/webp' : 'image/png');
        const ext = imgFmt === 'jpeg' ? 'jpg' : imgFmt;

        const dataUrl = pageCanvas.toDataURL(mime, jpegQuality);
        const blob = dataUrlToBlob(dataUrl);
        triggerBlobDownload(blob, `${cleanTitle}_page_${activePage.pageNumber}.${ext}`);
        exportProgressBarFill.style.width = '100%';
        exportProgressPercentText.textContent = '100%';
        exportProgressStatusText.textContent = 'Export complete!';
      } else {
        const targetPages = getTargetPagesForExport(project);
        if (targetPages.length === 0) throw new Error('No pages selected for export');

        const isSpreads = (exportLayoutSelect.value === 'spreads' && workingExportFormat === 'pdf');
        const renderedCanvases = [];

        if (isSpreads) {
          const p1 = targetPages.find(p => p.pageNumber === 1);
          if (p1) {
            exportProgressStatusText.textContent = 'Rendering Cover (Page 1)...';
            renderedCanvases.push(renderPageToCanvas(p1, project, renderOpts));
          }

          const otherPages = targetPages.filter(p => p.pageNumber > 1);
          for (let i = 0; i < otherPages.length; i += 2) {
            const leftP = otherPages[i];
            const rightP = otherPages[i + 1] || null;
            const progress = Math.round((i / otherPages.length) * 75);
            exportProgressBarFill.style.width = `${progress}%`;
            exportProgressPercentText.textContent = `${progress}%`;
            exportProgressStatusText.textContent = rightP 
              ? `Rendering Spread (Pages ${leftP.pageNumber} & ${rightP.pageNumber})...`
              : `Rendering Page ${leftP.pageNumber}...`;
            await new Promise(r => setTimeout(r, 20));

            renderedCanvases.push(renderSpreadToCanvas(leftP, rightP, project, renderOpts));
          }
        } else {
          for (let i = 0; i < targetPages.length; i++) {
            const page = targetPages[i];
            const progress = Math.round(((i + 1) / targetPages.length) * 75);
            exportProgressBarFill.style.width = `${progress}%`;
            exportProgressPercentText.textContent = `${progress}%`;
            exportProgressStatusText.textContent = `Rendering Page ${page.pageNumber} of ${targetPages.length}...`;
            await new Promise(r => setTimeout(r, 20));

            const canvas = renderPageToCanvas(page, project, renderOpts);
            renderedCanvases.push(canvas);
          }
        }

        exportProgressBarFill.style.width = '85%';
        exportProgressPercentText.textContent = '85%';

        if (workingExportFormat === 'pdf') {
          exportProgressStatusText.textContent = 'Assembling standard PDF document...';
          await new Promise(r => setTimeout(r, 40));

          const pdfBlob = buildPdfDocument(renderedCanvases, renderOpts);
          exportProgressBarFill.style.width = '100%';
          exportProgressPercentText.textContent = '100%';
          exportProgressStatusText.textContent = 'PDF generated! Downloading...';
          triggerBlobDownload(pdfBlob, `${cleanTitle}.pdf`);
        } else if (workingExportFormat === 'cbz') {
          exportProgressStatusText.textContent = 'Packaging comic archive (CBZ)...';
          await new Promise(r => setTimeout(r, 40));

          const cbzBlob = createCbzArchive(renderedCanvases, project, renderOpts);
          exportProgressBarFill.style.width = '100%';
          exportProgressPercentText.textContent = '100%';
          exportProgressStatusText.textContent = 'CBZ generated! Downloading...';
          triggerBlobDownload(cbzBlob, `${cleanTitle}.cbz`);
        } else if (workingExportFormat === 'zip') {
          exportProgressStatusText.textContent = 'Creating image ZIP archive...';
          await new Promise(r => setTimeout(r, 40));

          const zipBlob = await createZipImageArchive(renderedCanvases, project, renderOpts);
          exportProgressBarFill.style.width = '100%';
          exportProgressPercentText.textContent = '100%';
          exportProgressStatusText.textContent = 'ZIP generated! Downloading...';
          triggerBlobDownload(zipBlob, `${cleanTitle}_images.zip`);
        }
      }

      isExporting = false;
      startExportBtn.disabled = false;
      selectExportFormat(workingExportFormat);

      setTimeout(() => {
        exportModal.close();
        exportProgressContainer.hidden = true;
      }, 300);

    } catch (err) {
      console.error('Export failed:', err);
      alert(`Export failed: ${err.message || 'Unknown error'}`);
      isExporting = false;
      startExportBtn.disabled = false;
      exportProgressContainer.hidden = true;
    }
  }

  function setupExportHandlers() {
    exportProjectBtn.addEventListener('click', openExportModal);
    closeExportModalBtn.addEventListener('click', () => {
      if (!isExporting) exportModal.close();
    });
    cancelExportBtn.addEventListener('click', () => {
      if (!isExporting) exportModal.close();
    });

    exportFormatCards.querySelectorAll('.export-format-card').forEach(card => {
      card.addEventListener('click', () => {
        if (!isExporting) {
          selectExportFormat(card.dataset.format);
        }
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!isExporting) selectExportFormat(card.dataset.format);
        }
      });
    });

    exportPageRangeSelect.addEventListener('change', () => {
      exportCustomRangeRow.hidden = (exportPageRangeSelect.value !== 'custom');
      updateExportSummary();
    });
    exportCustomRangeInput.addEventListener('input', updateExportSummary);
    exportLayoutSelect.addEventListener('change', updateExportSummary);
    exportQualitySelect.addEventListener('change', updateExportSummary);
    exportImgFormatSelect.addEventListener('change', updateExportSummary);
    exportIncludeGutterCheckbox.addEventListener('change', updateExportSummary);
    exportIncludeNumberingCheckbox.addEventListener('change', updateExportSummary);

    exportBrowserPrintBtn.addEventListener('click', () => {
      exportModal.close();
      setTimeout(() => window.print(), 250);
    });

    startExportBtn.addEventListener('click', executeExport);
  }

  /* ==========================================================================
     Character Creator Studio Controller & State
     ========================================================================== */
  function createDefaultCharacter(gender = 'male') {
    const isFemale = String(gender).toLowerCase() === 'female';
    return {
      id: null,
      name: 'New Character',
      gender: isFemale ? 'female' : 'male',
      viewAngle: 0,
      heightCm: isFemale ? 168 : 180,
      legLength: 100,
      armLength: 100,
      headLength: 100,
      headWidth: 100,
      neckLength: 100,
      neckWidth: 100,
      earLength: 100,
      earWidth: 100,
      upperArmLength: 100,
      upperArmWidth: 100,
      forearmLength: 100,
      forearmWidth: 100,
      handLength: 100,
      handWidth: 100,
      chestSize: 100,
      breastSize: 100,
      waistSize: 100,
      lowerAbdomenSize: 100,
      hipSize: 100,
      thighSize: 100,
      calfSize: 100,
      footSize: 100,
      skinColor: isFemale ? '#f3cfb6' : '#e5b899',
      eyeColor: isFemale ? '#3b82f6' : '#5c4033',
      hairStyle: isFemale ? 'guinevere_braids' : 'knightly_waves',
      hairColor: isFemale ? '#9c431b' : '#3a261a',
      clothingStyle: isFemale ? 'bliaut_and_surcoat' : 'cotte_surcoat_nobleman',
      clothingColor: isFemale ? '#1e3a8a' : '#831843',
      clothingSecondaryColor: isFemale ? '#f59e0b' : '#eab308',
      pose: 'frontal_neutral',
      archetype: isFemale ? 'slender' : 'athletic',
      artStyle: 'european_bd',
      distinctiveFeatures: [],
      characterGroup: '',
      versionLabel: 'Default',
      folder: 'Main Cast',
      tags: '',
      faceShape: 'oval',
      eyeHeight: 100,
      eyeWidth: 100,
      eyeShape: 'almond',
      eyeAngle: 0,
      browHeight: 100,
      browWidth: 100,
      browShape: 'arched',
      browAngle: 0,
      noseHeight: 100,
      noseWidth: 100,
      noseShape: 'classic',
      noseAngle: 0,
      mouthHeight: 100,
      mouthWidth: 100,
      mouthShape: 'neutral',
      mouthAngle: 0,
      themeColor: isFemale ? '#ec4899' : '#6366f1',
      assetId: null
    };
  }

  let workingChar = createDefaultCharacter('male');
  let charStudioStageMode = 'single'; // 'single' | 'lineup' | 'sheet'
  let charStageZoom = 100; // 75% to 300%
  let charSheetFilter = 'all'; // 'all' | 'front' | 'side' | 'back'
  let charHairFilter = 'all'; // 'all' | '12th_c' | '13th_c' | 'arthurian' | 'short' | 'long'
  let charClothingFilter = 'all'; // 'all' | '12th_c' | '13th_c' | 'arthurian' | 'peasant' | 'noble' | 'martial' | 'winter'

  const CHARACTER_SHEET_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

  function normalizeAngle15(deg) {
    const raw = parseInt(deg, 10) || 0;
    const snapped = Math.round(raw / 15) * 15;
    return ((snapped % 360) + 360) % 360;
  }

  function getAngleLabel(deg) {
    const a = normalizeAngle15(deg);
    const labels = {
      0: 'Front View',
      15: 'Front-Right (15°)',
      30: '3/4 Front-Right',
      45: '3/4 Right',
      60: '3/4 Profile Right',
      75: 'Near Profile Right',
      90: 'Right Profile',
      105: 'Rear Profile Right',
      120: '3/4 Back-Right',
      135: '3/4 Back-Right',
      150: 'Rear 3/4 Right',
      165: 'Near Back-Right',
      180: 'Back View',
      195: 'Near Back-Left',
      210: 'Rear 3/4 Left',
      225: '3/4 Back-Left',
      240: '3/4 Back-Left',
      255: 'Rear Profile Left',
      270: 'Left Profile',
      285: 'Near Profile Left',
      300: '3/4 Profile Left',
      315: '3/4 Left',
      330: '3/4 Front-Left',
      345: 'Front-Left (345°)'
    };
    return labels[a] || `${a}° View`;
  }

  function getAngleCategory(deg) {
    const a = normalizeAngle15(deg);
    if (a <= 60 || a >= 300) return 'front';
    if ((a >= 75 && a <= 105) || (a >= 255 && a <= 285)) return 'side';
    return 'back';
  }

  function setCharStageZoom(newZoom) {
    const clamped = Math.max(75, Math.min(300, Math.round(newZoom / 25) * 25));
    const prevZoom = charStageZoom;
    charStageZoom = clamped;

    if (charStageZoomReadout) {
      charStageZoomReadout.textContent = `${charStageZoom}%`;
    }

    if (charStageViewport) {
      charStageViewport.classList.toggle('is-zoomed', charStageZoom > 100);
    }

    if (charStudioStageMode === 'single') {
      updateCharacterStageUI();
    } else if (charStudioStageMode === 'lineup') {
      renderCharacterLineup();
    }

    // Center viewport scroll when zooming in from 100%
    if (charStageViewport && charStageZoom > 100 && prevZoom <= 100) {
      requestAnimationFrame(() => {
        const scrollMaxY = charStageViewport.scrollHeight - charStageViewport.clientHeight;
        const scrollMaxX = charStageViewport.scrollWidth - charStageViewport.clientWidth;
        if (scrollMaxY > 0) charStageViewport.scrollTop = Math.round(scrollMaxY * 0.42);
        if (scrollMaxX > 0) charStageViewport.scrollLeft = Math.round(scrollMaxX * 0.5);
      });
    } else if (charStageViewport && charStageZoom <= 100) {
      charStageViewport.scrollTop = 0;
      charStageViewport.scrollLeft = 0;
    }
  }

  function cmToFtIn(cm) {
    const val = Math.max(90, Math.min(250, parseInt(cm, 10) || 178));
    const totalInches = Math.round(val / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return { feet, inches, text: `${feet}' ${inches}"` };
  }

  function ftInToCm(feet, inches) {
    const ft = Math.max(3, Math.min(8, parseInt(feet, 10) || 0));
    const inc = Math.max(0, Math.min(11, parseInt(inches, 10) || 0));
    const totalInches = (ft * 12) + inc;
    return Math.max(90, Math.min(250, Math.round(totalInches * 2.54)));
  }

  function getHeightCategory(cm) {
    const val = parseInt(cm, 10) || 178;
    if (val < 140) return "Child / Petite";
    if (val < 160) return "Short Stature";
    if (val < 172) return "Average (Female)";
    if (val < 182) return "Average (Male)";
    if (val < 195) return "Tall";
    if (val < 212) return "Heroic / Very Tall";
    return "Giant / Towering";
  }

  function getLimbProportionLabel(pct) {
    const val = parseInt(pct, 10) || 100;
    if (val <= 80) return `${val}% (Short)`;
    if (val <= 94) return `${val}% (Compact)`;
    if (val <= 106) return `${val}% (Standard)`;
    if (val <= 118) return `${val}% (Long)`;
    return `${val}% (Elongated)`;
  }

  function deriveSkinPalette(hex) {
    let clean = String(hex || '#e5b899').replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const num = parseInt(clean, 16);
    const r = Number.isNaN(num) ? 229 : (num >> 16) & 255;
    const g = Number.isNaN(num) ? 184 : (num >> 8) & 255;
    const b = Number.isNaN(num) ? 153 : num & 255;

    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const toHex = (rv, gv, bv) => '#' + [clamp(rv), clamp(gv), clamp(bv)].map(x => x.toString(16).padStart(2, '0')).join('');

    return {
      base: toHex(r, g, b),
      highlight: toHex(r + 18, g + 15, b + 12),
      shadow: toHex(r * 0.86, g * 0.79, b * 0.74),
      deepShadow: toHex(r * 0.70, g * 0.61, b * 0.56),
      lip: toHex(r * 0.80 + 36, g * 0.58 + 12, b * 0.58 + 14)
    };
  }

  function deriveHairPalette(hex) {
    let clean = String(hex || '#3a261a').replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const num = parseInt(clean, 16);
    const r = Number.isNaN(num) ? 58 : (num >> 16) & 255;
    const g = Number.isNaN(num) ? 38 : (num >> 8) & 255;
    const b = Number.isNaN(num) ? 26 : num & 255;

    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const toHex = (rv, gv, bv) => '#' + [clamp(rv), clamp(gv), clamp(bv)].map(x => x.toString(16).padStart(2, '0')).join('');

    return {
      base: toHex(r, g, b),
      highlight: toHex(r + 34, g + 28, b + 24),
      shadow: toHex(r * 0.70, g * 0.65, b * 0.60),
      deepShadow: toHex(r * 0.48, g * 0.42, b * 0.38)
    };
  }

  const HISTORICAL_HAIR_COLORS = [
    { hex: '#1a1614', name: 'Raven Black', note: 'Natural Medieval' },
    { hex: '#352317', name: 'Dark Chestnut', note: 'Natural Medieval' },
    { hex: '#4d3319', name: 'Walnut Brown', note: 'Natural Medieval' },
    { hex: '#6b2c14', name: 'Russet Auburn', note: 'Natural Medieval' },
    { hex: '#9c431b', name: 'Highland Copper', note: 'Celtic / Briton Red' },
    { hex: '#b8692c', name: 'Sunset Amber', note: 'Natural Medieval' },
    { hex: '#c89445', name: 'Golden Honey', note: 'Courtly Blonde' },
    { hex: '#dfbe7a', name: 'Pale Flaxen', note: 'High Medieval Wheat' },
    { hex: '#52483d', name: 'Ash Brown', note: 'Natural Medieval' },
    { hex: '#686b73', name: 'Slate Grey', note: 'Veteran Knight' },
    { hex: '#dce1eb', name: 'Merlin Silver', note: 'Mythical Moonlit' },
    { hex: '#161b2e', name: 'Morgan Midnight', note: 'Mythical Blue-Black' },
    { hex: '#f4f2ea', name: 'Avalon Pearl', note: 'Fae Starlight' },
    { hex: '#2f3c2e', name: 'Forest Moss', note: 'Green Knight Tint' }
  ];

  function deriveClothingPalette(hex) {
    let clean = String(hex || '#831843').replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const num = parseInt(clean, 16);
    const r = Number.isNaN(num) ? 131 : (num >> 16) & 255;
    const g = Number.isNaN(num) ? 24 : (num >> 8) & 255;
    const b = Number.isNaN(num) ? 67 : num & 255;

    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const toHex = (rv, gv, bv) => '#' + [clamp(rv), clamp(gv), clamp(bv)].map(x => x.toString(16).padStart(2, '0')).join('');

    return {
      base: toHex(r, g, b),
      highlight: toHex(r + 35, g + 35, b + 35),
      shadow: toHex(r * 0.72, g * 0.70, b * 0.68),
      deepShadow: toHex(r * 0.46, g * 0.44, b * 0.42)
    };
  }

  const HISTORICAL_CLOTHING_COLORS = [
    { hex: '#831843', name: 'Kermes Crimson', note: 'Aristocratic Court Dye' },
    { hex: '#991b1b', name: 'Madder Red', note: 'Common & Knightly Red' },
    { hex: '#1e3a8a', name: 'Woad Blue', note: 'High Medieval Indigo' },
    { hex: '#1d4ed8', name: 'Royal Lapis', note: 'Ultramarine Velvet' },
    { hex: '#166534', name: 'Lincoln Green', note: 'Foresters & Yeomen' },
    { hex: '#064e3b', name: 'Ancient Forest', note: 'Green Knight Emerald' },
    { hex: '#d97706', name: 'Saffron Gold', note: 'Weld & Saffron Cloth' },
    { hex: '#eab308', name: 'Camelot Ochre', note: 'Pendragon Gold Accent' },
    { hex: '#581c87', name: 'Tyrian Murrey', note: 'Imperial Royalty & Bishop' },
    { hex: '#0f172a', name: 'Avalon Midnight', note: 'Merlin & Morgan le Fay' },
    { hex: '#475569', name: 'Monastic Slate', note: 'Habit Wool & Common Cotte' },
    { hex: '#e2e8f0', name: 'Undyed Linen', note: 'Ecru Flaxen Smock' },
    { hex: '#78350f', name: 'Tanned Leather', note: 'Sturdy Buff & Turnshoes' },
    { hex: '#0e7490', name: 'Lake Cerulean', note: 'Lady of the Lake Silk' }
  ];

  const HISTORICAL_SECONDARY_COLORS = [
    { hex: '#eab308', name: 'Gilded Gold', note: 'Filigree & Buckles' },
    { hex: '#f59e0b', name: 'Weld Amber', note: 'Noble Girdle & Border' },
    { hex: '#e2e8f0', name: 'Flaxen Linen', note: 'Undertunic & Apron' },
    { hex: '#94a3b8', name: 'Burnished Steel', note: 'Maille Rings & Studs' },
    { hex: '#991b1b', name: 'Madder Crimson', note: 'Contrasting Facing' },
    { hex: '#1e3a8a', name: 'Woad Blue', note: 'Border Piping' },
    { hex: '#065f46', name: 'Briar Green', note: 'Oak Vine Embroidery' },
    { hex: '#9333ea', name: 'Avalon Violet', note: 'Enchantress Sheer Trim' },
    { hex: '#38bdf8', name: 'Aether Blue', note: 'Merlin Runic Starlight' },
    { hex: '#a5f3fc', name: 'Pearl Froth', note: 'Water Veil Ribbon' },
    { hex: '#78350f', name: 'Leather Cord', note: 'Cingulum & Lacing' },
    { hex: '#18181b', name: 'Raven Obsidian', note: 'Shadow Velvet Trim' }
  ];

  const CLOTHING_STYLE_CATALOG = [
    {
      id: 'cotte_surcoat_nobleman',
      name: 'Noble Cotte & Mantle',
      category: '12th_c',
      subCategory: 'Noble / Courtier',
      gender: 'Male / Unisex',
      season: 'Spring / Autumn',
      badge: '12th C. Noble',
      desc: '12th-century fine wool cotte undertunic, noble traveling mantle with shoulder morse brooch, leather sword cingulum, and fitted wool chausses.',
      defaultPrimary: '#831843',
      defaultSecondary: '#eab308'
    },
    {
      id: 'bliaut_and_surcoat',
      name: 'Court Bliaut Gironé',
      category: '12th_c',
      subCategory: 'Noble / Courtier',
      gender: 'Female',
      season: 'Spring / Summer',
      badge: '12th C. Lady',
      desc: 'Authentic 12th-century bliaut gironé with fitted rib-pleated bodice, flowing floor-length trumpet sleeves, low double-wrapped braided girdle, and gold embroidered neckline.',
      defaultPrimary: '#1e3a8a',
      defaultSecondary: '#f59e0b'
    },
    {
      id: 'peasant_tunic_braies',
      name: 'Peasant Cotte & Braies',
      category: '12th_c',
      subCategory: 'Peasant / Commoner',
      gender: 'Male / Unisex',
      season: 'Spring / Summer',
      badge: '12th C. Commoner',
      desc: '12th-century rough-spun homespun cotte, hemp cord belt, loose linen braies, and cross-gartered chausses with leather turnshoes.',
      defaultPrimary: '#a16207',
      defaultSecondary: '#e2e8f0'
    },
    {
      id: 'cottar_kirtle',
      name: 'Cottar Kirtle & Apron',
      category: '12th_c',
      subCategory: 'Peasant / Commoner',
      gender: 'Female',
      season: 'All Seasons',
      badge: '12th C. Working',
      desc: 'Sturdy 12th-century woolen work kirtle with front eyelet cord lacing, contrasting linen working apron, and pinned-up skirt.',
      defaultPrimary: '#166534',
      defaultSecondary: '#f1f5f9'
    },
    {
      id: 'monastic_habit_cowl',
      name: 'Cistercian Monastic Habit',
      category: '12th_c',
      subCategory: 'Clergy / Scholar',
      gender: 'Unisex',
      season: 'All Seasons',
      badge: '12th C. Monastic',
      desc: '12th-century Romanesque monastic habit with draped cowl and scapular, knotted rope cincture, and draped sleeves.',
      defaultPrimary: '#475569',
      defaultSecondary: '#e2e8f0'
    },
    {
      id: 'medieval_nun_habit',
      name: "12th C. Nun's Habit & Wimple",
      category: '12th_c',
      subCategory: 'Clergy / Religious',
      gender: 'Female / Unisex',
      season: 'All Seasons',
      badge: '12th C. Nun',
      desc: '12th-century Benedictine/Cistercian nun\'s habit with hanging front scapular, knotted prayer cord cincture, stark white linen wimple framing jaw and throat, draped veil, and leather convent slippers.',
      defaultPrimary: '#1e1e24',
      defaultSecondary: '#f8fafc'
    },
    {
      id: 'winter_gardecorps_fur',
      name: 'Winter Gardecorps & Fur',
      category: '12th_c',
      subCategory: 'Noble / Merchant',
      gender: 'Unisex',
      season: 'Winter',
      badge: '12th C. Winter',
      desc: 'Heavy 12th-century winter gardecorps with fur-lined collar and hem, hanging tubular outer sleeves, and bronze traveling mantle clasp.',
      defaultPrimary: '#3b0764',
      defaultSecondary: '#d6d3d1'
    },
    {
      id: 'knight_aketon_mail',
      name: 'Crusader Gambeson & Hauberk',
      category: '12th_c',
      subCategory: 'Knight / Martial',
      gender: 'Male / Unisex',
      season: 'All Seasons',
      badge: '12th C. Crusader',
      desc: '12th-century Crusader steel maille hauberk with integrated coif over padded quilted aketon with split riding hem, and brass-studded sword belt.',
      defaultPrimary: '#334155',
      defaultSecondary: '#991b1b'
    },
    {
      id: 'reapers_smock_coif',
      name: "Reaper's Harvest Smock",
      category: '12th_c',
      subCategory: 'Peasant / Commoner',
      gender: 'Male / Unisex',
      season: 'Summer',
      badge: '12th C. Summer',
      desc: 'Lightweight 12th-century unbleached linen harvesting smock with deep V-neck slit, rolled short sleeves, hemp belt, and bare legs.',
      defaultPrimary: '#f5ebe0',
      defaultSecondary: '#78350f'
    },
    {
      id: 'pendragon_surcoat_chainmail',
      name: 'Pendragon Surcoat',
      category: 'arthurian',
      subCategory: 'Knight / Royalty',
      gender: 'Male / Unisex',
      season: 'All Seasons',
      badge: 'Arthurian Knight',
      desc: 'Regal crimson sleeveless surcoat emblazoned with the Golden Pendragon crest, over dark maille hauberk with knightly cape.',
      defaultPrimary: '#991b1b',
      defaultSecondary: '#eab308'
    },
    {
      id: 'guinevere_court_gown',
      name: "Guinevere's Queenly Gown",
      category: 'arthurian',
      subCategory: 'Royalty / Court',
      gender: 'Female',
      season: 'Spring / Summer',
      badge: 'Arthurian Queen',
      desc: 'Camelot royal damask gown with embroidered gold boat neckline, white satin elbow tippet streamers, and jeweled girdle.',
      defaultPrimary: '#4338ca',
      defaultSecondary: '#facc15'
    },
    {
      id: 'merlin_sorcerer_robes',
      name: "Merlin's Archmage Robes",
      category: 'arthurian',
      subCategory: 'Sage / Mystic',
      gender: 'Male / Unisex',
      season: 'Autumn / Winter',
      badge: 'Arthurian Sage',
      desc: 'Flowing midnight celestial robes with astrological starlight runic borders, sweeping billowing sorcerer sleeves, and stardust mantle.',
      defaultPrimary: '#0f172a',
      defaultSecondary: '#38bdf8'
    },
    {
      id: 'morgan_shadow_kirtle',
      name: "Morgan le Fay's Shadow Gown",
      category: 'arthurian',
      subCategory: 'Sorceress / Mystic',
      gender: 'Female',
      season: 'Autumn / Winter',
      badge: 'Arthurian Sorceress',
      desc: 'Form-fitting raven velvet enchantress gown with draped gossamer wing sleeves, silver lunar crescent girdle, and dagged hems.',
      defaultPrimary: '#18181b',
      defaultSecondary: '#9333ea'
    },
    {
      id: 'green_knight_tunic_cloak',
      name: "Green Knight's Mantle",
      category: 'arthurian',
      subCategory: 'Knight / Mythic',
      gender: 'Male / Unisex',
      season: 'Winter / Spring',
      badge: 'Arthurian Mythic',
      desc: 'Ancient forest emerald doublet with embroidered golden briar vines, oak-leaf dagged shoulders, and fur-lined hunter cloak.',
      defaultPrimary: '#064e3b',
      defaultSecondary: '#ca8a04'
    },
    {
      id: 'lady_of_the_lake_chiffon',
      name: 'Lady of the Lake Water Silk',
      category: 'arthurian',
      subCategory: 'Fey / Mythic',
      gender: 'Female',
      season: 'Summer',
      badge: 'Arthurian Fey',
      desc: 'Diaphanous aquamarine water-silk gown with rippling wave hem, pearl girdle, and floating sheer mist veil wrap.',
      defaultPrimary: '#0e7490',
      defaultSecondary: '#a5f3fc'
    },
    {
      id: 'studio_undergarments',
      name: 'Studio Undergarments',
      category: 'all',
      subCategory: 'Anatomy Studio',
      gender: 'Unisex',
      season: 'All Seasons',
      badge: 'Anatomy Studio',
      desc: 'Minimal athletic studio briefs and bra for working directly with body anatomy, proportions, and silhouette.',
      defaultPrimary: '#2b3344',
      defaultSecondary: '#6366f1'
    }
  ];

  const HAIR_STYLE_CATALOG = [
    {
      id: 'pageboy_bob',
      name: 'Pageboy Bob',
      setting: '12th C. Realistic',
      category: '12th_c',
      length: 'short',
      badge: '12th C. Squire',
      desc: 'Classic rounded bowl-bob with straight brow fringe, worn by squires, yeomen, and knights in the Angevin era.'
    },
    {
      id: 'knightly_waves',
      name: 'Knightly Waves',
      setting: '12th C. & Arthurian',
      category: '12th_c arthurian',
      length: 'medium',
      badge: 'Chivalric Knight',
      desc: 'Shoulder-length natural waves parted in the center, worn under coifs or crowns by 12th-century knights & Arthurian kings.'
    },
    {
      id: 'monastic_tonsure',
      name: 'Monastic Tonsure',
      setting: '12th C. Realistic',
      category: '12th_c',
      length: 'short',
      badge: 'Cistercian Cleric',
      desc: 'Authentic 12th-century coronal tonsure: shaved crown ringed by a neat circle of cropped hair, standard for Cistercian monks.'
    },
    {
      id: 'guinevere_braids',
      name: "Guinevere's Plaits",
      setting: 'Arthurian Mythic',
      category: 'arthurian',
      length: 'long',
      badge: 'High Queen',
      desc: 'Long twin braids draped forward over the chest, bound with gold ribbons in romance courtly style.'
    },
    {
      id: 'merlin_locks',
      name: "Merlin's Flow",
      setting: 'Arthurian Mythic',
      category: 'arthurian',
      length: 'long',
      badge: 'Arch-Mage',
      desc: 'Long majestic locks with center part flowing down past the shoulders with ancient wisdom.'
    },
    {
      id: 'enchantress_cascade',
      name: 'Morgana Cascade',
      setting: 'Arthurian Mythic',
      category: 'arthurian',
      length: 'long',
      badge: 'Sorceress',
      desc: 'Dramatic, voluminous serpentine waves cascading past the waist with romantic movement.'
    },
    {
      id: 'crown_braid',
      name: 'Coronet Crown Braid',
      setting: '12th C. & Arthurian',
      category: '12th_c arthurian',
      length: 'medium',
      badge: 'Noble Court',
      desc: 'Thick plaited braid wrapped coronet-style around the head like a natural royal diadem, popular in 12th C. courts.'
    },
    {
      id: 'warrior_flow',
      name: 'Crusader Mane',
      setting: '12th C. Realistic',
      category: '12th_c arthurian',
      length: 'medium',
      badge: 'Crusader Paladin',
      desc: 'Layered swept-back hair pushed behind ears and flowing over the shoulders, popular among 12th C. Crusaders.'
    },
    {
      id: 'archers_crop',
      name: "Archer's Crop",
      setting: '12th C. Realistic',
      category: '12th_c',
      length: 'short',
      badge: 'Yeoman Archer',
      desc: 'Practical, textured short crop favored by 12th-century Anglo-Norman archers, footmen, and foresters.'
    },
    {
      id: 'lake_waves',
      name: 'Lady of the Lake',
      setting: 'Arthurian Mythic',
      category: 'arthurian',
      length: 'long',
      badge: 'Avalon Fae',
      desc: 'Ethereal liquid waves parting softly around the face and drifting over the shoulders like water.'
    },
    {
      id: 'noble_chignon',
      name: 'Barbette Chignon',
      setting: '12th C. Realistic',
      category: '12th_c',
      length: 'short',
      badge: '12th C. Aristocrat',
      desc: 'Sculpted braided chignon gathered low at the nape, traditionally framed by a barbette fillet or circlet in 12th C. high society.'
    },
    {
      id: 'maiden_tresses',
      name: "Maiden's Tresses",
      setting: '12th C. Realistic',
      category: '12th_c arthurian',
      length: 'long',
      badge: 'Angevin Maiden',
      desc: 'Silky unbraided hair falling straight down the back with soft side-swept locks, favored by unmarried 12th C. noblewomen.'
    },
    {
      id: 'shieldmaiden_braid',
      name: 'Shieldmaiden Half-Up',
      setting: 'Arthurian Mythic',
      category: 'arthurian',
      length: 'long',
      badge: 'Questing Dame',
      desc: 'Front locks pulled into a central braided spine with textured waves flowing free down the back.'
    },
    {
      id: 'warrior_braid',
      name: 'Celtic Battle Plait',
      setting: 'Arthurian Mythic',
      category: 'arthurian',
      length: 'long',
      badge: 'Briton Warrior',
      desc: 'Side braids gathered into a single thick battle plait traveling down the nape and spine.'
    },
    {
      id: 'none',
      name: 'Clean Slate (Bald)',
      setting: 'Studio Default',
      category: 'none',
      length: 'short',
      badge: 'Anatomical Base',
      desc: 'Clean anatomical mannequin cranium with no hair.'
    }
  ];

  function getHairPreviewSvg(styleId, hairHex) {
    const hair = deriveHairPalette(hairHex || '#3a261a');
    const ink = '#1a1614';

    switch (styleId) {
      case 'pageboy_bob':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 7 C26 7 28 13 27 22 Q23 25 21 21 L26 15 Q18 13 10 15 L15 21 Q13 25 9 22 C8 13 10 7 18 7 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M13 10 Q18 8 23 10" fill="none" stroke="${ hair.highlight }" stroke-width="1.5"/>
          </svg>
        `;
      case 'knightly_waves':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 8 C27 7 29 14 28 24 Q23 26 21 22 Q19 12 18 8 C17 12 15 22 13 22 Q9 26 8 24 C7 14 9 7 18 8 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <line x1="18" y1="8" x2="18" y2="13" stroke="${ ink }" stroke-width="1.1"/>
            <path d="M22 11 Q27 16 26 22" fill="none" stroke="${ hair.highlight }" stroke-width="1.2"/>
          </svg>
        `;
      case 'monastic_tonsure':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <!-- Shaved crown dome at vertex -->
            <ellipse cx="18" cy="9.5" rx="5.5" ry="3.5" fill="#f5d0b5" stroke="${ ink }" stroke-width="1.0" stroke-dasharray="1.5 1.5"/>
            <!-- Monastic fringe and lateral corona -->
            <path d="M10 18 C9 14 10 12 13 12 Q18 11.5 23 12 C26 12 27 14 26 18 L25 18 C25 14 23 14 18 13.5 C13 14 11 14 11 18 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.2"/>
          </svg>
        `;
      case 'guinevere_braids':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 8 C25 8 26 13 25 18 L18 14 L11 18 C10 13 11 8 18 8 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.2"/>
            <ellipse cx="12" cy="22" rx="2" ry="3" fill="${ hair.base }" stroke="${ ink }" stroke-width="0.9"/>
            <ellipse cx="12" cy="27" rx="2" ry="3" fill="${ hair.shadow }" stroke="${ ink }" stroke-width="0.9"/>
            <line x1="10" y1="25" x2="14" y2="25" stroke="#eab308" stroke-width="1.2"/>
            <ellipse cx="24" cy="22" rx="2" ry="3" fill="${ hair.base }" stroke="${ ink }" stroke-width="0.9"/>
            <ellipse cx="24" cy="27" rx="2" ry="3" fill="${ hair.shadow }" stroke="${ ink }" stroke-width="0.9"/>
            <line x1="22" y1="25" x2="26" y2="25" stroke="#eab308" stroke-width="1.2"/>
          </svg>
        `;
      case 'merlin_locks':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 7 C28 6 30 15 28 29 Q23 31 18 29 Q13 31 8 29 C6 15 8 6 18 7 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <line x1="18" y1="7" x2="18" y2="15" stroke="${ ink }" stroke-width="1.1"/>
            <path d="M22 10 Q28 18 26 27" fill="none" stroke="${ hair.highlight }" stroke-width="1.3"/>
          </svg>
        `;
      case 'enchantress_cascade':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 6 C29 6 31 16 29 32 Q23 34 18 31 Q13 34 7 32 C5 16 7 6 18 6 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M22 10 Q28 20 25 30" fill="none" stroke="${ hair.highlight }" stroke-width="1.3"/>
            <path d="M14 10 Q8 20 11 30" fill="none" stroke="${ hair.highlight }" stroke-width="1.3"/>
          </svg>
        `;
      case 'crown_braid':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 9 C25 9 26 14 25 18 Q18 16 11 18 C10 14 11 9 18 9 Z" fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M9 13 Q18 7 27 13 L27 17 Q18 11 9 17 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M12 13 L15 10 L18 13 L21 10 L24 13" fill="none" stroke="${ hair.highlight }" stroke-width="1.1"/>
          </svg>
        `;
      case 'warrior_flow':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 7 C27 7 28 14 27 24 Q22 25 19 21 Q18 14 18 7 Q18 14 17 21 Q14 25 9 24 C8 14 9 7 18 7 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M21 9 Q26 13 25 20" fill="none" stroke="${ hair.highlight }" stroke-width="1.3"/>
          </svg>
        `;
      case 'archers_crop':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 8 C25 8 26 12 25 17 Q18 14 11 17 C10 12 11 8 18 8 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M14 8 L16 6 L18 8 L20 6 L22 8" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.1"/>
          </svg>
        `;
      case 'lake_waves':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 7 C27 7 29 16 28 27 Q22 28 18 26 Q14 28 8 27 C7 16 9 7 18 7 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M21 9 Q27 17 25 25" fill="none" stroke="${ hair.highlight }" stroke-width="1.4"/>
          </svg>
        `;
      case 'noble_chignon':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 8 C25 8 26 13 25 18 Q18 14 11 18 C10 13 11 8 18 8 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <circle cx="18" cy="27" r="4.5" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.2"/>
            <circle cx="18" cy="27" r="1.5" fill="#eab308"/>
          </svg>
        `;
      case 'maiden_tresses':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 8 C25 8 26 14 25 28 Q18 29 11 28 C10 14 11 8 18 8 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <line x1="18" y1="8" x2="18" y2="28" stroke="${ hair.shadow }" stroke-width="1.0"/>
          </svg>
        `;
      case 'shieldmaiden_braid':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 7 C26 7 28 15 27 26 Q18 28 9 26 C8 15 10 7 18 7 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.3"/>
            <line x1="18" y1="7" x2="18" y2="22" stroke="${ hair.highlight }" stroke-width="1.8"/>
          </svg>
        `;
      case 'warrior_braid':
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M18 8 C25 8 26 13 25 18 Q18 15 11 18 C10 13 11 8 18 8 Z" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.2"/>
            <ellipse cx="18" cy="23" rx="2.5" ry="3" fill="${ hair.base }" stroke="${ ink }" stroke-width="0.9"/>
            <ellipse cx="18" cy="28" rx="2.5" ry="3" fill="${ hair.shadow }" stroke="${ ink }" stroke-width="0.9"/>
          </svg>
        `;
      default:
        return `
          <svg viewBox="0 0 36 36" width="36" height="36">
            <ellipse cx="18" cy="19" rx="8" ry="11" fill="#e5b899" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M11 16 Q18 10 25 16" fill="none" stroke="${ ink }" stroke-width="0.8" stroke-dasharray="1.5 1.5"/>
          </svg>
        `;
    }
  }

  /**
   * Deterministic 3D Vector Hair Generator across 360° turnaround.
   * Renders layered Franco-Belgian graphic novel hairstyles that rotate coherently
   * and scale with head length/width, neck height, and shoulder landmarks.
   */
  function buildCharacterHairSvg(styleId, hairHex, ctx) {
    if (!styleId || styleId === 'none') {
      return { backBehind: '', backOver: '', crown: '', frontChest: '' };
    }

    const {
      cx, headTopY, headCY, chinY, headChinX, headRX, headRY,
      craniumSlice, jawSlice, neckTopY, neckBaseY, shoulderY, shoulderSlice,
      chestY, bustPeakY, waistY, headWidScale, headLenScale,
      s, c, absS, absC, dir, signedRad, skin, ink
    } = ctx;

    const hair = deriveHairPalette(hairHex);
    const fY = (dy) => headCY + dy * headLenScale;

    let backBehind = '';
    let backOver = '';
    let crown = '';
    let frontChest = '';

    const midX = craniumSlice.midX;
    const lx = craniumSlice.lx;
    const rx = craniumSlice.rxEdge;
    const crRx = craniumSlice.rx;
    const topY = headTopY - 3.5 * headLenScale;

    // 360° Turnaround View Angle Classification
    const isRear = c < -0.15;
    const isProfile = !isRear && absS >= 0.85;
    const isFront = !isRear && !isProfile;

    // Dynamic 3D Profile Landmarks (projected along cranial silhouette)
    const profForeheadX = cx + (crRx - 1.2 * headWidScale) * dir;
    const profFrontX = cx + (crRx + 2.5 * headWidScale) * dir;
    const profBackX = cx - (crRx + 4.2 * headWidScale) * dir;
    const profNapeX = cx - (crRx * 0.45) * dir;
    const profEarX = cx - (headRX * 0.14) * dir;

    // Continuous cranial dome arch in profile (starts at forehead anchor, curves up and forward
    // over the frontal bone/forehead, arches high over apex at topY - 3.2, curves down parietal dome to occiput)
    const profileCrownArchD = (hairlineX, hairlineY) => `
      M${ hairlineX } ${ hairlineY }
      C${ profFrontX } ${ hairlineY - 6 * headLenScale }, ${ profFrontX + 0.5 * dir } ${ topY + 4 * headLenScale }, ${ profFrontX - 2.5 * dir } ${ topY }
      C${ cx + crRx * 0.45 * dir } ${ topY - 3.2 * headLenScale }, ${ profBackX + crRx * 0.35 * dir } ${ topY - 1.8 * headLenScale }, ${ profBackX } ${ fY(4) }
    `;

    // Dynamic 3D Sagittal Midline and Frontal Hairline Landmarks across Turnaround (0°–75° and 285°–360°):
    // Part line, apex, and temple anchors rotate smoothly with the cranial dome and facial plane
    const rotApexX = cx + crRx * 0.30 * s;
    const rotPartX = cx + crRx * 0.76 * s;
    const rotTempleR = cx + crRx * (0.76 * c + 0.60 * s);
    const rotTempleL = cx + crRx * (-0.76 * c + 0.60 * s);

    switch (styleId) {
      case 'pageboy_bob': {
        const bobLX = lx - 4.5 * headWidScale * Math.max(0.4, absC);
        const bobRX = rx + 4.5 * headWidScale * Math.max(0.4, absC);
        const bobBottomY = Math.min(neckBaseY - 2, chinY - 2 * headLenScale);
        const bangsY = fY(-12.0); // High brow fringe, well clear of eyebrows and eyes

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ bobRX + 2 } ${ topY + 2 }, ${ bobRX } ${ fY(4) }
                     Q${ bobRX + 1 } ${ fY(12) } ${ bobRX } ${ neckTopY + 7 }
                     Q${ midX } ${ neckTopY + 11 } ${ bobLX } ${ neckTopY + 7 }
                     Q${ bobLX - 1 } ${ fY(12) } ${ bobLX } ${ fY(4) }
                     C${ bobLX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ midX - crRx * 0.5 } ${ topY + 4 } Q${ midX } ${ topY + 2 } ${ midX + crRx * 0.5 } ${ topY + 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="2.2" opacity="0.85"/>
            <path d="M${ bobLX + 3 } ${ neckTopY + 6 } Q${ midX } ${ neckTopY + 9 } ${ bobRX - 3 } ${ neckTopY + 6 }"
                  fill="none" stroke="${ hair.shadow }" stroke-width="1.5"/>
            <line x1="${ midX - 5 }" y1="${ topY + 5 }" x2="${ midX - 6 }" y2="${ fY(12) }" stroke="${ hair.shadow }" stroke-width="1.1" opacity="0.7"/>
            <line x1="${ midX + 5 }" y1="${ topY + 5 }" x2="${ midX + 6 }" y2="${ fY(12) }" stroke="${ hair.shadow }" stroke-width="1.1" opacity="0.7"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, bangsY) }
                     Q${ profBackX - 1 * dir } ${ bobBottomY + 2 } ${ profNapeX } ${ bobBottomY }
                     Q${ profEarX } ${ bobBottomY } ${ profEarX - 2 * dir } ${ fY(4) }
                     Q${ profEarX + 2 * dir } ${ fY(1) } ${ profForeheadX } ${ bangsY }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx - crRx * 0.2 * dir } ${ topY + 3 } Q${ cx } ${ topY + 1.5 } ${ cx + crRx * 0.2 * dir } ${ topY + 3 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="2.0" opacity="0.85"/>
            <path d="M${ profForeheadX } ${ bangsY } L${ profForeheadX - 1.5 * dir } ${ bangsY + 2.0 }"
                  stroke="${ ink }" stroke-width="1.1"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.2 }
                     C${ rotApexX + crRx * 0.55 * absC } ${ topY - 1.2 }, ${ bobRX + 1.5 } ${ topY + 2 }, ${ bobRX } ${ fY(-4) }
                     Q${ bobRX } ${ fY(10) } ${ bobRX } ${ bobBottomY }
                     Q${ bobRX - 2 } ${ bobBottomY + 3 } ${ rotTempleR } ${ bobBottomY }
                     L${ rotTempleR } ${ fY(-9.5) }
                     Q${ rotPartX } ${ bangsY } ${ rotTempleL } ${ fY(-9.5) }
                     L${ rotTempleL } ${ bobBottomY }
                     Q${ bobLX + 2 } ${ bobBottomY + 3 } ${ bobLX } ${ bobBottomY }
                     Q${ bobLX } ${ fY(10) } ${ bobLX } ${ fY(-4) }
                     C${ bobLX - 1.5 } ${ topY + 2 }, ${ rotApexX - crRx * 0.55 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ midX - crRx * 0.55 * absC } ${ topY + 4 }
                     Q${ midX } ${ topY + 2 } ${ midX + crRx * 0.55 * absC } ${ topY + 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="2.2" opacity="0.85"/>
            <path d="M${ lx + 1.5 * absC } ${ bangsY }
                     Q${ midX + crRx * 0.35 * s } ${ bangsY } ${ rx - 1.5 * absC } ${ bangsY }
                     L${ rx - 1.5 * absC } ${ bangsY + 1.8 }
                     Q${ midX + crRx * 0.35 * s } ${ bangsY + 1.8 } ${ lx + 1.5 * absC } ${ bangsY + 1.8 }
                     Z"
                  fill="${ hair.shadow }" stroke="none"/>
            <line x1="${ midX - 4 * headWidScale }" y1="${ bangsY - 2.5 }" x2="${ midX - 3.5 * headWidScale }" y2="${ bangsY + 0.8 }" stroke="${ ink }" stroke-width="1.1"/>
            <line x1="${ midX + 5 * headWidScale }" y1="${ bangsY - 2.5 }" x2="${ midX + 5.5 * headWidScale }" y2="${ bangsY + 0.8 }" stroke="${ ink }" stroke-width="1.1"/>
          `;
          if (absS > 0.35) {
            backBehind = `
              <path d="M${ cx - crRx * 0.7 * s } ${ fY(6) }
                       Q${ cx - crRx * 0.9 * s } ${ bobBottomY + 2 } ${ cx - crRx * 0.3 * s } ${ bobBottomY + 4 }
                       Z"
                    fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.5"/>
            `;
          }
        }
        break;
      }

      case 'knightly_waves': {
        const waveLX = lx - 5.5 * headWidScale;
        const waveRX = rx + 5.5 * headWidScale;
        const waveBottomY = neckBaseY + 5;
        const partX = rotPartX;
        const partBottomY = fY(-15.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ waveRX + 2 } ${ topY + 2 }, ${ waveRX } ${ fY(4) }
                     Q${ waveRX + 1 } ${ fY(12) } ${ rx + 3 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 3 } ${ neckTopY + 5 }
                     Q${ waveLX - 1 } ${ fY(12) } ${ waveLX } ${ fY(4) }
                     C${ waveLX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ midX - 6 * headWidScale } ${ topY + 4 } Q${ midX } ${ topY + 2 } ${ midX + 6 * headWidScale } ${ topY + 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
          `;
          backOver = `
            <path d="M${ waveLX + 1 } ${ fY(4) }
                     C${ waveLX - 3 } ${ fY(12) }, ${ waveLX + 3 } ${ waveBottomY + 4 }, ${ cx } ${ waveBottomY + 7 }
                     C${ waveRX - 3 } ${ waveBottomY + 4 }, ${ waveRX + 3 } ${ fY(12) }, ${ waveRX - 1 } ${ fY(4) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ waveLX + 7 } ${ fY(10) } Q${ cx - 8 } ${ waveBottomY } ${ cx - 3 } ${ waveBottomY + 5 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ waveRX - 7 } ${ fY(10) } Q${ cx + 8 } ${ waveBottomY } ${ cx + 3 } ${ waveBottomY + 5 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ cx } ${ topY + 3 } Q${ cx } ${ fY(14) } ${ cx } ${ waveBottomY + 5 }" stroke="${ hair.deepShadow }" stroke-width="1.3"/>
            <path d="M${ waveLX + 5 } ${ fY(8) } Q${ cx - 6 } ${ neckTopY + 4 } ${ cx - 2 } ${ waveBottomY + 1 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
            <path d="M${ waveRX - 5 } ${ fY(8) } Q${ cx + 6 } ${ neckTopY + 4 } ${ cx + 2 } ${ waveBottomY + 1 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX - 1 * dir } ${ waveBottomY } ${ profNapeX - 2 * dir } ${ waveBottomY + 2 }
                     Q${ profEarX } ${ waveBottomY } ${ profEarX - 1 * dir } ${ fY(8) }
                     Q${ profEarX + 3 * dir } ${ fY(2) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 3 } Q${ profBackX + 6 * dir } ${ fY(4) } ${ profBackX + 4 * dir } ${ waveBottomY - 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 0.8 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ waveRX + 2 } ${ topY + 2 }, ${ waveRX } ${ fY(6) }
                     Q${ waveRX + 3 * dir } ${ fY(16) } ${ waveRX - 2 } ${ waveBottomY }
                     Q${ rx + 2 } ${ waveBottomY } ${ rotTempleR } ${ fY(10) }
                     C${ rotTempleR } ${ fY(4) }, ${ rotTempleR } ${ fY(-4) }, ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotApexX } ${ topY - 0.8 }
                     C${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ waveLX - 2 } ${ topY + 2 }, ${ waveLX } ${ fY(6) }
                     Q${ waveLX - 3 * dir } ${ fY(16) } ${ waveLX + 2 } ${ waveBottomY }
                     Q${ lx - 2 } ${ waveBottomY } ${ rotTempleL } ${ fY(10) }
                     C${ rotTempleL } ${ fY(4) }, ${ rotTempleL } ${ fY(-4) }, ${ rotTempleL } ${ fY(-9.5) }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ rotApexX }" y1="${ topY - 0.8 }" x2="${ rotPartX }" y2="${ partBottomY }" stroke="${ ink }" stroke-width="1.4"/>
            <path d="M${ rotPartX + 6 * absC } ${ topY + 3 } Q${ waveRX - 3 } ${ fY(-6) } ${ waveRX - 2 } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
            <path d="M${ rotPartX - 6 * absC } ${ topY + 3 } Q${ waveLX + 3 } ${ fY(-6) } ${ waveLX + 2 } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
            <path d="M${ waveRX - 4 } ${ fY(6) } Q${ waveRX } ${ fY(14) } ${ waveRX - 3 } ${ waveBottomY - 2 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ waveLX + 4 } ${ fY(6) } Q${ waveLX } ${ fY(14) } ${ waveLX + 3 } ${ waveBottomY - 2 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
          `;
          backBehind = `
            <path d="M${ waveLX + 2 } ${ fY(12) }
                     Q${ cx - crRx * 0.4 } ${ waveBottomY + 6 } ${ cx } ${ waveBottomY + 4 }
                     Q${ cx + crRx * 0.4 } ${ waveBottomY + 6 } ${ waveRX - 2 } ${ fY(12) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.6"/>
          `;
        }
        break;
      }

      case 'monastic_tonsure': {
        const tonsureCY = topY + 7 * headLenScale;
        const tonsureRadiusX = crRx * 0.52;
        const tonsureRadiusY = 6.2 * headLenScale;

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ rx + 4 } ${ topY + 2 }, ${ rx + 3 } ${ fY(4) }
                     Q${ rx + 2 } ${ fY(12) } ${ rx + 1 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 1 } ${ neckTopY + 5 }
                     Q${ lx - 2 } ${ fY(12) } ${ lx - 3 } ${ fY(4) }
                     C${ lx - 4 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <ellipse cx="${ midX }" cy="${ tonsureCY }" rx="${ tonsureRadiusX }" ry="${ tonsureRadiusY }"
                     fill="${ skin.base }" stroke="${ ink }" stroke-width="1.4"/>
            <path d="M${ midX - tonsureRadiusX * 0.85 } ${ tonsureCY + 1 }
                     Q${ midX } ${ tonsureCY + tonsureRadiusY * 0.9 }
                      ${ midX + tonsureRadiusX * 0.85 } ${ tonsureCY + 1 }"
                  fill="none" stroke="${ skin.deepShadow }" stroke-width="1.0" opacity="0.6"/>
            <path d="M${ lx + 2 } ${ fY(6) } Q${ midX } ${ neckTopY + 4 } ${ rx - 2 } ${ fY(6) }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.75"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-13.5)) }
                     Q${ profBackX } ${ neckTopY + 5 } ${ profNapeX } ${ neckTopY + 5 }
                     Q${ profEarX } ${ neckTopY + 5 } ${ profEarX - 2 * dir } ${ fY(6) }
                     Q${ profEarX + 2 * dir } ${ fY(2) } ${ profForeheadX } ${ fY(-13.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <ellipse cx="${ cx }" cy="${ topY + 3 }" rx="${ tonsureRadiusX * 0.65 }" ry="${ tonsureRadiusY * 0.55 }"
                     fill="${ skin.base }" stroke="${ ink }" stroke-width="1.2"/>
          `;
        } else {
          crown = `
            <path d="M${ lx - 2.8 * headWidScale } ${ fY(6) }
                     C${ lx - 3.2 } ${ fY(-4) }, ${ lx - 0.5 } ${ fY(-16) }, ${ rotApexX - crRx * 0.48 * absC } ${ fY(-16) }
                     Q${ rotApexX } ${ fY(-16.5) } ${ rotApexX + crRx * 0.48 * absC } ${ fY(-16) }
                     C${ rx + 0.5 } ${ fY(-16) }, ${ rx + 3.2 } ${ fY(-4) }, ${ rx + 2.8 * headWidScale } ${ fY(6) }
                     L${ rx + 1.8 * headWidScale } ${ fY(7) }
                     C${ rx + 1.2 } ${ fY(-2) }, ${ rx - 0.5 } ${ fY(-13.5) }, ${ rotApexX + crRx * 0.42 * absC } ${ fY(-13.5) }
                     Q${ rotApexX } ${ fY(-14.0) } ${ rotApexX - crRx * 0.42 * absC } ${ fY(-13.5) }
                     C${ lx + 0.5 } ${ fY(-13.5) }, ${ lx - 1.2 } ${ fY(-2) }, ${ lx - 1.8 * headWidScale } ${ fY(7) }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotApexX - crRx * 0.35 * absC } ${ fY(-15.0) } Q${ rotApexX } ${ fY(-15.5) } ${ rotApexX + crRx * 0.35 * absC } ${ fY(-15.0) }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.3" opacity="0.85"/>
            <line x1="${ rotApexX - 6 * absC }" y1="${ fY(-15.5) }" x2="${ rotApexX - 5.5 * absC }" y2="${ fY(-13.5) }" stroke="${ ink }" stroke-width="1.0"/>
            <line x1="${ rotApexX + 6 * absC }" y1="${ fY(-15.5) }" x2="${ rotApexX + 6.5 * absC }" y2="${ fY(-13.5) }" stroke="${ ink }" stroke-width="1.0"/>
          `;
        }
        break;
      }

      case 'guinevere_braids': {
        const partBottomY = fY(-15.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ rx + 3 } ${ topY + 2 }, ${ rx + 2 } ${ fY(4) }
                     Q${ rx + 1 } ${ fY(12) } ${ rx } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx } ${ neckTopY + 5 }
                     Q${ lx - 1 } ${ fY(12) } ${ lx - 2 } ${ fY(4) }
                     C${ lx - 3 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ midX }" y1="${ topY - 0.5 }" x2="${ midX }" y2="${ neckTopY + 5 }" stroke="${ ink }" stroke-width="1.3"/>
            <ellipse cx="${ midX - 5 * headWidScale }" cy="${ neckTopY + 4 }" rx="4.0" ry="3.0" fill="#eab308" stroke="${ ink }" stroke-width="1.2"/>
            <ellipse cx="${ midX + 5 * headWidScale }" cy="${ neckTopY + 4 }" rx="4.0" ry="3.0" fill="#eab308" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M${ midX - 8 } ${ topY + 4 } Q${ midX - 10 } ${ fY(8) } ${ midX - 5 } ${ neckTopY + 3 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.4"/>
            <path d="M${ midX + 8 } ${ topY + 4 } Q${ midX + 10 } ${ fY(8) } ${ midX + 5 } ${ neckTopY + 3 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.4"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX } ${ neckTopY + 4 } ${ profNapeX } ${ neckTopY + 4 }
                     Q${ profEarX } ${ neckTopY + 4 } ${ profEarX - 1 * dir } ${ fY(6) }
                     Q${ profEarX + 2 * dir } ${ fY(1) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 2 } Q${ profBackX + 4 * dir } ${ fY(2) } ${ profBackX + 2 * dir } ${ neckTopY }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.8"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rx + 2 } ${ topY + 2 }, ${ rx + 1.5 } ${ fY(4) }
                     Q${ rx } ${ fY(1) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx } ${ fY(1) } ${ lx - 1.5 } ${ fY(4) }
                     C${ lx - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ rotApexX }" y1="${ topY - 1.0 }" x2="${ rotPartX }" y2="${ partBottomY }" stroke="${ ink }" stroke-width="1.4"/>
            <path d="M${ midX + 3 } ${ topY + 2 } Q${ rx - 2 } ${ fY(-8) } ${ rx - 1 } ${ fY(2) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
            <path d="M${ midX - 3 } ${ topY + 2 } Q${ lx + 2 } ${ fY(-8) } ${ lx + 1 } ${ fY(2) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
          `;
          if (absS > 0.30) {
            const farX = s > 0 ? lx : rx;
            const farSign = s > 0 ? -1 : 1;
            backBehind = `
              <path d="M${ midX } ${ topY }
                       C${ farX + 2 * farSign } ${ topY + 2 }, ${ farX + 1 * farSign } ${ fY(4) }, ${ farX } ${ neckTopY + 4 }
                       L${ cx + farSign * 3 } ${ neckTopY + 4 }
                       Q${ cx } ${ fY(8) } ${ midX } ${ topY }
                       Z"
                    fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.6"/>
            `;
          }
        }

        if (!isRear) {
          const buildBraid = (anchorX, anchorZ, flipSign) => {
            if (anchorZ < -crRx * 0.25) return '';
            const braidTopY = fY(10);
            const braidBottomY = bustPeakY + 4;
            const braidSpan = braidBottomY - braidTopY;
            const links = 5;
            const linkH = braidSpan / links;
            const braidW = 3.6 * headWidScale;

            let linksSvg = '';
            for (let i = 0; i < links; i++) {
              const ly = braidTopY + i * linkH + linkH * 0.5;
              const alternateX = anchorX + ((i % 2 === 0 ? 0.8 : -0.8) * flipSign);
              linksSvg += `
                <ellipse cx="${ alternateX }" cy="${ ly }" rx="${ braidW }" ry="${ linkH * 0.65 }"
                         fill="${ i % 2 === 0 ? hair.base : hair.shadow }" stroke="${ ink }" stroke-width="1.2"/>
                ${ i % 2 === 1 ? `
                  <line x1="${ alternateX - braidW + 0.5 }" y1="${ ly - 2 }" x2="${ alternateX + braidW - 0.5 }" y2="${ ly + 2 }" stroke="#eab308" stroke-width="1.5"/>
                ` : '' }
              `;
            }

            linksSvg += `
              <ellipse cx="${ anchorX }" cy="${ braidBottomY + 1 }" rx="${ braidW * 0.8 }" ry="2" fill="#eab308" stroke="${ ink }" stroke-width="1.1"/>
              <path d="M${ anchorX - 2.5 } ${ braidBottomY + 2 } L${ anchorX } ${ braidBottomY + 7 } L${ anchorX + 2.5 } ${ braidBottomY + 2 } Z"
                    fill="${ hair.deepShadow }" stroke="${ ink }" stroke-width="1.1"/>
            `;
            return `<g>${ linksSvg }</g>`;
          };

          const braid1X = cx - 0.74 * crRx * c - 0.12 * crRx * s;
          const braid1Z = 0.74 * crRx * s - 0.12 * crRx * c;
          const braid2X = cx + 0.74 * crRx * c - 0.12 * crRx * s;
          const braid2Z = -0.74 * crRx * s - 0.12 * crRx * c;

          frontChest = `
            ${ buildBraid(braid1X, braid1Z, -1) }
            ${ buildBraid(braid2X, braid2Z, 1) }
          `;
        }
        break;
      }

      case 'merlin_locks': {
        const flowLX = lx - 7.5 * headWidScale;
        const flowRX = rx + 7.5 * headWidScale;
        const flowBottomY = chestY + 16;
        const partBottomY = fY(-15.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ flowRX + 2 } ${ topY + 2 }, ${ flowRX } ${ fY(4) }
                     Q${ flowRX + 1 } ${ fY(12) } ${ rx + 4 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 4 } ${ neckTopY + 5 }
                     Q${ flowLX - 1 } ${ fY(12) } ${ flowLX } ${ fY(4) }
                     C${ flowLX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          backOver = `
            <path d="M${ flowLX } ${ fY(4) }
                     C${ flowLX - 5 } ${ fY(12) }, ${ flowLX - 2 } ${ flowBottomY - 4 }, ${ midX } ${ flowBottomY + 6 }
                     C${ flowRX + 2 } ${ flowBottomY - 4 }, ${ flowRX + 5 } ${ fY(12) }, ${ flowRX } ${ fY(4) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.9"/>
            <path d="M${ midX } ${ topY + 2 } Q${ midX } ${ fY(16) } ${ midX } ${ flowBottomY + 3 }" stroke="${ hair.deepShadow }" stroke-width="1.5"/>
            <path d="M${ flowLX + 8 } ${ fY(8) } Q${ midX - 12 } ${ shoulderY + 8 } ${ midX - 6 } ${ flowBottomY }" fill="none" stroke="${ hair.highlight }" stroke-width="1.7" opacity="0.85"/>
            <path d="M${ flowRX - 8 } ${ fY(8) } Q${ midX + 12 } ${ shoulderY + 8 } ${ midX + 6 } ${ flowBottomY }" fill="none" stroke="${ hair.highlight }" stroke-width="1.7" opacity="0.85"/>
            <path d="M${ flowLX + 4 } ${ fY(14) } Q${ flowLX + 6 } ${ shoulderY + 12 } ${ midX - 14 } ${ flowBottomY - 2 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ flowRX - 4 } ${ fY(14) } Q${ flowRX - 6 } ${ shoulderY + 12 } ${ midX + 14 } ${ flowBottomY - 2 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX - 1 * dir } ${ flowBottomY } ${ profNapeX - 4 * dir } ${ flowBottomY }
                     Q${ profEarX } ${ flowBottomY } ${ profEarX - 2 * dir } ${ fY(8) }
                     Q${ profEarX + 3 * dir } ${ fY(2) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 3 } Q${ profBackX + 6 * dir } ${ fY(8) } ${ profBackX + 4 * dir } ${ flowBottomY - 6 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ flowRX + 2 } ${ topY + 2 }, ${ flowRX } ${ fY(6) }
                     Q${ flowRX + 2 } ${ fY(14) } ${ flowRX - 2 } ${ flowBottomY }
                     Q${ rx + 1 } ${ fY(2) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 1 } ${ fY(2) } ${ flowLX } ${ fY(6) }
                     C${ flowLX - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ rotApexX }" y1="${ topY - 1.0 }" x2="${ rotPartX }" y2="${ partBottomY }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M${ rotPartX + 4 * absC } ${ topY + 2 } Q${ flowRX - 4 } ${ fY(-6) } ${ flowRX - 3 } ${ fY(6) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.9"/>
            <path d="M${ rotPartX - 4 * absC } ${ topY + 2 } Q${ flowLX + 4 } ${ fY(-6) } ${ flowLX + 3 } ${ fY(6) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.9"/>
          `;
          backBehind = `
            <path d="M${ flowLX } ${ fY(10) }
                     C${ flowLX - 4 } ${ shoulderY + 4 }, ${ flowLX + 6 } ${ flowBottomY }, ${ midX } ${ flowBottomY + 4 }
                     C${ flowRX - 6 } ${ flowBottomY }, ${ flowRX + 4 } ${ shoulderY + 4 }, ${ flowRX } ${ fY(10) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ flowLX + 8 } ${ shoulderY } Q${ flowLX + 10 } ${ flowBottomY - 8 } ${ midX - 10 } ${ flowBottomY + 1 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.4" opacity="0.8"/>
            <path d="M${ flowRX - 8 } ${ shoulderY } Q${ flowRX - 10 } ${ flowBottomY - 8 } ${ midX + 10 } ${ flowBottomY + 1 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.4" opacity="0.8"/>
          `;
        }
        break;
      }

      case 'enchantress_cascade': {
        const casLX = lx - 8.5 * headWidScale;
        const casRX = rx + 8.5 * headWidScale;
        const casBottomY = waistY - 6;
        const partBottomY = fY(-15.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ casRX + 2 } ${ topY + 2 }, ${ casRX } ${ fY(4) }
                     Q${ casRX + 1 } ${ fY(12) } ${ rx + 4 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 4 } ${ neckTopY + 5 }
                     Q${ casLX - 1 } ${ fY(12) } ${ casLX } ${ fY(4) }
                     C${ casLX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          backOver = `
            <path d="M${ casLX } ${ fY(4) }
                   C${ casLX - 6 } ${ shoulderY }, ${ casLX + 3 } ${ chestY + 14 }, ${ casLX - 2 } ${ casBottomY - 6 }
                   Q${ midX } ${ casBottomY + 7 } ${ casRX + 2 } ${ casBottomY - 6 }
                   C${ casRX - 3 } ${ chestY + 14 }, ${ casRX + 6 } ${ shoulderY }, ${ casRX } ${ fY(4) }
                   Z"
                fill="${ hair.base }" stroke="${ ink }" stroke-width="1.9"/>
            <path d="M${ midX - 8 } ${ shoulderY } Q${ midX + 8 } ${ chestY + 4 } ${ midX - 6 } ${ casBottomY - 4 }" fill="none" stroke="${ hair.deepShadow }" stroke-width="1.5"/>
            <path d="M${ midX + 8 } ${ shoulderY } Q${ midX - 8 } ${ chestY + 4 } ${ midX + 6 } ${ casBottomY - 4 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.8"/>
            <path d="M${ casLX + 6 } ${ fY(14) } Q${ casLX + 4 } ${ chestY + 8 } ${ midX - 12 } ${ casBottomY - 12 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ casRX - 6 } ${ fY(14) } Q${ casRX - 4 } ${ chestY + 8 } ${ midX + 12 } ${ casBottomY - 12 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX - 1 * dir } ${ casBottomY } ${ profNapeX - 4 * dir } ${ casBottomY }
                     Q${ profEarX } ${ casBottomY } ${ profEarX - 2 * dir } ${ fY(8) }
                     Q${ profEarX + 3 * dir } ${ fY(2) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 3 } Q${ profBackX + 6 * dir } ${ fY(10) } ${ profBackX + 3 * dir } ${ casBottomY - 8 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.2 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ casRX + 2 } ${ topY + 2 }, ${ casRX } ${ fY(6) }
                     Q${ casRX + 2 * dir } ${ fY(14) } ${ casRX - 2 } ${ fY(18) }
                     Q${ rx + 1 } ${ fY(2) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 1 } ${ fY(2) } ${ casLX + 2 } ${ fY(18) }
                     Q${ casLX - 2 * dir } ${ fY(14) } ${ casLX } ${ fY(6) }
                     C${ casLX - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.2 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            ${ absS < 0.25 ? `
              <path d="M${ casRX - 2 } ${ fY(4) } Q${ casRX + 3 * dir } ${ fY(12) } ${ rx - 1 } ${ fY(16) }" fill="none" stroke="${ ink }" stroke-width="1.3"/>
              <path d="M${ casLX + 2 } ${ fY(4) } Q${ casLX - 3 * dir } ${ fY(12) } ${ lx + 1 } ${ fY(16) }" fill="none" stroke="${ ink }" stroke-width="1.3"/>
            ` : '' }
            <path d="M${ rotPartX + 4 * absC } ${ topY + 2 } Q${ casRX - 4 } ${ fY(-6) } ${ casRX - 3 } ${ fY(6) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.9"/>
          `;
          backBehind = `
            <path d="M${ casLX + 2 } ${ fY(10) }
                     C${ casLX - 6 } ${ shoulderY + 6 }, ${ casLX + 4 } ${ chestY + 12 }, ${ casLX - 2 } ${ casBottomY - 8 }
                     Q${ midX } ${ casBottomY + 6 } ${ casRX + 2 } ${ casBottomY - 8 }
                     C${ casRX - 4 } ${ chestY + 12 }, ${ casRX + 6 } ${ shoulderY + 6 }, ${ casRX - 2 } ${ fY(10) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.8"/>
          `;
        }
        break;
      }

      case 'crown_braid': {
        const crownTopY = topY - 3.5 * headLenScale;
        const coronetH = 7.0 * headLenScale;

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ crownTopY + coronetH * 0.35 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.0 }, ${ rx + 3 } ${ topY + 2 }, ${ rx + 1 } ${ fY(4) }
                     Q${ rx } ${ fY(12) } ${ rx } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx } ${ neckTopY + 5 }
                     Q${ lx } ${ fY(12) } ${ lx - 1 } ${ fY(4) }
                     C${ lx - 3 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.0 }, ${ midX } ${ crownTopY + coronetH * 0.35 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <ellipse cx="${ midX }" cy="${ neckTopY + 4 }" rx="${ 8.0 * headWidScale }" ry="${ 6.5 * headLenScale }"
                     fill="${ hair.base }" stroke="${ ink }" stroke-width="1.6"/>
            <path d="M${ midX - 5 } ${ neckTopY + 4 } Q${ midX } ${ neckTopY } ${ midX + 5 } ${ neckTopY + 4 } Q${ midX } ${ neckTopY + 8 } ${ midX - 5 } ${ neckTopY + 4 }"
                  fill="none" stroke="${ hair.shadow }" stroke-width="1.3"/>
            <!-- Braided coronet looping across occiput -->
            <path d="M${ lx + 1 } ${ fY(0) } Q${ midX } ${ fY(-4) } ${ rx - 1 } ${ fY(0) }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="2.2"/>
            <circle cx="${ midX }" cy="${ neckTopY + 4 }" r="2.2" fill="#eab308" stroke="${ ink }" stroke-width="0.8"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-10.5)) }
                     Q${ profBackX } ${ neckTopY + 4 } ${ profNapeX } ${ neckTopY + 4 }
                     Q${ profEarX } ${ neckTopY + 4 } ${ profEarX - 1 * dir } ${ fY(4) }
                     Q${ profEarX + 2 * dir } ${ fY(0) } ${ profForeheadX } ${ fY(-10.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <!-- Coronet braid band encircling crown in profile -->
            <path d="M${ profForeheadX } ${ fY(-9.5) } Q${ cx } ${ crownTopY + 2 } ${ profBackX + 2 * dir } ${ fY(2) }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="2.2"/>
            <ellipse cx="${ profNapeX }" cy="${ neckTopY + 3 }" rx="5.5" ry="4.5" fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.4"/>
            <circle cx="${ profNapeX }" cy="${ neckTopY + 3 }" r="2.0" fill="#eab308" stroke="${ ink }" stroke-width="0.8"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ crownTopY + coronetH * 0.4 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.0 }, ${ rx + 2 } ${ topY + 2 }, ${ rx + 1 } ${ fY(4) }
                     Q${ rx + 0.5 } ${ fY(0) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ rotPartX } ${ fY(-14.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 0.5 } ${ fY(0) } ${ lx - 1 } ${ fY(4) }
                     C${ lx - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.0 }, ${ rotApexX } ${ crownTopY + coronetH * 0.4 }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.6"/>
            <path d="M${ lx - 1 } ${ fY(-10) }
                     Q${ rotApexX } ${ crownTopY } ${ rx + 1 } ${ fY(-10) }
                     L${ rx + 2 } ${ fY(-10) + coronetH }
                     Q${ rotApexX } ${ crownTopY + coronetH + 1 } ${ lx - 2 } ${ fY(-10) + coronetH }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ lx + 4 } ${ fY(-8) } L${ lx + 8 } ${ fY(-11) } L${ lx + 12 } ${ fY(-8) }
                     L${ lx + 16 } ${ fY(-12) } L${ lx + 20 } ${ fY(-8.5) }
                     L${ midX } ${ crownTopY + 2.5 }
                     L${ rx - 20 } ${ fY(-8.5) } L${ rx - 16 } ${ fY(-12) }
                     L${ rx - 12 } ${ fY(-8) } L${ rx - 8 } ${ fY(-11) } L${ rx - 4 } ${ fY(-8) }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.4"/>
          `;
          if (absS > 0.30) {
            const farX = s > 0 ? lx : rx;
            const farSign = s > 0 ? -1 : 1;
            backBehind = `
              <path d="M${ midX } ${ topY }
                       C${ farX + 2 * farSign } ${ topY + 2 }, ${ farX + 1 * farSign } ${ fY(4) }, ${ farX } ${ neckTopY + 4 }
                       L${ cx + farSign * 3 } ${ neckTopY + 4 }
                       Q${ cx } ${ fY(8) } ${ midX } ${ topY }
                       Z"
                    fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.6"/>
            `;
          }
        }
        break;
      }

      case 'warrior_flow': {
        const wLX = lx - 4.5 * headWidScale;
        const wRX = rx + 4.5 * headWidScale;
        const wBottomY = neckBaseY + 6;

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ wRX + 2 } ${ topY + 2 }, ${ wRX } ${ fY(4) }
                     Q${ wRX + 1 } ${ fY(12) } ${ rx + 2 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 2 } ${ neckTopY + 5 }
                     Q${ wLX - 1 } ${ fY(12) } ${ wLX } ${ fY(4) }
                     C${ wLX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          backOver = `
            <path d="M${ wLX + 1 } ${ fY(4) }
                     C${ wLX - 3 } ${ fY(12) }, ${ wLX + 2 } ${ wBottomY + 4 }, ${ cx } ${ wBottomY + 6 }
                     C${ wRX - 2 } ${ wBottomY + 4 }, ${ wRX + 3 } ${ fY(12) }, ${ wRX - 1 } ${ fY(4) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ cx }" y1="${ topY + 3 }" x2="${ cx }" y2="${ wBottomY + 3 }" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ wLX + 5 } ${ fY(8) } Q${ cx - 8 } ${ neckTopY + 6 } ${ cx - 3 } ${ wBottomY + 1 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.85"/>
            <path d="M${ wRX - 5 } ${ fY(8) } Q${ cx + 8 } ${ neckTopY + 6 } ${ cx + 2 } ${ wBottomY + 1 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.85"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.0)) }
                     Q${ profBackX } ${ wBottomY } ${ profNapeX - 2 * dir } ${ wBottomY + 2 }
                     Q${ profEarX } ${ wBottomY } ${ profEarX - 1 * dir } ${ fY(6) }
                     Q${ profEarX + 2 * dir } ${ fY(0) } ${ profForeheadX } ${ fY(-11.0) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 2 } Q${ profBackX + 4 * dir } ${ fY(4) } ${ profBackX + 2 * dir } ${ wBottomY - 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.85"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ wRX + 2 } ${ topY + 2 }, ${ wRX } ${ fY(6) }
                     Q${ rx + 1 } ${ fY(1) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ rotPartX } ${ fY(-14.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 1 } ${ fY(1) } ${ wLX } ${ fY(6) }
                     C${ wLX - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotApexX - 3 * dir } ${ topY + 2 } Q${ wRX - 2 } ${ fY(-6) } ${ wRX } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.85"/>
            <path d="M${ rotApexX + 3 * dir } ${ topY + 2 } Q${ wLX + 2 } ${ fY(-6) } ${ wLX } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.85"/>
          `;
          backBehind = `
            <path d="M${ wLX + 1 } ${ fY(8) }
                     Q${ cx } ${ wBottomY + 5 } ${ wRX - 1 } ${ fY(8) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.6"/>
          `;
        }
        break;
      }

      case 'archers_crop': {
        const bangsY = fY(-12.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ rx + 3 } ${ topY + 2 }, ${ rx + 2 } ${ fY(4) }
                     Q${ rx + 1 } ${ fY(10) } ${ rx } ${ neckTopY + 4 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx } ${ neckTopY + 4 }
                     Q${ lx - 1 } ${ fY(10) } ${ lx - 2 } ${ fY(4) }
                     C${ lx - 3 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ midX - 6 } ${ topY + 3 } Q${ midX } ${ topY + 1.5 } ${ midX + 6 } ${ topY + 3 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.85"/>
            <path d="M${ lx + 3 } ${ neckTopY + 3 } Q${ midX } ${ neckTopY + 6 } ${ rx - 3 } ${ neckTopY + 3 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.3"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, bangsY) }
                     Q${ profBackX } ${ neckTopY + 4 } ${ profNapeX } ${ neckTopY + 4 }
                     Q${ profEarX } ${ neckTopY + 4 } ${ profEarX - 1 * dir } ${ fY(3) }
                     Q${ profEarX + 2 * dir } ${ fY(-2) } ${ profForeheadX } ${ bangsY }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 2 } Q${ cx + 4 * dir } ${ topY + 1 } ${ cx + 8 * dir } ${ topY + 2.5 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rx + 2 } ${ topY + 2 }, ${ rx + 1 } ${ fY(4) }
                     Q${ rx } ${ fY(-2) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ rotPartX } ${ bangsY } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx } ${ fY(-2) } ${ lx - 1 } ${ fY(4) }
                     C${ lx - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotPartX - 6 * absC } ${ topY + 0.5 } L${ rotPartX - 3 * absC } ${ topY - 2.5 } L${ rotPartX } ${ topY + 0.5 } L${ rotPartX + 3 * absC } ${ topY - 2.5 } L${ rotPartX + 6 * absC } ${ topY + 0.5 }"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.4"/>
            <path d="M${ rotApexX - 8 * absC } ${ topY + 3 } Q${ rotApexX } ${ topY + 1.5 } ${ rotApexX + 8 * absC } ${ topY + 3 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
          `;
        }
        break;
      }

      case 'lake_waves': {
        const lkW_LX = lx - 7.0 * headWidScale;
        const lkW_RX = rx + 7.0 * headWidScale;
        const lkW_BottomY = chestY + 14;
        const partBottomY = fY(-15.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ lkW_RX + 2 } ${ topY + 2 }, ${ lkW_RX } ${ fY(4) }
                     Q${ lkW_RX + 1 } ${ fY(12) } ${ rx + 3 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 3 } ${ neckTopY + 5 }
                     Q${ lkW_LX - 1 } ${ fY(12) } ${ lkW_LX } ${ fY(4) }
                     C${ lkW_LX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          backOver = `
            <path d="M${ lkW_LX } ${ fY(4) }
                     C${ lkW_LX - 5 } ${ fY(12) }, ${ lkW_LX + 2 } ${ lkW_BottomY }, ${ midX } ${ lkW_BottomY + 5 }
                     C${ lkW_RX - 2 } ${ lkW_BottomY }, ${ lkW_RX + 5 } ${ fY(12) }, ${ lkW_RX } ${ fY(4) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.9"/>
            <path d="M${ lkW_LX + 6 } ${ fY(8) } Q${ midX } ${ shoulderY + 8 } ${ lkW_RX - 6 } ${ fY(8) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.7" opacity="0.85"/>
            <path d="M${ midX } ${ topY + 3 } Q${ midX } ${ shoulderY + 6 } ${ midX } ${ lkW_BottomY + 2 }" stroke="${ hair.deepShadow }" stroke-width="1.4"/>
            <path d="M${ lkW_LX + 5 } ${ fY(14) } Q${ lkW_LX + 6 } ${ shoulderY + 8 } ${ midX - 8 } ${ lkW_BottomY }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ lkW_RX - 5 } ${ fY(14) } Q${ lkW_RX - 6 } ${ shoulderY + 8 } ${ midX + 8 } ${ lkW_BottomY }" fill="none" stroke="${ hair.shadow }" stroke-width="1.4"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX } ${ lkW_BottomY } ${ profNapeX - 3 * dir } ${ lkW_BottomY + 2 }
                     Q${ profEarX } ${ lkW_BottomY } ${ profEarX - 1 * dir } ${ fY(8) }
                     Q${ profEarX + 3 * dir } ${ fY(2) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 3 } Q${ profBackX + 5 * dir } ${ fY(6) } ${ profBackX + 3 * dir } ${ lkW_BottomY - 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.8" opacity="0.85"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ lkW_RX + 2 } ${ topY + 2 }, ${ lkW_RX } ${ fY(6) }
                     Q${ lkW_RX + 2 * dir } ${ fY(14) } ${ lkW_RX - 2 } ${ fY(18) }
                     Q${ rx + 1 } ${ fY(2) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 1 } ${ fY(2) } ${ lkW_LX + 2 } ${ fY(18) }
                     Q${ lkW_LX - 2 * dir } ${ fY(14) } ${ lkW_LX } ${ fY(6) }
                     C${ lkW_LX - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotPartX + 3 * absC } ${ topY + 1 } Q${ lkW_RX - 2 } ${ fY(-6) } ${ lkW_RX - 3 } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="2.0" opacity="0.9"/>
            <path d="M${ rotPartX - 3 * absC } ${ topY + 1 } Q${ lkW_LX + 2 } ${ fY(-6) } ${ lkW_LX + 3 } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="2.0" opacity="0.9"/>
          `;
          backBehind = `
            <path d="M${ lkW_LX } ${ fY(10) }
                     C${ lkW_LX - 5 } ${ shoulderY + 2 }, ${ lkW_LX + 4 } ${ lkW_BottomY }, ${ midX } ${ lkW_BottomY + 4 }
                     C${ lkW_RX - 4 } ${ lkW_BottomY }, ${ lkW_RX + 5 } ${ shoulderY + 2 }, ${ lkW_RX } ${ fY(10) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.8"/>
          `;
        }
        break;
      }

      case 'noble_chignon': {
        const partBottomY = fY(-15.0);
        const chignonR = 7.5 * headWidScale;

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ rx + 3 } ${ topY + 2 }, ${ rx + 2 } ${ fY(4) }
                     Q${ rx + 1 } ${ fY(12) } ${ rx } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx } ${ neckTopY + 5 }
                     Q${ lx - 1 } ${ fY(12) } ${ lx - 2 } ${ fY(4) }
                     C${ lx - 3 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ midX }" y1="${ topY - 0.5 }" x2="${ midX }" y2="${ neckTopY + 2 }" stroke="${ hair.shadow }" stroke-width="1.3"/>
            <g>
              <circle cx="${ midX }" cy="${ neckTopY + 4 }" r="${ chignonR }" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
              <path d="M${ midX - chignonR * 0.7 } ${ neckTopY + 4 }
                       C${ midX } ${ neckTopY + 4 - chignonR * 0.8 }, ${ midX } ${ neckTopY + 4 + chignonR * 0.8 }, ${ midX + chignonR * 0.7 } ${ neckTopY + 4 }"
                    fill="none" stroke="${ hair.shadow }" stroke-width="1.3"/>
              <circle cx="${ midX }" cy="${ neckTopY + 4 }" r="2.4" fill="#eab308" stroke="${ ink }" stroke-width="0.8"/>
            </g>
          `;
        } else if (isProfile) {
          const profChignonX = profNapeX - 2.5 * dir;
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX } ${ neckTopY + 4 } ${ profNapeX } ${ neckTopY + 4 }
                     Q${ profEarX } ${ neckTopY + 4 } ${ profEarX - 1 * dir } ${ fY(4) }
                     Q${ profEarX + 2 * dir } ${ fY(0) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <g>
              <circle cx="${ profChignonX }" cy="${ neckTopY + 3 }" r="${ chignonR }" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
              <path d="M${ profChignonX - chignonR * 0.6 } ${ neckTopY + 3 }
                       Q${ profChignonX } ${ neckTopY + 3 - chignonR * 0.6 } ${ profChignonX + chignonR * 0.6 } ${ neckTopY + 3 }"
                    fill="none" stroke="${ hair.shadow }" stroke-width="1.3"/>
              <circle cx="${ profChignonX }" cy="${ neckTopY + 3 }" r="2.2" fill="#eab308" stroke="${ ink }" stroke-width="0.8"/>
            </g>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rx + 2 } ${ topY + 2 }, ${ rx + 1 } ${ fY(4) }
                     Q${ rx } ${ fY(-2) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx } ${ fY(-2) } ${ lx - 1 } ${ fY(4) }
                     C${ lx - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ rotApexX }" y1="${ topY - 1.0 }" x2="${ rotPartX }" y2="${ partBottomY }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M${ rotApexX + 3 * dir } ${ topY + 2 } Q${ rx - 2 } ${ fY(-8) } ${ rx - 1 } ${ fY(2) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
            <path d="M${ rotApexX - 3 * dir } ${ topY + 2 } Q${ lx + 2 } ${ fY(-8) } ${ lx + 1 } ${ fY(2) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
          `;
          if (absS > 0.4) {
            const chignonX = midX - s * crRx * 0.45;
            crown += `
              <g>
                <circle cx="${ chignonX }" cy="${ neckTopY + 3 }" r="${ chignonR }" fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
                <circle cx="${ chignonX }" cy="${ neckTopY + 3 }" r="2.2" fill="#eab308" stroke="${ ink }" stroke-width="0.8"/>
              </g>
            `;
          }
        }
        break;
      }

      case 'maiden_tresses': {
        const mT_LX = lx - 4.5 * headWidScale;
        const mT_RX = rx + 4.5 * headWidScale;
        const mT_BottomY = chestY + 12;
        const partBottomY = fY(-15.0);

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ mT_RX + 2 } ${ topY + 2 }, ${ mT_RX } ${ fY(4) }
                     Q${ mT_RX + 1 } ${ fY(12) } ${ rx + 2 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 2 } ${ neckTopY + 5 }
                     Q${ mT_LX - 1 } ${ fY(12) } ${ mT_LX } ${ fY(4) }
                     C${ mT_LX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          backOver = `
            <path d="M${ mT_LX } ${ fY(4) }
                     L${ mT_LX - 1 } ${ mT_BottomY }
                     Q${ cx } ${ mT_BottomY + 4 } ${ mT_RX + 1 } ${ mT_BottomY }
                     L${ mT_RX } ${ fY(4) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ cx }" y1="${ topY + 2 }" x2="${ cx }" y2="${ mT_BottomY + 2 }" stroke="${ hair.shadow }" stroke-width="1.4"/>
            <path d="M${ mT_LX + 5 } ${ fY(8) } L${ mT_LX + 4 } ${ mT_BottomY - 2 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.85"/>
            <path d="M${ mT_RX - 5 } ${ fY(8) } L${ mT_RX - 4 } ${ mT_BottomY - 2 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.85"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     L${ profBackX } ${ mT_BottomY }
                     Q${ profNapeX } ${ mT_BottomY + 2 } ${ profNapeX - 1 * dir } ${ mT_BottomY }
                     L${ profNapeX - 1 * dir } ${ neckTopY + 4 }
                     Q${ profEarX } ${ neckTopY + 4 } ${ profEarX - 1 * dir } ${ fY(6) }
                     Q${ profEarX + 2 * dir } ${ fY(1) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 2 } Q${ profBackX + 4 * dir } ${ fY(4) } ${ profBackX + 2 * dir } ${ mT_BottomY - 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.6" opacity="0.8"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rx + 2 } ${ topY + 2 }, ${ rx + 1 } ${ fY(6) }
                     Q${ rx + 0.5 } ${ fY(1) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ (rotTempleR + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotPartX } ${ partBottomY }
                     Q${ (rotTempleL + rotPartX) * 0.5 } ${ fY(-13.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 0.5 } ${ fY(1) } ${ lx - 1 } ${ fY(6) }
                     C${ lx - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                   fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ rotApexX }" y1="${ topY - 1.0 }" x2="${ rotPartX }" y2="${ partBottomY }" stroke="${ ink }" stroke-width="1.3"/>
            <path d="M${ rotApexX + 3 * dir } ${ topY + 2 } Q${ rx - 2 } ${ fY(-8) } ${ rx - 1 } ${ fY(4) }" fill="none" stroke="${ hair.highlight }" stroke-width="1.5" opacity="0.8"/>
          `;
          backBehind = `
            <path d="M${ mT_LX + 2 } ${ fY(8) }
                     L${ mT_LX } ${ mT_BottomY }
                     Q${ cx } ${ mT_BottomY + 3 } ${ mT_RX } ${ mT_BottomY }
                     L${ mT_RX - 2 } ${ fY(8) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.7"/>
          `;
        }
        break;
      }

      case 'shieldmaiden_braid': {
        const smLX = lx - 5.0 * headWidScale;
        const smRX = rx + 5.0 * headWidScale;
        const smBottomY = shoulderY + 12;

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ smRX + 2 } ${ topY + 2 }, ${ smRX } ${ fY(4) }
                     Q${ smRX + 1 } ${ fY(12) } ${ rx + 2 } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx - 2 } ${ neckTopY + 5 }
                     Q${ smLX - 1 } ${ fY(12) } ${ smLX } ${ fY(4) }
                     C${ smLX - 2 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          backOver = `
            <path d="M${ smLX + 1 } ${ fY(4) }
                     C${ smLX - 2 } ${ fY(10) }, ${ smLX + 1 } ${ smBottomY + 2 }, ${ cx } ${ smBottomY + 5 }
                     C${ smRX - 1 } ${ smBottomY + 2 }, ${ smRX + 2 } ${ fY(10) }, ${ smRX - 1 } ${ fY(4) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <line x1="${ cx }" y1="${ topY + 2 }" x2="${ cx }" y2="${ smBottomY + 2 }" stroke="${ hair.shadow }" stroke-width="1.5"/>
            <!-- Viking braid plait down back -->
            <path d="M${ cx - 3 } ${ topY + 3 } L${ cx + 3 } ${ topY + 7 } L${ cx - 3 } ${ topY + 11 } L${ cx + 3 } ${ topY + 15 } L${ cx - 3 } ${ topY + 19 } L${ cx } ${ smBottomY }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="2.2"/>
            <path d="M${ smLX + 5 } ${ fY(8) } Q${ cx - 8 } ${ shoulderY + 4 } ${ cx - 3 } ${ smBottomY + 2 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.3"/>
            <path d="M${ smRX - 5 } ${ fY(8) } Q${ cx + 8 } ${ shoulderY + 4 } ${ cx + 3 } ${ smBottomY + 2 }" fill="none" stroke="${ hair.shadow }" stroke-width="1.3"/>
          `;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.0)) }
                     Q${ profBackX } ${ smBottomY } ${ profNapeX - 2 * dir } ${ smBottomY }
                     Q${ profEarX } ${ smBottomY } ${ profEarX - 1 * dir } ${ fY(6) }
                     Q${ profEarX + 2 * dir } ${ fY(0) } ${ profForeheadX } ${ fY(-11.0) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ cx } ${ topY + 2 } Q${ profBackX + 3 * dir } ${ fY(4) } ${ profBackX + 1 * dir } ${ smBottomY - 4 }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.6"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ smRX + 2 } ${ topY + 2 }, ${ smRX } ${ fY(6) }
                     Q${ rx + 0.5 } ${ fY(0) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ rotPartX } ${ fY(-14.5) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx - 0.5 } ${ fY(0) } ${ smLX } ${ fY(6) }
                     C${ smLX - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotPartX - 2.5 * absC } ${ topY - 0.5 } L${ rotPartX + 2.5 * absC } ${ topY + 2 } L${ rotPartX - 2.5 * absC } ${ topY + 5 } L${ rotPartX + 2.5 * absC } ${ topY + 8 } L${ rotPartX } ${ fY(-13.0) }"
                  fill="none" stroke="${ hair.highlight }" stroke-width="1.5"/>
          `;
          backBehind = `
            <path d="M${ smLX + 1 } ${ fY(8) }
                     Q${ cx } ${ smBottomY + 5 } ${ smRX - 1 } ${ fY(8) }
                     Z"
                  fill="${ hair.shadow }" stroke="${ ink }" stroke-width="1.6"/>
          `;
        }
        break;
      }

      case 'warrior_braid': {
        const plaitBottomY = chestY + 10;

        if (isRear) {
          crown = `
            <path d="M${ midX } ${ topY - 1.2 }
                     C${ midX + crRx * 0.6 } ${ topY - 1.2 }, ${ rx + 3 } ${ topY + 2 }, ${ rx + 2 } ${ fY(4) }
                     Q${ rx + 1 } ${ fY(12) } ${ rx } ${ neckTopY + 5 }
                     Q${ midX } ${ neckTopY + 7 } ${ lx } ${ neckTopY + 5 }
                     Q${ lx - 1 } ${ fY(12) } ${ lx - 2 } ${ fY(4) }
                     C${ lx - 3 } ${ topY + 2 }, ${ midX - crRx * 0.6 } ${ topY - 1.2 }, ${ midX } ${ topY - 1.2 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
          `;
          const pLen = plaitBottomY - (neckTopY + 2);
          const pLinks = 6;
          const linkH = pLen / pLinks;
          const pW = 4.2 * headWidScale;
          let plaitSvg = '';
          for (let i = 0; i < pLinks; i++) {
            const ly = neckTopY + 2 + i * linkH + linkH * 0.5;
            const alternateX = midX + (i % 2 === 0 ? 0.9 : -0.9);
            plaitSvg += `
              <ellipse cx="${ alternateX }" cy="${ ly }" rx="${ pW }" ry="${ linkH * 0.65 }"
                       fill="${ i % 2 === 0 ? hair.base : hair.shadow }" stroke="${ ink }" stroke-width="1.2"/>
              ${ i % 2 === 1 ? `
                <line x1="${ alternateX - pW + 0.5 }" y1="${ ly - 1.5 }" x2="${ alternateX + pW - 0.5 }" y2="${ ly + 1.5 }" stroke="#78350f" stroke-width="1.4"/>
              ` : '' }
            `;
          }
          plaitSvg += `
            <ellipse cx="${ midX }" cy="${ plaitBottomY }" rx="${ pW * 0.7 }" ry="2" fill="#78350f" stroke="${ ink }" stroke-width="1.0"/>
            <path d="M${ midX - 2 } ${ plaitBottomY + 1 } L${ midX } ${ plaitBottomY + 6 } L${ midX + 2 } ${ plaitBottomY + 1 } Z"
                  fill="${ hair.deepShadow }" stroke="${ ink }" stroke-width="1.0"/>
          `;
          backOver = `<g>${ plaitSvg }</g>`;
        } else if (isProfile) {
          crown = `
            <path d="${ profileCrownArchD(profForeheadX, fY(-11.5)) }
                     Q${ profBackX } ${ neckTopY + 4 } ${ profNapeX } ${ neckTopY + 4 }
                     Q${ profEarX } ${ neckTopY + 4 } ${ profEarX - 1 * dir } ${ fY(4) }
                     Q${ profEarX + 2 * dir } ${ fY(0) } ${ profForeheadX } ${ fY(-11.5) }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <ellipse cx="${ profNapeX }" cy="${ neckTopY + 3 }" rx="3.5" ry="3.5" fill="#78350f" stroke="${ ink }" stroke-width="1.2"/>
            <path d="M${ profNapeX } ${ neckTopY + 4 }
                     Q${ profNapeX - 2 * dir } ${ fY(12) } ${ profNapeX - 1 * dir } ${ plaitBottomY }"
                  fill="none" stroke="${ hair.shadow }" stroke-width="4.0"/>
            <path d="M${ profNapeX } ${ neckTopY + 4 }
                     Q${ profNapeX - 2 * dir } ${ fY(12) } ${ profNapeX - 1 * dir } ${ plaitBottomY }"
                  fill="none" stroke="${ ink }" stroke-width="1.3"/>
          `;
        } else {
          crown = `
            <path d="M${ rotApexX } ${ topY - 1.0 }
                     C${ rotApexX + crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rx + 2 } ${ topY + 2 }, ${ rx + 1 } ${ fY(4) }
                     Q${ rx } ${ fY(-2) } ${ rotTempleR } ${ fY(-9.5) }
                     Q${ rotPartX } ${ fY(-15.0) } ${ rotTempleL } ${ fY(-9.5) }
                     Q${ lx } ${ fY(-2) } ${ lx - 1 } ${ fY(4) }
                     C${ lx - 2 } ${ topY + 2 }, ${ rotApexX - crRx * 0.5 * absC } ${ topY - 1.2 }, ${ rotApexX } ${ topY - 1.0 }
                     Z"
                  fill="${ hair.base }" stroke="${ ink }" stroke-width="1.8"/>
            <path d="M${ rotPartX - 3 * absC } ${ topY + 1.5 } Q${ rotPartX } ${ topY + 0.5 } ${ rotPartX + 3 * absC } ${ topY + 1.5 }" fill="none" stroke="${ hair.highlight }" stroke-width="1.4" opacity="0.8"/>
          `;
          if (absS > 0.30) {
            const backDir = s > 0 ? -1 : 1;
            const backX = cx + crRx * backDir;
            const skullBack = `
              <path d="M${ midX } ${ topY - 1.2 }
                       C${ cx } ${ topY - 1.2 }, ${ backX } ${ topY + 2 }, ${ backX } ${ fY(4) }
                       Q${ backX } ${ neckTopY + 4 } ${ cx } ${ neckTopY + 5 }
                       L${ midX } ${ topY - 1.2 }
                       Z"
                     fill="${ hair.base }" stroke="${ ink }" stroke-width="1.6"/>
            `;
            let plaitSvg = '';
            if (absS > 0.45) {
              const plaitX = midX - s * crRx * 0.4;
              const pLen = plaitBottomY - (neckTopY + 2);
              const pLinks = 5;
              const linkH = pLen / pLinks;
              const pW = 3.8 * headWidScale;
              for (let i = 0; i < pLinks; i++) {
                const ly = neckTopY + 2 + i * linkH + linkH * 0.5;
                plaitSvg += `
                  <ellipse cx="${ plaitX }" cy="${ ly }" rx="${ pW }" ry="${ linkH * 0.65 }"
                           fill="${ i % 2 === 0 ? hair.base : hair.shadow }" stroke="${ ink }" stroke-width="1.1"/>
                `;
              }
            }
            backBehind = `<g>${ skullBack }${ plaitSvg }</g>`;
          }
        }
        break;
      }
    }

    return { backBehind, backOver, crown, frontChest };
  }

  function getClothingCardThumbnailSvg(styleId, primaryColor, secondaryColor) {
    const prim = deriveClothingPalette(primaryColor || '#831843');
    const sec = deriveClothingPalette(secondaryColor || '#eab308');
    const ink = '#1a1614';

    if (styleId === 'studio_undergarments') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <path d="M12 12 Q18 10 24 12 L23 16 Q18 17 13 16 Z" fill="${ sec.base }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M12 21 Q18 20 24 21 L23 26 Q18 28 13 26 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
        </svg>
      `;
    }

    if (styleId === 'bliaut_and_surcoat' || styleId === 'guinevere_court_gown') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <path d="M13 8 L23 8 L22 17 L28 32 L8 32 L14 17 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M8 32 Q18 30 28 32" stroke="${ sec.base }" stroke-width="2.0"/>
          <path d="M13 18 Q18 21 23 18" stroke="${ sec.base }" stroke-width="1.6"/>
          <path d="M14 8 Q18 11 22 8" stroke="${ sec.base }" stroke-width="1.4"/>
          <path d="M13 9 L6 19 Q10 20 13 16" fill="${ prim.shadow }" stroke="${ ink }" stroke-width="1.1"/>
          <path d="M23 9 L30 19 Q26 20 23 16" fill="${ prim.shadow }" stroke="${ ink }" stroke-width="1.1"/>
        </svg>
      `;
    }

    if (styleId === 'monastic_habit_cowl') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <path d="M13 9 L23 9 L22 18 L26 32 L10 32 L14 18 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M10 8 Q18 6 26 8 L24 16 Q18 19 12 16 Z" fill="${ prim.shadow }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M13 19 Q18 20 23 19" stroke="${ sec.base }" stroke-width="1.6"/>
          <line x1="20" y1="19" x2="20" y2="27" stroke="${ sec.base }" stroke-width="1.4"/>
        </svg>
      `;
    }

    if (styleId === 'medieval_nun_habit') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <!-- Habit body -->
          <path d="M12 9 L24 9 L26 32 L10 32 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
          <!-- Front hanging scapular -->
          <path d="M14 9 L22 9 L21 32 L15 32 Z" fill="${ prim.shadow }" stroke="${ ink }" stroke-width="1.0"/>
          <!-- Draped black veil falling behind shoulders -->
          <path d="M9 7 Q18 4 27 7 L29 18 Q27 20 25 18 L24 9 L12 9 L11 18 Q9 20 7 18 Z" fill="${ prim.deepShadow || '#09090b' }" stroke="${ ink }" stroke-width="1.1"/>
          <!-- Crisp white wimple -->
          <path d="M12 8 Q18 6 24 8 L22 15 Q18 17 14 15 Z" fill="${ sec.base || '#f8fafc' }" stroke="${ ink }" stroke-width="1.1"/>
          <!-- White knotted cincture cord -->
          <path d="M12 18 Q18 20 24 18" stroke="${ sec.base || '#f8fafc' }" stroke-width="1.6"/>
          <line x1="20" y1="18" x2="20" y2="26" stroke="${ sec.base || '#f8fafc' }" stroke-width="1.4"/>
        </svg>
      `;
    }

    if (styleId === 'knight_aketon_mail' || styleId === 'pendragon_surcoat_chainmail') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <path d="M10 9 L26 9 L28 32 L8 32 Z" fill="${ sec.shadow }" opacity="0.6"/>
          <path d="M12 8 L24 8 L23 17 L25 27 L11 27 L13 17 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M12 18 L24 18" stroke="${ sec.base }" stroke-width="2.0"/>
          <line x1="18" y1="21" x2="18" y2="27" stroke="${ ink }" stroke-width="1.2"/>
          <circle cx="18" cy="13" r="2.5" fill="${ sec.base }"/>
        </svg>
      `;
    }

    if (styleId === 'merlin_sorcerer_robes' || styleId === 'morgan_shadow_kirtle') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <path d="M12 7 L24 7 L28 32 L8 32 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M12 9 L4 22 Q10 24 13 17" fill="${ prim.shadow }" stroke="${ ink }" stroke-width="1.1"/>
          <path d="M24 9 L32 22 Q26 24 23 17" fill="${ prim.shadow }" stroke="${ ink }" stroke-width="1.1"/>
          <path d="M8 32 Q18 30 28 32" stroke="${ sec.base }" stroke-width="2.2"/>
          <circle cx="18" cy="14" r="2" fill="${ sec.base }"/>
        </svg>
      `;
    }

    if (styleId === 'winter_gardecorps_fur' || styleId === 'green_knight_tunic_cloak') {
      return `
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
          <rect width="36" height="36" rx="6" fill="#151926"/>
          <path d="M10 8 L26 8 L28 31 L8 31 Z" fill="${ prim.shadow }"/>
          <path d="M12 9 L24 9 L23 18 L25 28 L11 28 L13 18 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
          <path d="M11 8 Q18 11 25 8 L24 13 Q18 15 12 13 Z" fill="${ sec.base }" stroke="${ ink }" stroke-width="1.1"/>
          <path d="M11 28 L25 28" stroke="${ sec.base }" stroke-width="2.4"/>
        </svg>
      `;
    }

    // Default Tunic icon
    return `
      <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
        <rect width="36" height="36" rx="6" fill="#151926"/>
        <path d="M12 8 L24 8 L23 17 L26 26 L10 26 L13 17 Z" fill="${ prim.base }" stroke="${ ink }" stroke-width="1.2"/>
        <path d="M12 8 L8 16 L12 17" stroke="${ ink }" stroke-width="1.2"/>
        <path d="M24 8 L28 16 L24 17" stroke="${ ink }" stroke-width="1.2"/>
        <path d="M12 18 L24 18" stroke="${ sec.base }" stroke-width="1.8"/>
        <path d="M15 8 Q18 10 21 8" stroke="${ sec.base }" stroke-width="1.4"/>
      </svg>
    `;
  }

  /**
   * Deterministic 3D Rotational Vector Clothing Renderer for European BD / Ligne Claire
   * Wraps 3D anatomical slices (shoulderSlice, chestSlice, waistSlice, hipSlice, etc.)
   * and sits underneath the hair layers across all 24 angles (0° to 345°).
   */
  function getArmPose3D(sideSign, poseObj, c, s) {
    const isLeft = sideSign > 0;
    const p = poseObj || {};
    const flexion = Number(isLeft ? p.leftArmFlexion : p.rightArmFlexion) || 0;
    const extension = Number(isLeft ? p.leftArmExtension : p.rightArmExtension) || 0;
    const abductionRaw = Number(isLeft ? p.leftArmAbduction : p.rightArmAbduction) || 0;
    const adduction = Number(isLeft ? p.leftArmAdduction : p.rightArmAdduction) || 0;
    const legacyAngle = Number(isLeft ? p.leftArmAngle : p.rightArmAngle) || 0;
    const abduction = abductionRaw + legacyAngle;

    const elbowFlexion = Number(isLeft ? p.leftElbowFlexion : p.rightElbowFlexion) || 0;
    const elbowExtension = Number(isLeft ? p.leftElbowExtension : p.rightElbowExtension) || 0;
    const elbowPronation = Number(isLeft ? p.leftElbowPronation : p.rightElbowPronation) || 0;
    const elbowSupination = Number(isLeft ? p.leftElbowSupination : p.rightElbowSupination) || 0;

    const hasShoulder = Boolean(flexion || extension || abduction || adduction);
    const hasElbowBend = Boolean(elbowFlexion || elbowExtension);
    const hasElbowTwist = Boolean(elbowPronation || elbowSupination);
    const forearmTwistDeg = elbowPronation - elbowSupination;

    if (!hasShoulder && !hasElbowBend && !hasElbowTwist) {
      return {
        rotDeg: 0, lenScale: 1, elevDeg: 0, sz: 0,
        elbowRotDeg: 0, elbowLenScale: 1, elbowElevDeg: 0, elbowSz: 0,
        elbowSagDeg: 0, forearmTwistDeg: 0, hasElbowBend: false, hasElbowTwist: false
      };
    }

    const sagRad = ((flexion - extension) * Math.PI) / 180;
    const corRad = ((abduction - adduction) * Math.PI) / 180;
    const x1 = sideSign * Math.sin(corRad);
    const y1 = Math.cos(corRad);
    let vx = x1;
    let vy = y1 * Math.cos(sagRad);
    let vz = y1 * Math.sin(sagRad);
    const mag = Math.hypot(vx, vy, vz) || 1;
    vx /= mag;
    vy /= mag;
    vz /= mag;

    const projectVec = (x, y, z) => {
      const sx = x * c + z * s;
      const sy = y;
      const sz = -x * s + z * c;
      return {
        rotDeg: (Math.atan2(-sx, sy) * 180) / Math.PI,
        lenScale: Math.max(0.28, Math.min(1, Math.hypot(sx, sy))),
        elevDeg: (Math.acos(Math.max(-1, Math.min(1, y))) * 180) / Math.PI,
        sz
      };
    };

    const upper = projectVec(vx, vy, vz);
    if (!hasElbowBend) {
      return {
        ...upper,
        elbowRotDeg: upper.rotDeg,
        elbowLenScale: upper.lenScale,
        elbowElevDeg: upper.elevDeg,
        elbowSz: upper.sz,
        elbowSagDeg: 0,
        forearmTwistDeg,
        hasElbowBend: false,
        hasElbowTwist
      };
    }

    // Orthonormal anterior axis f perpendicular to upper arm vector u = (vx, vy, vz)
    let fx = 0;
    let fy = -Math.sin(sagRad);
    let fz = Math.cos(sagRad);
    const dotUF = vx * fx + vy * fy + vz * fz;
    fx -= dotUF * vx;
    fy -= dotUF * vy;
    fz -= dotUF * vz;
    const fMag = Math.hypot(fx, fy, fz);
    if (fMag > 1e-4) {
      fx /= fMag;
      fy /= fMag;
      fz /= fMag;
    } else {
      fx = 0; fy = 0; fz = 1;
    }

    const elbowSagDeg = elbowFlexion - elbowExtension;
    const elbowSagRad = (elbowSagDeg * Math.PI) / 180;
    const cosE = Math.cos(elbowSagRad);
    const sinE = Math.sin(elbowSagRad);
    let uvx = vx * cosE + fx * sinE;
    let uvy = vy * cosE + fy * sinE;
    let uvz = vz * cosE + fz * sinE;
    const uMag = Math.hypot(uvx, uvy, uvz) || 1;
    uvx /= uMag;
    uvy /= uMag;
    uvz /= uMag;

    const fore = projectVec(uvx, uvy, uvz);
    return {
      ...upper,
      elbowRotDeg: fore.rotDeg,
      elbowLenScale: fore.lenScale,
      elbowElevDeg: fore.elevDeg,
      elbowSz: fore.sz,
      elbowSagDeg,
      forearmTwistDeg,
      hasElbowBend: true,
      hasElbowTwist
    };
  }

  /**
   * 3D-projected Hip & Knee kinematics for a single leg (`sideSign` = +1 left, -1 right).
   */
  function getLegPose3D(sideSign, poseObj, c, s) {
    const isLeft = sideSign > 0;
    const p = poseObj || {};
    const hipFlexion = Number(isLeft ? p.leftHipFlexion : p.rightHipFlexion) || 0;
    const hipExtension = Number(isLeft ? p.leftHipExtension : p.rightHipExtension) || 0;
    const hipAbduction = Number(isLeft ? p.leftHipAbduction : p.rightHipAbduction) || 0;
    const hipAdduction = Number(isLeft ? p.leftHipAdduction : p.rightHipAdduction) || 0;

    const kneeFlexion = Number(isLeft ? p.leftKneeFlexion : p.rightKneeFlexion) || 0;
    const kneeExtension = Number(isLeft ? p.leftKneeExtension : p.rightKneeExtension) || 0;
    const kneeIntRot = Number(isLeft ? p.leftKneeIntRot : p.rightKneeIntRot) || 0;
    const kneeExtRot = Number(isLeft ? p.leftKneeExtRot : p.rightKneeExtRot) || 0;

    const hasHip = Boolean(hipFlexion || hipExtension || hipAbduction || hipAdduction);
    const hasKneeBend = Boolean(kneeFlexion || kneeExtension);
    const hasKneeTwist = Boolean(kneeIntRot || kneeExtRot);
    const shinTwistDeg = kneeIntRot - kneeExtRot;

    if (!hasHip && !hasKneeBend && !hasKneeTwist) {
      return {
        rotDeg: 0, lenScale: 1,
        kneeRotDeg: 0, kneeLenScale: 1,
        shinTwistDeg: 0, hasHip: false, hasKneeBend: false, hasKneeTwist: false
      };
    }

    const sagRad = ((hipFlexion - hipExtension) * Math.PI) / 180;
    const corRad = ((hipAbduction - hipAdduction) * Math.PI) / 180;
    const x1 = sideSign * Math.sin(corRad);
    const y1 = Math.cos(corRad);
    let vx = x1;
    let vy = y1 * Math.cos(sagRad);
    let vz = y1 * Math.sin(sagRad);
    const mag = Math.hypot(vx, vy, vz) || 1;
    vx /= mag; vy /= mag; vz /= mag;

    const projectVec = (x, y, z) => {
      const sx = x * c + z * s;
      const sy = y;
      return {
        rotDeg: (Math.atan2(-sx, sy) * 180) / Math.PI,
        lenScale: Math.max(0.28, Math.min(1, Math.hypot(sx, sy)))
      };
    };

    const thigh = projectVec(vx, vy, vz);
    if (!hasKneeBend) {
      return {
        ...thigh,
        kneeRotDeg: thigh.rotDeg,
        kneeLenScale: thigh.lenScale,
        shinTwistDeg,
        hasHip,
        hasKneeBend: false,
        hasKneeTwist
      };
    }

    // Knee flexion bends the lower leg posteriorly (-Z relative to thigh)
    let fx = 0;
    let fy = -Math.sin(sagRad);
    let fz = Math.cos(sagRad);
    const dot = vx * fx + vy * fy + vz * fz;
    fx -= dot * vx; fy -= dot * vy; fz -= dot * vz;
    const fMag = Math.hypot(fx, fy, fz);
    if (fMag > 1e-4) { fx /= fMag; fy /= fMag; fz /= fMag; }
    else { fx = 0; fy = 0; fz = 1; }

    const kneeSagRad = (-(kneeFlexion - kneeExtension) * Math.PI) / 180;
    const cosK = Math.cos(kneeSagRad);
    const sinK = Math.sin(kneeSagRad);
    let svx = vx * cosK + fx * sinK;
    let svy = vy * cosK + fy * sinK;
    let svz = vz * cosK + fz * sinK;
    const sMag = Math.hypot(svx, svy, svz) || 1;
    svx /= sMag; svy /= sMag; svz /= sMag;

    const shin = projectVec(svx, svy, svz);
    return {
      ...thigh,
      kneeRotDeg: shin.rotDeg,
      kneeLenScale: shin.lenScale,
      shinTwistDeg,
      hasHip,
      hasKneeBend: true,
      hasKneeTwist
    };
  }

  function buildArmTransformAttr(rotDeg, lenScale, px, py) {
    if (!rotDeg && Math.abs(lenScale - 1) < 0.002) return '';
    return `transform="translate(${px.toFixed(2)}, ${py.toFixed(2)}) rotate(${rotDeg.toFixed(2)}) scale(1, ${lenScale.toFixed(3)}) translate(${(-px).toFixed(2)}, ${(-py).toFixed(2)})"`;
  }

  function transformPoint2D(x, y, px, py, rotDeg, lenScale) {
    const rad = (rotDeg * Math.PI) / 180;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const dx = x - px;
    const dy = (y - py) * lenScale;
    return {
      x: px + dx * cosR - dy * sinR,
      y: py + dx * sinR + dy * cosR
    };
  }

  function buildForearmTransformAttr(rotDeg, lenScale, targetX, targetY, pivotX, pivotY) {
    return `transform="translate(${targetX.toFixed(2)}, ${targetY.toFixed(2)}) rotate(${rotDeg.toFixed(2)}) scale(1, ${lenScale.toFixed(3)}) translate(${(-pivotX).toFixed(2)}, ${(-pivotY).toFixed(2)})"`;
  }

  function buildCharacterClothingSvg(styleId, primaryColor, secondaryColor, ctx) {
    if (!styleId || styleId === 'none' || styleId === 'studio_undergarments') {
      return { behindBody: '', legsCovering: '', body: '', collarNeck: '', cloakFront: '', sleevesFar: '', sleevesNear: '', veilOverHead: '' };
    }

    const {
      cx, c, s, absC, absS, dir,
      isFemale, archetype, ink,
      shoulderY, chestY, waistY, abdomenY, hipY, crotchY, kneeY, calfPeakY, ankleY, groundY,
      neckTopY, neckBaseY, scaledNeckSpan,
      shoulderSlice, chestSlice, bustSlice, underBustSlice, waistSlice, abdomenSlice, hipSlice, crotchSlice, neckSlice,
      upperArmLen, forearmLen, elbowY, wristY, armCenterDist,
      upperArmW, forearmW, handW,
      stanceHipRef, kneeCenterOffset, ankleCenterOffset, kneeHalfW, ankleHalfW,
      headTopY, headRX, headRY, headChinX, headCY, chinY, craniumSlice,
      skin,
      dBackChest, dFrontHip, dFrontChest, dFrontWaist,
      trapLeftCtrl1X, trapLeftCtrl1Y, trapLeftCtrl2X, trapLeftCtrl2Y,
      trapRightCtrl1X, trapRightCtrl1Y, trapRightCtrl2X, trapRightCtrl2Y,
      rightArmAngle = 0, leftArmAngle = 0, armPose = null, halfShoulder
    } = ctx;

    const prim = deriveClothingPalette(primaryColor || (styleId === 'medieval_nun_habit' ? '#1e1e24' : (isFemale ? '#1e3a8a' : '#831843')));
    const sec = deriveClothingPalette(secondaryColor || (styleId === 'medieval_nun_habit' ? '#f8fafc' : (isFemale ? '#f59e0b' : '#eab308')));

    const isRear = c < -0.15;
    const isProfile = !isRear && absS >= 0.85;
    const isFront = c >= 0.15;
    const shadowOnLeft = s >= 0;

    // Helper: Determine far arm and near arm sideSigns (-1 = character right, +1 = character left)
    const farArmSideSign = s >= 0 ? -1 : 1;
    const nearArmSideSign = s >= 0 ? 1 : -1;

    // Sleeve style selection per garment
    let sleeveStyle = 'fitted';
    let sleeveCuffType = 'standard';
    if (styleId === 'bliaut_and_surcoat') {
      sleeveStyle = 'bell';
    } else if (styleId === 'guinevere_court_gown') {
      sleeveStyle = 'bell';
      sleeveCuffType = 'tippet';
    } else if (styleId === 'merlin_sorcerer_robes' || styleId === 'morgan_shadow_kirtle') {
      sleeveStyle = 'sorcerer_billow';
    } else if (styleId === 'peasant_tunic_braies') {
      sleeveStyle = 'rolled_peasant';
    } else if (styleId === 'reapers_smock_coif') {
      sleeveStyle = 'short_reaper';
    } else if (styleId === 'knight_aketon_mail') {
      sleeveStyle = 'maille';
    } else if (styleId === 'pendragon_surcoat_chainmail') {
      sleeveStyle = 'maille';
    } else if (styleId === 'lady_of_the_lake_chiffon') {
      sleeveStyle = 'bell';
    } else if (styleId === 'medieval_nun_habit') {
      sleeveStyle = 'nun_habit';
    }

    function makeArmSleeveInnerSvg(sideSign, style, cuffType, segment = 'full') {
      if (style === 'bare') return '';
      const latBias = sideSign * c;
      const baseHalfShoulder = halfShoulder || shoulderSlice.rx;
      const shX = cx + sideSign * (baseHalfShoulder + upperArmW * 0.06) * c - (dBackChest || 15) * 0.06 * s;
      const elX = cx + sideSign * armCenterDist * c - (dBackChest || 15) * 0.12 * s;
      const wrX = cx + sideSign * (armCenterDist + 1.2) * c + (dFrontHip || 16) * 0.02 * s;

      const uHalf = upperArmW * 0.52 * (0.96 + 0.06 * absS);
      const eHalf = (upperArmW * 0.52 + forearmW * 0.48) * 0.48;
      const fHalf = forearmW * 0.52 * (0.96 + 0.06 * absS);
      const wHalf = handW * 0.38;

      const shCapTopY = shoulderY - 2.5;
      const shCapBaseY = shoulderY + 8;
      const uMidY = Math.round(shCapBaseY + (elbowY - shCapBaseY) * 0.44);
      const fMidY = Math.round(elbowY + forearmLen * 0.36);

      const isShadowArm = sideSign * s < -0.22;
      const armFill = isShadowArm ? prim.shadow : prim.base;
      const secFill = isShadowArm ? sec.shadow : sec.base;

      const pad = 2.2;
      const sleevePose = armPose || { rightArmAngle, leftArmAngle };
      const pose3d = getArmPose3D(sideSign, sleevePose, c, s);
      const activeRot = segment === 'forearm' ? pose3d.elbowRotDeg : pose3d.rotDeg;
      const activeScale = segment === 'forearm' ? pose3d.elbowLenScale : pose3d.lenScale;
      const activeElev = segment === 'forearm' ? pose3d.elbowElevDeg : pose3d.elevDeg;
      const armRad = (activeElev * Math.PI) / 180;
      const armRotRad = (activeRot * Math.PI) / 180;
      const gx = Math.sin(armRotRad);
      const gy = Math.cos(armRotRad) / Math.max(0.45, activeScale);
      const gravFactor = Math.sin(Math.min(Math.PI, armRad));
      const isLoose = (style === 'sorcerer_billow' || style === 'bell' || style === 'nun_habit');
      const drapeStrength = style === 'sorcerer_billow' ? 14 : style === 'bell' ? 12 : style === 'nun_habit' ? 10 : style === 'rolled_peasant' ? 4.5 : 2.0;
      const gravDx = gx * drapeStrength * gravFactor;
      const gravDy = gy * (drapeStrength * 0.35) * gravFactor;
      const overheadSlide = Math.max(0, -Math.cos(armRad)) * (isLoose ? 7 : 2.5);

      const shLeftX = shX - uHalf * (0.86 - 0.16 * latBias) - pad;
      const shRightX = shX + uHalf * (0.86 + 0.16 * latBias) + pad;
      const uMidLeftX = (shX + elX) * 0.5 - uHalf * (1.03 - 0.14 * latBias) - pad + (gx < 0 ? gravDx * 0.45 : 0);
      const uMidRightX = (shX + elX) * 0.5 + uHalf * (1.03 + 0.14 * latBias) + pad + (gx >= 0 ? gravDx * 0.45 : 0);
      const elLeftX = elX - eHalf - pad + (gx < 0 ? gravDx * 0.75 : 0);
      const elRightX = elX + eHalf + pad + (gx >= 0 ? gravDx * 0.75 : 0);
      const fMidLeftX = (elX + wrX) * 0.5 - fHalf * (1.02 - 0.10 * latBias) - pad + (gx < 0 ? gravDx : 0);
      const fMidRightX = (elX + wrX) * 0.5 + fHalf * (1.02 + 0.10 * latBias) + pad + (gx >= 0 ? gravDx : 0);
      const wrLeftX = wrX - wHalf - pad + (gx < 0 ? gravDx * 0.85 : 0);
      const wrRightX = wrX + wHalf + pad + (gx >= 0 ? gravDx * 0.85 : 0);
      const sleeveElbowY = elbowY - overheadSlide * 0.35;
      const sleeveWristY = wristY - overheadSlide + gravDy * 0.25;

      const isMaille = style === 'maille';
      const isNun = style === 'nun_habit';
      const fillArm = isMaille ? (isShadowArm ? '#272f3d' : '#3d4758') : armFill;

      if (segment === 'upper') {
        const elPad = style === 'sorcerer_billow' ? 10 : 0;
        const uElLX = elLeftX - elPad;
        const uElRX = elRightX + elPad;
        const uMidLX = style === 'sorcerer_billow' ? uMidLeftX - 6 : uMidLeftX;
        const uMidRX = style === 'sorcerer_billow' ? uMidRightX + 6 : uMidRightX;
        const uElCapY = elbowY + 4;
        const lPts = [{ x: uElLX, y: uElCapY }, { x: uMidLX, y: uMidY }, { x: shLeftX, y: shCapBaseY }];
        const rPts = [{ x: shRightX, y: shCapBaseY }, { x: uMidRX, y: uMidY }, { x: uElRX, y: uElCapY }];
        return `
          <g>
            <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                     C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                     ${ buildSmoothVerticalSpline(rPts) }
                     Q${ elX.toFixed(2) } ${ (uElCapY + 5).toFixed(2) } ${ uElLX.toFixed(2) } ${ uElCapY }
                     ${ buildSmoothVerticalSpline(lPts) }
                     Z"
                  fill="${ fillArm }" stroke="${ ink }" stroke-width="2.1"/>
            ${ isMaille ? `<path d="M${ (uMidLX + 3).toFixed(2) } ${ uMidY } L${ (uMidRX - 3).toFixed(2) } ${ uMidY }" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" stroke-dasharray="2,2"/>` : '' }
          </g>
        `;
      }

      if (segment === 'forearm') {
        const fTopY = elbowY - 3;
        if (style === 'rolled_peasant') {
          const cutY = Math.round(elbowY + forearmLen * 0.42);
          return `
            <g>
              <path d="M${ elLeftX.toFixed(2) } ${ fTopY }
                       Q${ elX.toFixed(2) } ${ (fTopY - 5).toFixed(2) } ${ elRightX.toFixed(2) } ${ fTopY }
                       L${ fMidRightX.toFixed(2) } ${ cutY }
                       L${ fMidLeftX.toFixed(2) } ${ cutY }
                       Z"
                    fill="${ armFill }" stroke="${ ink }" stroke-width="2.1"/>
              <rect x="${ (fMidLeftX - 2).toFixed(2) }" y="${ cutY - 6 }" width="${ (fMidRightX - fMidLeftX + 4).toFixed(2) }" height="6" rx="1.5"
                    fill="${ secFill }" stroke="${ ink }" stroke-width="1.8"/>
            </g>
          `;
        }
        if (style === 'bell' || style === 'trumpet') {
          const isOuterLeft = sideSign < 0 ? (c >= -0.15) : (c < -0.15);
          const bLx = isOuterLeft ? wrLeftX - 18 : wrLeftX - 4;
          const bLy = isOuterLeft ? sleeveWristY + 20 : sleeveWristY + 4;
          const bRx = isOuterLeft ? wrRightX + 4 : wrRightX + 18;
          const bRy = isOuterLeft ? sleeveWristY + 4 : sleeveWristY + 20;
          const fMidLX = isOuterLeft ? fMidLeftX - 12 : fMidLeftX;
          const fMidRX = isOuterLeft ? fMidRightX : fMidRightX + 12;
          const fElLX = isOuterLeft ? elLeftX - 4 : elLeftX;
          const fElRX = isOuterLeft ? elRightX : elRightX + 4;
          const lPts = [{ x: bLx, y: bLy }, { x: fMidLX, y: fMidY }, { x: fElLX, y: fTopY }];
          const rPts = [{ x: fElRX, y: fTopY }, { x: fMidRX, y: fMidY }, { x: bRx, y: bRy }];
          return `
            <g>
              <path d="M${ fElLX.toFixed(2) } ${ fTopY }
                       Q${ elX.toFixed(2) } ${ (fTopY - 5).toFixed(2) } ${ fElRX.toFixed(2) } ${ fTopY }
                       ${ buildSmoothVerticalSpline(rPts) }
                       Q${ ((bLx + bRx) * 0.5).toFixed(2) } ${ (Math.max(bLy, bRy) - 4).toFixed(2) } ${ bLx.toFixed(2) } ${ bLy.toFixed(2) }
                       ${ buildSmoothVerticalSpline(lPts) }
                       Z"
                    fill="${ armFill }" stroke="${ ink }" stroke-width="2.1"/>
              <path d="M${ bRx.toFixed(2) } ${ bRy.toFixed(2) } Q${ ((bLx + bRx) * 0.5).toFixed(2) } ${ (Math.max(bLy, bRy) - 4).toFixed(2) } ${ bLx.toFixed(2) } ${ bLy.toFixed(2) }"
                    fill="none" stroke="${ secFill }" stroke-width="2.6"/>
            </g>
          `;
        }
        const fElLX = style === 'sorcerer_billow' ? elLeftX - 10 : elLeftX;
        const fElRX = style === 'sorcerer_billow' ? elRightX + 10 : elRightX;
        const fMidLX = style === 'sorcerer_billow' ? fMidLeftX - 14 : fMidLeftX;
        const fMidRX = style === 'sorcerer_billow' ? fMidRightX + 14 : fMidRightX;
        const fWrLX = style === 'sorcerer_billow' ? wrLeftX - 6 : wrLeftX;
        const fWrRX = style === 'sorcerer_billow' ? wrRightX + 6 : wrRightX;
        const lPts = [{ x: fWrLX, y: sleeveWristY }, { x: fMidLX, y: fMidY - overheadSlide * 0.5 }, { x: fElLX, y: fTopY }];
        const rPts = [{ x: fElRX, y: fTopY }, { x: fMidRX, y: fMidY - overheadSlide * 0.5 }, { x: fWrRX, y: sleeveWristY }];
        return `
          <g>
            <path d="M${ fElLX.toFixed(2) } ${ fTopY }
                     Q${ elX.toFixed(2) } ${ (fTopY - 5).toFixed(2) } ${ fElRX.toFixed(2) } ${ fTopY }
                     ${ buildSmoothVerticalSpline(rPts) }
                     L${ fWrLX.toFixed(2) } ${ sleeveWristY.toFixed(2) }
                     ${ buildSmoothVerticalSpline(lPts) }
                     Z"
                  fill="${ fillArm }" stroke="${ ink }" stroke-width="2.1"/>
            <path d="M${ fWrLX.toFixed(2) } ${ sleeveWristY.toFixed(2) } L${ fWrRX.toFixed(2) } ${ sleeveWristY.toFixed(2) }"
                  fill="none" stroke="${ isNun ? '#f8fafc' : secFill }" stroke-width="${ style === 'sorcerer_billow' ? 3.2 : 2.6 }"/>
            ${ isNun ? `<rect x="${ (fWrLX - 1).toFixed(2) }" y="${ sleeveWristY.toFixed(2) }" width="${ (fWrRX - fWrLX + 2).toFixed(2) }" height="4" rx="1" fill="#f8fafc" stroke="${ ink }" stroke-width="1.2"/>` : '' }
            ${ isMaille ? `<path d="M${ (fMidLX + 3).toFixed(2) } ${ fMidY } L${ (fMidRX - 3).toFixed(2) } ${ fMidY }" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" stroke-dasharray="2,2"/>` : '' }
          </g>
        `;
      }

      if (style === 'short_reaper') {
        const cutY = Math.round(shCapBaseY + (elbowY - shCapBaseY) * 0.55);
        const lPts = [
          { x: uMidLeftX, y: cutY },
          { x: shLeftX, y: shCapBaseY }
        ];
        const rPts = [
          { x: shRightX, y: shCapBaseY },
          { x: uMidRightX, y: cutY }
        ];
        return `
          <g>
            <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                     C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                     ${ buildSmoothVerticalSpline(rPts) }
                     L${ uMidLeftX.toFixed(2) } ${ cutY }
                     ${ buildSmoothVerticalSpline(lPts) }
                     Z"
                  fill="${ armFill }" stroke="${ ink }" stroke-width="2.1"/>
            <path d="M${ uMidLeftX.toFixed(2) } ${ cutY } L${ uMidRightX.toFixed(2) } ${ cutY }"
                  fill="none" stroke="${ secFill }" stroke-width="2.5"/>
          </g>
        `;
      }

      if (style === 'rolled_peasant') {
        const cutY = Math.round(elbowY + forearmLen * 0.42);
        const lPts = [
          { x: fMidLeftX, y: cutY },
          { x: elLeftX, y: elbowY },
          { x: uMidLeftX, y: uMidY },
          { x: shLeftX, y: shCapBaseY }
        ];
        const rPts = [
          { x: shRightX, y: shCapBaseY },
          { x: uMidRightX, y: uMidY },
          { x: elRightX, y: elbowY },
          { x: fMidRightX, y: cutY }
        ];
        return `
          <g>
            <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                     C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                     ${ buildSmoothVerticalSpline(rPts) }
                     L${ fMidLeftX.toFixed(2) } ${ cutY }
                     ${ buildSmoothVerticalSpline(lPts) }
                     Z"
                  fill="${ armFill }" stroke="${ ink }" stroke-width="2.1"/>
            <rect x="${ (fMidLeftX - 2).toFixed(2) }" y="${ cutY - 6 }" width="${ (fMidRightX - fMidLeftX + 4).toFixed(2) }" height="6" rx="1.5"
                  fill="${ secFill }" stroke="${ ink }" stroke-width="1.8"/>
          </g>
        `;
      }

      if (style === 'bell' || style === 'trumpet') {
        const isOuterLeft = sideSign < 0 ? (c >= -0.15) : (c < -0.15);
        let lPts, rPts;
        if (isOuterLeft) {
          lPts = [
            { x: wrLeftX - 18, y: wristY + 20 },
            { x: fMidLeftX - 12, y: fMidY },
            { x: elLeftX - 6, y: elbowY },
            { x: uMidLeftX, y: uMidY },
            { x: shLeftX, y: shCapBaseY }
          ];
          rPts = [
            { x: shRightX, y: shCapBaseY },
            { x: uMidRightX, y: uMidY },
            { x: elRightX, y: elbowY },
            { x: fMidRightX, y: fMidY },
            { x: wrRightX + 4, y: wristY + 4 }
          ];
        } else {
          lPts = [
            { x: wrLeftX - 4, y: wristY + 4 },
            { x: fMidLeftX, y: fMidY },
            { x: elLeftX, y: elbowY },
            { x: uMidLeftX, y: uMidY },
            { x: shLeftX, y: shCapBaseY }
          ];
          rPts = [
            { x: shRightX, y: shCapBaseY },
            { x: uMidRightX, y: uMidY },
            { x: elRightX + 6, y: elbowY },
            { x: fMidRightX + 12, y: fMidY },
            { x: wrRightX + 18, y: wristY + 20 }
          ];
        }
        const bLx = lPts[0].x;
        const bLy = lPts[0].y;
        const bRx = rPts[rPts.length - 1].x;
        const bRy = rPts[rPts.length - 1].y;
        return `
          <g>
            <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                     C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                     ${ buildSmoothVerticalSpline(rPts) }
                     Q${ ((bLx + bRx) * 0.5).toFixed(2) } ${ (Math.max(bLy, bRy) - 4).toFixed(2) } ${ bLx.toFixed(2) } ${ bLy.toFixed(2) }
                     ${ buildSmoothVerticalSpline(lPts) }
                     Z"
                  fill="${ armFill }" stroke="${ ink }" stroke-width="2.1"/>
            <path d="M${ bRx.toFixed(2) } ${ bRy.toFixed(2) } Q${ ((bLx + bRx) * 0.5).toFixed(2) } ${ (Math.max(bLy, bRy) - 4).toFixed(2) } ${ bLx.toFixed(2) } ${ bLy.toFixed(2) }"
                  fill="none" stroke="${ secFill }" stroke-width="2.6"/>
            ${ cuffType === 'tippet' ? `
              <path d="M${ elRightX.toFixed(2) } ${ elbowY + 2 }
                       C${ (elRightX + sideSign * 4).toFixed(2) } ${ elbowY + 40 }, ${ (elRightX + sideSign * 6).toFixed(2) } ${ kneeY - 10 }, ${ (elRightX + sideSign * 2).toFixed(2) } ${ kneeY + 12 }
                       L${ (elRightX - 2).toFixed(2) } ${ kneeY + 12 }
                       C${ (elRightX + sideSign * 2).toFixed(2) } ${ kneeY - 10 }, ${ elRightX.toFixed(2) } ${ elbowY + 40 }, ${ (elRightX - 3).toFixed(2) } ${ elbowY + 4 }
                       Z"
                    fill="#f8fafc" stroke="${ ink }" stroke-width="1.3"/>
            ` : '' }
          </g>
        `;
      }

      if (style === 'sorcerer_billow') {
        const lPts = [
          { x: wrLeftX - 6, y: sleeveWristY },
          { x: fMidLeftX - 14, y: fMidY - overheadSlide * 0.6 },
          { x: elLeftX - 12, y: sleeveElbowY },
          { x: uMidLeftX - 6, y: uMidY },
          { x: shLeftX, y: shCapBaseY }
        ];
        const rPts = [
          { x: shRightX, y: shCapBaseY },
          { x: uMidRightX + 6, y: uMidY },
          { x: elRightX + 12, y: sleeveElbowY },
          { x: fMidRightX + 14, y: fMidY - overheadSlide * 0.6 },
          { x: wrRightX + 6, y: sleeveWristY }
        ];
        return `
          <g>
            <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                     C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                     ${ buildSmoothVerticalSpline(rPts) }
                     L${ (wrLeftX - 6).toFixed(2) } ${ sleeveWristY.toFixed(2) }
                     ${ buildSmoothVerticalSpline(lPts) }
                     Z"
                  fill="${ armFill }" stroke="${ ink }" stroke-width="2.1"/>
            <path d="M${ (wrLeftX - 6).toFixed(2) } ${ sleeveWristY.toFixed(2) } L${ (wrRightX + 6).toFixed(2) } ${ sleeveWristY.toFixed(2) }"
                  fill="none" stroke="${ secFill }" stroke-width="3.2"/>
          </g>
        `;
      }

      // Default fitted, nun_habit, and maille sleeves
      const lPts = [
        { x: wrLeftX, y: sleeveWristY },
        { x: fMidLeftX, y: fMidY - overheadSlide * 0.5 },
        { x: elLeftX, y: sleeveElbowY },
        { x: uMidLeftX, y: uMidY },
        { x: shLeftX, y: shCapBaseY }
      ];
      const rPts = [
        { x: shRightX, y: shCapBaseY },
        { x: uMidRightX, y: uMidY },
        { x: elRightX, y: sleeveElbowY },
        { x: fMidRightX, y: fMidY - overheadSlide * 0.5 },
        { x: wrRightX, y: sleeveWristY }
      ];

      return `
        <g>
          <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                   C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                   ${ buildSmoothVerticalSpline(rPts) }
                   L${ wrLeftX.toFixed(2) } ${ sleeveWristY.toFixed(2) }
                   ${ buildSmoothVerticalSpline(lPts) }
                   Z"
                fill="${ fillArm }" stroke="${ ink }" stroke-width="2.1"/>
          <path d="M${ (elX - eHalf * 0.45).toFixed(2) } ${ (sleeveElbowY - 2).toFixed(2) } Q${ elX.toFixed(2) } ${ (sleeveElbowY + 2).toFixed(2) } ${ (elX + eHalf * 0.45).toFixed(2) } ${ (sleeveElbowY - 2).toFixed(2) }"
                fill="none" stroke="${ ink }" stroke-width="1.3"/>
          <path d="M${ wrLeftX.toFixed(2) } ${ sleeveWristY.toFixed(2) } L${ wrRightX.toFixed(2) } ${ sleeveWristY.toFixed(2) }"
                fill="none" stroke="${ isNun ? '#f8fafc' : secFill }" stroke-width="2.6"/>
          ${ isNun ? `
            <!-- Crisp white linen inner cuff extending at the wrist -->
            <rect x="${ (wrLeftX - 1).toFixed(2) }" y="${ sleeveWristY.toFixed(2) }" width="${ (wrRightX - wrLeftX + 2).toFixed(2) }" height="4" rx="1" fill="#f8fafc" stroke="${ ink }" stroke-width="1.2"/>
          ` : '' }
          ${ isMaille ? `
            <path d="M${ (uMidLeftX + 3).toFixed(2) } ${ uMidY } L${ (uMidRightX - 3).toFixed(2) } ${ uMidY }" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" stroke-dasharray="2,2"/>
            <path d="M${ (fMidLeftX + 3).toFixed(2) } ${ fMidY } L${ (fMidRightX - 3).toFixed(2) } ${ fMidY }" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" stroke-dasharray="2,2"/>
          ` : '' }
        </g>
      `;
    }

    function makeArmSleeveSvg(sideSign, style, cuffType) {
      if (style === 'bare') return '';
      const sleevePose = armPose || { rightArmAngle, leftArmAngle };
      const { rotDeg: armRot, lenScale, elevDeg, elbowRotDeg, elbowLenScale, hasElbowBend } = getArmPose3D(sideSign, sleevePose, c, s);
      const baseHalfShoulder = halfShoulder || shoulderSlice.rx;
      const shX = cx + sideSign * (baseHalfShoulder + upperArmW * 0.06) * c - (dBackChest || 15) * 0.06 * s;
      const shY = shoulderY + 5;
      const elX = cx + sideSign * armCenterDist * c - (dBackChest || 15) * 0.12 * s;
      const crease = elevDeg > 15
        ? `<path d="M${ (shX - 3).toFixed(2) } ${ (shoulderY + 9).toFixed(2) } Q${ shX.toFixed(2) } ${ (shoulderY + 13).toFixed(2) } ${ (shX + 3).toFixed(2) } ${ (shoulderY + 9).toFixed(2) }" fill="none" stroke="${ ink }" stroke-width="1.05" opacity="0.48"/>`
        : '';

      if (hasElbowBend && style !== 'short_reaper') {
        const upperInner = makeArmSleeveInnerSvg(sideSign, style, cuffType, 'upper');
        const foreInner = makeArmSleeveInnerSvg(sideSign, style, cuffType, 'forearm');
        const upperTf = buildArmTransformAttr(armRot, lenScale, shX, shY);
        const elbowScreen = transformPoint2D(elX, elbowY, shX, shY, armRot, lenScale);
        const foreTf = buildForearmTransformAttr(elbowRotDeg, elbowLenScale, elbowScreen.x, elbowScreen.y, elX, elbowY);
        return `<g>${ `<g${ upperTf ? ` ${ upperTf }` : '' }>${ upperInner }${ crease }</g>` }<g ${ foreTf }>${ foreInner }</g></g>`;
      }

      const inner = makeArmSleeveInnerSvg(sideSign, style, cuffType, 'full');
      if (!inner) return '';
      if (!armRot && Math.abs(lenScale - 1) < 0.002) return inner;
      const tfAttr = buildArmTransformAttr(armRot, lenScale, shX, shY);
      return `<g ${ tfAttr }>${ inner }${ crease }</g>`;
    }

    const sleeveA = makeArmSleeveSvg(-1, sleeveStyle, sleeveCuffType);
    const sleeveB = makeArmSleeveSvg(1, sleeveStyle, sleeveCuffType);

    const sleevesFar = s > 0.12 ? sleeveA : (s < -0.12 ? sleeveB : '');
    const sleevesNear = s > 0.12 ? sleeveB : (s < -0.12 ? sleeveA : `${ sleeveA }${ sleeveB }`);

    // Hem geometry calculation
    let hemY = kneeY - 14;
    let hemFlare = 8;
    let isLongGown = false;

    if (styleId === 'bliaut_and_surcoat' || styleId === 'guinevere_court_gown' || styleId === 'monastic_habit_cowl' ||
        styleId === 'medieval_nun_habit' ||
        styleId === 'merlin_sorcerer_robes' || styleId === 'morgan_shadow_kirtle' || styleId === 'lady_of_the_lake_chiffon') {
      hemY = ankleY + 6;
      hemFlare = 20;
      isLongGown = true;
    } else if (styleId === 'cottar_kirtle' || styleId === 'winter_gardecorps_fur') {
      hemY = kneeY + Math.round((ankleY - kneeY) * 0.42);
      hemFlare = 14;
    } else if (styleId === 'peasant_tunic_braies' || styleId === 'reapers_smock_coif') {
      hemY = kneeY - 20;
      hemFlare = 7;
    } else if (styleId === 'knight_aketon_mail' || styleId === 'pendragon_surcoat_chainmail' || styleId === 'green_knight_tunic_cloak') {
      hemY = kneeY - 6;
      hemFlare = 9;
    }

    const hemLx = hipSlice.lx - hemFlare;
    const hemRx = hipSlice.rxEdge + hemFlare;
    const hemMidX = (hemLx + hemRx) * 0.5 + s * 4;
    const hemArcDepth = isLongGown ? 7 : 5;

    // Behind-Body Cloak / Mantle / Nun Veil
    let behindBody = '';
    const hasCloak = styleId === 'pendragon_surcoat_chainmail' || styleId === 'winter_gardecorps_fur' ||
                     styleId === 'merlin_sorcerer_robes' || styleId === 'green_knight_tunic_cloak' ||
                     styleId === 'guinevere_court_gown' || styleId === 'lady_of_the_lake_chiffon';

    if (hasCloak) {
      const cloakBottomY = ankleY + 12;
      const cloakLx = hemLx - 8;
      const cloakRx = hemRx + 8;
      const cloakColor = (styleId === 'pendragon_surcoat_chainmail' || styleId === 'guinevere_court_gown') ? prim.shadow :
                         (styleId === 'winter_gardecorps_fur' ? prim.deepShadow :
                         (styleId === 'green_knight_tunic_cloak' ? '#064e3b' : prim.shadow));
      behindBody = `
        <g id="charClothingCloakBehind">
          <path d="M${ (shoulderSlice.lx - 3).toFixed(2) } ${ shoulderY + 4 }
                   C${ (bustSlice.lx - 6).toFixed(2) } ${ chestY + 10 }, ${ (hipSlice.lx - 12).toFixed(2) } ${ hipY }, ${ cloakLx.toFixed(2) } ${ cloakBottomY }
                   Q${ (cx - s * 10).toFixed(2) } ${ (cloakBottomY + 4 - 6 * c).toFixed(2) } ${ cloakRx.toFixed(2) } ${ cloakBottomY }
                   C${ (hipSlice.rxEdge + 12).toFixed(2) } ${ hipY }, ${ (bustSlice.rxEdge + 6).toFixed(2) } ${ chestY + 10 }, ${ (shoulderSlice.rxEdge + 3).toFixed(2) } ${ shoulderY + 4 }
                   Z"
                fill="${ cloakColor }" stroke="${ ink }" stroke-width="2.1"/>
          <!-- Mantle vertical drape fold lines -->
          <path d="M${ cx - 12 } ${ shoulderY + 18 } Q${ cx - 18 + s * 4 } ${ hipY } ${ cx - 22 + s * 8 } ${ cloakBottomY - 2 }"
                fill="none" stroke="${ ink }" stroke-width="1.2" opacity="0.4"/>
          <path d="M${ cx + 12 } ${ shoulderY + 18 } Q${ cx + 18 + s * 4 } ${ hipY } ${ cx + 22 + s * 8 } ${ cloakBottomY - 2 }"
                fill="none" stroke="${ ink }" stroke-width="1.2" opacity="0.4"/>
        </g>
      `;
    }

    if (styleId === 'medieval_nun_habit') {
      const veilBottomY = chestY + 22;
      const veilLx = shoulderSlice.lx - 6;
      const veilRx = shoulderSlice.rxEdge + 6;
      behindBody = `
        <g id="charClothingNunVeilBehind">
          <path d="M${ (headChinX - headRX * 0.95).toFixed(2) } ${ headCY }
                   C${ (cx - headRX * 1.3).toFixed(2) } ${ neckBaseY }, ${ veilLx.toFixed(2) } ${ shoulderY + 4 }, ${ veilLx.toFixed(2) } ${ veilBottomY }
                   Q${ cx.toFixed(2) } ${ (veilBottomY + 6 - 5 * c).toFixed(2) } ${ veilRx.toFixed(2) } ${ veilBottomY }
                   C${ veilRx.toFixed(2) } ${ shoulderY + 4 }, ${ (cx + headRX * 1.3).toFixed(2) } ${ neckBaseY }, ${ (headChinX + headRX * 0.95).toFixed(2) } ${ headCY }
                   Z"
                fill="${ prim.deepShadow || '#111116' }" stroke="${ ink }" stroke-width="2.1"/>
        </g>
      `;
    }

    // Legs Covering (Chausses, Braies, Hose, Boots)
    let legsCovering = '';
    if (styleId === 'peasant_tunic_braies') {
      legsCovering = `
        <g id="charClothingPeasantGarters">
          <!-- Peasant cross-gartering cords -->
          <line x1="${ cx - kneeCenterOffset * 0.9 - kneeHalfW }" y1="${ kneeY + 12 }" x2="${ cx - ankleCenterOffset * 0.9 + ankleHalfW }" y2="${ ankleY - 8 }" stroke="#78350f" stroke-width="1.5"/>
          <line x1="${ cx - kneeCenterOffset * 0.9 + kneeHalfW }" y1="${ kneeY + 12 }" x2="${ cx - ankleCenterOffset * 0.9 - ankleHalfW }" y2="${ ankleY - 8 }" stroke="#78350f" stroke-width="1.5"/>
          <line x1="${ cx + kneeCenterOffset * 0.9 - kneeHalfW }" y1="${ kneeY + 12 }" x2="${ cx + ankleCenterOffset * 0.9 + ankleHalfW }" y2="${ ankleY - 8 }" stroke="#78350f" stroke-width="1.5"/>
          <line x1="${ cx + kneeCenterOffset * 0.9 + kneeHalfW }" y1="${ kneeY + 12 }" x2="${ cx + ankleCenterOffset * 0.9 - ankleHalfW }" y2="${ ankleY - 8 }" stroke="#78350f" stroke-width="1.5"/>
        </g>
      `;
    }

    // Main Garment Body (Torso, Hips, Skirt/Hem)
    const neckDrop = (styleId === 'medieval_nun_habit' || styleId === 'monastic_habit_cowl')
      ? neckBaseY
      : (isFront ? neckBaseY + Math.max(3, (isFemale ? 14 : 10) * c) : (neckBaseY + 2));
    const neckCutLx = neckSlice.lx + 1;
    const neckCutRx = neckSlice.rxEdge - 1;

    // Body silhouette path tracking the exact trapezius shoulder curve
    const bodyD = `
      M${ shoulderSlice.lx.toFixed(2) } ${ shoulderY }
      C${ bustSlice.lx.toFixed(2) } ${ chestY }, ${ waistSlice.lx.toFixed(2) } ${ waistY - 6 }, ${ waistSlice.lx.toFixed(2) } ${ waistY }
      C${ abdomenSlice.lx.toFixed(2) } ${ abdomenY }, ${ hipSlice.lx.toFixed(2) } ${ hipY }, ${ hemLx.toFixed(2) } ${ hemY }
      Q${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) } ${ hemRx.toFixed(2) } ${ hemY }
      C${ hipSlice.rxEdge.toFixed(2) } ${ hipY }, ${ abdomenSlice.rxEdge.toFixed(2) } ${ abdomenY }, ${ waistSlice.rxEdge.toFixed(2) } ${ waistY }
      C${ waistSlice.rxEdge.toFixed(2) } ${ waistY - 6 }, ${ bustSlice.rxEdge.toFixed(2) } ${ chestY }, ${ shoulderSlice.rxEdge.toFixed(2) } ${ shoulderY }
      C${ (trapRightCtrl1X || (shoulderSlice.rxEdge - 6)).toFixed(2) } ${ (trapRightCtrl1Y || shoulderY).toFixed(2) }, ${ (trapRightCtrl2X || (neckCutRx + 6)).toFixed(2) } ${ (trapRightCtrl2Y || neckBaseY).toFixed(2) }, ${ neckCutRx.toFixed(2) } ${ neckBaseY }
      Q${ neckSlice.midX.toFixed(2) } ${ neckDrop.toFixed(2) } ${ neckCutLx.toFixed(2) } ${ neckBaseY }
      C${ (trapLeftCtrl1X || (neckCutLx - 6)).toFixed(2) } ${ (trapLeftCtrl1Y || neckBaseY).toFixed(2) }, ${ (trapLeftCtrl2X || (shoulderSlice.lx + 6)).toFixed(2) } ${ (trapLeftCtrl2Y || shoulderY).toFixed(2) }, ${ shoulderSlice.lx.toFixed(2) } ${ shoulderY }
      Z
    `;

    // Lateral Cel-Shadow Plane on garment
    const shadowD = shadowOnLeft ? `
      M${ shoulderSlice.lx.toFixed(2) } ${ shoulderY }
      C${ bustSlice.lx.toFixed(2) } ${ chestY }, ${ waistSlice.lx.toFixed(2) } ${ waistY }, ${ hemLx.toFixed(2) } ${ hemY }
      Q${ (hemLx + hemMidX) * 0.5 } ${ hemY + hemArcDepth * c * 0.7 } ${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) }
      C${ (waistSlice.midX - 4).toFixed(2) } ${ waistY }, ${ (bustSlice.midX - 4).toFixed(2) } ${ chestY }, ${ neckSlice.midX.toFixed(2) } ${ neckDrop }
      L${ neckCutLx.toFixed(2) } ${ neckBaseY }
      C${ (trapLeftCtrl1X || (neckCutLx - 6)).toFixed(2) } ${ (trapLeftCtrl1Y || neckBaseY).toFixed(2) }, ${ (trapLeftCtrl2X || (shoulderSlice.lx + 6)).toFixed(2) } ${ (trapLeftCtrl2Y || shoulderY).toFixed(2) }, ${ shoulderSlice.lx.toFixed(2) } ${ shoulderY }
      Z
    ` : `
      M${ shoulderSlice.rxEdge.toFixed(2) } ${ shoulderY }
      C${ bustSlice.rxEdge.toFixed(2) } ${ chestY }, ${ waistSlice.rxEdge.toFixed(2) } ${ waistY }, ${ hemRx.toFixed(2) } ${ hemY }
      Q${ (hemRx + hemMidX) * 0.5 } ${ hemY + hemArcDepth * c * 0.7 } ${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) }
      C${ (waistSlice.midX + 4).toFixed(2) } ${ waistY }, ${ (bustSlice.midX + 4).toFixed(2) } ${ chestY }, ${ neckSlice.midX.toFixed(2) } ${ neckDrop }
      L${ neckCutRx.toFixed(2) } ${ neckBaseY }
      C${ (trapRightCtrl1X || (shoulderSlice.rxEdge - 6)).toFixed(2) } ${ (trapRightCtrl1Y || shoulderY).toFixed(2) }, ${ (trapRightCtrl2X || (neckCutRx + 6)).toFixed(2) } ${ (trapRightCtrl2Y || neckBaseY).toFixed(2) }, ${ shoulderSlice.rxEdge.toFixed(2) } ${ shoulderY }
      Z
    `;

    // Long gown vertical drape pleats
    let flutesSvg = '';
    if (isLongGown) {
      const pleatOffsets = [-0.65, -0.32, 0.0, 0.32, 0.65];
      flutesSvg = pleatOffsets.map(factor => {
        const topX = waistSlice.midX + waistSlice.rx * factor * 0.85;
        const botX = hemMidX + (hemRx - hemLx) * 0.5 * factor * 0.88;
        return `
          <path d="M${ topX.toFixed(2) } ${ waistY + 6 }
                   Q${ ((topX + botX) * 0.5 + s * 3).toFixed(2) } ${ kneeY } ${ botX.toFixed(2) } ${ (hemY + hemArcDepth * c * (1 - Math.abs(factor) * 0.4)).toFixed(2) }"
                fill="none" stroke="${ ink }" stroke-width="1.3" opacity="0.38"/>
        `;
      }).join('');
    }

    // Split riding slit for tunics & hauberks
    let slitSvg = '';
    if (!isLongGown && isFront && (styleId === 'cotte_surcoat_nobleman' || styleId === 'knight_aketon_mail' || styleId === 'pendragon_surcoat_chainmail')) {
      const slitX = cx + (hipSlice.rx * 0.12) * s;
      slitSvg = `
        <line x1="${ slitX.toFixed(2) }" y1="${ crotchY + 2 }" x2="${ (slitX + s * 2).toFixed(2) }" y2="${ (hemY + hemArcDepth * c).toFixed(2) }"
              stroke="${ ink }" stroke-width="1.8"/>
        <!-- Inner contrasting cotte facing peeking through slit -->
        <path d="M${ slitX - 2 } ${ hemY } L${ slitX } ${ crotchY + 6 } L${ slitX + 2 } ${ hemY } Z" fill="${ sec.base }"/>
      `;
    }

    // Heraldic Dragon Crest on Pendragon Surcoat
    let crestSvg = '';
    if (styleId === 'pendragon_surcoat_chainmail' && c > -0.2) {
      const crestCX = cx + (dFrontChest || 18) * s * 0.72;
      const crestCY = chestY - 5;
      const crestScaleX = Math.max(0.18, absC);
      crestSvg = `
        <g transform="translate(${ crestCX.toFixed(2) }, ${ crestCY.toFixed(2) }) scale(${ crestScaleX.toFixed(2) }, 1)">
          <!-- Pendragon Golden Dragon Silhouette -->
          <path d="M0 -12 C3 -8, 8 -6, 12 -8 C9 -3, 5 -1, 3 3 C6 7, 7 12, 0 14 C-7 12, -6 7, -3 3 C-5 -1, -9 -3, -12 -8 C-8 -6, -3 -8, 0 -12 Z"
                fill="${ sec.base }" stroke="${ ink }" stroke-width="1.1"/>
          <circle cx="0" cy="-6" r="2" fill="#991b1b"/>
        </g>
      `;
    }

    // Cottar Linen Apron
    let apronSvg = '';
    if (styleId === 'cottar_kirtle') {
      const apronTopLx = waistSlice.midX - waistSlice.rx * 0.65;
      const apronTopRx = waistSlice.midX + waistSlice.rx * 0.65;
      const apronBotLx = hipSlice.midX - hipSlice.rx * 0.75;
      const apronBotRx = hipSlice.midX + hipSlice.rx * 0.75;
      const apronBotY = kneeY + 10;
      apronSvg = `
        <g id="charClothingCottarApron">
          <path d="M${ apronTopLx.toFixed(2) } ${ waistY }
                   L${ apronBotLx.toFixed(2) } ${ apronBotY }
                   Q${ ((apronBotLx + apronBotRx) * 0.5).toFixed(2) } ${ (apronBotY + 4 * c).toFixed(2) } ${ apronBotRx.toFixed(2) } ${ apronBotY }
                   L${ apronTopRx.toFixed(2) } ${ waistY }
                   Z"
                fill="${ sec.base }" stroke="${ ink }" stroke-width="1.8"/>
          <!-- Apron waist tie ribbon -->
          <path d="M${ waistSlice.lx - 1 } ${ waistY } Q${ waistSlice.midX } ${ waistY + 3 * c } ${ waistSlice.rxEdge + 1 } ${ waistY }"
                fill="none" stroke="${ sec.shadow }" stroke-width="2.2"/>
        </g>
      `;
    }

    // Monastic & Nun Scapular & Cincture
    let scapularSvg = '';
    if (styleId === 'monastic_habit_cowl' || styleId === 'medieval_nun_habit') {
      const scapLx = waistSlice.midX - waistSlice.rx * 0.55;
      const scapRx = waistSlice.midX + waistSlice.rx * 0.55;
      const scapFill = styleId === 'medieval_nun_habit' ? (prim.deepShadow || '#111116') : prim.shadow;
      scapularSvg = `
        <g id="charClothingMonasticScapular">
          <!-- Central hanging scapular panel -->
          <path d="M${ (shoulderSlice.lx + 6).toFixed(2) } ${ shoulderY + 4 }
                   L${ scapLx.toFixed(2) } ${ hemY }
                   L${ scapRx.toFixed(2) } ${ hemY }
                   L${ (shoulderSlice.rxEdge - 6).toFixed(2) } ${ shoulderY + 4 }
                   Z"
                fill="${ scapFill }" stroke="${ ink }" stroke-width="1.8" opacity="0.82"/>
          <!-- Franciscan / Dominican knotted rope cincture -->
          <path d="M${ waistSlice.lx } ${ waistY } Q${ waistSlice.midX } ${ waistY + 3 * c } ${ waistSlice.rxEdge } ${ waistY }"
                fill="none" stroke="#f1f5f9" stroke-width="2.6"/>
          <!-- Hanging rope cord with prayer knots -->
          <path d="M${ scapRx.toFixed(2) } ${ waistY } Q${ scapRx + 4 } ${ (waistY + kneeY) * 0.5 } ${ (scapRx + 2).toFixed(2) } ${ kneeY + 8 }"
                fill="none" stroke="#f1f5f9" stroke-width="2.2"/>
          <circle cx="${ scapRx + 2 }" cy="${ waistY + 16 }" r="2.5" fill="#f8fafc" stroke="${ ink }" stroke-width="1"/>
          <circle cx="${ scapRx + 3 }" cy="${ waistY + 34 }" r="2.5" fill="#f8fafc" stroke="${ ink }" stroke-width="1"/>
          <circle cx="${ scapRx + 2 }" cy="${ waistY + 52 }" r="2.5" fill="#f8fafc" stroke="${ ink }" stroke-width="1"/>
        </g>
      `;
    }

    // Green Knight Briar Vine Embroidery
    let greenKnightSvg = '';
    if (styleId === 'green_knight_tunic_cloak' && c > -0.2) {
      greenKnightSvg = `
        <g stroke="${ sec.base }" stroke-width="1.6" fill="none" opacity="0.85">
          <path d="M${ cx - 8 } ${ waistY - 2 } Q${ cx - 14 } ${ chestY + 6 } ${ cx - 4 } ${ chestY - 10 }"/>
          <path d="M${ cx + 8 } ${ waistY - 2 } Q${ cx + 14 } ${ chestY + 6 } ${ cx + 4 } ${ chestY - 10 }"/>
          <!-- Little oak leaves / thorns -->
          <circle cx="${ cx - 11 }" cy="${ chestY + 12 }" r="1.8" fill="${ sec.base }"/>
          <circle cx="${ cx + 11 }" cy="${ chestY + 12 }" r="1.8" fill="${ sec.base }"/>
          <circle cx="${ cx - 6 }" cy="${ chestY - 4 }" r="1.8" fill="${ sec.base }"/>
          <circle cx="${ cx + 6 }" cy="${ chestY - 4 }" r="1.8" fill="${ sec.base }"/>
        </g>
      `;
    }

    // Merlin Celestial Runes along hem
    let runicHemSvg = '';
    if (styleId === 'merlin_sorcerer_robes') {
      runicHemSvg = `
        <!-- Golden / Silver runic border -->
        <path d="M${ hemLx.toFixed(2) } ${ hemY } Q${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) } ${ hemRx.toFixed(2) } ${ hemY }"
              fill="none" stroke="${ sec.base }" stroke-width="3.2"/>
        <path d="M${ hemLx.toFixed(2) } ${ hemY - 5 } Q${ hemMidX.toFixed(2) } ${ (hemY - 5 + hemArcDepth * c).toFixed(2) } ${ hemRx.toFixed(2) } ${ hemY - 5 }"
              fill="none" stroke="${ sec.base }" stroke-width="1.2" stroke-dasharray="3,4"/>
      `;
    }

    // Lady of the Lake Ripple Hems
    let lakeRippleSvg = '';
    if (styleId === 'lady_of_the_lake_chiffon') {
      lakeRippleSvg = `
        <path d="M${ hemLx.toFixed(2) } ${ hemY }
                 Q${ cx - 15 } ${ hemY + 9 * c } ${ cx } ${ hemY + 5 * c }
                 Q${ cx + 15 } ${ hemY + 9 * c } ${ hemRx.toFixed(2) } ${ hemY }"
              fill="none" stroke="${ sec.base }" stroke-width="2.6"/>
        <path d="M${ hemLx + 4 } ${ hemY - 4 }
                 Q${ cx - 15 } ${ hemY + 5 * c } ${ cx } ${ hemY + 1 * c }
                 Q${ cx + 15 } ${ hemY + 5 * c } ${ hemRx - 4 } ${ hemY - 4 }"
              fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.6"/>
      `;
    }

    // Fur Trim for Winter Gardecorps
    let furTrimSvg = '';
    if (styleId === 'winter_gardecorps_fur') {
      furTrimSvg = `
        <path d="M${ (hemLx - 2).toFixed(2) } ${ hemY } Q${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) } ${ (hemRx + 2).toFixed(2) } ${ hemY }"
              fill="none" stroke="${ sec.base }" stroke-width="6.0"/>
        <!-- Ermine / Fur texture dashes -->
        <path d="M${ (hemLx + 6).toFixed(2) } ${ hemY } Q${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) } ${ (hemRx - 6).toFixed(2) } ${ hemY }"
              fill="none" stroke="${ ink }" stroke-width="1.4" stroke-dasharray="2,5"/>
      `;
    }

    // Belt / Girdle Assembly
    let beltSvg = '';
    const hasBelt = styleId !== 'reapers_smock_coif' && styleId !== 'monastic_habit_cowl' && styleId !== 'medieval_nun_habit';
    if (hasBelt) {
      const beltY = (styleId === 'bliaut_and_surcoat' || styleId === 'guinevere_court_gown' || styleId === 'morgan_shadow_kirtle' || styleId === 'lady_of_the_lake_chiffon')
        ? waistY + 6
        : waistY;
      const beltW = (styleId === 'knight_aketon_mail' || styleId === 'pendragon_surcoat_chainmail') ? 6 : 4;
      const buckleX = waistSlice.midX + 5 * s;
      const strapDropY = crotchY + 10;

      beltSvg = `
        <g id="charClothingBelt">
          <path d="M${ (waistSlice.lx - 1).toFixed(2) } ${ beltY }
                   Q${ waistSlice.midX.toFixed(2) } ${ (beltY + 4 * c).toFixed(2) } ${ (waistSlice.rxEdge + 1).toFixed(2) } ${ beltY }"
                fill="none" stroke="${ (styleId === 'pendragon_surcoat_chainmail' || styleId === 'bliaut_and_surcoat' || styleId === 'guinevere_court_gown') ? sec.base : '#5c3a21' }" stroke-width="${ beltW }"/>
          ${ isFront ? `
            <!-- Buckle / Plaque -->
            <rect x="${ (buckleX - 3.5).toFixed(2) }" y="${ (beltY + 4 * c - 3.5).toFixed(2) }" width="7" height="7" rx="1.5"
                  fill="${ sec.base }" stroke="${ ink }" stroke-width="1.3"/>
            <!-- Hanging Belt Tongue -->
            <path d="M${ (buckleX + 1).toFixed(2) } ${ (beltY + 4 * c).toFixed(2) }
                     Q${ (buckleX + s * 2).toFixed(2) } ${ (waistY + (strapDropY - waistY) * 0.5).toFixed(2) } ${ (buckleX - 1).toFixed(2) } ${ strapDropY }
                     L${ (buckleX + 2).toFixed(2) } ${ strapDropY }
                     Q${ (buckleX + s * 2 + 3).toFixed(2) } ${ (waistY + (strapDropY - waistY) * 0.5).toFixed(2) } ${ (buckleX + 4).toFixed(2) } ${ (beltY + 4 * c).toFixed(2) }
                     Z"
                  fill="${ (styleId === 'pendragon_surcoat_chainmail' || styleId === 'bliaut_and_surcoat' || styleId === 'guinevere_court_gown') ? sec.base : '#5c3a21' }" stroke="${ ink }" stroke-width="1.1"/>
            <!-- Golden tip on hanging strap -->
            <path d="M${ (buckleX - 1).toFixed(2) } ${ strapDropY - 3 } L${ (buckleX + 0.5).toFixed(2) } ${ strapDropY + 2 } L${ (buckleX + 2).toFixed(2) } ${ strapDropY - 3 } Z" fill="${ sec.base }"/>
          ` : '' }
        </g>
      `;
    }

    const body = `
      <g id="charClothingBodyGroup">
        <!-- Main Garment Silhouette -->
        <path d="${ bodyD }" fill="${ prim.base }" stroke="${ ink }" stroke-width="2.2"/>
        <!-- Lateral Cel-Shadow Plane -->
        <path d="${ shadowD }" fill="${ prim.shadow }" stroke="none"/>
        ${ flutesSvg }
        ${ slitSvg }
        ${ apronSvg }
        ${ scapularSvg }
        ${ crestSvg }
        ${ greenKnightSvg }
        ${ runicHemSvg }
        ${ lakeRippleSvg }
        ${ furTrimSvg }
        ${ beltSvg }
        <!-- Bottom Hem Clean Stroke -->
        <path d="M${ hemLx.toFixed(2) } ${ hemY } Q${ hemMidX.toFixed(2) } ${ (hemY + hemArcDepth * c).toFixed(2) } ${ hemRx.toFixed(2) } ${ hemY }"
              fill="none" stroke="${ ink }" stroke-width="2.0"/>
      </g>
    `;

    // Collar / Cowl / Wimple / Neckline Assembly
    let collarNeck = '';
    if (styleId === 'medieval_nun_habit') {
      const wimpleTopY = chinY + 1;
      const wimpleBotY = chestY + 12;
      const wimpleLx = shoulderSlice.lx + 2;
      const wimpleRx = shoulderSlice.rxEdge - 2;
      collarNeck = `
        <g id="charClothingNunWimple">
          <!-- White linen wimple bib covering chin, throat, and clavicle -->
          <path d="M${ (headChinX - headRX * 0.70).toFixed(2) } ${ wimpleTopY }
                   Q${ headChinX.toFixed(2) } ${ (wimpleTopY + 2.5 * Math.max(0, c)).toFixed(2) } ${ (headChinX + headRX * 0.70).toFixed(2) } ${ wimpleTopY }
                   L${ (neckSlice.rxEdge + 3).toFixed(2) } ${ neckBaseY }
                   L${ wimpleRx.toFixed(2) } ${ shoulderY + 4 }
                   Q${ cx.toFixed(2) } ${ (wimpleBotY + 4 * c).toFixed(2) } ${ wimpleLx.toFixed(2) } ${ shoulderY + 4 }
                   L${ (neckSlice.lx - 3).toFixed(2) } ${ neckBaseY }
                   Z"
                fill="#f8fafc" stroke="${ ink }" stroke-width="2.0"/>
          <!-- Wimple chin fold and throat contour line -->
          <path d="M${ headChinX } ${ wimpleTopY + 3 } L${ cx + s * 2 } ${ shoulderY + 2 }"
                fill="none" stroke="${ ink }" stroke-width="1.1" opacity="0.32"/>
        </g>
      `;
    } else if (styleId === 'monastic_habit_cowl') {
      // Draped Cowl around neck
      collarNeck = `
        <g id="charClothingCowl">
          <path d="M${ (shoulderSlice.lx + 4).toFixed(2) } ${ shoulderY + 4 }
                   Q${ neckSlice.midX.toFixed(2) } ${ (shoulderY + 14 * c).toFixed(2) } ${ (shoulderSlice.rxEdge - 4).toFixed(2) } ${ shoulderY + 4 }
                   Q${ neckSlice.midX.toFixed(2) } ${ (neckTopY + 8).toFixed(2) } ${ (shoulderSlice.lx + 4).toFixed(2) } ${ shoulderY + 4 }
                   Z"
                fill="${ prim.shadow }" stroke="${ ink }" stroke-width="2.0"/>
        </g>
      `;
    } else if (styleId === 'winter_gardecorps_fur') {
      // Fur Collar
      collarNeck = `
        <g id="charClothingFurCollar">
          <path d="M${ (shoulderSlice.lx + 3).toFixed(2) } ${ shoulderY + 4 }
                   Q${ neckSlice.midX.toFixed(2) } ${ (shoulderY + 12 * c).toFixed(2) } ${ (shoulderSlice.rxEdge - 3).toFixed(2) } ${ shoulderY + 4 }
                   L${ neckCutRx.toFixed(2) } ${ neckBaseY }
                   Q${ neckSlice.midX.toFixed(2) } ${ neckDrop.toFixed(2) } ${ neckCutLx.toFixed(2) } ${ neckBaseY }
                   Z"
                fill="${ sec.base }" stroke="${ ink }" stroke-width="2.0"/>
          <circle cx="${ cx + 3 * s }" cy="${ neckBaseY + 6 }" r="3.2" fill="#d97706" stroke="${ ink }" stroke-width="1.2"/>
        </g>
      `;
    } else if (styleId === 'bliaut_and_surcoat' || styleId === 'guinevere_court_gown') {
      // Embroidered Gold Boat Neckline Band
      collarNeck = `
        <path d="M${ neckCutLx.toFixed(2) } ${ neckBaseY }
                 Q${ neckSlice.midX.toFixed(2) } ${ neckDrop.toFixed(2) } ${ neckCutRx.toFixed(2) } ${ neckBaseY }"
              fill="none" stroke="${ sec.base }" stroke-width="3.2"/>
      `;
    } else if (styleId === 'knight_aketon_mail') {
      // Maille Coif around collar
      collarNeck = `
        <path d="M${ (neckCutLx - 3).toFixed(2) } ${ neckBaseY }
                 Q${ neckSlice.midX.toFixed(2) } ${ (neckDrop + 2).toFixed(2) } ${ (neckCutRx + 3).toFixed(2) } ${ neckBaseY }"
              fill="none" stroke="#475569" stroke-width="3.5" stroke-dasharray="2,2"/>
      `;
    }

    // Cloak Front Clasp (for garments with mantles)
    let cloakFront = '';
    if (hasCloak && isFront) {
      const morseCX = cx + 2 * s;
      const morseCY = neckBaseY + 7;
      cloakFront = `
        <g id="charClothingMorseClasp">
          <line x1="${ (morseCX - 8).toFixed(2) }" y1="${ morseCY }" x2="${ (morseCX + 8).toFixed(2) }" y2="${ morseCY }" stroke="${ sec.base }" stroke-width="2.2"/>
          <circle cx="${ (morseCX - 7).toFixed(2) }" cy="${ morseCY }" r="2.8" fill="${ sec.base }" stroke="${ ink }" stroke-width="1.1"/>
          <circle cx="${ (morseCX + 7).toFixed(2) }" cy="${ morseCY }" r="2.8" fill="${ sec.base }" stroke="${ ink }" stroke-width="1.1"/>
        </g>
      `;
    }

    // Nun Veil Draped Over Head & Crown
    let veilOverHead = '';
    if (styleId === 'medieval_nun_habit') {
      veilOverHead = `
        <g id="charClothingNunVeilOver">
          <!-- White linen under-coif brow band -->
          <path d="M${ (headChinX - headRX * 0.78).toFixed(2) } ${ (headCY - headRY * 0.32).toFixed(2) }
                   Q${ headChinX.toFixed(2) } ${ (headCY - headRY * 0.60).toFixed(2) } ${ (headChinX + headRX * 0.78).toFixed(2) } ${ (headCY - headRY * 0.32).toFixed(2) }"
                fill="none" stroke="#f8fafc" stroke-width="5.0"/>
          <!-- Draped black veil covering crown, temples, and falling over shoulders -->
          <path d="M${ (craniumSlice.lx - 2.5).toFixed(2) } ${ headCY + 4 }
                   C${ (craniumSlice.lx - 3.5).toFixed(2) } ${ headTopY - 2.5 }, ${ (craniumSlice.rxEdge + 3.5).toFixed(2) } ${ headTopY - 2.5 }, ${ (craniumSlice.rxEdge + 2.5).toFixed(2) } ${ headCY + 4 }
                   Q${ (craniumSlice.rxEdge - 1).toFixed(2) } ${ (headCY - headRY * 0.35).toFixed(2) } ${ (headChinX + headRX * 0.85).toFixed(2) } ${ chinY }
                   L${ (shoulderSlice.rxEdge + 2).toFixed(2) } ${ shoulderY + 8 }
                   L${ (shoulderSlice.rxEdge - 4).toFixed(2) } ${ shoulderY + 8 }
                   L${ (neckSlice.rxEdge + 1).toFixed(2) } ${ neckBaseY }
                   Q${ craniumSlice.midX.toFixed(2) } ${ (headCY - headRY * 0.45).toFixed(2) } ${ (neckSlice.lx - 1).toFixed(2) } ${ neckBaseY }
                   L${ (shoulderSlice.lx + 4).toFixed(2) } ${ shoulderY + 8 }
                   L${ (shoulderSlice.lx - 2).toFixed(2) } ${ shoulderY + 8 }
                   L${ (headChinX - headRX * 0.85).toFixed(2) } ${ chinY }
                   Q${ (craniumSlice.lx + 1).toFixed(2) } ${ (headCY - headRY * 0.35).toFixed(2) } ${ (craniumSlice.lx - 2.5).toFixed(2) } ${ headCY + 4 }
                   Z"
                fill="${ prim.base }" stroke="${ ink }" stroke-width="2.1"/>
          <!-- Crown highlight / fold line -->
          <path d="M${ (headChinX - headRX * 0.35).toFixed(2) } ${ headTopY + 1 } Q${ headChinX.toFixed(2) } ${ headTopY } ${ (headChinX + headRX * 0.35).toFixed(2) } ${ headTopY + 1 }"
                fill="none" stroke="${ prim.highlight }" stroke-width="1.3" opacity="0.6"/>
        </g>
      `;
    }

    return { behindBody, legsCovering, body, collarNeck, cloakFront, sleevesFar, sleevesNear, veilOverHead };
  }


  function renderHairLibrary() {
    if (!charHairStyleGrid) return;
    charHairStyleGrid.innerHTML = '';

    const activeStyleId = workingChar.hairStyle || 'knightly_waves';
    const activeColor = workingChar.hairColor || '#3a261a';

    const filteredStyles = HAIR_STYLE_CATALOG.filter(item => {
      if (charHairFilter === 'all') return true;
      if (charHairFilter === '12th_c' || charHairFilter === '13th_c') return item.category.includes('12th_c') || item.category.includes('13th_c');
      if (charHairFilter === 'arthurian') return item.category.includes('arthurian');
      if (charHairFilter === 'short') return item.length === 'short' || item.length === 'medium';
      if (charHairFilter === 'long') return item.length === 'long';
      return true;
    });

    filteredStyles.forEach(style => {
      const card = document.createElement('div');
      card.className = `hair-style-card ${style.id === activeStyleId ? 'active' : ''}`;
      card.dataset.styleId = style.id;
      card.title = `${style.name} (${style.setting})\n${style.desc}`;

      card.innerHTML = `
        <div class="hair-card-preview">
          ${ getHairPreviewSvg(style.id, activeColor) }
        </div>
        <div class="hair-card-info">
          <span class="hair-card-name">${ escapeHtml(style.name) }</span>
          <span class="hair-card-badge">${ escapeHtml(style.badge) }</span>
        </div>
      `;

      card.addEventListener('click', () => {
        workingChar.hairStyle = style.id;
        renderHairLibrary();
        updateCharacterStageUI();
      });

      charHairStyleGrid.appendChild(card);
    });

    // Render Historical & Mythical Hair Swatches
    if (charHairColorSwatches && charHairColorSwatches.children.length === 0) {
      HISTORICAL_HAIR_COLORS.forEach(c => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `color-swatch ${c.hex.toLowerCase() === activeColor.toLowerCase() ? 'active' : ''}`;
        btn.dataset.color = c.hex;
        btn.style.backgroundColor = c.hex;
        btn.title = `${c.name} (${c.note})`;
        btn.addEventListener('click', () => {
          workingChar.hairColor = c.hex;
          if (charHairColorPicker) charHairColorPicker.value = c.hex;
          renderHairLibrary();
          updateCharacterStageUI();
        });
        charHairColorSwatches.appendChild(btn);
      });
    } else if (charHairColorSwatches) {
      charHairColorSwatches.querySelectorAll('.color-swatch').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.color.toLowerCase() === activeColor.toLowerCase());
      });
    }
  }

  function renderClothingLibrary() {
    if (!charClothingStyleGrid) return;
    charClothingStyleGrid.innerHTML = '';

    const activeStyleId = workingChar.clothingStyle || (workingChar.gender === 'female' ? 'bliaut_and_surcoat' : 'cotte_surcoat_nobleman');
    const activePrimaryColor = workingChar.clothingColor || (workingChar.gender === 'female' ? '#1e3a8a' : '#831843');
    const activeSecondaryColor = workingChar.clothingSecondaryColor || (workingChar.gender === 'female' ? '#f59e0b' : '#eab308');

    const filteredStyles = CLOTHING_STYLE_CATALOG.filter(item => {
      if (charClothingFilter === 'all') return true;
      if (charClothingFilter === '12th_c' || charClothingFilter === '13th_c') return item.category === '12th_c' || item.category === '13th_c';
      if (charClothingFilter === 'arthurian') return item.category === 'arthurian';
      if (charClothingFilter === 'clergy') return item.subCategory.toLowerCase().includes('clergy') || item.subCategory.toLowerCase().includes('religious');
      if (charClothingFilter === 'peasant') return item.subCategory.toLowerCase().includes('peasant') || item.subCategory.toLowerCase().includes('commoner');
      if (charClothingFilter === 'noble') return item.subCategory.toLowerCase().includes('noble') || item.subCategory.toLowerCase().includes('royal') || item.subCategory.toLowerCase().includes('court');
      if (charClothingFilter === 'martial') return item.subCategory.toLowerCase().includes('knight') || item.subCategory.toLowerCase().includes('martial');
      if (charClothingFilter === 'winter') return item.season.toLowerCase().includes('winter') || item.name.toLowerCase().includes('winter');
      return true;
    });

    filteredStyles.forEach(style => {
      const card = document.createElement('div');
      card.className = `clothing-style-card ${style.id === activeStyleId ? 'active' : ''}`;
      card.dataset.clothingId = style.id;
      card.title = `${style.name} (${style.badge})\n${style.desc}`;

      card.innerHTML = `
        <div class="clothing-card-preview">
          ${ getClothingCardThumbnailSvg(style.id, activePrimaryColor, activeSecondaryColor) }
        </div>
        <div class="clothing-card-info">
          <span class="clothing-card-name">${ escapeHtml(style.name) }</span>
          <span class="clothing-card-badge">${ escapeHtml(style.badge) }</span>
        </div>
      `;

      card.addEventListener('click', () => {
        workingChar.clothingStyle = style.id;
        if (style.defaultPrimary && !workingChar.customPrimaryColorPicked) {
          workingChar.clothingColor = style.defaultPrimary;
          if (charClothingColorPicker) charClothingColorPicker.value = style.defaultPrimary;
          if (charClothingColorHex) charClothingColorHex.textContent = style.defaultPrimary.toUpperCase();
        }
        if (style.defaultSecondary && !workingChar.customSecondaryColorPicked) {
          workingChar.clothingSecondaryColor = style.defaultSecondary;
          if (charClothingSecondaryPicker) charClothingSecondaryPicker.value = style.defaultSecondary;
          if (charClothingSecondaryHex) charClothingSecondaryHex.textContent = style.defaultSecondary.toUpperCase();
        }
        renderClothingLibrary();
        updateCharacterStageUI();
      });

      charClothingStyleGrid.appendChild(card);
    });

    // Render Historical Clothing Primary Swatches
    if (charClothingColorSwatches && charClothingColorSwatches.children.length === 0) {
      HISTORICAL_CLOTHING_COLORS.forEach(c => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `color-swatch ${c.hex.toLowerCase() === activePrimaryColor.toLowerCase() ? 'active' : ''}`;
        btn.dataset.color = c.hex;
        btn.style.backgroundColor = c.hex;
        btn.title = `${c.name} (${c.note})`;
        btn.addEventListener('click', () => {
          workingChar.clothingColor = c.hex;
          workingChar.customPrimaryColorPicked = true;
          if (charClothingColorPicker) charClothingColorPicker.value = c.hex;
          if (charClothingColorHex) charClothingColorHex.textContent = c.hex.toUpperCase();
          renderClothingLibrary();
          updateCharacterStageUI();
        });
        charClothingColorSwatches.appendChild(btn);
      });
    } else if (charClothingColorSwatches) {
      charClothingColorSwatches.querySelectorAll('.color-swatch').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.color.toLowerCase() === activePrimaryColor.toLowerCase());
      });
    }

    // Render Secondary Swatches
    if (charClothingSecondarySwatches && charClothingSecondarySwatches.children.length === 0) {
      HISTORICAL_SECONDARY_COLORS.forEach(c => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `color-swatch ${c.hex.toLowerCase() === activeSecondaryColor.toLowerCase() ? 'active' : ''}`;
        btn.dataset.color = c.hex;
        btn.style.backgroundColor = c.hex;
        btn.title = `${c.name} (${c.note})`;
        btn.addEventListener('click', () => {
          workingChar.clothingSecondaryColor = c.hex;
          workingChar.customSecondaryColorPicked = true;
          if (charClothingSecondaryPicker) charClothingSecondaryPicker.value = c.hex;
          if (charClothingSecondaryHex) charClothingSecondaryHex.textContent = c.hex.toUpperCase();
          renderClothingLibrary();
          updateCharacterStageUI();
        });
        charClothingSecondarySwatches.appendChild(btn);
      });
    } else if (charClothingSecondarySwatches) {
      charClothingSecondarySwatches.querySelectorAll('.color-swatch').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.color.toLowerCase() === activeSecondaryColor.toLowerCase());
      });
    }

    // Update active label and badge
    const activeObj = CLOTHING_STYLE_CATALOG.find(item => item.id === activeStyleId);
    if (charActiveClothingNameLabel && activeObj) {
      charActiveClothingNameLabel.textContent = `Attire: ${activeObj.name}`;
    }
    if (charClothingStyleBadge && activeObj) {
      charClothingStyleBadge.textContent = activeObj.badge;
    }
  }

  function initCharacterStudioTabs() {
    if (!charTabBtnAnatomy || !charTabBtnStyle) return;

    function switchTab(tabName) {
      const isAnatomy = tabName === 'anatomy';
      const isStyle = tabName === 'style';
      const isFeatures = tabName === 'features';

      charTabBtnAnatomy.classList.toggle('active', isAnatomy);
      charTabBtnAnatomy.setAttribute('aria-selected', isAnatomy ? 'true' : 'false');
      charTabBtnStyle.classList.toggle('active', isStyle);
      charTabBtnStyle.setAttribute('aria-selected', isStyle ? 'true' : 'false');
      if (charTabBtnFeatures) {
        charTabBtnFeatures.classList.toggle('active', isFeatures);
        charTabBtnFeatures.setAttribute('aria-selected', isFeatures ? 'true' : 'false');
      }

      if (charTabPanelAnatomy) charTabPanelAnatomy.style.display = isAnatomy ? 'flex' : 'none';
      if (charTabPanelStyle) charTabPanelStyle.style.display = isStyle ? 'flex' : 'none';
      if (charTabPanelFeatures) charTabPanelFeatures.style.display = isFeatures ? 'flex' : 'none';
    }

    charTabBtnAnatomy.addEventListener('click', () => switchTab('anatomy'));
    charTabBtnStyle.addEventListener('click', () => switchTab('style'));
    if (charTabBtnFeatures) {
      charTabBtnFeatures.addEventListener('click', () => switchTab('features'));
    }
  }

  function renderStageRuler() {
    if (!charStageRuler) return;
    charStageRuler.innerHTML = '';

    // Stage represents up to 240cm (approx 7' 10.5" / 8ft max)
    const maxCm = 240;

    // Remove any previous stage grid lines from charHeightStage
    if (charHeightStage) {
      charHeightStage.querySelectorAll('.stage-grid-line').forEach(el => el.remove());
    }

    // 1. Metric cm marks from 90 to 240
    for (let cm = 90; cm <= maxCm; cm += 10) {
      const bottomPercent = (cm / maxCm) * 100;
      const isMajor = (cm % 20 === 0);

      const tick = document.createElement('div');
      tick.className = 'ruler-tick-mark';
      tick.style.bottom = `${bottomPercent}%`;

      if (isMajor) {
        tick.innerHTML = `
          <span class="ruler-tick-label">${cm}cm</span>
          <div class="ruler-tick-line major"></div>
        `;
      } else {
        tick.innerHTML = `
          <div class="ruler-tick-line"></div>
        `;
      }
      charStageRuler.appendChild(tick);

      // Subtle horizontal grid line for every 50cm
      if (cm % 50 === 0 && charHeightStage) {
        const gridLine = document.createElement('div');
        gridLine.className = 'stage-grid-line major';
        gridLine.style.bottom = `${bottomPercent}%`;
        charHeightStage.appendChild(gridLine);
      }
    }

    // 2. Imperial Foot marks (3ft, 4ft, 5ft, 6ft, 7ft)
    for (let ft = 3; ft <= 7; ft++) {
      const cmVal = ft * 30.48;
      if (cmVal <= maxCm) {
        const bottomPercent = (cmVal / maxCm) * 100;
        const tick = document.createElement('div');
        tick.className = 'ruler-tick-mark';
        tick.style.bottom = `${bottomPercent}%`;
        tick.innerHTML = `
          <span class="ruler-tick-label imperial">${ft}'</span>
          <div class="ruler-tick-line major" style="background-color: var(--accent-secondary); width: 22px;"></div>
        `;
        charStageRuler.appendChild(tick);

        if (charHeightStage) {
          const gridLine = document.createElement('div');
          gridLine.className = 'stage-grid-line major';
          gridLine.style.bottom = `${bottomPercent}%`;
          gridLine.style.borderColor = 'rgba(6, 182, 212, 0.25)';
          charHeightStage.appendChild(gridLine);
        }
      }
    }
  }

  /**
   * Monotone Cubic Bezier Spline Builder (Fritsch-Carlson algorithm) for vertical anatomical contours.
   * Given an array of { x, y } points with strictly monotonic y, returns a C1-continuous SVG cubic
   * Bezier path segment string ('C x1 y1, x2 y2, x y ...') with zero overshoots, kinks, or sharp corners
   * even at extreme 20%–300% slider combinations.
   */
  function buildSmoothVerticalSpline(points, startSlope = null, endSlope = null) {
    const n = points.length;
    if (n < 2) return '';
    if (n === 2) {
      return `L${points[1].x.toFixed(2)} ${points[1].y.toFixed(2)}`;
    }

    const dy = new Array(n - 1);
    const secants = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      const rawDy = points[i + 1].y - points[i].y;
      dy[i] = Math.abs(rawDy) < 0.001 ? (rawDy >= 0 ? 0.001 : -0.001) : rawDy;
      secants[i] = (points[i + 1].x - points[i].x) / dy[i];
    }

    const tangents = new Array(n);
    tangents[0] = startSlope !== null ? startSlope : secants[0] * 0.55;
    tangents[n - 1] = endSlope !== null ? endSlope : secants[n - 2] * 0.55;

    for (let i = 1; i < n - 1; i++) {
      const m0 = secants[i - 1];
      const m1 = secants[i];
      if (m0 * m1 <= 0) {
        // Local extremum (e.g. bust peak, waist cinch, abdomen swell, or hip peak): vertical tangent
        tangents[i] = 0;
      } else {
        const w1 = 2 * dy[i] + dy[i - 1];
        const w2 = dy[i] + 2 * dy[i - 1];
        tangents[i] = (w1 + w2) / (w1 / m0 + w2 / m1);
      }
    }

    // Clamp tangents to preserve Fritsch-Carlson monotonicity (no loops or overshoot bulges)
    for (let i = 0; i < n - 1; i++) {
      const m = secants[i];
      if (Math.abs(m) < 0.0001) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
      } else {
        const alpha = tangents[i] / m;
        const beta = tangents[i + 1] / m;
        const mag = Math.hypot(alpha, beta);
        if (mag > 3.0) {
          const tau = 3.0 / mag;
          tangents[i] = tau * alpha * m;
          tangents[i + 1] = tau * beta * m;
        }
      }
    }

    let d = '';
    for (let i = 0; i < n - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const h = dy[i];
      const cp1x = p0.x + (tangents[i] * h) / 3;
      const cp1y = p0.y + h / 3;
      const cp2x = p1.x - (tangents[i + 1] * h) / 3;
      const cp2y = p1.y - h / 3;
      d += ` C${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
    }
    return d;
  }

  /**
   * Renders a 2D European Graphic Novel (Bande Dessinée / Ligne Claire) Blank-Slate Human Model
   * Pose: Standing neutral, hands relaxed by sides, neutral expression, at any 15° angle (0° to 345°).
   * Supports dynamic Height scaling, Leg Length (20–300%), Arm Length (20–300%),
   * Head Length/Width (20–300%), Neck Length/Width (20–300%), Ear Length/Width (20–300%),
   * Upper Arm Length/Width (20–300%), Forearm Length/Width (20–300%), Hand Length/Width (20–300%),
   * Chest, Breast, Waist, Lower Abdomen, Hip, Thigh, Calf, Foot size (20–300%),
   * Skin Color, Eye Color, Female/Male anatomy, and 360° turnaround in 15° increments.
   */
  function buildDistinctiveFeatureShapeSvg(shape = 'slash', size = 10, color = '#b91c1c', ink = '#1a1614') {
    const r = Math.max(2, Number(size) || 10) * 0.5;
    const sw = Math.max(1.1, r * 0.28);
    switch (shape) {
      case 'jagged':
        return `<path d="M${(-r).toFixed(2)} ${(-r * 0.6).toFixed(2)} L${(-r * 0.35).toFixed(2)} ${(r * 0.2).toFixed(2)} L${(r * 0.1).toFixed(2)} ${(-r * 0.25).toFixed(2)} L${(r * 0.45).toFixed(2)} ${(r * 0.45).toFixed(2)} L${r.toFixed(2)} ${(-r * 0.15).toFixed(2)}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'cross':
        return `<path d="M${(-r * 0.75).toFixed(2)} ${(-r * 0.75).toFixed(2)} L${(r * 0.75).toFixed(2)} ${(r * 0.75).toFixed(2)} M${(r * 0.75).toFixed(2)} ${(-r * 0.75).toFixed(2)} L${(-r * 0.75).toFixed(2)} ${(r * 0.75).toFixed(2)}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
      case 'stitch': {
        const half = r * 0.9;
        return `
          <line x1="${(-half).toFixed(2)}" y1="0" x2="${half.toFixed(2)}" y2="0" stroke="${color}" stroke-width="${(sw * 0.9).toFixed(2)}" stroke-linecap="round"/>
          <line x1="${(-half * 0.65).toFixed(2)}" y1="${(-r * 0.35).toFixed(2)}" x2="${(-half * 0.55).toFixed(2)}" y2="${(r * 0.35).toFixed(2)}" stroke="${ink}" stroke-width="${(sw * 0.65).toFixed(2)}" stroke-linecap="round"/>
          <line x1="0" y1="${(-r * 0.38).toFixed(2)}" x2="0" y2="${(r * 0.38).toFixed(2)}" stroke="${ink}" stroke-width="${(sw * 0.65).toFixed(2)}" stroke-linecap="round"/>
          <line x1="${(half * 0.55).toFixed(2)}" y1="${(-r * 0.35).toFixed(2)}" x2="${(half * 0.65).toFixed(2)}" y2="${(r * 0.35).toFixed(2)}" stroke="${ink}" stroke-width="${(sw * 0.65).toFixed(2)}" stroke-linecap="round"/>
        `;
      }
      case 'dot':
        return `<circle cx="0" cy="0" r="${Math.max(1.2, r * 0.38).toFixed(2)}" fill="${color}"/>`;
      case 'freckles': {
        const d = Math.max(0.8, r * 0.16);
        return `
          <circle cx="${(-r * 0.55).toFixed(2)}" cy="${(-r * 0.2).toFixed(2)}" r="${d.toFixed(2)}" fill="${color}" opacity="0.85"/>
          <circle cx="0" cy="${(-r * 0.35).toFixed(2)}" r="${(d * 0.9).toFixed(2)}" fill="${color}" opacity="0.8"/>
          <circle cx="${(r * 0.5).toFixed(2)}" cy="${(-r * 0.1).toFixed(2)}" r="${d.toFixed(2)}" fill="${color}" opacity="0.85"/>
          <circle cx="${(-r * 0.25).toFixed(2)}" cy="${(r * 0.25).toFixed(2)}" r="${(d * 0.95).toFixed(2)}" fill="${color}" opacity="0.8"/>
          <circle cx="${(r * 0.3).toFixed(2)}" cy="${(r * 0.3).toFixed(2)}" r="${(d * 0.85).toFixed(2)}" fill="${color}" opacity="0.75"/>
        `;
      }
      case 'birthmark':
        return `<path d="M${(-r * 0.7).toFixed(2)} ${(-r * 0.15).toFixed(2)} C${(-r * 0.8).toFixed(2)} ${(-r * 0.75).toFixed(2)}, ${(r * 0.2).toFixed(2)} ${(-r * 0.85).toFixed(2)}, ${(r * 0.65).toFixed(2)} ${(-r * 0.25).toFixed(2)} C${(r * 0.95).toFixed(2)} ${(r * 0.25).toFixed(2)}, ${(r * 0.35).toFixed(2)} ${(r * 0.8).toFixed(2)}, ${(-r * 0.35).toFixed(2)} ${(r * 0.65).toFixed(2)} C${(-r * 0.85).toFixed(2)} ${(r * 0.5).toFixed(2)}, ${(-r * 0.65).toFixed(2)} ${(r * 0.15).toFixed(2)}, ${(-r * 0.7).toFixed(2)} ${(-r * 0.15).toFixed(2)} Z" fill="${color}" opacity="0.78"/>`;
      case 'tattoo_star': {
        const outer = r * 0.95;
        const inner = r * 0.4;
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const radA = (i * Math.PI) / 5 - Math.PI / 2;
          const radLen = i % 2 === 0 ? outer : inner;
          pts.push(`${(Math.cos(radA) * radLen).toFixed(2)},${(Math.sin(radA) * radLen).toFixed(2)}`);
        }
        return `<polygon points="${pts.join(' ')}" fill="${color}" stroke="${ink}" stroke-width="0.6"/>`;
      }
      case 'tattoo_crescent':
        return `<path d="M${(r * 0.35).toFixed(2)} ${(-r * 0.85).toFixed(2)} A${(r * 0.85).toFixed(2)} ${(r * 0.85).toFixed(2)} 0 1 0 ${(r * 0.35).toFixed(2)} ${(r * 0.85).toFixed(2)} A${(r * 0.62).toFixed(2)} ${(r * 0.68).toFixed(2)} 0 1 1 ${(r * 0.35).toFixed(2)} ${(-r * 0.85).toFixed(2)} Z" fill="${color}"/>`;
      case 'bandage': {
        const bw = r * 1.6;
        const bh = r * 0.68;
        return `
          <rect x="${(-bw * 0.5).toFixed(2)}" y="${(-bh * 0.5).toFixed(2)}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}" rx="${(bh * 0.32).toFixed(2)}" fill="${color}" stroke="${ink}" stroke-width="0.9"/>
          <rect x="${(-bw * 0.22).toFixed(2)}" y="${(-bh * 0.36).toFixed(2)}" width="${(bw * 0.44).toFixed(2)}" height="${(bh * 0.72).toFixed(2)}" rx="1" fill="rgba(0,0,0,0.08)"/>
        `;
      }
      case 'slash':
      default:
        return `<path d="M${(-r * 0.9).toFixed(2)} ${(-r * 0.65).toFixed(2)} Q0 ${(-r * 0.12).toFixed(2)} ${(r * 0.9).toFixed(2)} ${(r * 0.65).toFixed(2)}" fill="none" stroke="${color}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`;
    }
  }

  const EXPRESSIONS_LIBRARY = [
    // Neutral & Joy
    { id: 'neutral', name: 'Neutral', icon: '😐', cat: 'subtle', browAngleOffset: 0, browYOffset: 0, eyeOpenScale: 1, pupilScale: 1, mouthCurve: 0, mouthOpen: 0, mouthWidthScale: 1 },
    { id: 'content', name: 'Content', icon: '🙂', cat: 'joy', browAngleOffset: 3, browYOffset: -0.4, eyeOpenScale: 0.94, pupilScale: 1.04, mouthCurve: 1.4, mouthOpen: 0, mouthWidthScale: 1.05 },
    { id: 'happy', name: 'Happy', icon: '😊', cat: 'joy', browAngleOffset: 6, browYOffset: -1.1, eyeOpenScale: 0.92, pupilScale: 1.05, mouthCurve: 2.2, mouthOpen: 0.4, mouthWidthScale: 1.15, blush: true },
    { id: 'beaming', name: 'Beaming', icon: '😁', cat: 'joy', browAngleOffset: 7, browYOffset: -1.3, eyeOpenScale: 1.05, pupilScale: 1.08, mouthCurve: 2.5, mouthOpen: 1.5, grittedTeeth: true, mouthWidthScale: 1.25, blush: true },
    { id: 'laughing', name: 'Laughing', icon: '😄', cat: 'joy', browAngleOffset: 8, browYOffset: -1.4, eyeOpenScale: 0.25, eyeSquint: true, pupilScale: 1, mouthCurve: 2.4, mouthOpen: 2.6, mouthWidthScale: 1.25, blush: true },
    { id: 'starry_eyed', name: 'Starry-Eyed', icon: '🤩', cat: 'joy', browAngleOffset: 9, browYOffset: -1.8, eyeOpenScale: 1.25, pupilScale: 1.15, starEyes: true, mouthCurve: 2.3, mouthOpen: 1.8, mouthWidthScale: 1.15, blush: true },
    { id: 'flirty', name: 'Flirty', icon: '😘', cat: 'joy', browAngleOffset: 4, browYOffset: -0.5, eyeOpenScale: 0.85, halfLid: true, gazeOffset: 0.28, pupilScale: 1.05, mouthCurve: 1.5, mouthSmirk: true, mouthOpen: 0, mouthWidthScale: 0.92, blush: true },
    { id: 'wink', name: 'Wink', icon: '😉', cat: 'joy', browAngleOffset: 6, browYOffset: -0.8, eyeOpenScale: 0.95, winkSide: 1, pupilScale: 1.05, mouthCurve: 2.0, mouthOpen: 0.3, mouthWidthScale: 1.1 },
    { id: 'mischievous', name: 'Mischievous', icon: '😜', cat: 'joy', browAngleOffset: 2, browAsym: true, browYOffset: -0.6, eyeOpenScale: 0.88, gazeOffset: 0.35, pupilScale: 0.95, mouthCurve: 2.1, mouthSmirk: true, mouthOpen: 1.1, mouthWidthScale: 1.12 },

    // Sadness & Vulnerability
    { id: 'melancholy', name: 'Melancholy', icon: '😔', cat: 'sad', browAngleOffset: 10, browYOffset: 0.2, eyeOpenScale: 0.82, halfLid: true, gazeOffset: -0.2, pupilScale: 1, mouthCurve: -1.1, mouthOpen: 0, mouthWidthScale: 0.85 },
    { id: 'sad', name: 'Sad', icon: '😢', cat: 'sad', browAngleOffset: 15, browYOffset: 0.3, eyeOpenScale: 0.88, pupilScale: 1.05, mouthCurve: -2.0, mouthOpen: 0, mouthWidthScale: 0.85 },
    { id: 'teary', name: 'Holding Tears', icon: '🥹', cat: 'sad', browAngleOffset: 16, browYOffset: -0.2, eyeOpenScale: 1.12, pupilScale: 1.15, mouthCurve: -0.8, mouthWavy: true, mouthOpen: 0, mouthWidthScale: 0.88, tears: true },
    { id: 'crying', name: 'Crying', icon: '😭', cat: 'sad', browAngleOffset: 20, browYOffset: 0.5, eyeOpenScale: 0.35, eyeSquint: true, pupilScale: 0.9, mouthCurve: -2.2, mouthOpen: 2.0, mouthWidthScale: 0.95, tears: true },
    { id: 'heartbroken', name: 'Heartbroken', icon: '💔', cat: 'sad', browAngleOffset: 22, browYOffset: 0.6, eyeOpenScale: 0.9, pupilScale: 0.75, mouthCurve: -2.3, mouthWavy: true, mouthOpen: 0.9, mouthWidthScale: 0.9, tears: true },
    { id: 'guilty', name: 'Guilty', icon: '😥', cat: 'sad', browAngleOffset: 12, browYOffset: -0.4, eyeOpenScale: 0.92, gazeOffset: -0.4, pupilScale: 0.9, mouthCurve: -0.7, mouthWavy: true, mouthOpen: 0, mouthWidthScale: 0.8, sweatDrop: true },
    { id: 'exhausted', name: 'Exhausted', icon: '😩', cat: 'sad', browAngleOffset: 10, browYOffset: 0.8, eyeOpenScale: 0.72, halfLid: true, pupilScale: 0.85, mouthCurve: -1.5, mouthOpen: 1.8, mouthWidthScale: 0.95 },

    // Anger & Intensity
    { id: 'annoyed', name: 'Annoyed', icon: '😒', cat: 'anger', browAngleOffset: -9, browYOffset: 0.7, eyeOpenScale: 0.75, halfLid: true, gazeOffset: 0.35, pupilScale: 0.9, mouthCurve: -0.9, mouthOpen: 0, mouthWidthScale: 0.9 },
    { id: 'stern', name: 'Stern', icon: '😑', cat: 'anger', browAngleOffset: -8, browYOffset: 0.8, eyeOpenScale: 0.82, pupilScale: 0.92, mouthCurve: -0.4, mouthOpen: 0, mouthWidthScale: 0.95 },
    { id: 'determined', name: 'Determined', icon: '😤', cat: 'anger', browAngleOffset: -14, browYOffset: 0.9, eyeOpenScale: 0.78, pupilScale: 0.9, mouthCurve: -0.9, mouthOpen: 0, mouthWidthScale: 0.92 },
    { id: 'angry', name: 'Angry', icon: '😠', cat: 'anger', browAngleOffset: -18, browYOffset: 1.2, eyeOpenScale: 0.72, pupilScale: 0.85, mouthCurve: -2.2, mouthOpen: 0.2, mouthWidthScale: 1.0 },
    { id: 'gritting', name: 'Gritting Teeth', icon: '😬', cat: 'anger', browAngleOffset: -16, browYOffset: 1.1, eyeOpenScale: 0.82, pupilScale: 0.78, mouthCurve: -0.5, mouthOpen: 1.4, grittedTeeth: true, mouthWidthScale: 1.22 },
    { id: 'furious', name: 'Furious', icon: '😡', cat: 'anger', browAngleOffset: -24, browYOffset: 1.6, eyeOpenScale: 0.65, pupilScale: 0.72, mouthCurve: -2.5, mouthOpen: 2.4, mouthWidthScale: 1.2, angerVein: true },
    { id: 'menacing', name: 'Menacing', icon: '👿', cat: 'anger', browAngleOffset: -22, browYOffset: 1.4, eyeOpenScale: 0.68, halfLid: true, pupilScale: 0.7, mouthCurve: 1.2, mouthSmirk: true, mouthOpen: 0, mouthWidthScale: 1.15 },
    { id: 'evil_grin', name: 'Evil Grin', icon: '😈', cat: 'anger', browAngleOffset: -20, browYOffset: 0.9, eyeOpenScale: 0.72, pupilScale: 0.75, mouthCurve: 2.6, mouthOpen: 1.6, grittedTeeth: true, mouthWidthScale: 1.3 },

    // Surprise & Fear
    { id: 'curious', name: 'Curious', icon: '🤨', cat: 'shock', browAngleOffset: 5, browAsym: true, browYOffset: -1.4, eyeOpenScale: 1.1, gazeOffset: 0.2, pupilScale: 1.02, mouthCurve: 0.2, mouthOpen: 0.9, mouthWidthScale: 0.65 },
    { id: 'surprised', name: 'Surprised', icon: '😮', cat: 'shock', browAngleOffset: 8, browYOffset: -2.4, eyeOpenScale: 1.38, pupilScale: 0.78, mouthCurve: 0, mouthOpen: 2.2, mouthWidthScale: 0.55 },
    { id: 'amazed', name: 'Amazed', icon: '😲', cat: 'shock', browAngleOffset: 10, browYOffset: -2.5, eyeOpenScale: 1.4, pupilScale: 1.12, starEyes: true, mouthCurve: 1.6, mouthOpen: 2.2, mouthWidthScale: 0.85 },
    { id: 'shocked', name: 'Shocked', icon: '😱', cat: 'shock', browAngleOffset: 14, browYOffset: -3.0, eyeOpenScale: 1.5, pupilScale: 0.55, mouthCurve: -0.6, mouthOpen: 3.2, mouthWidthScale: 0.78, sweatDrop: true },
    { id: 'scared', name: 'Scared', icon: '😨', cat: 'shock', browAngleOffset: 18, browYOffset: -1.8, eyeOpenScale: 1.32, pupilScale: 0.62, mouthCurve: -1.4, mouthWavy: true, mouthOpen: 1.5, mouthWidthScale: 0.88, sweatDrop: true },
    { id: 'nervous', name: 'Nervous', icon: '😰', cat: 'shock', browAngleOffset: 13, browYOffset: -1.0, eyeOpenScale: 1.08, gazeOffset: -0.35, pupilScale: 0.8, mouthCurve: -0.6, mouthWavy: true, mouthOpen: 0.4, mouthWidthScale: 0.9, sweatDrop: true },

    // Subtle & Comic Acting
    { id: 'smirk', name: 'Smirk', icon: '😏', cat: 'subtle', browAngleOffset: 0, browAsym: true, browYOffset: -0.6, eyeOpenScale: 0.82, gazeOffset: 0.25, pupilScale: 1, mouthCurve: 1.4, mouthSmirk: true, mouthOpen: 0, mouthWidthScale: 1.05 },
    { id: 'skeptical', name: 'Skeptical', icon: '🧐', cat: 'subtle', browAngleOffset: 2, browAsym: true, browYOffset: -1.2, eyeOpenScale: 0.78, halfLid: true, gazeOffset: -0.28, pupilScale: 0.95, mouthCurve: -0.4, mouthOpen: 0, mouthWidthScale: 0.85 },
    { id: 'confused', name: 'Confused', icon: '😕', cat: 'subtle', browAngleOffset: 4, browAsym: true, browYOffset: -0.5, eyeOpenScale: 1.05, pupilScale: 0.95, mouthCurve: -0.8, mouthWavy: true, mouthOpen: 0, mouthWidthScale: 0.82 },
    { id: 'deadpan', name: 'Deadpan', icon: '😶', cat: 'subtle', browAngleOffset: 0, browYOffset: 0.4, eyeOpenScale: 0.68, halfLid: true, pupilScale: 0.72, mouthCurve: 0, mouthOpen: 0, mouthWidthScale: 0.88 },
    { id: 'sleepy', name: 'Sleepy', icon: '🥱', cat: 'subtle', browAngleOffset: 4, browYOffset: 0.6, eyeOpenScale: 0.65, halfLid: true, pupilScale: 0.9, mouthCurve: 0, mouthOpen: 1.6, mouthWidthScale: 0.52 },
    { id: 'embarrassed', name: 'Embarrassed', icon: '😳', cat: 'subtle', browAngleOffset: 12, browYOffset: -0.8, eyeOpenScale: 1.12, gazeOffset: -0.25, pupilScale: 1.1, mouthCurve: 0.7, mouthOpen: 0.5, mouthWidthScale: 0.75, blush: true, sweatDrop: true }
  ];

  const EXPRESSION_CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'joy', label: 'Joy' },
    { id: 'sad', label: 'Sad' },
    { id: 'anger', label: 'Anger' },
    { id: 'shock', label: 'Shock' },
    { id: 'subtle', label: 'Subtle' }
  ];

  function renderExpressionGridWithFilter(catBarEl, gridEl, activeExprId, activeCat) {
    const cat = activeCat || (catBarEl?.dataset.activeCat) || 'all';
    if (catBarEl) {
      catBarEl.dataset.activeCat = cat;
      if (!catBarEl.dataset.built) {
        catBarEl.innerHTML = EXPRESSION_CATEGORIES.map(c =>
          `<button type="button" class="expr-cat-btn" data-expr-cat="${c.id}">${c.label}</button>`
        ).join('');
        catBarEl.dataset.built = '1';
      }
      catBarEl.querySelectorAll('.expr-cat-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.exprCat === cat);
      });
    }
    if (gridEl) {
      const list = cat === 'all' ? EXPRESSIONS_LIBRARY : EXPRESSIONS_LIBRARY.filter(ex => ex.cat === cat);
      if (gridEl.dataset.renderedCat !== cat) {
        gridEl.innerHTML = list.map(ex => `
          <button type="button" class="expr-btn" data-expression="${ex.id}">
            <span class="expr-icon">${ex.icon}</span>
            <span>${escapeHtml(ex.name)}</span>
          </button>
        `).join('');
        gridEl.dataset.renderedCat = cat;
      }
      gridEl.querySelectorAll('.expr-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.expression === activeExprId);
      });
    }
  }

  function bindExpressionCategoryBar(catBarEl, gridEl, getActiveExprId, onSelectExpr) {
    if (catBarEl) {
      catBarEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.expr-cat-btn');
        if (!btn) return;
        const nextCat = btn.dataset.exprCat || 'all';
        renderExpressionGridWithFilter(catBarEl, gridEl, getActiveExprId(), nextCat);
      });
    }
    if (gridEl) {
      gridEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.expr-btn');
        if (!btn) return;
        const exprId = btn.dataset.expression || 'neutral';
        onSelectExpr(exprId, btn);
      });
    }
  }

  function getCharacterMannequinSvg(charOrArchetype = 'athletic', color = '#6366f1', showGuides = true, overrideAngleDeg = null, overrideExpression = null) {
    let cfg = {};
    if (typeof charOrArchetype === 'object' && charOrArchetype !== null) {
      cfg = charOrArchetype;
    } else {
      cfg = { archetype: charOrArchetype, themeColor: color };
    }
    const activeExprId = overrideExpression || cfg.previewExpression || cfg.expression || 'neutral';
    const activeExpr = EXPRESSIONS_LIBRARY.find(e => e.id === activeExprId) || EXPRESSIONS_LIBRARY[0];

    const clampPct = (v) => Math.max(20, Math.min(300, parseInt(v, 10) || 100));
    const angleDeg = normalizeAngle15(overrideAngleDeg !== null && overrideAngleDeg !== undefined ? overrideAngleDeg : (cfg.viewAngle || 0));
    const rad = (angleDeg * Math.PI) / 180;
    const c = Math.cos(rad); // +1 at 0° (Front), 0 at 90°/270° (Profile), -1 at 180° (Back)
    const s = Math.sin(rad); // 0 at 0°/180°, +1 at 90° (Right Profile), -1 at 270° (Left Profile)
    const absC = Math.abs(c);
    const absS = Math.abs(s);
    const dir = s >= 0 ? 1 : -1;
    const signedRad = Math.atan2(s, c);

    // Neck Pose Parameters (0°–50° flexion, 0°–60° extension, 0°–45° lateral tilt, 0°–80° rotation)
    const neckFlexion = Math.max(0, Math.min(50, Number(cfg.neckFlexion) || 0));
    const neckExtension = Math.max(0, Math.min(60, Number(cfg.neckExtension) || 0));
    const neckLeftTilt = Math.max(0, Math.min(45, Number(cfg.neckLeftTilt) || 0));
    const neckRightTilt = Math.max(0, Math.min(45, Number(cfg.neckRightTilt) || 0));
    const neckLeftRotation = Math.max(0, Math.min(80, Number(cfg.neckLeftRotation) || 0));
    const neckRightRotation = Math.max(0, Math.min(80, Number(cfg.neckRightRotation) || 0));
    const neckPitchDeg = neckFlexion - neckExtension;
    const neckTiltDeg = neckLeftTilt - neckRightTilt;
    const neckYawDeg = neckLeftRotation - neckRightRotation;
    const headAngleDeg = ((angleDeg + neckYawDeg) % 360 + 360) % 360;
    const headRad = (headAngleDeg * Math.PI) / 180;
    const headC = Math.cos(headRad);
    const headS = Math.sin(headRad);
    const headAbsC = Math.abs(headC);
    const headAbsS = Math.abs(headS);
    const headDir = headS >= 0 ? 1 : -1;
    const headSignedRad = Math.atan2(headS, headC);
    const neckRollDeg = neckTiltDeg * c + neckPitchDeg * s;
    const neckShiftY = neckPitchDeg * 0.12 * Math.abs(c);
    const hasNeckTransform = Math.abs(neckRollDeg) > 0.05 || Math.abs(neckShiftY) > 0.05;

    const rawGender = String(cfg.gender || (cfg.id === 'sys_model_female' || cfg.name === 'Female' ? 'female' : 'male')).toLowerCase();
    const isFemale = rawGender.includes('female');
    const archetype = cfg.archetype || (isFemale ? 'slender' : 'athletic');
    const themeColor = cfg.themeColor || color || (isFemale ? '#ec4899' : '#6366f1');
    const legLength = clampPct(cfg.legLength);
    const armLength = clampPct(cfg.armLength);

    // Body Part Detail Sliders (20% to 300%)
    const headLength = clampPct(cfg.headLength);
    const headWidth = clampPct(cfg.headWidth);
    const neckLength = clampPct(cfg.neckLength);
    const neckWidth = clampPct(cfg.neckWidth);
    const earLength = clampPct(cfg.earLength);
    const earWidth = clampPct(cfg.earWidth);
    const upperArmLength = clampPct(cfg.upperArmLength);
    const upperArmWidth = clampPct(cfg.upperArmWidth);
    const forearmLength = clampPct(cfg.forearmLength);
    const forearmWidth = clampPct(cfg.forearmWidth);
    const handLength = clampPct(cfg.handLength);
    const handWidth = clampPct(cfg.handWidth);
    const chestSize = clampPct(cfg.chestSize);
    const breastSize = clampPct(cfg.breastSize);
    const waistSize = clampPct(cfg.waistSize);
    const lowerAbdomenSize = clampPct(cfg.lowerAbdomenSize);
    const hipSize = clampPct(cfg.hipSize);
    const thighSize = clampPct(cfg.thighSize);
    const calfSize = clampPct(cfg.calfSize);
    const footSize = clampPct(cfg.footSize);

    const skinColor = cfg.skinColor || (isFemale ? '#f3cfb6' : '#e5b899');
    const eyeColor = cfg.eyeColor || (isFemale ? '#3b82f6' : '#5c4033');
    const hairStyle = cfg.hairStyle !== undefined ? cfg.hairStyle : (isFemale ? 'guinevere_braids' : 'knightly_waves');
    const hairColor = cfg.hairColor || (isFemale ? '#9c431b' : '#3a261a');
    const clothingStyle = cfg.clothingStyle !== undefined ? cfg.clothingStyle : (isFemale ? 'bliaut_and_surcoat' : 'cotte_surcoat_nobleman');
    const clothingColor = cfg.clothingColor || (isFemale ? '#1e3a8a' : '#831843');
    const clothingSecondaryColor = cfg.clothingSecondaryColor || (isFemale ? '#f59e0b' : '#eab308');

    const artStyle = cfg.artStyle || 'european_bd';
    const isWebcomic = artStyle === 'webcomic';
    const isNoir = artStyle === 'noir_ink';

    const skin = deriveSkinPalette(skinColor);
    const ink = isWebcomic ? '#141526' : (isNoir ? '#050505' : '#1a1614'); // Style-specific ink linework

    // Base anatomical widths (Female vs Male blank slate — natural sloping shoulders, not boxy)
    let shoulderW = isFemale ? 68 : 84;
    let chestW = isFemale ? 56 : 70;
    let waistW = isFemale ? 42 : 54;
    let hipW = isFemale ? 64 : 58;
    let thighW = isFemale ? 24 : 25;
    let calfW = isFemale ? 16.5 : 18.5;
    let armW = isFemale ? 12 : 15;
    let neckW = isFemale ? 15 : 20;

    // Archetype modifiers
    if (archetype === 'slender') {
      shoulderW *= 0.95;
      chestW *= 0.94;
      waistW *= 0.92;
      hipW *= 0.95;
      thighW *= 0.92;
      calfW *= 0.92;
      armW *= 0.92;
    } else if (archetype === 'muscular') {
      shoulderW *= 1.12;
      chestW *= 1.15;
      waistW *= 1.04;
      hipW *= 1.05;
      thighW *= 1.15;
      calfW *= 1.14;
      armW *= 1.20;
      neckW *= 1.12;
    } else if (archetype === 'stocky') {
      shoulderW *= 1.08;
      chestW *= 1.14;
      waistW *= 1.22;
      hipW *= 1.12;
      thighW *= 1.16;
      calfW *= 1.14;
      armW *= 1.14;
      neckW *= 1.14;
    } else if (archetype === 'stylized') {
      shoulderW *= 0.96;
      chestW *= 0.95;
      waistW *= 0.88;
      hipW *= 0.96;
      thighW *= 0.94;
      calfW *= 0.94;
      armW *= 0.92;
    }

    // Store unscaled base torso widths BEFORE applying detail multipliers so Lower Abdomen is never double-multiplied
    const unscaledWaistW = waistW;
    const unscaledHipW = hipW;
    const unscaledAbdomenW = (unscaledWaistW * 0.48) + (unscaledHipW * 0.52);

    // Apply Individual Body Part Detail Multipliers
    const headLenScale = headLength / 100;
    const headWidScale = headWidth / 100;
    const neckLenScale = neckLength / 100;
    const neckWidScale = neckWidth / 100;
    const earLenScale = earLength / 100;
    const earWidScale = earWidth / 100;
    const upperArmLenScale = upperArmLength / 100;
    const upperArmWidScale = upperArmWidth / 100;
    const forearmLenScale = forearmLength / 100;
    const forearmWidScale = forearmWidth / 100;
    const handLenScale = handLength / 100;
    const handWidScale = handWidth / 100;
    const chestScale = chestSize / 100;
    const breastScale = breastSize / 100;
    const waistScale = waistSize / 100;
    const abdomenScale = lowerAbdomenSize / 100;
    const hipScale = hipSize / 100;
    const thighScale = thighSize / 100;
    const calfScale = calfSize / 100;
    const footScale = footSize / 100;

    neckW *= neckWidScale;
    shoulderW *= Math.max(0.35, 1 + (chestScale - 1) * 0.50);
    chestW *= chestScale;
    waistW = unscaledWaistW * waistScale;
    const abdomenW = unscaledAbdomenW * abdomenScale;
    hipW = unscaledHipW * hipScale;
    thighW *= thighScale;
    calfW *= calfScale;

    const cx = 110;
    const halfShoulder = Math.max(neckW * 0.56 + 4, shoulderW / 2);
    const halfChest = chestW / 2;
    const halfWaist = waistW / 2;
    const halfAbdomen = abdomenW / 2;
    const halfHip = hipW / 2;
    const halfNeck = neckW / 2;

    // Vertical Landmarks & Head / Neck Length Scaling (Proportionate Graphic Novel Head Size)
    const headTopY = 16;
    const baseHeadRX = (isFemale ? 23.0 : 25.0) * (isWebcomic ? 1.15 : 1.0);
    const baseHeadRY = (isFemale ? 31.5 : 33.5) * (isWebcomic ? 1.10 : 1.0);
    const headRX = baseHeadRX * headWidScale;
    const headRY = baseHeadRY * headLenScale;
    const headCY = headTopY + headRY;
    const chinY = headTopY + headRY * 2;
    const headBottomShift = Math.max(0, Math.round((chinY - 80) * 0.85));

    const neckTopY = Math.max(headTopY + 3, chinY - Math.min(6, headRY * 0.18));
    const baseNeckSpan = 19; // Standard neck length from under-jaw to trapezius base
    const scaledNeckSpan = Math.max(4, Math.round(baseNeckSpan * neckLenScale));
    const neckBaseY = Math.round(neckTopY + scaledNeckSpan);
    const totalUpperShift = headBottomShift + (scaledNeckSpan - baseNeckSpan);

    // Natural sloping trapezius: shoulder acromion sits 16px below neck base for a graceful slope (not square)
    const shoulderSlopeDrop = isFemale ? 16 : 15;
    const shoulderY = neckBaseY + shoulderSlopeDrop;
    const armpitY = shoulderY + 18;
    const chestY = shoulderY + 32;

    // Leg Length Slider (20% to 300%) shifts hip/pelvis/waist junction while keeping feet grounded at y=585
    const groundY = 585;
    const ankleY = 560;
    const legDelta = legLength <= 100
      ? Math.round((legLength - 100) * 2.1)
      : Math.round((legLength - 100) * 0.55);
    const waistY = Math.max(chestY + 26, Math.min(ankleY - 92, 194 + Math.round(totalUpperShift * 0.72) - Math.round(legDelta * 0.72)));
    const hipY = Math.max(waistY + 26, Math.min(ankleY - 64, 244 + Math.round(totalUpperShift * 0.55) - legDelta));
    const abdomenY = Math.round(waistY + (hipY - waistY) * 0.50);
    const crotchY = Math.max(hipY + 14, Math.min(ankleY - 42, hipY + 26));
    const kneeY = Math.round(crotchY + (ankleY - crotchY) * 0.47);
    const thighMidY = Math.round(hipY + (kneeY - hipY) * 0.44);
    const calfPeakY = Math.round(kneeY + (ankleY - kneeY) * 0.32);

    // Breast / Pectoral volume parameters
    const breastOuterSwell = isFemale
      ? Math.max(0, (breastScale - 0.85) * 7.5)
      : Math.max(0, (breastScale - 1.0) * 4.0);
    const frontBreastOuterSwell = breastOuterSwell * Math.max(0, c);
    const breastDrop = isFemale
      ? Math.min(waistY - chestY - 8, Math.round(12 * Math.pow(breastScale, 0.82)))
      : Math.min(waistY - chestY - 10, Math.round(6 * Math.pow(breastScale, 0.78)));
    const bustPeakY = chestY + Math.round(breastDrop * 0.44);
    const underBustY = Math.min(waistY - 7, chestY + Math.max(8, breastDrop + 3));

    /**
     * Smooth 3D Cross-Section Projection Helper:
     * Projects an asymmetric 3D cross-section with lateral half-width `wLat`,
     * anterior depth `dFront` (+Z), and posterior depth `dBack` (-Z) onto the 2D screen X axis.
     * Infinitely differentiable (C^infinity) across all 360° angles with zero sign-flip jumps.
     */
    const projectSlice = (wLat, dFront, dBack) => {
      const zCenter = (dFront - dBack) * 0.5;
      const dHalf = (dFront + dBack) * 0.5;
      const midX = cx + zCenter * s;
      const rx = Math.hypot(wLat * c, dHalf * s);
      return {
        midX,
        rx,
        lx: midX - rx,
        rxEdge: midX + rx,
        frontX: cx + dFront * s,
        backX: cx - dBack * s
      };
    };

    // Proportionate Anterior (+Z) & Posterior (-Z) Sagittal Depths:
    // Front and Back are balanced and scale harmoniously with Neck, Chest, Breast, Waist, Lower Abdomen, and Hip sliders
    const dFrontNeck = halfNeck * 0.88;
    const dBackNeck = halfNeck * 0.90;

    const dFrontShoulder = (isFemale ? 14.0 : 17.0) * (0.45 + 0.55 * chestScale);
    const dBackShoulder = (isFemale ? 14.8 : 18.0) * (0.45 + 0.55 * chestScale);

    const dFrontChest = (isFemale ? 15.8 : 20.0) * chestScale;
    const dBackChest = (isFemale ? 15.6 : 19.8) * chestScale; // Back ribcage/latissimus proportionate to front chest

    const dFrontBust = dFrontChest + (isFemale ? 8.2 : 3.8) * Math.pow(breastScale, 1.05);
    const dBackBust = dBackChest * 0.98;

    const baseDFrontWaist = isFemale ? 13.0 : 16.0;
    const baseDBackWaist = isFemale ? 12.2 : 15.0; // Balanced posterior lumbar depth proportionate to front waist
    const dFrontWaist = baseDFrontWaist * waistScale;
    const dBackWaist = baseDBackWaist * waistScale;

    const dFrontUnderBust = dFrontChest * 0.58 + dFrontWaist * 0.42;
    const dBackUnderBust = dBackChest * 0.58 + dBackWaist * 0.42;

    const baseDFrontHip = isFemale ? 16.2 : 16.0;
    const baseDBackHip = isFemale ? 19.5 : 18.0; // Balanced gluteal depth proportionate to front pelvis
    const dFrontHip = baseDFrontHip * hipScale;
    const dBackHip = baseDBackHip * hipScale;

    // Unscaled base abdomen sagittal depths scaled once by abdomenScale (prevents double-multiplying at 300%)
    const baseDFrontAbdomen = baseDFrontWaist * 0.46 + baseDFrontHip * 0.54;
    const baseDBackAbdomen = baseDBackWaist * 0.48 + baseDBackHip * 0.52;
    const dFrontAbdomen = baseDFrontAbdomen * abdomenScale;
    const dBackAbdomen = baseDBackAbdomen * abdomenScale;

    const dFrontCrotch = dFrontHip * 0.55;
    const dBackCrotch = dBackHip * 0.60;

    // Compute smooth projected slices for every torso level
    const neckSlice = projectSlice(halfNeck, dFrontNeck, dBackNeck);
    const neckPivotX = neckSlice.midX;
    const neckPivotY = neckBaseY;
    const neckTransformAttr = hasNeckTransform
      ? ` transform="translate(0, ${ neckShiftY.toFixed(2) }) rotate(${ neckRollDeg.toFixed(2) }, ${ neckPivotX.toFixed(2) }, ${ neckPivotY.toFixed(2) })"`
      : '';
    const shoulderSlice = projectSlice(halfShoulder, dFrontShoulder, dBackShoulder);
    const chestSlice = projectSlice(halfChest, dFrontChest, dBackChest);
    const bustSlice = projectSlice(halfChest + frontBreastOuterSwell, dFrontBust, dBackBust);
    const underBustSlice = projectSlice(halfChest * 0.62 + halfWaist * 0.38, dFrontUnderBust, dBackUnderBust);
    const waistSlice = projectSlice(halfWaist, dFrontWaist, dBackWaist);
    const abdomenSlice = projectSlice(halfAbdomen, dFrontAbdomen, dBackAbdomen);
    const hipSlice = projectSlice(halfHip, dFrontHip, dBackHip);
    const crotchSlice = projectSlice(2.0, dFrontCrotch, dBackCrotch);

    // Leg lateral & sagittal stance parameters:
    // Knee and ankle stance widths are anchored primarily to the skeletal frame so 300% hips don't splay ankles 100px apart
    const baseHalfHip = unscaledHipW / 2;
    const stanceHipRef = baseHalfHip * (0.82 + 0.18 * hipScale);
    const kneeCenterOffset = isFemale ? (stanceHipRef * 0.42) : (stanceHipRef * 0.46);
    const ankleCenterOffset = isFemale ? (stanceHipRef * 0.38) : (stanceHipRef * 0.42);
    const kneeHalfW = Math.max(3.5, (isFemale ? 8.6 : 9.2) * (0.45 + 0.55 * thighScale));
    const ankleHalfW = Math.max(2.5, (isFemale ? 4.8 : 5.4) * (0.55 + 0.45 * footScale));

    // Foot Size parameters (scales foot length/spread and instep height while keeping soles planted at groundY)
    const footOuterSpread = 6.5 * footScale;
    const footInnerSpread = 3.2 * footScale;
    const footInstepY = Math.min(groundY - 6, ankleY - Math.round((footScale - 1) * 4));

    // Arm, Upper Arm, Forearm & Hand Length and Width (20% to 300%)
    const armScale = armLength / 100;
    const upperArmLen = Math.max(8, Math.round(74 * armScale * upperArmLenScale));
    const forearmLen = Math.max(8, Math.round(68 * armScale * forearmLenScale));
    const elbowY = shoulderY + 10 + upperArmLen;
    const wristY = elbowY + forearmLen;
    const handLen = Math.max(4, Math.round(27 * handLenScale * (0.85 + 0.15 * armScale)));

    const upperArmW = armW * upperArmWidScale;
    const forearmW = armW * forearmWidScale;
    const handW = armW * handWidScale;
    const elbowJointW = (upperArmW * 0.52) + (forearmW * 0.48);
    const wristJointW = (forearmW * 0.55) + (handW * 0.45);
    const maxArmW = Math.max(upperArmW, forearmW, handW * 0.85);

    // Arm lateral distance hangs naturally from the rounded shoulder joint (overlapping wide waist/hips naturally)
    const armCenterDist = Math.max(
      halfShoulder + upperArmW * 0.22 + 1.5,
      halfChest + upperArmW * 0.34 + 1.0
    );

    // Ear Length & Width parameters
    const earCY = headCY + 2.5 * headLenScale;
    const earHalfH = (isFemale ? 7.2 : 7.8) * earLenScale;
    const earOutW = (isFemale ? 6.0 : 6.5) * earWidScale;

    // Dynamic SVG viewBox to prevent clipping at up to 300% widths/lengths across all 24 angles
    const maxSliceExtent = Math.max(
      cx - neckSlice.lx, neckSlice.rxEdge - cx,
      cx - bustSlice.lx, bustSlice.rxEdge - cx,
      cx - waistSlice.lx, waistSlice.rxEdge - cx,
      cx - abdomenSlice.lx, abdomenSlice.rxEdge - cx,
      cx - hipSlice.lx, hipSlice.rxEdge - cx
    );
    const maxHalfExtentX = Math.max(
      125,
      armCenterDist + Math.max(upperArmW, forearmW, handW) * 0.65 + 14,
      maxSliceExtent + maxArmW + 18,
      headRX * 1.2 + earOutW + 14,
      ankleCenterOffset + ankleHalfW + footOuterSpread * 2.4 + 14
    );
    let minX = cx - Math.ceil(maxHalfExtentX);
    let maxX = cx + Math.ceil(maxHalfExtentX);
    let minY = 0;
    if (hasNeckTransform) {
      const nRad = (neckRollDeg * Math.PI) / 180;
      const nCos = Math.cos(nRad);
      const nSin = Math.sin(nRad);
      const hxPad = headRX + earOutW + 24;
      [
        [cx - hxPad, headTopY - 24],
        [cx + hxPad, headTopY - 24],
        [cx - hxPad, chinY + 8],
        [cx + hxPad, chinY + 8]
      ].forEach(([px, py]) => {
        const dx = px - neckPivotX;
        const dy = py - neckPivotY;
        const rx = neckPivotX + dx * nCos - dy * nSin;
        const ry = neckPivotY + dx * nSin + dy * nCos + neckShiftY;
        minX = Math.min(minX, Math.floor(rx - 8));
        maxX = Math.max(maxX, Math.ceil(rx + 8));
        minY = Math.min(minY, Math.floor(ry - 8));
      });
    }
    let maxY = Math.max(600, Math.ceil(wristY + handLen + 16));

    const armBoundPad = Math.max(upperArmW, forearmW, handW) * 0.8 + 24;
    [-1, 1].forEach((sideSign) => {
      const p3d = getArmPose3D(sideSign, cfg, c, s);
      if (!p3d.rotDeg && !p3d.hasElbowBend && Math.abs(p3d.lenScale - 1) < 0.002) return;
      const bShX = cx + sideSign * (halfShoulder + upperArmW * 0.06) * c - dBackChest * 0.06 * s;
      const bShY = shoulderY + 5;
      const bElX = cx + sideSign * armCenterDist * c - dBackChest * 0.12 * s;
      const bWrX = cx + sideSign * (armCenterDist + 1.2) * c + dFrontHip * 0.02 * s;
      const elbowPt = transformPoint2D(bElX, elbowY, bShX, bShY, p3d.rotDeg, p3d.lenScale);
      let handPt;
      if (p3d.hasElbowBend) {
        const dx = bWrX - bElX;
        const dy = (wristY + handLen - elbowY) * p3d.elbowLenScale;
        const rad = (p3d.elbowRotDeg * Math.PI) / 180;
        handPt = {
          x: elbowPt.x + dx * Math.cos(rad) - dy * Math.sin(rad),
          y: elbowPt.y + dx * Math.sin(rad) + dy * Math.cos(rad)
        };
      } else {
        handPt = transformPoint2D(bWrX, wristY + handLen, bShX, bShY, p3d.rotDeg, p3d.lenScale);
      }
      [elbowPt, handPt].forEach((pt) => {
        minX = Math.min(minX, pt.x - armBoundPad);
        maxX = Math.max(maxX, pt.x + armBoundPad);
        minY = Math.min(minY, pt.y - armBoundPad);
        maxY = Math.max(maxY, pt.y + armBoundPad);
      });
    });

    const maxAnklePlantar = Math.max(
      Number(cfg.leftAnklePlantarflexion) || 0,
      Number(cfg.rightAnklePlantarflexion) || 0
    );
    if (maxAnklePlantar > 0) {
      maxY = Math.max(maxY, Math.ceil(groundY + 14 + maxAnklePlantar * 0.45));
    }

    const legBoundPad = Math.max(thighW, calfW, ankleHalfW + footOuterSpread) * 0.75 + 22;
    [-1, 1].forEach((sideSign) => {
      const l3d = getLegPose3D(sideSign, cfg, c, s);
      if (!l3d.hasHip && !l3d.hasKneeBend) return;
      const latFactor = sideSign * c;
      const topRx = hipSlice.rx * (1 - 0.47 * Math.abs(latFactor));
      const bHipX = hipSlice.midX + (hipSlice.rx - topRx) * latFactor + sideSign * s * 0.9;
      const bHipY = hipY + 8;
      const bKneeX = cx + sideSign * kneeCenterOffset * c + sideSign * s * 1.8;
      const bAnkleX = cx + sideSign * ankleCenterOffset * c + sideSign * s * 1.8 - s * 1.0;
      const kneePt = transformPoint2D(bKneeX, kneeY, bHipX, bHipY, l3d.rotDeg, l3d.lenScale);
      let footPt;
      if (l3d.hasKneeBend) {
        const rad = (l3d.kneeRotDeg * Math.PI) / 180;
        const dx = bAnkleX - bKneeX;
        const dy = (groundY - kneeY) * l3d.kneeLenScale;
        footPt = {
          x: kneePt.x + dx * Math.cos(rad) - dy * Math.sin(rad),
          y: kneePt.y + dx * Math.sin(rad) + dy * Math.cos(rad)
        };
      } else {
        footPt = transformPoint2D(bAnkleX, groundY, bHipX, bHipY, l3d.rotDeg, l3d.lenScale);
      }
      [kneePt, footPt].forEach((pt) => {
        minX = Math.min(minX, pt.x - legBoundPad);
        maxX = Math.max(maxX, pt.x + legBoundPad);
        minY = Math.min(minY, pt.y - legBoundPad);
        maxY = Math.max(maxY, pt.y + legBoundPad);
      });
    });

    const bodyLeanDeg = Math.max(-45, Math.min(60, Number(cfg.bodyLeanDeg) || 0));
    const bodyRollDeg = Math.max(-180, Math.min(180, Number(cfg.bodyRollDeg) || 0));
    const upperLeanRotDeg = bodyLeanDeg * s;
    const upperLeanShiftY = Math.abs(bodyLeanDeg) * 0.25 * Math.abs(c);
    const hasUpperLean = Math.abs(upperLeanRotDeg) > 0.05 || Math.abs(upperLeanShiftY) > 0.05;
    const hasBodyRoll = Math.abs(bodyRollDeg) > 0.05;

    const vbMinX_pre = minX;
    if (hasUpperLean) {
      const lRad = (upperLeanRotDeg * Math.PI) / 180;
      const lCos = Math.cos(lRad);
      const lSin = Math.sin(lRad);
      const leanPx = hipSlice.midX;
      const leanPy = hipY;
      [
        [vbMinX_pre, minY],
        [maxX, minY],
        [vbMinX_pre, hipY],
        [maxX, hipY]
      ].forEach(([px, py]) => {
        const dx = px - leanPx;
        const dy = py - leanPy;
        const rx = leanPx + dx * lCos - dy * lSin;
        const ry = leanPy + dx * lSin + dy * lCos + upperLeanShiftY;
        minX = Math.min(minX, rx - 10);
        maxX = Math.max(maxX, rx + 10);
        minY = Math.min(minY, ry - 10);
        maxY = Math.max(maxY, ry + 10);
      });
    }

    if (hasBodyRoll) {
      const rRad = (bodyRollDeg * Math.PI) / 180;
      const rCos = Math.cos(rRad);
      const rSin = Math.sin(rRad);
      const rPx = cx;
      const rPy = hipY;
      let rMinX = Infinity, rMaxX = -Infinity, rMinY = Infinity, rMaxY = -Infinity;
      [
        [minX, minY],
        [maxX, minY],
        [minX, maxY],
        [maxX, maxY]
      ].forEach(([px, py]) => {
        const dx = px - rPx;
        const dy = py - rPy;
        const rx = rPx + dx * rCos - dy * rSin;
        const ry = rPy + dx * rSin + dy * rCos;
        rMinX = Math.min(rMinX, rx);
        rMaxX = Math.max(rMaxX, rx);
        rMinY = Math.min(rMinY, ry);
        rMaxY = Math.max(rMaxY, ry);
      });
      minX = rMinX - 16;
      maxX = rMaxX + 16;
      minY = rMinY - 16;
      maxY = rMaxY + 16;
    }

    const upperLeanTfAttr = hasUpperLean
      ? ` transform="translate(0, ${ upperLeanShiftY.toFixed(2) }) rotate(${ upperLeanRotDeg.toFixed(2) }, ${ hipSlice.midX.toFixed(2) }, ${ hipY })"`
      : '';
    const bodyRollTfAttr = hasBodyRoll
      ? ` transform="rotate(${ bodyRollDeg.toFixed(2) }, ${ cx }, ${ hipY })"`
      : '';

    const vbMinX = Math.floor(minX);
    const vbWidth = Math.ceil(maxX - vbMinX);
    const vbMinY = Math.floor(minY);
    const vbHeight = Math.ceil(maxY - vbMinY);

    const guidesSvg = showGuides ? `
      <g stroke="rgba(255, 255, 255, 0.16)" stroke-width="1" stroke-dasharray="3,3">
        <line x1="${ vbMinX + 10 }" y1="${ chinY }" x2="${ vbMinX + vbWidth - 10 }" y2="${ chinY }" />
        <line x1="${ vbMinX + 10 }" y1="${ chestY }" x2="${ vbMinX + vbWidth - 10 }" y2="${ chestY }" />
        <line x1="${ vbMinX + 10 }" y1="${ waistY }" x2="${ vbMinX + vbWidth - 10 }" y2="${ waistY }" />
        <line x1="${ vbMinX + 10 }" y1="${ crotchY }" x2="${ vbMinX + vbWidth - 10 }" y2="${ crotchY }" />
        <line x1="${ vbMinX + 10 }" y1="${ kneeY }" x2="${ vbMinX + vbWidth - 10 }" y2="${ kneeY }" />
        <line x1="${ vbMinX + 10 }" y1="${ ankleY }" x2="${ vbMinX + vbWidth - 10 }" y2="${ ankleY }" />
        <line x1="${ cx }" y1="${ vbMinY + 10 }" x2="${ cx }" y2="${ vbMinY + vbHeight - 8 }" stroke="rgba(56, 189, 248, 0.15)" />
      </g>
    ` : '';

    /**
     * Smooth 360° Arm + Hand Renderer (sideSign = -1 for character's right arm, +1 for character's left arm)
     * Features a soft, rounded deltoid shoulder cap and hangs naturally from the shoulder joint,
     * allowing natural overlap with the torso/waist/hips in both frontal and angled views.
     */
    const buildArmSvg = (sideSign) => {
      const armZ = sideSign * s; // +1 when closest to camera in profile, -1 when behind torso
      const zShoulder = -dBackChest * 0.06;
      const zElbow = -dBackChest * 0.12;
      const zWrist = dFrontHip * 0.02;
      const zHand = dFrontHip * 0.06;

      const xShoulderLat = sideSign * (halfShoulder + upperArmW * 0.06);
      const xElbowLat = sideSign * armCenterDist;
      const xWristLat = sideSign * (armCenterDist + 1.2);

      const shX = cx + xShoulderLat * c + zShoulder * s;
      const elX = cx + xElbowLat * c + zElbow * s;
      const wrX = cx + xWristLat * c + zWrist * s;
      const handTipX = cx + xWristLat * c + zHand * s;

      const uHalf = upperArmW * 0.50 * (0.96 + 0.06 * absS);
      const eHalf = elbowJointW * 0.46;
      const fHalf = forearmW * 0.50 * (0.96 + 0.06 * absS);
      const wHalf = wristJointW * 0.35;
      const hHalf = handW * 0.42 * (0.82 + 0.18 * absC);

      // Rounded deltoid cap & forearm swell
      const latBias = sideSign * c;
      const shCapTopY = shoulderY - 1.5;
      const shCapBaseY = shoulderY + 8;
      const shLeftX = shX - uHalf * (0.86 - 0.16 * latBias);
      const shRightX = shX + uHalf * (0.86 + 0.16 * latBias);
      const uMidY = Math.round(shCapBaseY + (elbowY - shCapBaseY) * 0.44);
      const uMidLeftX = (shX + elX) * 0.5 - uHalf * (1.03 - 0.14 * latBias);
      const uMidRightX = (shX + elX) * 0.5 + uHalf * (1.03 + 0.14 * latBias);
      const elLeftX = elX - eHalf;
      const elRightX = elX + eHalf;
      const fMidY = Math.round(elbowY + forearmLen * 0.36);
      const fMidLeftX = (elX + wrX) * 0.5 - fHalf * (1.02 - 0.10 * latBias);
      const fMidRightX = (elX + wrX) * 0.5 + fHalf * (1.02 + 0.10 * latBias);
      const wrLeftX = wrX - wHalf;
      const wrRightX = wrX + wHalf;

      const armLeftSpline = buildSmoothVerticalSpline([
        { x: wrLeftX, y: wristY },
        { x: fMidLeftX, y: fMidY },
        { x: elLeftX, y: elbowY },
        { x: uMidLeftX, y: uMidY },
        { x: shLeftX, y: shCapBaseY }
      ]);
      const armRightSpline = buildSmoothVerticalSpline([
        { x: shRightX, y: shCapBaseY },
        { x: uMidRightX, y: uMidY },
        { x: elRightX, y: elbowY },
        { x: fMidRightX, y: fMidY },
        { x: wrRightX, y: wristY }
      ]);

      const thumbSide = Math.abs(latBias) >= 0.25 ? -Math.sign(latBias) : (s >= 0 ? 1 : -1);
      const thumbExt = handW * 0.24 * (0.55 + 0.45 * absC);

      const fillCol = armZ < -0.22 ? skin.shadow : skin.base;
      const {
        rotDeg: armRot, lenScale,
        elbowRotDeg, elbowLenScale, forearmTwistDeg,
        hasElbowBend, hasElbowTwist
      } = getArmPose3D(sideSign, cfg, c, s);
      const shY = shoulderY + 5;
      const tfAttr = buildArmTransformAttr(armRot, lenScale, shX, shY);

      const twistRad = (forearmTwistDeg * Math.PI) / 180;
      const twistCos = Math.cos(twistRad);
      const effHHalf = hHalf * (0.76 + 0.24 * Math.abs(twistCos));
      const effThumbExt = thumbExt * (0.65 + 0.35 * Math.abs(twistCos));
      const effThumbSide = Math.abs(forearmTwistDeg) > 45 ? -thumbSide : thumbSide;
      const twistShiftX = hasElbowTwist ? Math.sin(twistRad) * sideSign * 1.4 : 0;

      // Wrist & Finger Pose Parameters
      const isLeftSide = sideSign > 0;
      const wristFlex = Math.max(0, Math.min(80, Number(isLeftSide ? cfg.leftWristFlexion : cfg.rightWristFlexion) || 0));
      const wristExt = Math.max(0, Math.min(70, Number(isLeftSide ? cfg.leftWristExtension : cfg.rightWristExtension) || 0));
      const wristRad = Math.max(0, Math.min(20, Number(isLeftSide ? cfg.leftWristRadial : cfg.rightWristRadial) || 0));
      const wristUln = Math.max(0, Math.min(35, Number(isLeftSide ? cfg.leftWristUlnar : cfg.rightWristUlnar) || 0));
      const fingerCurl = Math.max(0, Math.min(90, Number(isLeftSide ? cfg.leftFingerCurl : cfg.rightFingerCurl) || 0));
      const fingerSpread = Math.max(0, Math.min(45, Number(isLeftSide ? cfg.leftFingerSpread : cfg.rightFingerSpread) || 0));
      const thumbCurl = Math.max(0, Math.min(90, Number(isLeftSide ? cfg.leftThumbCurl : cfg.rightThumbCurl) || 0));
      const indexPoint = Math.max(0, Math.min(90, Number(isLeftSide ? cfg.leftIndexPoint : cfg.rightIndexPoint) || 0));

      const wristDevDeg = wristRad - wristUln;
      const wristPitchDeg = wristFlex - wristExt;
      const wristRotDeg = -effThumbSide * wristDevDeg * Math.abs(twistCos) + wristPitchDeg * (s * 0.85 + Math.sin(twistRad) * 0.45 * sideSign);
      const wristLenScale = Math.max(0.45, Math.cos(((wristPitchDeg * Math.PI) / 180) * 0.72 * absC));
      const hasWristTf = Math.abs(wristRotDeg) > 0.05 || Math.abs(wristLenScale - 1) > 0.01;
      const wristTfAttr = hasWristTf
        ? ` transform="translate(${ wrX.toFixed(2) }, ${ wristY }) rotate(${ wristRotDeg.toFixed(2) }) scale(1, ${ wristLenScale.toFixed(3) }) translate(${ (-wrX).toFixed(2) }, ${ -wristY })"`
        : '';

      const palmCx = handTipX + twistShiftX;
      const palmLen = handLen * 0.50;
      const knuckleY = wristY + palmLen;
      const spreadNorm = fingerSpread / 45;
      const palmLeftX = palmCx - effHHalf * (0.94 + 0.08 * spreadNorm);
      const palmRightX = palmCx + effHHalf * (0.94 + 0.08 * spreadNorm);

      // Thumb geometry (anchored on effThumbSide)
      const thumbBaseX = effThumbSide > 0 ? wrRightX : wrLeftX;
      const thumbBaseY = wristY + handLen * 0.16;
      const thumbCurlNorm = thumbCurl / 90;
      const thumbLen = handLen * 0.34 * (1 - 0.52 * thumbCurlNorm);
      const thumbOutX = effThumbSide * ((effThumbExt + 2.2 + 2.4 * spreadNorm) * (1 - 1.35 * thumbCurlNorm));
      const thumbTipX = thumbBaseX + thumbOutX;
      const thumbTipY = thumbBaseY + thumbLen * (0.85 - 0.25 * thumbCurlNorm);
      const thumbW = Math.max(1.8, effHHalf * 0.36);

      // 4 Fingers ordered from thumb side (index -> pinky)
      const fingerSpecs = [
        { idx: 0, lenRatio: 0.46, wRatio: 0.24, curlDeg: fingerCurl * (1 - indexPoint / 90) },
        { idx: 1, lenRatio: 0.52, wRatio: 0.25, curlDeg: fingerCurl },
        { idx: 2, lenRatio: 0.47, wRatio: 0.24, curlDeg: fingerCurl },
        { idx: 3, lenRatio: 0.37, wRatio: 0.21, curlDeg: fingerCurl }
      ];
      const fingersSvg = fingerSpecs.map((f) => {
        // tSlot in [-1, 1] from thumb side to pinky side
        const tSlot = ((f.idx / 3) * 2 - 1) * (-effThumbSide);
        const baseX = palmCx + tSlot * effHHalf * 0.68;
        const baseY = knuckleY - Math.abs(tSlot) * 1.4;
        const fCurlNorm = f.curlDeg / 90;
        const fLen = handLen * f.lenRatio * (1 - 0.68 * fCurlNorm);
        const fW = Math.max(1.4, effHHalf * f.wRatio * 1.75);
        const fSpreadX = tSlot * spreadNorm * (effHHalf * 0.85 + 2.5);
        const tipX = baseX + fSpreadX;
        const tipY = baseY + Math.max(2.2, fLen);
        return `
          <path d="M${ (baseX - fW * 0.5).toFixed(2) } ${ baseY.toFixed(2) }
                   Q${ (tipX - fW * 0.48).toFixed(2) } ${ ((baseY + tipY) * 0.5).toFixed(2) } ${ (tipX - fW * 0.36).toFixed(2) } ${ tipY.toFixed(2) }
                   Q${ tipX.toFixed(2) } ${ (tipY + fW * 0.45).toFixed(2) } ${ (tipX + fW * 0.36).toFixed(2) } ${ tipY.toFixed(2) }
                   Q${ (tipX + fW * 0.48).toFixed(2) } ${ ((baseY + tipY) * 0.5).toFixed(2) } ${ (baseX + fW * 0.5).toFixed(2) } ${ baseY.toFixed(2) }
                   Z"
                fill="${ fillCol }" stroke="${ ink }" stroke-width="1.35"/>
          ${ fCurlNorm > 0.35 ? `<path d="M${ (baseX - fW * 0.38).toFixed(2) } ${ (baseY + 2.2).toFixed(2) } Q${ baseX.toFixed(2) } ${ (baseY + 3.4).toFixed(2) } ${ (baseX + fW * 0.38).toFixed(2) } ${ (baseY + 2.2).toFixed(2) }" fill="none" stroke="${ skin.deepShadow }" stroke-width="0.95" opacity="0.7"/>` : '' }
        `;
      }).join('');

      const handSvg = `
          <!-- Articulated Hand, Wrist & Fingers -->
          <g${ wristTfAttr }>
            ${ fingersSvg }
            <path d="M${ wrLeftX.toFixed(2) } ${ wristY }
                     L${ palmLeftX.toFixed(2) } ${ knuckleY.toFixed(2) }
                     Q${ palmCx.toFixed(2) } ${ (knuckleY + 2.5).toFixed(2) } ${ palmRightX.toFixed(2) } ${ knuckleY.toFixed(2) }
                     L${ wrRightX.toFixed(2) } ${ wristY }
                     Z"
                  fill="${ fillCol }" stroke="${ ink }" stroke-width="1.7"/>
            <path d="M${ thumbBaseX.toFixed(2) } ${ thumbBaseY.toFixed(2) }
                     Q${ (thumbBaseX + thumbOutX * 0.85).toFixed(2) } ${ (thumbBaseY + thumbLen * 0.35).toFixed(2) } ${ thumbTipX.toFixed(2) } ${ thumbTipY.toFixed(2) }
                     Q${ (thumbTipX - effThumbSide * thumbW * 0.55).toFixed(2) } ${ (thumbTipY + 1.8).toFixed(2) } ${ (thumbBaseX - effThumbSide * thumbW * 0.25).toFixed(2) } ${ (thumbBaseY + thumbLen * 0.72).toFixed(2) }
                     Z"
                  fill="${ fillCol }" stroke="${ ink }" stroke-width="1.45"/>
            ${ Math.abs(wristPitchDeg) > 15 ? `<path d="M${ (wrLeftX + 1).toFixed(2) } ${ wristY + 1.5 } Q${ wrX.toFixed(2) } ${ wristY + 3.2 } ${ (wrRightX - 1).toFixed(2) } ${ wristY + 1.5 }" fill="none" stroke="${ skin.deepShadow }" stroke-width="0.9" opacity="0.55"/>` : '' }
          </g>
      `;

      const twistContour = hasElbowTwist
        ? `<path d="M${ (elX + sideSign * eHalf * 0.2).toFixed(2) } ${ (elbowY + 6).toFixed(2) } Q${ (wrX + twistShiftX).toFixed(2) } ${ fMidY } ${ (wrX - sideSign * wHalf * 0.3).toFixed(2) } ${ (wristY - 4).toFixed(2) }" fill="none" stroke="${ skin.deepShadow }" stroke-width="1.1" opacity="0.42"/>`
        : '';

      if (hasElbowBend) {
        const uElCapY = elbowY + 3;
        const uLeftSpline = buildSmoothVerticalSpline([
          { x: elLeftX, y: uElCapY },
          { x: uMidLeftX, y: uMidY },
          { x: shLeftX, y: shCapBaseY }
        ]);
        const uRightSpline = buildSmoothVerticalSpline([
          { x: shRightX, y: shCapBaseY },
          { x: uMidRightX, y: uMidY },
          { x: elRightX, y: uElCapY }
        ]);
        const fTopY = elbowY - 2;
        const fLeftSpline = buildSmoothVerticalSpline([
          { x: wrLeftX, y: wristY },
          { x: fMidLeftX, y: fMidY },
          { x: elLeftX, y: fTopY }
        ]);
        const fRightSpline = buildSmoothVerticalSpline([
          { x: elRightX, y: fTopY },
          { x: fMidRightX, y: fMidY },
          { x: wrRightX, y: wristY }
        ]);
        const elbowScreen = transformPoint2D(elX, elbowY, shX, shY, armRot, lenScale);
        const foreTf = buildForearmTransformAttr(elbowRotDeg, elbowLenScale, elbowScreen.x, elbowScreen.y, elX, elbowY);
        return `
          <g>
            <g${ tfAttr ? ` ${ tfAttr }` : '' }>
              <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                       C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                       ${ uRightSpline }
                       Q${ elX.toFixed(2) } ${ (uElCapY + 5).toFixed(2) } ${ elLeftX.toFixed(2) } ${ uElCapY }
                       ${ uLeftSpline }
                       Z"
                    fill="${ fillCol }" stroke="${ ink }" stroke-width="2.1"/>
              <path d="M${ shLeftX + 1.5 } ${ shCapBaseY + 2 }
                       C${ uMidLeftX + 2 } ${ uMidY }, ${ elLeftX + 1.5 } ${ elbowY - 6 }, ${ elLeftX + 1.5 } ${ uElCapY }
                       L${ elLeftX + eHalf * 0.45 } ${ uElCapY }
                       Z"
                    fill="${ skin.deepShadow }" opacity="0.35" stroke="none"/>
            </g>
            <g ${ foreTf }>
              <path d="M${ elLeftX.toFixed(2) } ${ fTopY }
                       Q${ elX.toFixed(2) } ${ (fTopY - 5).toFixed(2) } ${ elRightX.toFixed(2) } ${ fTopY }
                       ${ fRightSpline }
                       L${ wrLeftX.toFixed(2) } ${ wristY }
                       ${ fLeftSpline }
                       Z"
                    fill="${ fillCol }" stroke="${ ink }" stroke-width="2.1"/>
              <path d="M${ elLeftX + 1.5 } ${ fTopY + 2 }
                       L${ wrLeftX + 1.2 } ${ wristY }
                       L${ wrLeftX + wHalf * 0.45 } ${ wristY }
                       L${ elLeftX + eHalf * 0.45 } ${ fTopY + 2 }
                       Z"
                    fill="${ skin.deepShadow }" opacity="0.35" stroke="none"/>
              <path d="M${ elX - eHalf * 0.42 } ${ elbowY } Q${ elX } ${ elbowY + 2.5 } ${ elX + eHalf * 0.42 } ${ elbowY - 0.5 }"
                    fill="none" stroke="${ ink }" stroke-width="1.1"/>
              ${ twistContour }
              ${ handSvg }
            </g>
          </g>
        `;
      }

      return `
        <g${ tfAttr ? ` ${ tfAttr }` : '' }>
          <path d="M${ shLeftX.toFixed(2) } ${ shCapBaseY }
                   C${ shLeftX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapTopY }, ${ shRightX.toFixed(2) } ${ shCapBaseY }
                   ${ armRightSpline }
                   L${ wrLeftX.toFixed(2) } ${ wristY }
                   ${ armLeftSpline }
                   Z"
                fill="${ fillCol }" stroke="${ ink }" stroke-width="2.1"/>
          <!-- Inner Arm Cel-Shadow -->
          <path d="M${ shLeftX + 1.5 } ${ shCapBaseY + 2 }
                   C${ uMidLeftX + 2 } ${ uMidY }, ${ elLeftX + 1.5 } ${ elbowY - 8 }, ${ elLeftX + 1.5 } ${ elbowY }
                   L${ wrLeftX + 1.2 } ${ wristY }
                   L${ wrLeftX + wHalf * 0.45 } ${ wristY }
                   L${ elLeftX + eHalf * 0.45 } ${ elbowY }
                   Z"
                fill="${ skin.deepShadow }" opacity="0.35" stroke="none"/>
          <path d="M${ elX - eHalf * 0.42 } ${ elbowY } Q${ elX } ${ elbowY + 2.5 } ${ elX + eHalf * 0.42 } ${ elbowY - 0.5 }"
                fill="none" stroke="${ ink }" stroke-width="1.1"/>
          ${ twistContour }
          ${ handSvg }
        </g>
      `;
    };

    /**
     * Smooth 360° Leg + Foot Renderer (sideSign = -1 for character's right leg, +1 for character's left leg)
     * Aligns outer hip tangents with hipSlice.lx / hipSlice.rxEdge at every angle (0°–345°)
     * and uses monotone cubic Bezier splines so 300% Hips / Thighs / Calves are completely smooth.
     */
    const buildLegSvg = (sideSign) => {
      const legZ = sideSign * s;
      const staggerX = sideSign * s * 1.8;
      const latFactor = sideSign * c; // -1 when left-side on screen, +1 when right-side on screen, 0 in profile

      // Exact alignment with hipSlice at hipY:
      // In front/back views (|latFactor|=1), each thigh spans ~53% of the total pelvic width from the outer hip edge.
      // In profile views (latFactor=0), the thigh spans the full sagittal depth of hipSlice.
      const topRx = hipSlice.rx * (1 - 0.47 * Math.abs(latFactor));
      const topMidX = hipSlice.midX + (hipSlice.rx - topRx) * latFactor + staggerX * 0.5;
      const topLeftX = topMidX - topRx;
      const topRightX = topMidX + topRx;

      // Smoothly interpolate top Y of left/right thigh edges between hipY (outer hip) and crotchY (inner crotch)
      const leftOuterWeight = 0.5 * (1 - latFactor);
      const rightOuterWeight = 0.5 * (1 + latFactor);
      const topLeftY = crotchY - (crotchY - hipY) * (leftOuterWeight * absC + 0.88 * absS);
      const topRightY = crotchY - (crotchY - hipY) * (rightOuterWeight * absC + 0.88 * absS);

      // Mid-thigh cross-section: blends smoothly between hip contour and knee contour
      const dFrontThigh = thighW * 0.62 * (0.78 + 0.22 * hipScale);
      const dBackThigh = thighW * 0.60 * (0.78 + 0.22 * hipScale);
      const baseThighRx = Math.hypot(thighW * 0.54 * c, (dFrontThigh + dBackThigh) * 0.5 * s);
      const kCenter = cx + sideSign * kneeCenterOffset * c + staggerX;
      const kRx = Math.hypot(kneeHalfW * c, kneeHalfW * 1.06 * s);
      const kneeLeftX = kCenter - kRx;
      const kneeRightX = kCenter + kRx;

      // Ensure mid-thigh smoothly bridges hip outer swell and thigh muscle volume without sharp inward pinch
      const naturalMidLeft = topLeftX * 0.42 + kneeLeftX * 0.58;
      const naturalMidRight = topRightX * 0.42 + kneeRightX * 0.58;
      const tCenter = (topMidX * 0.45 + kCenter * 0.55) + ((dFrontThigh - dBackThigh) * 0.35) * s;
      const thighLeftEdge = Math.min(naturalMidLeft, tCenter - baseThighRx);
      const thighRightEdge = Math.max(naturalMidRight, tCenter + baseThighRx);

      // Calf cross-section (gastrocnemius flares outward in front/back and bulges posteriorly in profile)
      const aCenter = cx + sideSign * ankleCenterOffset * c + staggerX - s * 1.0;
      const aRx = Math.hypot(ankleHalfW * c, ankleHalfW * 1.12 * s);
      const ankleLeftX = aCenter - aRx;
      const ankleRightX = aCenter + aRx;

      const cCenter = (kCenter * 0.56 + aCenter * 0.44) + sideSign * c * (calfW * 0.06) - s * (calfW * 0.20);
      const cRx = Math.hypot(calfW * 0.54 * c, calfW * 0.58 * s);
      const calfLeftEdge = Math.min(kneeLeftX * 0.55 + ankleLeftX * 0.45, cCenter - cRx);
      const calfRightEdge = Math.max(kneeRightX * 0.55 + ankleRightX * 0.45, cCenter + cRx);

      // Build C1-continuous monotone cubic splines for left and right leg contours
      const leftLegSpline = buildSmoothVerticalSpline([
        { x: topLeftX, y: topLeftY },
        { x: thighLeftEdge, y: thighMidY },
        { x: kneeLeftX, y: kneeY },
        { x: calfLeftEdge, y: calfPeakY },
        { x: ankleLeftX, y: ankleY }
      ]);
      const rightLegSpline = buildSmoothVerticalSpline([
        { x: ankleRightX, y: ankleY },
        { x: calfRightEdge, y: calfPeakY },
        { x: kneeRightX, y: kneeY },
        { x: thighRightEdge, y: thighMidY },
        { x: topRightX, y: topRightY }
      ]);

      // Foot projection (smoothly rotates from frontal spread to 3/4 to full side profile with heel & toe)
      const dFrontFoot = 15.0 * footScale;
      const dBackFoot = 5.2 * footScale;
      const footLatShift = sideSign * (footOuterSpread - footInnerSpread) * 0.5 * c;
      const footSagShift = (dFrontFoot - dBackFoot) * 0.5 * s;
      const footMidX = aCenter + footLatShift + footSagShift;
      const footHalfSpan = Math.hypot(
        (ankleHalfW + (footOuterSpread + footInnerSpread) * 0.5) * c,
        (ankleHalfW * 0.4 + (dFrontFoot + dBackFoot) * 0.5) * s
      );
      const footLeftX = footMidX - footHalfSpan;
      const footRightX = footMidX + footHalfSpan;

      const hasClothing = clothingStyle && clothingStyle !== 'none' && clothingStyle !== 'studio_undergarments';
      const isShadowLeg = legZ < -0.25;

      let legColor = isShadowLeg ? skin.shadow : skin.base;
      let footColor = isShadowLeg ? skin.shadow : skin.base;
      let shoeDetailsSvg = '';

      if (hasClothing) {
        if (clothingStyle === 'reapers_smock_coif') {
          // Bare-legged summer harvester with leather turnshoes
          legColor = isShadowLeg ? skin.shadow : skin.base;
          footColor = isShadowLeg ? '#3f2213' : '#573418';
        } else if (clothingStyle === 'peasant_tunic_braies') {
          // Unbleached linen braies / chausses with leather turnshoes
          legColor = isShadowLeg ? '#cbd5e1' : '#e2e8f0';
          footColor = isShadowLeg ? '#2f1a0e' : '#451a03';
        } else if (clothingStyle === 'knight_aketon_mail') {
          // Maille chausses & sabatons
          legColor = isShadowLeg ? '#1e293b' : '#334155';
          footColor = isShadowLeg ? '#111827' : '#1e293b';
        } else if (clothingStyle === 'green_knight_tunic_cloak') {
          // Forest chausses & dark riding boots
          legColor = isShadowLeg ? '#0a231b' : '#0f382a';
          footColor = isShadowLeg ? '#22140d' : '#3d2216';
        } else if (clothingStyle === 'bliaut_and_surcoat' || clothingStyle === 'guinevere_court_gown' ||
                   clothingStyle === 'monastic_habit_cowl' || clothingStyle === 'medieval_nun_habit' ||
                   clothingStyle === 'merlin_sorcerer_robes' || clothingStyle === 'morgan_shadow_kirtle' ||
                   clothingStyle === 'lady_of_the_lake_chiffon') {
          // Floor-length gowns/habits: dark under-chausses and convent/court turnshoe slippers
          legColor = isShadowLeg ? '#111827' : '#1e293b';
          footColor = isShadowLeg ? '#141210' : '#221c17';
        } else {
          // Cotte & surcoat, cottar kirtle, winter gardecorps, pendragon: wool chausses & leather shoes
          legColor = isShadowLeg ? '#18202f' : '#273449';
          footColor = isShadowLeg ? '#16100c' : '#281c15';
        }

        shoeDetailsSvg = `
          <path d="M${ footLeftX.toFixed(2) } ${ (groundY - 1.5).toFixed(2) } L${ footRightX.toFixed(2) } ${ (groundY - 1.5).toFixed(2) }" stroke="#0c0a09" stroke-width="2.0"/>
          <path d="M${ (ankleLeftX + 2).toFixed(2) } ${ (footInstepY + 3).toFixed(2) } Q${ footMidX.toFixed(2) } ${ (footInstepY + 7).toFixed(2) } ${ (ankleRightX - 2).toFixed(2) } ${ (footInstepY + 3).toFixed(2) }" fill="none" stroke="${ ink }" stroke-width="1.1"/>
        `;
      }

      // Smooth Knee / Popliteal detail
      const kneeShiftX = s * (kRx * 0.35);
      const kneeDetail = c >= 0 ? `
        <path d="M${ kCenter + kneeShiftX - 4.0 } ${ kneeY - 3 } Q${ kCenter + kneeShiftX } ${ kneeY - 5.5 } ${ kCenter + kneeShiftX + 4.0 } ${ kneeY - 3 }" fill="none" stroke="${ ink }" stroke-width="1.2"/>
        <path d="M${ kCenter + kneeShiftX - 3.0 } ${ kneeY + 4 } Q${ kCenter + kneeShiftX } ${ kneeY + 6.2 } ${ kCenter + kneeShiftX + 3.0 } ${ kneeY + 4 }" fill="none" stroke="${ ink }" stroke-width="1.2"/>
      ` : `
        <path d="M${ kCenter - kRx * 0.55 } ${ kneeY } Q${ kCenter } ${ kneeY + 2.5 } ${ kCenter + kRx * 0.55 } ${ kneeY }" fill="none" stroke="${ ink }" stroke-width="1.15" opacity="0.85"/>
        <path d="M${ cCenter - cRx * 0.42 } ${ calfPeakY + 8 } Q${ cCenter } ${ calfPeakY + 3 } ${ cCenter + cRx * 0.42 } ${ calfPeakY + 8 }" fill="none" stroke="${ skin.deepShadow }" stroke-width="1.1"/>
      `;

      const isLeftLeg = sideSign > 0;
      const leg3d = getLegPose3D(sideSign, cfg, c, s);
      const hipPivotX = topMidX;
      const hipPivotY = hipY + 8;
      const legTfAttr = buildArmTransformAttr(leg3d.rotDeg, leg3d.lenScale, hipPivotX, hipPivotY);

      const ankleDorsi = Math.max(0, Math.min(20, Number(isLeftLeg ? cfg.leftAnkleDorsiflexion : cfg.rightAnkleDorsiflexion) || 0));
      const anklePlantar = Math.max(0, Math.min(50, Number(isLeftLeg ? cfg.leftAnklePlantarflexion : cfg.rightAnklePlantarflexion) || 0));
      const ankleInv = Math.max(0, Math.min(35, Number(isLeftLeg ? cfg.leftAnkleInversion : cfg.rightAnkleInversion) || 0));
      const ankleEv = Math.max(0, Math.min(20, Number(isLeftLeg ? cfg.leftAnkleEversion : cfg.rightAnkleEversion) || 0));
      const anklePitchDeg = anklePlantar - ankleDorsi;
      const ankleRollDeg = ankleInv - ankleEv;
      const shinFootRotDeg = leg3d.hasKneeTwist ? -sideSign * leg3d.shinTwistDeg * 0.35 * c : 0;
      const ankleRotDeg = sideSign * c * ankleRollDeg * 0.85 + anklePitchDeg * s * 0.85 + shinFootRotDeg;
      const ankleScaleY = Math.max(0.72, Math.min(1.28, 1 + (anklePitchDeg / 50) * 0.24 * absC));
      const hasAnkleTf = Math.abs(ankleRotDeg) > 0.05 || Math.abs(ankleScaleY - 1) > 0.01;
      const ankleTfAttr = hasAnkleTf
        ? ` transform="translate(${ aCenter.toFixed(2) }, ${ ankleY }) rotate(${ ankleRotDeg.toFixed(2) }) scale(1, ${ ankleScaleY.toFixed(3) }) translate(${ (-aCenter).toFixed(2) }, ${ -ankleY })"`
        : '';

      const footGroupSvg = `
          <!-- Foot / Turnshoe (with Ankle Pose Transform) -->
          <g${ ankleTfAttr }>
            <path d="M${ ankleLeftX } ${ footInstepY }
                     C${ ankleLeftX + (footLeftX - ankleLeftX) * 0.55 } ${ footInstepY + 11 }, ${ footLeftX } ${ groundY - 8 }, ${ footLeftX } ${ groundY - 3.0 }
                     Q${ footMidX } ${ groundY + 2.4 } ${ footRightX } ${ groundY - 3.0 }
                     C${ footRightX } ${ groundY - 8 }, ${ ankleRightX + (footRightX - ankleRightX) * 0.55 } ${ footInstepY + 11 }, ${ ankleRightX } ${ footInstepY } Z"
                  fill="${ footColor }" stroke="${ ink }" stroke-width="2.0"/>
            ${ shoeDetailsSvg }
            ${ !hasClothing ? `
              <path d="M${ footLeftX + (footRightX - footLeftX) * 0.14 } ${ groundY - 5.2 } Q${ footMidX } ${ groundY - 2.8 } ${ footRightX - (footRightX - footLeftX) * 0.14 } ${ groundY - 5.2 }"
                    fill="none" stroke="${ skin.shadow }" stroke-width="2"/>
            ` : '' }
          </g>
      `;

      if (leg3d.hasKneeBend) {
        const thighCapY = kneeY + 4;
        const thighLeftSpline = buildSmoothVerticalSpline([
          { x: topLeftX, y: topLeftY },
          { x: thighLeftEdge, y: thighMidY },
          { x: kneeLeftX, y: thighCapY }
        ]);
        const thighRightSpline = buildSmoothVerticalSpline([
          { x: kneeRightX, y: thighCapY },
          { x: thighRightEdge, y: thighMidY },
          { x: topRightX, y: topRightY }
        ]);
        const shinTopY = kneeY - 3;
        const shinLeftSpline = buildSmoothVerticalSpline([
          { x: kneeLeftX, y: shinTopY },
          { x: calfLeftEdge, y: calfPeakY },
          { x: ankleLeftX, y: ankleY }
        ]);
        const shinRightSpline = buildSmoothVerticalSpline([
          { x: ankleRightX, y: ankleY },
          { x: calfRightEdge, y: calfPeakY },
          { x: kneeRightX, y: shinTopY }
        ]);
        const kneeScreen = transformPoint2D(kCenter, kneeY, hipPivotX, hipPivotY, leg3d.rotDeg, leg3d.lenScale);
        const shinTf = buildForearmTransformAttr(leg3d.kneeRotDeg, leg3d.kneeLenScale, kneeScreen.x, kneeScreen.y, kCenter, kneeY);
        return `
          <g>
            <g${ legTfAttr ? ` ${ legTfAttr }` : '' }>
              <path d="M${ topLeftX.toFixed(2) } ${ topLeftY.toFixed(2) }
                       ${ thighLeftSpline }
                       Q${ kCenter.toFixed(2) } ${ (thighCapY + 6).toFixed(2) } ${ kneeRightX.toFixed(2) } ${ thighCapY }
                       ${ thighRightSpline }
                       Z"
                    fill="${ legColor }" stroke="${ ink }" stroke-width="2.2"/>
            </g>
            <g ${ shinTf }>
              <path d="M${ kneeLeftX.toFixed(2) } ${ shinTopY }
                       Q${ kCenter.toFixed(2) } ${ (shinTopY - 6).toFixed(2) } ${ kneeRightX.toFixed(2) } ${ shinTopY }
                       ${ shinRightSpline }
                       L${ ankleLeftX.toFixed(2) } ${ ankleY }
                       ${ shinLeftSpline }
                       Z"
                    fill="${ legColor }" stroke="${ ink }" stroke-width="2.2"/>
              ${ hasClothing && clothingStyle !== 'reapers_smock_coif' ? '' : kneeDetail }
              ${ footGroupSvg }
            </g>
          </g>
        `;
      }

      return `
        <g${ legTfAttr ? ` ${ legTfAttr }` : '' }>
          <path d="M${ topLeftX.toFixed(2) } ${ topLeftY.toFixed(2) }
                   ${ leftLegSpline }
                   L${ ankleRightX.toFixed(2) } ${ ankleY }
                   ${ rightLegSpline }
                   Z"
                fill="${ legColor }" stroke="${ ink }" stroke-width="2.2"/>
          <!-- Inner Leg Cel-Shadow -->
          <path d="M${ topLeftX + 2 } ${ topLeftY + 10 }
                   C${ thighLeftEdge + 3 } ${ thighMidY }, ${ kneeLeftX + 2 } ${ kneeY - 12 }, ${ kneeLeftX + 2 } ${ kneeY }
                   L${ ankleLeftX + 1.5 } ${ ankleY }
                   L${ ankleLeftX + aRx * 0.52 } ${ ankleY }
                   L${ kneeLeftX + kRx * 0.50 } ${ kneeY }
                   Z"
                fill="${ hasClothing ? 'rgba(0,0,0,0.22)' : skin.deepShadow }" opacity="${ hasClothing ? 0.6 : 0.30 }" stroke="none"/>
          ${ hasClothing && clothingStyle !== 'reapers_smock_coif' ? '' : kneeDetail }
          ${ footGroupSvg }
        </g>
      `;
    };

    // Depth-sort Arms and Legs:
    const armASvg = buildArmSvg(-1);
    const armBSvg = buildArmSvg(1);
    const legASvg = buildLegSvg(-1);
    const legBSvg = buildLegSvg(1);

    const farArmsSvg = s > 0.12 ? armASvg : (s < -0.12 ? armBSvg : '');
    const nearArmsSvg = s > 0.12 ? armBSvg : (s < -0.12 ? armASvg : `${ armASvg }${ armBSvg }`);
    const orderedLegsSvg = s >= 0 ? `${ legASvg }${ legBSvg }` : `${ legBSvg }${ legASvg }`;

    // Torso Front (+Z) & Back (-Z) Surface Centerlines
    const frontChestX = cx + dFrontChest * 0.85 * s;
    const frontBustX = cx + dFrontBust * 0.90 * s;
    const frontWaistX = cx + dFrontWaist * 0.85 * s;
    const frontAbdomenX = cx + dFrontAbdomen * 0.88 * s;
    const frontHipX = cx + dFrontHip * 0.82 * s;

    const backNeckX = cx - dBackNeck * 0.82 * s;
    const backChestX = cx - dBackChest * 0.85 * s;
    const backWaistX = cx - dBackWaist * 0.85 * s;
    const backHipX = cx - dBackHip * 0.85 * s;

    const navelX = frontAbdomenX;
    const navelY = waistY + Math.round((hipY - waistY) * 0.36);

    // Smooth Torso Silhouette Path using Monotone Cubic Splines & Natural Sloping Trapezius:
    // Eliminates square shoulders and prevents any sharp angles/kinks when Waist, Lower Abdomen, and Hips are 300%
    const leftTorsoPoints = [
      { x: shoulderSlice.lx, y: shoulderY },
      { x: chestSlice.lx, y: armpitY },
      { x: bustSlice.lx, y: bustPeakY },
      { x: underBustSlice.lx, y: underBustY },
      { x: waistSlice.lx, y: waistY },
      { x: abdomenSlice.lx, y: abdomenY },
      { x: hipSlice.lx, y: hipY }
    ];
    const rightTorsoPoints = [
      { x: hipSlice.rxEdge, y: hipY },
      { x: abdomenSlice.rxEdge, y: abdomenY },
      { x: waistSlice.rxEdge, y: waistY },
      { x: underBustSlice.rxEdge, y: underBustY },
      { x: bustSlice.rxEdge, y: bustPeakY },
      { x: chestSlice.rxEdge, y: armpitY },
      { x: shoulderSlice.rxEdge, y: shoulderY }
    ];

    const leftTorsoSpline = buildSmoothVerticalSpline(leftTorsoPoints, 0);
    const rightTorsoSpline = buildSmoothVerticalSpline(rightTorsoPoints, null, 0);

    // Natural Trapezius Slope from Neck Base to Rounded Shoulder Cap
    const trapLeftCtrl1X = neckSlice.lx - (neckSlice.lx - shoulderSlice.lx) * 0.18;
    const trapLeftCtrl1Y = neckBaseY + shoulderSlopeDrop * 0.38;
    const trapLeftCtrl2X = shoulderSlice.lx + (neckSlice.lx - shoulderSlice.lx) * 0.22;
    const trapLeftCtrl2Y = shoulderY - shoulderSlopeDrop * 0.32;

    const trapRightCtrl1X = shoulderSlice.rxEdge - (shoulderSlice.rxEdge - neckSlice.rxEdge) * 0.22;
    const trapRightCtrl1Y = shoulderY - shoulderSlopeDrop * 0.32;
    const trapRightCtrl2X = neckSlice.rxEdge + (shoulderSlice.rxEdge - neckSlice.rxEdge) * 0.18;
    const trapRightCtrl2Y = neckBaseY + shoulderSlopeDrop * 0.38;

    const torsoPathD = `
      M${ neckSlice.lx.toFixed(2) } ${ neckTopY }
      C${ neckSlice.lx.toFixed(2) } ${ (neckTopY + scaledNeckSpan * 0.5).toFixed(2) }, ${ (neckSlice.lx - 0.6).toFixed(2) } ${ (neckBaseY - 2).toFixed(2) }, ${ (neckSlice.lx - 1.0).toFixed(2) } ${ neckBaseY }
      C${ trapLeftCtrl1X.toFixed(2) } ${ trapLeftCtrl1Y.toFixed(2) }, ${ trapLeftCtrl2X.toFixed(2) } ${ trapLeftCtrl2Y.toFixed(2) }, ${ shoulderSlice.lx.toFixed(2) } ${ shoulderY }
      ${ leftTorsoSpline }
      C${ hipSlice.lx.toFixed(2) } ${ (hipY + (crotchY - hipY) * 0.55).toFixed(2) }, ${ (hipSlice.lx + (crotchSlice.lx - hipSlice.lx) * 0.52).toFixed(2) } ${ crotchY }, ${ crotchSlice.lx.toFixed(2) } ${ crotchY }
      L${ crotchSlice.rxEdge.toFixed(2) } ${ crotchY }
      C${ (hipSlice.rxEdge + (crotchSlice.rxEdge - hipSlice.rxEdge) * 0.52).toFixed(2) } ${ crotchY }, ${ hipSlice.rxEdge.toFixed(2) } ${ (hipY + (crotchY - hipY) * 0.55).toFixed(2) }, ${ hipSlice.rxEdge.toFixed(2) } ${ hipY }
      ${ rightTorsoSpline }
      C${ trapRightCtrl1X.toFixed(2) } ${ trapRightCtrl1Y.toFixed(2) }, ${ trapRightCtrl2X.toFixed(2) } ${ trapRightCtrl2Y.toFixed(2) }, ${ (neckSlice.rxEdge + 1.0).toFixed(2) } ${ neckBaseY }
      C${ (neckSlice.rxEdge + 0.6).toFixed(2) } ${ (neckBaseY - 2).toFixed(2) }, ${ neckSlice.rxEdge.toFixed(2) } ${ (neckTopY + scaledNeckSpan * 0.5).toFixed(2) }, ${ neckSlice.rxEdge.toFixed(2) } ${ neckTopY }
      Z
    `;

    // Smooth Lateral Torso Cel-Shadow Band (uses the same monotone spline so it never kinks at 300%)
    const shadowBandWidth = (rx) => Math.min(8.5, Math.max(3.5, rx * 0.16));
    const leftShadowInnerSpline = buildSmoothVerticalSpline([
      { x: shoulderSlice.lx + shadowBandWidth(shoulderSlice.rx), y: shoulderY + 2 },
      { x: chestSlice.lx + shadowBandWidth(chestSlice.rx), y: armpitY },
      { x: bustSlice.lx + shadowBandWidth(bustSlice.rx), y: bustPeakY },
      { x: underBustSlice.lx + shadowBandWidth(underBustSlice.rx), y: underBustY },
      { x: waistSlice.lx + shadowBandWidth(waistSlice.rx), y: waistY },
      { x: abdomenSlice.lx + shadowBandWidth(abdomenSlice.rx), y: abdomenY },
      { x: hipSlice.lx + shadowBandWidth(hipSlice.rx), y: hipY }
    ], 0);
    const leftShadowOuterSpline = buildSmoothVerticalSpline([
      { x: hipSlice.lx, y: hipY },
      { x: abdomenSlice.lx, y: abdomenY },
      { x: waistSlice.lx, y: waistY },
      { x: underBustSlice.lx, y: underBustY },
      { x: bustSlice.lx, y: bustPeakY },
      { x: chestSlice.lx, y: armpitY },
      { x: shoulderSlice.lx, y: shoulderY + 2 }
    ], null, 0);

    // 3D Bilateral Breast Coordinates (Continuous 360° Turnaround)
    const breastSpacing = (halfChest - 2.5) * 0.44;
    const breastApexZ = dFrontBust;
    
    // Character's Right Breast (body x = -breastSpacing, z = +breastApexZ)
    const xBreastR = cx + (-breastSpacing * c + breastApexZ * s);
    const zBreastR = breastSpacing * s + breastApexZ * c;

    // Character's Left Breast (body x = +breastSpacing, z = +breastApexZ)
    const xBreastL = cx + (breastSpacing * c + breastApexZ * s);
    const zBreastL = -breastSpacing * s + breastApexZ * c;

    // Cleavage midpoint in 3D
    const cleavageX = cx + breastApexZ * 0.88 * s;
    const cleavageZ = breastApexZ * 0.88 * c;
    const breastRadius = (isFemale ? 10.5 : 8.5) * Math.pow(breastScale, 0.60);

    // Studio Bandeau / Bralette Top (for Female Model — wraps smoothly around chestSlice/bustSlice at EVERY angle 0°–345°)
    const topLeftSpline = buildSmoothVerticalSpline([
      { x: underBustSlice.lx + 0.6, y: underBustY },
      { x: bustSlice.lx, y: bustPeakY },
      { x: chestSlice.lx + 0.6, y: chestY - 8 }
    ]);
    const topRightSpline = buildSmoothVerticalSpline([
      { x: chestSlice.rxEdge - 0.6, y: chestY - 8 },
      { x: bustSlice.rxEdge, y: bustPeakY },
      { x: underBustSlice.rxEdge - 0.6, y: underBustY }
    ]);

    let femaleStudioTopSvg = '';
    if (isFemale) {
      if (c >= -0.15) {
        // Frontal, 3/4 Front, and Profile Views: Bralette with 3D cups rotating with the breasts
        const topMidY = chestY - 3.5;
        const strapRightX = chestSlice.lx + Math.max(4, chestSlice.rx * 0.26);
        const strapLeftX = chestSlice.rxEdge - Math.max(4, chestSlice.rx * 0.26);
        femaleStudioTopSvg = `
          <path d="M${ (chestSlice.lx + 0.6).toFixed(2) } ${ chestY - 7 }
                   Q${ ((chestSlice.lx + xBreastR) * 0.5).toFixed(2) } ${ chestY - 9.5 } ${ xBreastR.toFixed(2) } ${ chestY - 9 }
                   Q${ ((xBreastR + cleavageX) * 0.5).toFixed(2) } ${ topMidY } ${ cleavageX.toFixed(2) } ${ topMidY }
                   Q${ ((cleavageX + xBreastL) * 0.5).toFixed(2) } ${ topMidY } ${ xBreastL.toFixed(2) } ${ chestY - 9 }
                   Q${ ((xBreastL + chestSlice.rxEdge) * 0.5).toFixed(2) } ${ chestY - 9.5 } ${ (chestSlice.rxEdge - 0.6).toFixed(2) } ${ chestY - 7 }
                   ${ topRightSpline }
                   Q${ underBustSlice.midX.toFixed(2) } ${ underBustY + 3 } ${ (underBustSlice.lx + 0.6).toFixed(2) } ${ underBustY }
                   ${ topLeftSpline }
                   Z"
                fill="#2b3344" stroke="${ ink }" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M${ (chestSlice.lx + 1.5).toFixed(2) } ${ chestY - 7 }
                   Q${ ((chestSlice.lx + xBreastR) * 0.5).toFixed(2) } ${ chestY - 9 } ${ xBreastR.toFixed(2) } ${ chestY - 8.5 }
                   Q${ ((xBreastR + cleavageX) * 0.5).toFixed(2) } ${ topMidY + 0.5 } ${ cleavageX.toFixed(2) } ${ topMidY + 0.5 }
                   Q${ ((cleavageX + xBreastL) * 0.5).toFixed(2) } ${ topMidY + 0.5 } ${ xBreastL.toFixed(2) } ${ chestY - 8.5 }
                   Q${ ((xBreastL + chestSlice.rxEdge) * 0.5).toFixed(2) } ${ chestY - 9 } ${ (chestSlice.rxEdge - 1.5).toFixed(2) } ${ chestY - 7 }"
                fill="none" stroke="${ themeColor }" stroke-width="1.8"/>
          <line x1="${ strapRightX }" y1="${ chestY - 7 }" x2="${ shoulderSlice.lx + Math.max(5, shoulderSlice.rx * 0.28) }" y2="${ shoulderY - 2 }" stroke="#2b3344" stroke-width="2.5"/>
          <line x1="${ strapLeftX }" y1="${ chestY - 7 }" x2="${ shoulderSlice.rxEdge - Math.max(5, shoulderSlice.rx * 0.28) }" y2="${ shoulderY - 2 }" stroke="#2b3344" stroke-width="2.5"/>
        `;
      } else {
        // Rear & 3/4 Rear Views: Clean Back Band across Scapulae & Trapezius Straps
        femaleStudioTopSvg = `
          <!-- Studio Top: Clean Back Band across Scapulae -->
          <path d="M${ (chestSlice.lx + 0.6).toFixed(2) } ${ chestY - 6 }
                   Q${ backChestX.toFixed(2) } ${ chestY - 3 } ${ (chestSlice.rxEdge - 0.6).toFixed(2) } ${ chestY - 6 }
                   ${ topRightSpline }
                   Q${ backChestX.toFixed(2) } ${ underBustY + 2 } ${ (underBustSlice.lx + 0.6).toFixed(2) } ${ underBustY }
                   ${ topLeftSpline }
                   Z"
                fill="#2b3344" stroke="${ ink }" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M${ (chestSlice.lx + 1.5).toFixed(2) } ${ chestY - 6 } Q${ backChestX.toFixed(2) } ${ chestY - 3 } ${ (chestSlice.rxEdge - 1.5).toFixed(2) } ${ chestY - 6 }"
                fill="none" stroke="${ themeColor }" stroke-width="1.8"/>
          <line x1="${ chestSlice.lx + Math.max(4, chestSlice.rx * 0.26) }" y1="${ chestY - 6 }" x2="${ shoulderSlice.lx + Math.max(5, shoulderSlice.rx * 0.28) }" y2="${ shoulderY - 2 }" stroke="#2b3344" stroke-width="2.5"/>
          <line x1="${ chestSlice.rxEdge - Math.max(4, chestSlice.rx * 0.26) }" y1="${ chestY - 6 }" x2="${ shoulderSlice.rxEdge - Math.max(5, shoulderSlice.rx * 0.28) }" y2="${ shoulderY - 2 }" stroke="#2b3344" stroke-width="2.5"/>
          <line x1="${ backChestX }" y1="${ chestY - 5 }" x2="${ backChestX }" y2="${ underBustY + 1 }" stroke="${ themeColor }" stroke-width="1.8"/>
        `;
      }
    }

    // Anterior Torso Anatomical Details (visible whenever c > -0.25, i.e., 0° to 90° and 270° to 345°)
    const frontOpacity = Math.max(0, Math.min(1, (c + 0.22) * 1.8));
    const frontTorsoDetailsSvg = frontOpacity > 0.04 ? `
      <g opacity="${ frontOpacity.toFixed(2) }">
        <!-- Collarbones (Clavicles) -->
        <path d="M${ shoulderSlice.lx + 5 } ${ shoulderY + 1 } Q${ (shoulderSlice.lx + frontChestX) * 0.5 } ${ shoulderY + 5 } ${ frontChestX - 2.5 * Math.max(0.2, absC) } ${ shoulderY + 1 }" fill="none" stroke="${ ink }" stroke-width="1.25"/>
        <path d="M${ shoulderSlice.rxEdge - 5 } ${ shoulderY + 1 } Q${ (shoulderSlice.rxEdge + frontChestX) * 0.5 } ${ shoulderY + 5 } ${ frontChestX + 2.5 * Math.max(0.2, absC) } ${ shoulderY + 1 }" fill="none" stroke="${ ink }" stroke-width="1.25"/>
        <!-- Center Linea Alba & Navel -->
        <path d="M${ frontBustX } ${ underBustY + 2 } Q${ frontWaistX } ${ waistY } ${ navelX } ${ navelY - 3 }" fill="none" stroke="${ skin.deepShadow }" stroke-width="1.1"/>
        <ellipse cx="${ navelX }" cy="${ navelY }" rx="${ Math.max(0.8, 1.5 * Math.max(0.35, absC)) }" ry="2.2" fill="${ skin.deepShadow }"/>
        <!-- Waist Inward Taper Accent Lines -->
        <path d="M${ waistSlice.lx + 3.5 } ${ waistY - 5 } Q${ waistSlice.lx + 5.5 } ${ waistY } ${ waistSlice.lx + 3.5 } ${ waistY + 6 }" fill="none" stroke="${ skin.deepShadow }" stroke-width="1.05"/>
        <path d="M${ waistSlice.rxEdge - 3.5 } ${ waistY - 5 } Q${ waistSlice.rxEdge - 5.5 } ${ waistY } ${ waistSlice.rxEdge - 3.5 } ${ waistY + 6 }" fill="none" stroke="${ skin.deepShadow }" stroke-width="1.05"/>
        ${ lowerAbdomenSize > 106 ? `
          <path d="M${ abdomenSlice.lx + Math.min(14, abdomenSlice.rx * 0.28) } ${ abdomenY + 3 } Q${ navelX } ${ abdomenY + Math.min(14, 5 + (lowerAbdomenSize - 100) * 0.06) } ${ abdomenSlice.rxEdge - Math.min(14, abdomenSlice.rx * 0.28) } ${ abdomenY + 3 }"
                fill="none" stroke="${ ink }" stroke-width="1.15" opacity="0.75"/>
        ` : '' }
        ${ isFemale ? `
          <!-- Under-Bust Contour & Cleavage Line (Continuous 3D Spherical Rotation) -->
          ${ zBreastR > -2 ? `
            <path d="M${ Math.max(bustSlice.lx + 1.5, xBreastR - breastRadius * 0.92) } ${ bustPeakY + 2 }
                     Q${ xBreastR } ${ underBustY + 2.8 }
                      ${ cleavageX } ${ bustPeakY + 2.5 }"
                  fill="none" stroke="${ ink }" stroke-width="1.35"/>
          ` : '' }
          ${ zBreastL > -2 ? `
            <path d="M${ cleavageX } ${ bustPeakY + 2.5 }
                     Q${ xBreastL } ${ underBustY + 2.8 }
                      ${ Math.min(bustSlice.rxEdge - 1.5, xBreastL + breastRadius * 0.92) } ${ bustPeakY + 2 }"
                  fill="none" stroke="${ ink }" stroke-width="1.35"/>
          ` : '' }
          ${ cleavageZ > 0.5 && absS < 0.88 ? `
            <line x1="${ cleavageX }" y1="${ chestY - 2 }" x2="${ cleavageX }" y2="${ bustPeakY + 3.5 }" stroke="${ ink }" stroke-width="1.2"/>
          ` : '' }
        ` : `
          <!-- Male Pectoral & Ribcage Contours -->
          <path d="M${ bustSlice.lx + 2.5 } ${ bustPeakY - 2 } Q${ (bustSlice.lx + frontBustX) * 0.5 } ${ underBustY + 1 } ${ frontBustX - 1.5 * absC } ${ bustPeakY }"
                fill="none" stroke="${ ink }" stroke-width="1.4"/>
          <path d="M${ bustSlice.rxEdge - 2.5 } ${ bustPeakY - 2 } Q${ (bustSlice.rxEdge + frontBustX) * 0.5 } ${ underBustY + 1 } ${ frontBustX + 1.5 * absC } ${ bustPeakY }"
                fill="none" stroke="${ ink }" stroke-width="1.4"/>
          <line x1="${ frontChestX }" y1="${ shoulderY + 10 }" x2="${ frontBustX }" y2="${ bustPeakY + 1 }" stroke="${ skin.deepShadow }" stroke-width="1.2"/>
        ` }
      </g>
    ` : '';

    // Posterior Back & Spine Details (visible whenever c < 0.25, i.e., 75° to 285°)
    const backOpacity = Math.max(0, Math.min(1, (0.22 - c) * 1.8));
    const backTorsoDetailsSvg = backOpacity > 0.04 ? `
      <g opacity="${ backOpacity.toFixed(2) }">
        <!-- Posterior Spine Furrow (Follows Thoracic, Lumbar Waist, and Sacral Curve) -->
        <path d="M${ backNeckX } ${ neckBaseY + 2 }
                 C${ backChestX } ${ chestY }, ${ backWaistX } ${ waistY - 8 }, ${ backWaistX } ${ waistY }
                 Q${ (backWaistX + backHipX) * 0.5 } ${ abdomenY } ${ backHipX } ${ hipY - 6 }"
              fill="none" stroke="${ skin.deepShadow }" stroke-width="1.35"/>
        <!-- Scapulae (Shoulder Blades — Proportional to Back Width) -->
        <path d="M${ backChestX - chestSlice.rx * 0.44 * absC - 3 } ${ shoulderY + 8 } Q${ backChestX - chestSlice.rx * 0.26 * absC - 2 } ${ chestY } ${ backChestX - 3 * absC } ${ chestY + 5 }"
              fill="none" stroke="${ ink }" stroke-width="1.15" opacity="0.8"/>
        <path d="M${ backChestX + chestSlice.rx * 0.44 * absC + 3 } ${ shoulderY + 8 } Q${ backChestX + chestSlice.rx * 0.26 * absC + 2 } ${ chestY } ${ backChestX + 3 * absC } ${ chestY + 5 }"
              fill="none" stroke="${ ink }" stroke-width="1.15" opacity="0.8"/>
        <!-- Lumbar / Lower Back Dimple Accents -->
        <path d="M${ waistSlice.lx + Math.min(10, waistSlice.rx * 0.22) } ${ waistY - 4 } Q${ waistSlice.lx + Math.min(12, waistSlice.rx * 0.26) } ${ waistY + 2 } ${ abdomenSlice.lx + Math.min(12, abdomenSlice.rx * 0.24) } ${ abdomenY }"
              fill="none" stroke="${ skin.deepShadow }" stroke-width="1.05" opacity="0.75"/>
        <path d="M${ waistSlice.rxEdge - Math.min(10, waistSlice.rx * 0.22) } ${ waistY - 4 } Q${ waistSlice.rxEdge - Math.min(12, waistSlice.rx * 0.26) } ${ waistY + 2 } ${ abdomenSlice.rxEdge - Math.min(12, abdomenSlice.rx * 0.24) } ${ abdomenY }"
              fill="none" stroke="${ skin.deepShadow }" stroke-width="1.05" opacity="0.75"/>
        ${ isFemale ? `
          <line x1="${ backChestX }" y1="${ chestY - 7 }" x2="${ backChestX }" y2="${ underBustY }" stroke="${ themeColor }" stroke-width="1.8"/>
        ` : '' }
      </g>
    ` : '';

    // Head, Cranium & Jaw Smooth 360° Projection (with Face Shape & Neck Yaw support)
    const projectHeadSlice = (wLat, dFront, dBack) => {
      const zCenter = (dFront - dBack) * 0.5;
      const dHalf = (dFront + dBack) * 0.5;
      const midX = cx + zCenter * headS;
      const rx = Math.hypot(wLat * headC, dHalf * headS);
      return {
        midX,
        rx,
        lx: midX - rx,
        rxEdge: midX + rx,
        frontX: cx + dFront * headS,
        backX: cx - dBack * headS
      };
    };
    const faceShape = cfg.faceShape || 'oval';
    const faceCraniumMult = faceShape === 'round' ? 1.06 : faceShape === 'heart' ? 1.05 : faceShape === 'square' ? 1.02 : faceShape === 'diamond' ? 0.94 : faceShape === 'long' ? 0.92 : 1.0;
    const faceJawMult = faceShape === 'round' ? 1.18 : faceShape === 'square' ? 1.24 : faceShape === 'heart' ? 0.78 : faceShape === 'diamond' ? 0.76 : faceShape === 'long' ? 0.88 : 1.0;
    const dFrontHead = headRX * 1.02;
    const dBackHead = headRX * 1.08;
    const craniumSlice = projectHeadSlice(headRX * faceCraniumMult, dFrontHead, dBackHead);
    const jawLatW = (isFemale ? 10.8 : 12.8) * headWidScale * faceJawMult;
    const jawSlice = projectHeadSlice(jawLatW, dFrontHead * 0.82, dBackHead * 0.52);
    const fY = (dy) => headCY + dy * headLenScale;
    const eyeScale = Math.max(0.35, Math.min(headWidScale, headLenScale)) * (isWebcomic ? 1.32 : 1.0);

    // Chin projects forward in alignment with the facial plane across all angles
    const headChinX = cx + (craniumSlice.rx * 0.78) * headS;

    // Build 3D European BD Vector Hair layers (using head's yaw-adjusted orientation)
    const hairSvgBundle = buildCharacterHairSvg(hairStyle, hairColor, {
      cx, headTopY, headCY, chinY, headChinX, headRX, headRY,
      craniumSlice, jawSlice, neckTopY, neckBaseY, shoulderY, shoulderSlice,
      chestY, bustPeakY, waistY, headWidScale, headLenScale,
      s: headS, c: headC, absS: headAbsS, absC: headAbsC, dir: headDir, signedRad: headSignedRad, skin, ink
    });

    // Build 3D European BD Vector Clothing layers
    const clothingSvgBundle = buildCharacterClothingSvg(clothingStyle, clothingColor, clothingSecondaryColor, {
      cx, c, s, absC, absS, dir,
      isFemale, archetype, ink,
      shoulderY, chestY, waistY, abdomenY, hipY, crotchY, kneeY, calfPeakY, ankleY, groundY,
      neckTopY, neckBaseY, scaledNeckSpan,
      shoulderSlice, chestSlice, bustSlice, underBustSlice, waistSlice, abdomenSlice, hipSlice, crotchSlice, neckSlice,
      upperArmLen, forearmLen, elbowY, wristY, armCenterDist,
      upperArmW, forearmW, handW,
      stanceHipRef, kneeCenterOffset, ankleCenterOffset, kneeHalfW, ankleHalfW,
      headTopY, headRX, headRY, headChinX, headCY, chinY, craniumSlice,
      skin,
      dBackChest, dFrontHip, dFrontChest, dFrontWaist,
      trapLeftCtrl1X, trapLeftCtrl1Y, trapLeftCtrl2X, trapLeftCtrl2Y,
      trapRightCtrl1X, trapRightCtrl1Y, trapRightCtrl2X, trapRightCtrl2Y,
      rightArmAngle: Number(cfg.rightArmAngle) || 0,
      leftArmAngle: Number(cfg.leftArmAngle) || 0,
      halfShoulder,
      armPose: {
        leftArmFlexion: Number(cfg.leftArmFlexion) || 0,
        leftArmExtension: Number(cfg.leftArmExtension) || 0,
        leftArmAbduction: Number(cfg.leftArmAbduction) || 0,
        leftArmAdduction: Number(cfg.leftArmAdduction) || 0,
        rightArmFlexion: Number(cfg.rightArmFlexion) || 0,
        rightArmExtension: Number(cfg.rightArmExtension) || 0,
        rightArmAbduction: Number(cfg.rightArmAbduction) || 0,
        rightArmAdduction: Number(cfg.rightArmAdduction) || 0,
        leftElbowFlexion: Number(cfg.leftElbowFlexion) || 0,
        leftElbowExtension: Number(cfg.leftElbowExtension) || 0,
        leftElbowPronation: Number(cfg.leftElbowPronation) || 0,
        leftElbowSupination: Number(cfg.leftElbowSupination) || 0,
        rightElbowFlexion: Number(cfg.rightElbowFlexion) || 0,
        rightElbowExtension: Number(cfg.rightElbowExtension) || 0,
        rightElbowPronation: Number(cfg.rightElbowPronation) || 0,
        rightElbowSupination: Number(cfg.rightElbowSupination) || 0,
        leftArmAngle: Number(cfg.leftArmAngle) || 0,
        rightArmAngle: Number(cfg.rightArmAngle) || 0
      }
    });

    const { headPath, farEarsSvg, nearEarsSvg, headSurfaceSvg, rearHeadSvg } = (() => {
      const s = headS;
      const c = headC;
      const absS = headAbsS;
      const absC = headAbsC;
      const dir = headDir;
      const rad = headRad;
      const signedRad = headSignedRad;

      // Profile facial silhouette activates only in true/near profile (75°, 90°, 270°, 285°)
      // In 3/4 views (45°, 60°, 300°, 315°), the outer silhouette remains the smooth zygomatic cheek/jaw curve
      // while the 3D nose is rendered cleanly on the facial plane inside the silhouette (eliminating double noses).
      const isProfileSilhouette = absS >= 0.90 && c >= -0.15;

    let headPath = '';
    if (isProfileSilhouette && s > 0) {
      // Facing Screen Right in Profile (75°, 90°): Right edge (+X) forms the facial profile silhouette
      const rX = craniumSlice.rxEdge;
      const noseTipX = rX + 4.8 * headWidScale;
      headPath = `M${ craniumSlice.midX } ${ headTopY }
        C${ rX * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ rX } ${ fY(-7) }, ${ rX } ${ fY(-4) }
        L${ rX - 1.5 } ${ fY(-1.0) }
        L${ noseTipX } ${ fY(8.5) }
        L${ rX - 1.2 } ${ fY(12.5) }
        L${ rX + 1.2 } ${ fY(15.2) }
        L${ rX - 1.2 } ${ fY(17.2) }
        L${ rX + 0.8 } ${ fY(18.8) }
        L${ rX - 2.0 } ${ fY(21.2) }
        L${ rX + 0.3 } ${ fY(23.8) }
        L${ headChinX } ${ chinY }
        C${ jawSlice.lx } ${ chinY - 2 * headLenScale }, ${ craniumSlice.lx } ${ fY(16) }, ${ craniumSlice.lx } ${ fY(5) }
        C${ craniumSlice.lx } ${ fY(-6) }, ${ craniumSlice.lx * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.midX } ${ headTopY } Z`;
    } else if (isProfileSilhouette && s < 0) {
      // Facing Screen Left in Profile (270°, 285°): Left edge (-X) forms the facial profile silhouette
      const lX = craniumSlice.lx;
      const noseTipX = lX - 4.8 * headWidScale;
      headPath = `M${ craniumSlice.midX } ${ headTopY }
        C${ craniumSlice.rxEdge * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.rxEdge } ${ fY(-6) }, ${ craniumSlice.rxEdge } ${ fY(5) }
        C${ craniumSlice.rxEdge } ${ fY(16) }, ${ jawSlice.rxEdge } ${ chinY - 2 * headLenScale }, ${ headChinX } ${ chinY }
        L${ lX - 0.3 } ${ fY(23.8) }
        L${ lX + 2.0 } ${ fY(21.2) }
        L${ lX - 0.8 } ${ fY(18.8) }
        L${ lX + 1.2 } ${ fY(17.2) }
        L${ lX - 1.2 } ${ fY(15.2) }
        L${ lX + 1.2 } ${ fY(12.5) }
        L${ noseTipX } ${ fY(8.5) }
        L${ lX + 1.5 } ${ fY(-1.0) }
        L${ lX } ${ fY(-4) }
        C${ lX } ${ fY(-7) }, ${ lX * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.midX } ${ headTopY } Z`;
    } else if (c < -0.15) {
      // Rear View (105°–255°): Smooth Occipital Dome tapering into the cervical nape
      const napeWidth = halfNeck * 0.94;
      const napeLX = cx - napeWidth + s * 1.5;
      const napeRX = cx + napeWidth + s * 1.5;
      const occiputY = fY(12);
      headPath = `M${ craniumSlice.midX } ${ headTopY }
        C${ craniumSlice.rxEdge * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.rxEdge } ${ fY(-6) }, ${ craniumSlice.rxEdge } ${ fY(4) }
        C${ craniumSlice.rxEdge } ${ occiputY }, ${ napeRX + 2 } ${ neckTopY }, ${ napeRX } ${ neckTopY + 3 }
        L${ napeLX } ${ neckTopY + 3 }
        C${ napeLX - 2 } ${ neckTopY }, ${ craniumSlice.lx } ${ occiputY }, ${ craniumSlice.lx } ${ fY(4) }
        C${ craniumSlice.lx } ${ fY(-6) }, ${ craniumSlice.lx * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.midX } ${ headTopY } Z`;
    } else {
      // Smooth Frontal / 3/4 Cranial Curve (0°–60° and 300°–345°)
      headPath = `M${ craniumSlice.midX } ${ headTopY }
        C${ craniumSlice.rxEdge * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.rxEdge } ${ fY(-6) }, ${ craniumSlice.rxEdge } ${ fY(5) }
        C${ craniumSlice.rxEdge } ${ fY(16) }, ${ jawSlice.rxEdge } ${ chinY - 2 * headLenScale }, ${ headChinX } ${ chinY }
        C${ jawSlice.lx } ${ chinY - 2 * headLenScale }, ${ craniumSlice.lx } ${ fY(16) }, ${ craniumSlice.lx } ${ fY(5) }
        C${ craniumSlice.lx } ${ fY(-6) }, ${ craniumSlice.lx * 0.96 + craniumSlice.midX * 0.04 } ${ headTopY }, ${ craniumSlice.midX } ${ headTopY } Z`;
    }

    // Smooth 360° Ear Renderer
    // sideSign: -1 for Character's Right Ear, +1 for Character's Left Ear
    const buildEarSvg = (sideSign, isViewedFromBehind = false) => {
      const earCenterX = cx + sideSign * headRX * 0.92 * c - headRX * 0.14 * s;
      const earZ = -sideSign * headRX * 0.92 * s - headRX * 0.14 * c;
      const earFacingCam = Math.max(0.2, Math.abs(sideSign * s));
      const earRx = earOutW * (0.42 * absC + 0.85 * earFacingCam);
      const earFill = earZ < -headRX * 0.15 ? skin.shadow : skin.base;

      if (isViewedFromBehind) {
        return `
          <g>
            <ellipse cx="${ earCenterX }" cy="${ earCY }" rx="${ Math.max(1.8, earRx) }" ry="${ earHalfH }"
                     fill="${ skin.shadow }" stroke="${ ink }" stroke-width="1.6"/>
            <path d="M${ earCenterX - sideSign * earRx * 0.2 } ${ earCY - earHalfH * 0.5 }
                     Q${ earCenterX - sideSign * earRx * 0.5 } ${ earCY } ${ earCenterX - sideSign * earRx * 0.2 } ${ earCY + earHalfH * 0.5 }"
                  fill="none" stroke="${ skin.deepShadow }" stroke-width="1.0"/>
          </g>
        `;
      }

      const innerCurlDir = sideSign * c >= 0 ? 1 : -1;
      return `
        <g>
          <ellipse cx="${ earCenterX }" cy="${ earCY }" rx="${ Math.max(1.8, earRx) }" ry="${ earHalfH }"
                   fill="${ earFill }" stroke="${ ink }" stroke-width="1.7"/>
          <!-- Helix & Antihelix inner cartilage fold -->
          <path d="M${ earCenterX - innerCurlDir * earRx * 0.3 } ${ earCY - earHalfH * 0.55 }
                   C${ earCenterX + innerCurlDir * earRx * 0.4 } ${ earCY - earHalfH * 0.3 },
                    ${ earCenterX + innerCurlDir * earRx * 0.45 } ${ earCY + earHalfH * 0.2 },
                    ${ earCenterX - innerCurlDir * earRx * 0.2 } ${ earCY + earHalfH * 0.48 }"
                fill="none" stroke="${ ink }" stroke-width="1.0"/>
          <!-- Concha hollow -->
          <path d="M${ earCenterX - innerCurlDir * earRx * 0.05 } ${ earCY - earHalfH * 0.15 }
                   Q${ earCenterX + innerCurlDir * earRx * 0.2 } ${ earCY + earHalfH * 0.05 }
                    ${ earCenterX - innerCurlDir * earRx * 0.1 } ${ earCY + earHalfH * 0.22 }"
                fill="none" stroke="${ skin.deepShadow }" stroke-width="0.9"/>
        </g>
      `;
    };

    let farEarsSvg = '';
    let nearEarsSvg = '';

    if (c >= -0.15) {
      // Front, 3/4 front, and profile angles (0°–90° and 270°–360°)
      if (absS <= 0.32) {
        // Front and near-frontal views (0°, 15°, 345°):
        // Both ears are at outer lateral horizons, rendered behind the cranium
        farEarsSvg = `${ buildEarSvg(-1) }${ buildEarSvg(1) }`;
        nearEarsSvg = '';
      } else if (s > 0.32) {
        // Facing screen right (30°, 45°, 60°, 75°, 90°):
        // Near ear is Character's Right Ear (sideSign = -1, earZ > 0)
        // Character's Left Ear (sideSign = +1) is occluded behind the cranium
        nearEarsSvg = buildEarSvg(-1);
        farEarsSvg = '';
      } else {
        // Facing screen left (270°, 285°, 300°, 315°, 330°):
        // Near ear is Character's Left Ear (sideSign = +1, earZ > 0)
        // Character's Right Ear (sideSign = -1) is occluded behind the cranium
        nearEarsSvg = buildEarSvg(1);
        farEarsSvg = '';
      }
    } else {
      // Rear and 3/4 rear views (105°–255°)
      // Ears are seen from behind and rendered behind the cranium in farEarsSvg
      if (absS <= 0.32) {
        // Back view (165°, 180°, 195°): both ears visible from behind
        farEarsSvg = `${ buildEarSvg(-1, true) }${ buildEarSvg(1, true) }`;
        nearEarsSvg = '';
      } else if (s > 0.32) {
        // Rear facing screen right (105°, 120°, 135°, 150°):
        // Right ear is on the horizon, seen from behind
        farEarsSvg = buildEarSvg(-1, true);
        nearEarsSvg = '';
      } else {
        // Rear facing screen left (210°, 225°, 240°, 255°):
        // Left ear is on the horizon, seen from behind
        farEarsSvg = buildEarSvg(1, true);
        nearEarsSvg = '';
      }
    }

    // Continuous 3D Spherical/Cylindrical Facial Feature Projection
    let headSurfaceSvg = '';
    if (c >= -0.15) {
      // 100% opaque for all front, 3/4, and profile angles (c >= 0); fades smoothly past 95° into rear view
      const faceOpacity = c >= 0 ? 1.0 : Math.max(0, Math.min(1, (c + 0.15) / 0.15));

      const eyeHScale = Math.max(0.4, Math.min(2.0, (Number(cfg.eyeHeight) || 100) / 100)) * (activeExpr.eyeOpenScale || 1);
      const eyeWScale = Math.max(0.4, Math.min(2.0, (Number(cfg.eyeWidth) || 100) / 100));
      const eyeShape = cfg.eyeShape || 'almond';
      const eyeAngleDeg = Number(cfg.eyeAngle) || 0;

      const browHScale = Math.max(0.4, Math.min(2.0, (Number(cfg.browHeight) || 100) / 100));
      const browWScale = Math.max(0.4, Math.min(2.0, (Number(cfg.browWidth) || 100) / 100));
      const browShape = cfg.browShape || 'arched';
      const browAngleDeg = Number(cfg.browAngle) || 0;
      const exprPupilScale = activeExpr.pupilScale || 1;

      const renderEye3D = (phiLon) => {
        // phiLon: -0.42 for Character's Right Eye (screen left at 0°), +0.42 for Character's Left Eye (screen right at 0°)
        const alpha = phiLon + rad;
        const vis = Math.cos(alpha);
        if (vis <= 0.05) return ''; // Occluded behind facial profile horizon

        const ex = cx + craniumSlice.rx * 0.86 * Math.sin(alpha);
        const dir = s >= 0 ? 1 : -1;
        const isProfileEye = vis <= 0.22 || absS >= 0.88;
        const symSign = phiLon >= 0 ? -1 : 1; // symmetric outer-corner tilt
        const isWinkingThisEye = activeExpr.winkSide && ((activeExpr.winkSide > 0 && phiLon > 0) || (activeExpr.winkSide < 0 && phiLon < 0));
        const exprBrowAngle = activeExpr.browAsym ? (phiLon > 0 ? 12 : -10) : (activeExpr.browAngleOffset || 0);
        const eyeRot = symSign * eyeAngleDeg;
        const browRot = symSign * (browAngleDeg + exprBrowAngle);

        // Brow style modifiers
        const browThickness = (isFemale ? 1.5 : 2.0) * (browShape === 'thick' ? 1.45 : browShape === 'bushy' ? 1.85 : 1.0) * (0.7 + 0.3 * browHScale);
        const browArchOffset = (browShape === 'straight' ? 0.3 : browShape === 'arched' ? -1.8 : browShape === 'angled' ? -2.1 : browShape === 'curved' ? -1.3 : -0.9) * browHScale;
        const browYBase = fY(-5.4 + (activeExpr.browYOffset || 0)) - (browHScale - 1) * 2.2 * headLenScale;

        // Eye shape modifiers
        const shapeHMult = eyeShape === 'round' ? 1.32 : eyeShape === 'narrow' ? 0.68 : eyeShape === 'hooded' ? 0.85 : 1.0;
        const shapeTiltOffset = eyeShape === 'upturned' ? -0.9 : eyeShape === 'downturned' ? 0.9 : 0;

        if (isProfileEye) {
          const pw = 3.6 * eyeScale * eyeWScale;
          const ph = 2.4 * eyeScale * eyeHScale * shapeHMult;
          const browPW = 4.2 * headWidScale * browWScale;
          return `
            <!-- Profile Eyebrow -->
            <g transform="rotate(${ dir * (browAngleDeg + exprBrowAngle) }, ${ ex }, ${ browYBase })">
              <path d="M${ ex - dir * browPW * 0.35 } ${ browYBase + 0.4 }
                       Q${ ex + dir * browPW * 0.15 } ${ browYBase + browArchOffset } ${ ex + dir * browPW * 0.70 } ${ browYBase - 0.6 }"
                    fill="none" stroke="${ ink }" stroke-width="${ browThickness.toFixed(2) }"/>
            </g>
            <!-- Profile Eye -->
            <g transform="rotate(${ dir * eyeAngleDeg }, ${ ex }, ${ headCY })">
              ${ (isWinkingThisEye || activeExpr.eyeSquint) ? `
                <path d="M${ ex - dir * pw * 0.7 } ${ headCY } Q${ ex } ${ headCY - 2.0 } ${ ex + dir * pw * 0.6 } ${ headCY }"
                      fill="none" stroke="${ ink }" stroke-width="1.8" stroke-linecap="round"/>
              ` : `
                <path d="M${ ex - dir * pw * 0.8 } ${ headCY }
                         L${ ex + dir * pw * 0.6 } ${ headCY - ph * 0.85 + shapeTiltOffset }
                         L${ ex + dir * pw * 0.6 } ${ headCY + ph * 0.7 + shapeTiltOffset }
                         Z"
                      fill="#ffffff" stroke="${ ink }" stroke-width="1.2"/>
                <path d="M${ ex - dir * pw * 0.85 } ${ headCY - 0.2 }
                         L${ ex + dir * pw * 0.7 } ${ headCY - ph * 0.92 + shapeTiltOffset }"
                      fill="none" stroke="${ ink }" stroke-width="${ isFemale ? '1.9' : '1.4' }"/>
                <path d="M${ ex + dir * pw * 0.15 } ${ headCY - ph * 0.75 }
                         Q${ ex + dir * pw * 0.52 } ${ headCY }
                          ${ ex + dir * pw * 0.15 } ${ headCY + ph * 0.62 }
                         Z"
                      fill="${ eyeColor }" stroke="${ ink }" stroke-width="0.5"/>
                <ellipse cx="${ ex + dir * pw * 0.32 }" cy="${ headCY }" rx="${ 0.85 * eyeScale * exprPupilScale }" ry="${ 1.25 * eyeScale * Math.min(1.3, eyeHScale) * exprPupilScale }" fill="#0f0e0e"/>
                ${ activeExpr.starEyes ? `
                  <path d="M${ ex + dir * pw * 0.28 } ${ headCY - 1.2 * eyeScale } L${ ex + dir * pw * 0.28 + 0.32 * eyeScale } ${ headCY - 0.32 * eyeScale } L${ ex + dir * pw * 0.28 + 1.2 * eyeScale } ${ headCY } L${ ex + dir * pw * 0.28 + 0.32 * eyeScale } ${ headCY + 0.32 * eyeScale } L${ ex + dir * pw * 0.28 } ${ headCY + 1.2 * eyeScale } L${ ex + dir * pw * 0.28 - 0.32 * eyeScale } ${ headCY + 0.32 * eyeScale } L${ ex + dir * pw * 0.28 - 1.2 * eyeScale } ${ headCY } L${ ex + dir * pw * 0.28 - 0.32 * eyeScale } ${ headCY - 0.32 * eyeScale } Z" fill="#ffffff"/>
                ` : `
                  <circle cx="${ ex + dir * pw * 0.28 }" cy="${ headCY - 0.5 * eyeScale }" r="${ 0.45 * eyeScale }" fill="#ffffff"/>
                ` }
                ${ activeExpr.halfLid ? `
                  <path d="M${ ex - dir * pw * 0.8 } ${ headCY } L${ ex + dir * pw * 0.6 } ${ headCY - ph * 0.85 + shapeTiltOffset } L${ ex + dir * pw * 0.6 } ${ headCY - ph * 0.08 + shapeTiltOffset } L${ ex - dir * pw * 0.72 } ${ headCY - ph * 0.05 } Z" fill="${ skin.shadow }" opacity="0.88"/>
                  <path d="M${ ex - dir * pw * 0.75 } ${ headCY - ph * 0.05 } L${ ex + dir * pw * 0.62 } ${ headCY - ph * 0.08 + shapeTiltOffset }" fill="none" stroke="${ ink }" stroke-width="1.25"/>
                ` : '' }
              ` }
            </g>
          `;
        }

        // Frontal and 3/4 Eye
        const ew = 4.3 * headWidScale * eyeWScale * Math.pow(vis, 0.72);
        const browW = 4.8 * headWidScale * browWScale * Math.pow(vis, 0.72);
        const ehTop = 3.2 * headLenScale * eyeHScale * shapeHMult;
        const ehBot = 2.8 * headLenScale * eyeHScale * shapeHMult;
        const irisRX = 2.25 * eyeScale * Math.min(1.35, eyeWScale) * Math.pow(vis, 0.65);
        const irisRY = 2.25 * eyeScale * Math.min(1.35, eyeHScale);
        const gazeShift = s * 0.40 * ew + (activeExpr.gazeOffset || 0) * ew * 0.35;
        const outerYShift = shapeTiltOffset * (-symSign);

        const browPathD = browShape === 'angled'
          ? `M${ ex - browW } ${ browYBase } L${ ex - symSign * browW * 0.25 } ${ browYBase + browArchOffset } L${ ex + browW } ${ browYBase + 0.4 }`
          : `M${ ex - browW } ${ browYBase } Q${ ex } ${ browYBase + browArchOffset } ${ ex + browW } ${ browYBase }`;

        const starR = 1.45 * eyeScale;
        const starX = ex + gazeShift;
        const starY = headCY - 0.15 * eyeScale;
        const eyeContentSvg = (isWinkingThisEye || activeExpr.eyeSquint) ? `
          <path d="M${ ex - ew * 0.9 } ${ headCY + 0.5 } Q${ ex } ${ headCY - 2.6 * headLenScale } ${ ex + ew * 0.9 } ${ headCY + 0.5 }"
                fill="none" stroke="${ ink }" stroke-width="1.9" stroke-linecap="round"/>
        ` : `
          <path d="M${ ex - ew } ${ headCY - outerYShift } Q${ ex } ${ headCY - ehTop } ${ ex + ew } ${ headCY + outerYShift } Q${ ex } ${ headCY + ehBot } ${ ex - ew } ${ headCY - outerYShift } Z"
                fill="#ffffff" stroke="${ ink }" stroke-width="1.2"/>
          <ellipse cx="${ ex + gazeShift }" cy="${ headCY }" rx="${ irisRX }" ry="${ irisRY }" fill="${ eyeColor }" stroke="${ ink }" stroke-width="0.5"/>
          <ellipse cx="${ ex + gazeShift }" cy="${ headCY }" rx="${ irisRX * 0.46 * exprPupilScale }" ry="${ irisRY * 0.46 * exprPupilScale }" fill="#0f0e0e"/>
          ${ activeExpr.starEyes ? `
            <path d="M${ starX } ${ starY - starR } L${ starX + starR * 0.28 } ${ starY - starR * 0.28 } L${ starX + starR } ${ starY } L${ starX + starR * 0.28 } ${ starY + starR * 0.28 } L${ starX } ${ starY + starR } L${ starX - starR * 0.28 } ${ starY + starR * 0.28 } L${ starX - starR } ${ starY } L${ starX - starR * 0.28 } ${ starY - starR * 0.28 } Z" fill="#ffffff"/>
          ` : `
            <circle cx="${ ex + gazeShift - 0.5 * eyeScale }" cy="${ fY(-0.7) }" r="${ 0.6 * eyeScale }" fill="#ffffff"/>
          ` }
          ${ isWebcomic ? `<circle cx="${ ex + gazeShift + 0.65 * eyeScale }" cy="${ fY(0.75) }" r="${ 0.35 * eyeScale }" fill="#ffffff" opacity="0.9"/>` : '' }
          ${ activeExpr.halfLid ? `
            <path d="M${ ex - ew } ${ headCY - outerYShift } Q${ ex } ${ headCY - ehTop } ${ ex + ew } ${ headCY + outerYShift } L${ ex + ew * 0.96 } ${ headCY - ehTop * 0.12 + outerYShift * 0.5 } Q${ ex } ${ headCY - ehTop * 0.22 } ${ ex - ew * 0.96 } ${ headCY - ehTop * 0.12 - outerYShift * 0.5 } Z"
                  fill="${ skin.shadow }" opacity="0.88"/>
            <path d="M${ ex - ew * 0.98 } ${ headCY - ehTop * 0.12 - outerYShift * 0.5 } Q${ ex } ${ headCY - ehTop * 0.22 } ${ ex + ew * 0.98 } ${ headCY - ehTop * 0.12 + outerYShift * 0.5 }"
                  fill="none" stroke="${ ink }" stroke-width="1.35"/>
          ` : '' }
          <path d="M${ ex - ew * 1.05 } ${ headCY - 0.2 - outerYShift } Q${ ex } ${ headCY - ehTop * 1.12 } ${ ex + ew * 1.05 } ${ headCY - 0.2 + outerYShift }"
                fill="none" stroke="${ ink }" stroke-width="${ isWebcomic ? (isFemale ? '2.4' : '1.9') : (isFemale ? '1.7' : '1.3') }"/>
          ${ eyeShape === 'hooded' ? `<path d="M${ ex - ew * 0.9 } ${ headCY - ehTop * 0.72 } Q${ ex } ${ headCY - ehTop * 1.18 } ${ ex + ew * 0.9 } ${ headCY - ehTop * 0.72 }" fill="none" stroke="${ ink }" stroke-width="0.9" opacity="0.7"/>` : '' }
        `;

        const blushSvg = (isWebcomic || activeExpr.blush) ? `<ellipse cx="${ ex }" cy="${ fY(5.6) }" rx="${ ew * 0.78 }" ry="${ 1.8 * headLenScale }" fill="#f43f5e" opacity="${ activeExpr.blush ? '0.34' : '0.22' }"/>` : '';
        const tearsSvg = activeExpr.tears ? `<path d="M${ ex - ew * 0.3 } ${ headCY + 2.2 } Q${ ex - ew * 0.5 } ${ fY(6.5) } ${ ex - ew * 0.25 } ${ fY(10.5) }" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>` : '';

        return `
          <!-- Eyebrow -->
          <g transform="rotate(${ browRot }, ${ ex }, ${ browYBase })">
            <path d="${ browPathD }"
                  fill="none" stroke="${ ink }" stroke-width="${ browThickness.toFixed(2) }"/>
          </g>
          <!-- Eye Sclera, Iris & Lash -->
          <g transform="rotate(${ eyeRot }, ${ ex }, ${ headCY })">
            ${ eyeContentSvg }
            ${ blushSvg }
            ${ tearsSvg }
          </g>
        `;
      };

      const rightEye3DSvg = renderEye3D(-0.42); // Character's Right Eye
      const leftEye3DSvg = renderEye3D(0.42);   // Character's Left Eye
      const eyesOrderedSvg = s >= 0 ? `${ leftEye3DSvg }${ rightEye3DSvg }` : `${ rightEye3DSvg }${ leftEye3DSvg }`;

      // Continuous 3D Nose & Mouth Projection (flawless across all 24 turnaround angles)

      const faceDir = s >= 0 ? 1 : -1;
      const noseHScale = Math.max(0.4, Math.min(2.0, (Number(cfg.noseHeight) || 100) / 100));
      const noseWScale = Math.max(0.4, Math.min(2.0, (Number(cfg.noseWidth) || 100) / 100));
      const noseShape = cfg.noseShape || 'classic';
      const noseAngleDeg = Number(cfg.noseAngle) || 0;

      const mouthHScale = Math.max(0.4, Math.min(2.0, (Number(cfg.mouthHeight) || 100) / 100));
      const mouthWScale = Math.max(0.4, Math.min(2.0, (Number(cfg.mouthWidth) || 100) / 100)) * (activeExpr.mouthWidthScale || 1);
      const mouthShape = cfg.mouthShape || 'neutral';
      const mouthAngleDeg = Number(cfg.mouthAngle) || 0;

      const noseTopOffset = -0.5 - (noseHScale - 1) * 3.0;
      const noseTipOffset = 9.2 + (noseHScale - 1) * 3.0 + (noseShape === 'button' ? -1.4 : noseShape === 'upturned' ? -1.2 : noseShape === 'aquiline' ? 1.1 : 0);
      const noseShapeWMult = noseShape === 'broad' ? 1.45 : noseShape === 'button' ? 0.72 : noseShape === 'straight' ? 0.85 : 1.0;

      const lipThickness = (mouthShape === 'full' ? 1.55 : mouthShape === 'thin' ? 0.55 : 1.0) * mouthHScale;
      const baseMouthCurve = mouthShape === 'smile' ? 1.9 : mouthShape === 'frown' ? -1.8 : mouthShape === 'smirk' ? 1.1 : 0.1;
      const mouthCurveOffset = activeExpr.id !== 'neutral' ? (activeExpr.mouthCurve ?? baseMouthCurve) : baseMouthCurve;
      const exprMouthOpen = (activeExpr.mouthOpen || 0) * headLenScale;

      let noseSvg = '';
      let mouthSvg = '';

      if (absS >= 0.90) {
        // True Profile & Near-Profile (75°, 90°, 270°, 285°)
        const nostrilX = cx + craniumSlice.rx * 0.72 * s;
        const xCorner = cx + craniumSlice.rx * 0.48 * s;
        const xCleft = cx + (craniumSlice.rx - 1.2) * s;
        const xMid = (xCorner + xCleft) * 0.5;
        const nCenterY = fY((noseTopOffset + noseTipOffset) * 0.5);

        noseSvg = `
          <!-- Profile Nostril Wing -->
          <g transform="rotate(${ faceDir * noseAngleDeg }, ${ nostrilX }, ${ nCenterY })">
            <path d="M${ nostrilX - faceDir * 1.8 * noseWScale * noseShapeWMult } ${ fY(noseTipOffset - 1.0) } Q${ nostrilX } ${ fY(noseTipOffset + 0.6) } ${ nostrilX - faceDir * 2.4 * noseWScale * noseShapeWMult } ${ fY(noseTipOffset + 1.0) }"
                  fill="none" stroke="${ ink }" stroke-width="1.2"/>
          </g>
        `;

        const mPivotY = fY(17.2);
        mouthSvg = `
          <g transform="rotate(${ faceDir * mouthAngleDeg }, ${ xMid }, ${ mPivotY })">
            <!-- Profile Lip Tone Volume -->
            <path d="M${ xCorner } ${ mPivotY }
                     Q${ xMid } ${ fY(17.2 - 1.4 * lipThickness) } ${ xCleft } ${ fY(16.6) }
                     L${ xCleft } ${ fY(17.8 + exprMouthOpen) }
                     Q${ xMid } ${ fY(17.2 + 2.0 * lipThickness + exprMouthOpen) } ${ xCorner } ${ mPivotY }
                     Z"
                  fill="${ exprMouthOpen > 0.8 ? (activeExpr.grittedTeeth ? '#ffffff' : '#7f1d1d') : skin.lip }" stroke="${ exprMouthOpen > 0.8 ? ink : 'none' }" stroke-width="${ exprMouthOpen > 0.8 ? '1.1' : '0' }"/>
            ${ exprMouthOpen > 0.8 && activeExpr.grittedTeeth ? `
              <line x1="${ xCorner + faceDir * 0.8 }" y1="${ fY(17.2 + exprMouthOpen * 0.45) }" x2="${ xCleft }" y2="${ fY(17.2 + exprMouthOpen * 0.45) }" stroke="${ ink }" stroke-width="0.9"/>
            ` : '' }
            <!-- Profile Mouth Cleft Line -->
            ${ exprMouthOpen <= 0.8 ? (activeExpr.mouthWavy ? `
              <path d="M${ xCorner } ${ mPivotY }
                       Q${ (xCorner + xMid) * 0.5 } ${ mPivotY - 1.1 } ${ xMid } ${ mPivotY }
                       Q${ (xMid + xCleft) * 0.5 } ${ mPivotY + 1.1 } ${ xCleft } ${ mPivotY }"
                    fill="none" stroke="${ ink }" stroke-width="1.35"/>
            ` : `
              <path d="M${ xCorner } ${ mPivotY - mouthCurveOffset * 0.6 }
                       Q${ xMid } ${ mPivotY + mouthCurveOffset * 0.3 } ${ xCleft } ${ mPivotY }"
                    fill="none" stroke="${ ink }" stroke-width="1.35"/>
            `) : '' }
            <circle cx="${ xCorner }" cy="${ mPivotY - mouthCurveOffset * 0.6 }" r="${ Math.max(0.65, 0.9 * headWidScale) }" fill="${ ink }"/>
            <path d="M${ xCorner + faceDir * 1.5 } ${ fY(17.2 + 3.0 * lipThickness + exprMouthOpen * 0.6) }
                     Q${ xMid } ${ fY(17.2 + 3.8 * lipThickness + exprMouthOpen * 0.6) } ${ xCleft - faceDir * 2.5 } ${ fY(17.2 + 3.2 * lipThickness + exprMouthOpen * 0.6) }"
                  fill="none" stroke="${ ink }" stroke-width="0.95" opacity="0.8"/>
          </g>
        `;
      } else {
        // Frontal & 3/4 Angles (0°, 15°, 30°, 45°, 60°, 300°, 315°, 330°, 345°)
        const noseBaseX = cx + craniumSlice.rx * 0.84 * s;
        const noseTipX = cx + (craniumSlice.rx * 0.86 + 3.8 * headWidScale * noseWScale * absS) * s;
        const noseSideSpan = 2.6 * headWidScale * noseWScale * noseShapeWMult * Math.max(0.3, absC);
        const nosePivotY = fY((noseTopOffset + noseTipOffset) * 0.5);
        const noseBridgeMidY = noseShape === 'aquiline' ? fY(4.2) : noseShape === 'upturned' ? fY(6.2) : nosePivotY;
        const noseBridgeCurveX = noseShape === 'aquiline' ? noseTipX + faceDir * 1.2 * absS : noseShape === 'upturned' ? noseBaseX - faceDir * 0.6 : (noseBaseX + noseTipX) * 0.5;

        noseSvg = `
          <!-- Nose (Smooth Frontal -> 3/4 Contour) -->
          <g transform="rotate(${ noseAngleDeg }, ${ noseBaseX }, ${ nosePivotY })">
            <path d="M${ noseBaseX - (s >= 0 ? 1.0 : -1.0) * absC } ${ fY(noseTopOffset) }
                     Q${ noseBridgeCurveX } ${ noseBridgeMidY } ${ noseTipX } ${ fY(noseTipOffset) }
                     Q${ noseBaseX + s * 1.5 * noseWScale } ${ fY(noseTipOffset + 1.9) } ${ noseBaseX - (s >= 0 ? noseSideSpan : -noseSideSpan) } ${ fY(noseTipOffset + 0.6) }"
                  fill="${ absS > 0.65 ? skin.base : 'none' }" stroke="${ ink }" stroke-width="1.25"/>
          </g>
        `;

        // Cylindrical jaw/dental-arch projection
        const mouthRadius = craniumSlice.rx * 0.82;
        const halfSpan = 0.28 * mouthWScale;
        const alphaL = -halfSpan + signedRad;
        const alphaR = halfSpan + signedRad;
        const mouthLX = cx + mouthRadius * Math.sin(alphaL);
        const mouthRX = cx + mouthRadius * Math.sin(alphaR);
        const mouthMidX = cx + mouthRadius * 0.92 * Math.sin(signedRad);
        const underLipW = 2.4 * headWidScale * mouthWScale * Math.max(0.35, absC);
        const mY = fY(17.3);
        const smirkLift = (mouthShape === 'smirk' || activeExpr.mouthSmirk) ? -1.8 : 0;

        mouthSvg = `
          <g transform="rotate(${ mouthAngleDeg }, ${ mouthMidX }, ${ mY })">
            ${ exprMouthOpen > 0.8 ? (activeExpr.grittedTeeth ? `
              <!-- Gritted / Clenched Teeth -->
              <path d="M${ mouthLX } ${ mY - mouthCurveOffset * 0.25 }
                       Q${ mouthMidX } ${ mY - exprMouthOpen * 0.4 } ${ mouthRX } ${ mY - mouthCurveOffset * 0.25 + smirkLift }
                       Q${ mouthMidX } ${ mY + exprMouthOpen * 1.45 } ${ mouthLX } ${ mY - mouthCurveOffset * 0.25 }
                       Z"
                    fill="#ffffff" stroke="${ ink }" stroke-width="1.25"/>
              <path d="M${ mouthLX + 0.8 } ${ mY + exprMouthOpen * 0.45 } Q${ mouthMidX } ${ mY + exprMouthOpen * 0.55 } ${ mouthRX - 0.8 } ${ mY + exprMouthOpen * 0.45 + smirkLift * 0.5 }"
                    fill="none" stroke="${ ink }" stroke-width="0.9"/>
              <line x1="${ (mouthLX + mouthMidX) * 0.5 }" y1="${ mY - exprMouthOpen * 0.15 }" x2="${ (mouthLX + mouthMidX) * 0.5 }" y2="${ mY + exprMouthOpen * 1.05 }" stroke="${ ink }" stroke-width="0.7" opacity="0.75"/>
              <line x1="${ mouthMidX }" y1="${ mY - exprMouthOpen * 0.2 }" x2="${ mouthMidX }" y2="${ mY + exprMouthOpen * 1.15 }" stroke="${ ink }" stroke-width="0.7" opacity="0.75"/>
              <line x1="${ (mouthMidX + mouthRX) * 0.5 }" y1="${ mY - exprMouthOpen * 0.15 }" x2="${ (mouthMidX + mouthRX) * 0.5 }" y2="${ mY + exprMouthOpen * 1.05 }" stroke="${ ink }" stroke-width="0.7" opacity="0.75"/>
            ` : `
              <!-- Open Mouth Interior & Teeth -->
              <path d="M${ mouthLX } ${ mY - mouthCurveOffset * 0.35 }
                       Q${ mouthMidX } ${ mY + mouthCurveOffset * 0.45 - exprMouthOpen * 0.6 } ${ mouthRX } ${ mY - mouthCurveOffset * 0.35 + smirkLift }
                       Q${ mouthMidX } ${ mY + exprMouthOpen * 2.1 + mouthCurveOffset * 0.6 } ${ mouthLX } ${ mY - mouthCurveOffset * 0.35 }
                       Z"
                    fill="#6b1d26" stroke="${ ink }" stroke-width="1.25"/>
              ${ mouthCurveOffset >= 0.8 ? `
                <path d="M${ mouthLX + 1.4 } ${ mY } Q${ mouthMidX } ${ mY + 0.9 } ${ mouthRX - 1.4 } ${ mY + smirkLift * 0.5 }"
                      fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
              ` : '' }
            `) : `
              <!-- Upper & Lower Lip Volume Fill -->
              <path d="M${ mouthLX } ${ mY }
                       Q${ mouthMidX } ${ fY(17.3 - 1.5 * lipThickness) } ${ mouthRX } ${ mY + smirkLift }
                       Q${ mouthMidX } ${ fY(17.3 + 2.5 * lipThickness) } ${ mouthLX } ${ mY }
                       Z"
                    fill="${ skin.lip }" stroke="none"/>
              <!-- Mouth Cleft Line -->
              ${ activeExpr.mouthWavy ? `
                <path d="M${ mouthLX } ${ mY + 0.2 }
                         Q${ (mouthLX + mouthMidX) * 0.5 } ${ mY - 1.25 } ${ mouthMidX } ${ mY }
                         Q${ (mouthMidX + mouthRX) * 0.5 } ${ mY + 1.25 } ${ mouthRX } ${ mY - 0.2 + smirkLift }"
                      fill="none" stroke="${ ink }" stroke-width="1.35" stroke-linecap="round"/>
              ` : `
                <path d="M${ mouthLX } ${ mY - mouthCurveOffset * 0.45 }
                         Q${ mouthMidX } ${ mY + mouthCurveOffset } ${ mouthRX } ${ mY - mouthCurveOffset * 0.45 + smirkLift }"
                      fill="none" stroke="${ ink }" stroke-width="1.35"/>
              ` }
            ` }
            <!-- Lower Lip Shadow Groove -->
            <path d="M${ mouthMidX - underLipW } ${ fY(17.3 + 3.1 * lipThickness + exprMouthOpen * 0.8) }
                     Q${ mouthMidX } ${ fY(17.3 + 3.9 * lipThickness + exprMouthOpen * 0.8) } ${ mouthMidX + underLipW } ${ fY(17.3 + 3.1 * lipThickness + exprMouthOpen * 0.8) }"
                  fill="none" stroke="${ ink }" stroke-width="0.95" opacity="0.75"/>
          </g>
        `;
      }

      const exprAccentsSvg = `
        ${ activeExpr.sweatDrop && absC > 0.2 ? `
          <path d="M${ craniumSlice.rxEdge - 3 } ${ fY(-6) } Q${ craniumSlice.rxEdge + 1.5 } ${ fY(-1.5) } ${ craniumSlice.rxEdge - 3 } ${ fY(0.5) } Q${ craniumSlice.rxEdge - 5.5 } ${ fY(-1.5) } ${ craniumSlice.rxEdge - 3 } ${ fY(-6) } Z"
                fill="#38bdf8" stroke="${ ink }" stroke-width="0.8" opacity="0.9"/>
        ` : '' }
        ${ activeExpr.angerVein && absC > 0.2 ? `
          <g stroke="#ef4444" stroke-width="1.3" fill="none" stroke-linecap="round">
            <path d="M${ craniumSlice.rxEdge - 7 } ${ fY(-11) } Q${ craniumSlice.rxEdge - 5.5 } ${ fY(-9.5) } ${ craniumSlice.rxEdge - 4 } ${ fY(-11) }"/>
            <path d="M${ craniumSlice.rxEdge - 7 } ${ fY(-7.5) } Q${ craniumSlice.rxEdge - 5.5 } ${ fY(-9) } ${ craniumSlice.rxEdge - 4 } ${ fY(-7.5) }"/>
          </g>
        ` : '' }
      `;

      const noseMouthSvg = `${ noseSvg }${ mouthSvg }${ exprAccentsSvg }`;

      const pitchFaceShiftY = neckPitchDeg * 0.13 * Math.max(0, c);
      headSurfaceSvg = `
        <g opacity="${ faceOpacity.toFixed(2) }"${ Math.abs(pitchFaceShiftY) > 0.05 ? ` transform="translate(0, ${ pitchFaceShiftY.toFixed(2) })"` : '' }>
          <!-- Subtle Blank-Slate Hairline / Temple Contour -->
          <path d="M${ craniumSlice.lx + 3 } ${ fY(-6) }
                   C${ craniumSlice.lx + craniumSlice.rx * 0.3 } ${ headTopY + 8 * headLenScale }, ${ craniumSlice.rxEdge - craniumSlice.rx * 0.3 } ${ headTopY + 8 * headLenScale }, ${ craniumSlice.rxEdge - 3 } ${ fY(-6) }"
                fill="none" stroke="${ skin.deepShadow }" stroke-width="1.0" stroke-dasharray="2,2"/>
          ${ eyesOrderedSvg }
          ${ noseMouthSvg }
        </g>
      `;
    }

    // Back of Head / Occipital & Nape Hairline (visible in Rear & 3/4 Rear views)
    const rearHeadOpacity = Math.max(0, Math.min(1, (-c + 0.05) * 3.5));
    const rearHeadSvg = rearHeadOpacity > 0.04 ? `
      <g opacity="${ rearHeadOpacity.toFixed(2) }">
        <path d="M${ craniumSlice.lx + 3.5 } ${ fY(10) }
                 Q${ cx - s * headRX * 0.35 } ${ fY(16) } ${ craniumSlice.rxEdge - 3.5 } ${ fY(10) }"
              fill="none" stroke="${ skin.deepShadow }" stroke-width="1.15" stroke-dasharray="2,2"/>
        <path d="M${ cx - s * headRX * 0.35 - 5 * headWidScale } ${ fY(4) } Q${ cx - s * headRX * 0.35 } ${ fY(7) } ${ cx - s * headRX * 0.35 + 5 * headWidScale } ${ fY(4) }"
              fill="none" stroke="${ skin.shadow }" stroke-width="1.3"/>
      </g>
    ` : '';

    return { headPath, farEarsSvg, nearEarsSvg, headSurfaceSvg, rearHeadSvg };
    })();

    const featuresList = Array.isArray(cfg.distinctiveFeatures) ? cfg.distinctiveFeatures : [];
    const renderFeaturesForParts = (allowedParts) => {
      if (!featuresList.length) return '';
      const lerpVal = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
      const lerpSlice = (s1, y1, s2, y2, y) => {
        const t = (y - y1) / Math.max(1, y2 - y1);
        return { midX: lerpVal(s1.midX, s2.midX, t), rx: lerpVal(s1.rx, s2.rx, t) };
      };
      return featuresList.map((feat) => {
        if (!feat || !allowedParts.includes(feat.bodyPart)) return '';
        const phi = ((Number(feat.phi) || 0) * Math.PI) / 180;
        const v = Math.max(0, Math.min(1, feat.v ?? 0.5));
        const activeRad = feat.bodyPart === 'head' ? headRad : rad;
        const vis = Math.cos(phi + activeRad);
        if (vis <= 0.05) return '';
        let centerX = cx;
        let fy = headTopY;
        let rx = 10;
        if (feat.bodyPart === 'head') {
          fy = lerpVal(headTopY, chinY, v);
          rx = craniumSlice.rx * (v < 0.65 ? 0.92 : 0.76);
          centerX = craniumSlice.midX;
        } else if (feat.bodyPart === 'neck') {
          fy = lerpVal(neckTopY, neckBaseY, v);
          rx = neckSlice.rx * 0.9;
          centerX = neckSlice.midX;
        } else if (feat.bodyPart === 'torso') {
          fy = lerpVal(shoulderY, hipY, v);
          let sl;
          if (fy <= chestY) sl = lerpSlice(shoulderSlice, shoulderY, chestSlice, chestY, fy);
          else if (fy <= waistY) sl = lerpSlice(chestSlice, chestY, waistSlice, waistY, fy);
          else if (fy <= abdomenY) sl = lerpSlice(waistSlice, waistY, abdomenSlice, abdomenY, fy);
          else sl = lerpSlice(abdomenSlice, abdomenY, hipSlice, hipY, fy);
          centerX = sl.midX;
          rx = sl.rx * 0.92;
        } else if (feat.bodyPart === 'left_arm' || feat.bodyPart === 'right_arm') {
          const sideSign = feat.bodyPart === 'left_arm' ? 1 : -1;
          const shX = cx + sideSign * halfShoulder * c;
          const elX = cx + sideSign * armCenterDist * c - (typeof dBackChest !== 'undefined' ? dBackChest : 15) * 0.12 * s;
          const wrX = cx + sideSign * (armCenterDist + 1.2) * c + (typeof dFrontHip !== 'undefined' ? dFrontHip : 16) * 0.02 * s;
          fy = lerpVal(shoulderY, wristY, v);
          if (fy <= elbowY) {
            centerX = lerpVal(shX, elX, (fy - shoulderY) / Math.max(1, elbowY - shoulderY));
            rx = upperArmW * 0.55;
          } else {
            centerX = lerpVal(elX, wrX, (fy - elbowY) / Math.max(1, wristY - elbowY));
            rx = forearmW * 0.55;
          }
        } else if (feat.bodyPart === 'left_leg' || feat.bodyPart === 'right_leg') {
          const sideSign = feat.bodyPart === 'left_leg' ? 1 : -1;
          const hipLegX = cx + sideSign * stanceHipRef * c;
          const kneeLegX = cx + sideSign * kneeCenterOffset * c;
          const ankleLegX = cx + sideSign * ankleCenterOffset * c;
          fy = lerpVal(hipY, ankleY, v);
          if (fy <= kneeY) {
            centerX = lerpVal(hipLegX, kneeLegX, (fy - hipY) / Math.max(1, kneeY - hipY));
            rx = thighW * 0.55;
          } else {
            centerX = lerpVal(kneeLegX, ankleLegX, (fy - kneeY) / Math.max(1, ankleY - kneeY));
            rx = calfW * 0.55;
          }
        }
        const fx = centerX + rx * Math.sin(phi + activeRad);
        const foreshortenX = Math.max(0.28, vis);
        const rot = Number(feat.rotation) || 0;
        const shapeSvg = buildDistinctiveFeatureShapeSvg(
          feat.shape || 'slash',
          Number(feat.size) || 10,
          feat.color || '#a83244',
          ink
        );
        return `<g class="char-distinctive-feature" data-feature-id="${ feat.id || '' }" transform="translate(${ fx.toFixed(2) }, ${ fy.toFixed(2) }) scale(${ foreshortenX.toFixed(3) }, 1) rotate(${ rot })" opacity="${ Math.min(1, vis * 1.45).toFixed(2) }">${ shapeSvg }</g>`;
      }).join('');
    };

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="${ vbMinX } ${ vbMinY } ${ vbWidth } ${ vbHeight }" width="100%" height="100%">
        ${ guidesSvg }

        <!-- Ground Contact Shadow -->
        ${ Math.abs(bodyRollDeg) > 30 ? '' : `<ellipse cx="${ cx }" cy="${ groundY + 2 }" rx="${ Math.max(hipSlice.rx + 14, ankleCenterOffset + ankleHalfW + footOuterSpread + 6) }" ry="5.5" fill="rgba(0, 0, 0, 0.35)" />` }

        <g stroke-linecap="round" stroke-linejoin="round" data-art-style="${ artStyle }"${ isNoir ? ' style="filter: grayscale(100%) contrast(1.32);"' : '' }>
        <g${ bodyRollTfAttr }>

          <g${ upperLeanTfAttr }>
            <!-- ==================== 1. FAR ARM(S) ==================== -->
            ${ farArmsSvg }
            ${ clothingSvgBundle.sleevesFar }
            ${ renderFeaturesForParts([s >= 0 ? 'right_arm' : 'left_arm']) }

            <!-- ==================== 1.2. CLOTHING (CLOAK / MANTLE BEHIND LEGS) ==================== -->
            ${ clothingSvgBundle.behindBody }

            <!-- ==================== 1.5. HAIR (BACK BEHIND SHOULDERS) ==================== -->
            ${ hasNeckTransform ? `<g${ neckTransformAttr }>${ hairSvgBundle.backBehind }</g>` : hairSvgBundle.backBehind }
          </g>

          <!-- ==================== 2. LEGS & FEET (DEPTH-ORDERED) ==================== -->
          ${ orderedLegsSvg }
          ${ clothingSvgBundle.legsCovering }
          ${ renderFeaturesForParts(['left_leg', 'right_leg']) }

          <g${ upperLeanTfAttr }>
            <!-- ==================== 3. TORSO, NECK, CHEST, WAIST, ABDOMEN & PELVIS ==================== -->
          <path d="${ torsoPathD }" fill="${ skin.base }" stroke="${ ink }" stroke-width="2.2"/>

          <!-- Under-Chin / Nape Cast Shadow on Neck -->
          <path d="M${ neckSlice.lx + 1 } ${ neckTopY + 2 }
                   Q${ neckSlice.midX + s * 3 } ${ neckTopY + Math.min(scaledNeckSpan * 0.72, c >= 0 ? 14 : 8) } ${ neckSlice.rxEdge - 1 } ${ neckTopY + 2 }
                   Z"
                fill="${ skin.deepShadow }" stroke="none"/>

          <!-- Lateral Torso Cel-Shadow Plane (Smooth Monotone Spline Following Chest, Waist, Abdomen & Hip Contour) -->
          <path d="M${ (shoulderSlice.lx + shadowBandWidth(shoulderSlice.rx)).toFixed(2) } ${ shoulderY + 2 }
                   ${ leftShadowInnerSpline }
                   L${ hipSlice.lx.toFixed(2) } ${ hipY }
                   ${ leftShadowOuterSpline }
                   Z"
                fill="${ skin.shadow }" stroke="none"/>

          <!-- Studio Blank-Slate Briefs / Trunks (Scales with Hip Size & Rotates Smoothly Across All 24 Angles) -->
          <path d="M${ hipSlice.lx + 0.6 } ${ hipY - 5 }
                   Q${ hipSlice.midX } ${ hipY - 1 } ${ hipSlice.rxEdge - 0.6 } ${ hipY - 5 }
                   L${ hipSlice.rxEdge } ${ hipY }
                   C${ (hipSlice.rxEdge + (crotchSlice.rxEdge - hipSlice.rxEdge) * 0.52).toFixed(2) } ${ crotchY }, ${ hipSlice.rxEdge.toFixed(2) } ${ (hipY + (crotchY - hipY) * 0.55).toFixed(2) }, ${ crotchSlice.rxEdge.toFixed(2) } ${ crotchY }
                   L${ crotchSlice.lx.toFixed(2) } ${ crotchY }
                   C${ hipSlice.lx.toFixed(2) } ${ (hipY + (crotchY - hipY) * 0.55).toFixed(2) }, ${ (hipSlice.lx + (crotchSlice.lx - hipSlice.lx) * 0.52).toFixed(2) } ${ crotchY }, ${ hipSlice.lx.toFixed(2) } ${ hipY }
                   Z"
                fill="#2b3344" stroke="${ ink }" stroke-width="1.9"/>
          <path d="M${ hipSlice.lx + 1.5 } ${ hipY - 4 } Q${ hipSlice.midX } ${ hipY } ${ hipSlice.rxEdge - 1.5 } ${ hipY - 4 }"
                fill="none" stroke="${ themeColor }" stroke-width="2.4"/>
          ${ backOpacity > 0.08 ? `
            <!-- Gluteal Cleft & Under-Curve on Back of Studio Trunks -->
            <g opacity="${ backOpacity.toFixed(2) }">
              <line x1="${ backHipX }" y1="${ hipY - 2 }" x2="${ crotchSlice.midX }" y2="${ crotchY }" stroke="${ ink }" stroke-width="1.3"/>
              <path d="M${ hipSlice.lx + 2.5 } ${ hipY + 2 } Q${ (hipSlice.lx + backHipX) * 0.5 } ${ crotchY + 3 } ${ crotchSlice.midX } ${ crotchY }" fill="none" stroke="${ ink }" stroke-width="1.2"/>
              <path d="M${ hipSlice.rxEdge - 2.5 } ${ hipY + 2 } Q${ (hipSlice.rxEdge + backHipX) * 0.5 } ${ crotchY + 3 } ${ crotchSlice.midX } ${ crotchY }" fill="none" stroke="${ ink }" stroke-width="1.2"/>
            </g>
          ` : '' }

          ${ femaleStudioTopSvg }
          ${ frontTorsoDetailsSvg }
          ${ backTorsoDetailsSvg }

          <!-- ==================== 3.5. CLOTHING (BODY, TUNICS, GOWNS, ROBES, BELTS & TRIMS) ==================== -->
          ${ clothingSvgBundle.body }
          ${ clothingSvgBundle.collarNeck }
          ${ clothingSvgBundle.cloakFront }
          ${ renderFeaturesForParts(['torso', 'neck']) }

          <!-- ==================== 4. HEAD, EARS & FACIAL / CRANIAL FEATURES ==================== -->
          <g${ neckTransformAttr }>
            ${ farEarsSvg }
            <path d="${ headPath }" fill="${ skin.base }" stroke="${ ink }" stroke-width="2.1"/>

            <!-- Lateral Head Cel-Shadow Plane (placed on occipital / jaw side) -->
            ${ headS > -0.35 ? `
              <path d="M${ craniumSlice.lx + 1.5 } ${ fY(-4) }
                       C${ craniumSlice.lx + 3.5 } ${ fY(14) }, ${ jawSlice.lx + 3 } ${ chinY - 3 * headLenScale }, ${ headChinX } ${ chinY - 1 * headLenScale }
                       C${ jawSlice.lx + 6.5 } ${ chinY - 4 * headLenScale }, ${ craniumSlice.lx + 7.5 } ${ fY(12) }, ${ craniumSlice.lx + 5.5 } ${ fY(-6) }
                       Z"
                    fill="${ skin.shadow }" stroke="none"/>
            ` : `
              <path d="M${ craniumSlice.rxEdge - 1.5 } ${ fY(-4) }
                       C${ craniumSlice.rxEdge - 3.5 } ${ fY(14) }, ${ jawSlice.rxEdge - 3 } ${ chinY - 3 * headLenScale }, ${ headChinX } ${ chinY - 1 * headLenScale }
                       C${ jawSlice.rxEdge - 6.5 } ${ chinY - 4 * headLenScale }, ${ craniumSlice.rxEdge - 7.5 } ${ fY(12) }, ${ craniumSlice.rxEdge - 5.5 } ${ fY(-6) }
                       Z"
                    fill="${ skin.shadow }" stroke="none"/>
            ` }

            ${ headSurfaceSvg }
            ${ rearHeadSvg }
            ${ renderFeaturesForParts(['head']) }
            ${ nearEarsSvg }
          </g>

          ${ c < -0.15 ? `
            <!-- ==================== 4.4. NEAR ARM(S) (IN REAR VIEW, ARMS SIT UNDER BACK HAIR) ==================== -->
            ${ nearArmsSvg }
            ${ clothingSvgBundle.sleevesNear }
            ${ renderFeaturesForParts([s >= 0 ? 'left_arm' : 'right_arm']) }

            <!-- ==================== 4.5. HAIR (BACK OVER TORSO & SHOULDERS IN REAR VIEW) ==================== -->
            <g${ neckTransformAttr }>
              ${ clothingStyle === 'medieval_nun_habit' ? '' : hairSvgBundle.backOver }

              <!-- ==================== 4.6. HAIR (CROWN OVER CRANIUM & EARS) ==================== -->
              ${ clothingStyle === 'medieval_nun_habit' ? '' : hairSvgBundle.crown }
              ${ clothingSvgBundle.veilOverHead || '' }
            </g>
          ` : `
            <g${ neckTransformAttr }>
              <!-- ==================== 4.4. HAIR (BACK OVER TORSO) ==================== -->
              ${ clothingStyle === 'medieval_nun_habit' ? '' : hairSvgBundle.backOver }

              <!-- ==================== 4.5. HAIR (CROWN / FRINGE / BRAIDS OVER CRANIUM & EARS) ==================== -->
              ${ clothingStyle === 'medieval_nun_habit' ? '' : hairSvgBundle.crown }
              ${ clothingSvgBundle.veilOverHead || '' }

              <!-- ==================== 4.6. HAIR (FRONT CHEST BRAIDS / LOCKS OVER TORSO) ==================== -->
              ${ clothingStyle === 'medieval_nun_habit' ? '' : hairSvgBundle.frontChest }
            </g>

            <!-- ==================== 5. NEAR ARM(S) ==================== -->
            ${ nearArmsSvg }
            ${ clothingSvgBundle.sleevesNear }
            ${ renderFeaturesForParts([s >= 0 ? 'left_arm' : 'right_arm']) }
          ` }
          </g>
        </g>
        </g>
      </svg>
    `;
  }

  let selectedFeatureId = null;
  let isFeaturePlaceMode = false;

  const FEATURE_BODY_PART_LABELS = {
    head: 'Head / Face',
    neck: 'Neck',
    torso: 'Torso',
    left_arm: 'Left Arm',
    right_arm: 'Right Arm',
    left_leg: 'Left Leg',
    right_leg: 'Right Leg'
  };

  const FEATURE_SHAPE_LABELS = {
    slash: 'Slash Scar',
    jagged: 'Jagged Scar',
    cross: 'Cross Scar',
    stitch: 'Stitches',
    dot: 'Mole',
    freckles: 'Freckles',
    birthmark: 'Birthmark',
    tattoo_star: 'Star Mark',
    tattoo_crescent: 'Crescent',
    bandage: 'Bandage'
  };

  function renderDistinctiveFeaturesEditor() {
    const listEl = document.getElementById('charFeaturesList');
    const controlsEl = document.getElementById('charFeatureControls');
    const placeBtn = document.getElementById('charFeaturePlaceModeBtn');
    const features = Array.isArray(workingChar.distinctiveFeatures) ? workingChar.distinctiveFeatures : [];

    if (charFeaturesCountBadge) {
      charFeaturesCountBadge.textContent = String(features.length);
      charFeaturesCountBadge.hidden = features.length === 0;
    }

    if (placeBtn) {
      placeBtn.classList.toggle('active', isFeaturePlaceMode && features.length > 0);
      placeBtn.disabled = features.length === 0;
    }
    if (charFigureContainer) {
      charFigureContainer.classList.toggle('char-stage-place-mode', isFeaturePlaceMode && features.length > 0);
    }

    if (!listEl) return;

    if (features.length === 0) {
      selectedFeatureId = null;
      isFeaturePlaceMode = false;
      listEl.innerHTML = '<div class="char-features-empty">No distinctive features yet. Click <strong>+ Add</strong> to create one.</div>';
      if (controlsEl) controlsEl.hidden = true;
      return;
    }

    if (!selectedFeatureId || !features.some(f => f.id === selectedFeatureId)) {
      selectedFeatureId = features[0].id;
    }

    listEl.innerHTML = features.map((f, idx) => {
      const active = f.id === selectedFeatureId ? ' active' : '';
      const shapeLabel = FEATURE_SHAPE_LABELS[f.shape] || 'Mark';
      const partLabel = FEATURE_BODY_PART_LABELS[f.bodyPart] || f.bodyPart;
      return `
        <div class="char-feature-item${active}" data-feature-id="${escapeHtml(f.id)}">
          <span class="char-feature-dot" style="background-color: ${escapeHtml(f.color || '#b91c1c')};"></span>
          <div style="flex:1;min-width:0;">
            <div class="char-feature-name">${idx + 1}. ${escapeHtml(shapeLabel)}</div>
            <div class="char-feature-sub">${escapeHtml(partLabel)} • ${Math.round(f.phi || 0)}° / ${Math.round((f.v ?? 0.5) * 100)}%</div>
          </div>
          <button type="button" class="btn-feature-del" data-del-feature-id="${escapeHtml(f.id)}" title="Remove feature">✕</button>
        </div>
      `;
    }).join('');

    const sel = features.find(f => f.id === selectedFeatureId);
    if (!sel || !controlsEl) return;
    controlsEl.hidden = false;

    const partSel = document.getElementById('charFeatureBodyPart');
    const shapeGrid = document.getElementById('charFeatureShapeGrid');
    const sizeSlider = document.getElementById('charFeatureSizeSlider');
    const sizeVal = document.getElementById('charFeatureSizeVal');
    const rotSlider = document.getElementById('charFeatureRotationSlider');
    const rotVal = document.getElementById('charFeatureRotationVal');
    const phiSlider = document.getElementById('charFeaturePhiSlider');
    const phiVal = document.getElementById('charFeaturePhiVal');
    const vSlider = document.getElementById('charFeatureVSlider');
    const vVal = document.getElementById('charFeatureVVal');
    const swatchesEl = document.getElementById('charFeatureColorSwatches');
    const colorPicker = document.getElementById('charFeatureColorPicker');

    if (partSel) partSel.value = sel.bodyPart || 'head';
    if (shapeGrid) {
      shapeGrid.querySelectorAll('.feature-shape-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.shape === (sel.shape || 'slash'));
      });
    }
    if (sizeSlider) sizeSlider.value = sel.size ?? 10;
    if (sizeVal) sizeVal.textContent = `${sel.size ?? 10}px`;
    if (rotSlider) rotSlider.value = sel.rotation ?? 0;
    if (rotVal) rotVal.textContent = `${sel.rotation ?? 0}°`;
    if (phiSlider) phiSlider.value = Math.round(sel.phi ?? 0);
    if (phiVal) phiVal.textContent = `${Math.round(sel.phi ?? 0)}°`;
    const vPct = Math.round((sel.v ?? 0.5) * 100);
    if (vSlider) vSlider.value = vPct;
    if (vVal) vVal.textContent = `${vPct}%`;
    if (swatchesEl) {
      swatchesEl.querySelectorAll('.color-swatch').forEach(sw => {
        sw.classList.toggle('active', (sw.dataset.color || '').toLowerCase() === (sel.color || '').toLowerCase());
      });
    }
    if (colorPicker && sel.color) colorPicker.value = sel.color;
  }

  function mapSvgPointToBodyPart(svgX, svgY, cfg) {
    const clampPct = (val) => Math.max(20, Math.min(300, parseInt(val, 10) || 100));
    const rad = ((cfg.viewAngle || 0) * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const cx = 110;
    const headTopY = 16;
    const chinY = headTopY + 58 * (clampPct(cfg.headLength) / 100);
    const headRX = 22 * (clampPct(cfg.headWidth) / 100);
    const neckTopY = chinY - 4;
    const neckBaseY = neckTopY + 24 * (clampPct(cfg.neckLength) / 100);
    const neckRX = 9 * (clampPct(cfg.neckWidth) / 100);
    const shoulderY = neckBaseY + 2;
    const hipY = shoulderY + 148;
    const wristY = shoulderY + 145 * (clampPct(cfg.armLength) / 100);
    const ankleY = Math.min(570, hipY + 225 * (clampPct(cfg.legLength) / 100));
    const halfShoulder = 34 * (clampPct(cfg.shoulderWidth) / 100);
    const chestRX = 30 * (clampPct(cfg.chestSize) / 100);
    const hipRX = 28 * (clampPct(cfg.hipSize) / 100);
    const armCenterDist = halfShoulder + 11;
    const stanceHipRef = Math.max(12, hipRX * 0.55);

    let bodyPart = 'torso';
    let v = 0.5;
    let centerX = cx;
    let rx = chestRX;

    if (svgY <= chinY) {
      bodyPart = 'head';
      v = (svgY - headTopY) / Math.max(1, chinY - headTopY);
      centerX = cx;
      rx = headRX * 0.9;
    } else if (svgY <= neckBaseY) {
      bodyPart = 'neck';
      v = (svgY - neckTopY) / Math.max(1, neckBaseY - neckTopY);
      centerX = cx;
      rx = neckRX * 0.9;
    } else if (svgY <= hipY) {
      const torsoVisualHalfW = chestRX * Math.max(0.45, Math.abs(c)) + 6;
      if (Math.abs(svgX - cx) > torsoVisualHalfW && svgY <= wristY) {
        const leftArmX = cx + armCenterDist * c;
        const rightArmX = cx - armCenterDist * c;
        if (Math.abs(c) < 0.25) {
          bodyPart = s >= 0 ? 'left_arm' : 'right_arm';
        } else {
          bodyPart = Math.abs(svgX - leftArmX) <= Math.abs(svgX - rightArmX) ? 'left_arm' : 'right_arm';
        }
        const sideSign = bodyPart === 'left_arm' ? 1 : -1;
        centerX = cx + sideSign * armCenterDist * c;
        rx = 10;
        v = (svgY - shoulderY) / Math.max(1, wristY - shoulderY);
      } else {
        bodyPart = 'torso';
        centerX = cx;
        rx = chestRX * 0.92;
        v = (svgY - shoulderY) / Math.max(1, hipY - shoulderY);
      }
    } else {
      const leftLegX = cx + stanceHipRef * c;
      const rightLegX = cx - stanceHipRef * c;
      if (Math.abs(c) < 0.25) {
        bodyPart = s >= 0 ? 'left_leg' : 'right_leg';
      } else {
        bodyPart = Math.abs(svgX - leftLegX) <= Math.abs(svgX - rightLegX) ? 'left_leg' : 'right_leg';
      }
      const sideSign = bodyPart === 'left_leg' ? 1 : -1;
      centerX = cx + sideSign * stanceHipRef * c;
      rx = 13;
      v = (svgY - hipY) / Math.max(1, ankleY - hipY);
    }

    const clampedRel = Math.max(-0.95, Math.min(0.95, (svgX - centerX) / Math.max(6, rx)));
    const localAngle = Math.asin(clampedRel);
    let phiDeg = Math.round(((localAngle - rad) * 180) / Math.PI / 5) * 5;
    while (phiDeg > 180) phiDeg -= 360;
    while (phiDeg < -180) phiDeg += 360;

    return {
      bodyPart,
      phi: phiDeg,
      v: Math.max(0, Math.min(1, Number(v.toFixed(2))))
    };
  }

  function setupDistinctiveFeaturesHandlers() {
    const addBtn = document.getElementById('charAddFeatureBtn');
    const placeBtn = document.getElementById('charFeaturePlaceModeBtn');
    const listEl = document.getElementById('charFeaturesList');
    const partSel = document.getElementById('charFeatureBodyPart');
    const shapeGrid = document.getElementById('charFeatureShapeGrid');
    const sizeSlider = document.getElementById('charFeatureSizeSlider');
    const rotSlider = document.getElementById('charFeatureRotationSlider');
    const phiSlider = document.getElementById('charFeaturePhiSlider');
    const vSlider = document.getElementById('charFeatureVSlider');
    const swatchesEl = document.getElementById('charFeatureColorSwatches');
    const colorPicker = document.getElementById('charFeatureColorPicker');

    const getSelected = () => {
      if (!Array.isArray(workingChar.distinctiveFeatures)) workingChar.distinctiveFeatures = [];
      return workingChar.distinctiveFeatures.find(f => f.id === selectedFeatureId) || null;
    };

    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (!Array.isArray(workingChar.distinctiveFeatures)) workingChar.distinctiveFeatures = [];
        const newFeat = {
          id: `feat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          bodyPart: 'head',
          shape: 'slash',
          size: 10,
          rotation: -20,
          phi: 20,
          v: 0.45,
          color: '#b91c1c'
        };
        workingChar.distinctiveFeatures.push(newFeat);
        selectedFeatureId = newFeat.id;
        isFeaturePlaceMode = true;
        updateCharacterStageUI();
      });
    }

    if (placeBtn) {
      placeBtn.addEventListener('click', () => {
        isFeaturePlaceMode = !isFeaturePlaceMode;
        renderDistinctiveFeaturesEditor();
      });
    }

    if (listEl) {
      listEl.addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-del-feature-id]');
        if (delBtn) {
          e.stopPropagation();
          const delId = delBtn.dataset.delFeatureId;
          workingChar.distinctiveFeatures = (workingChar.distinctiveFeatures || []).filter(f => f.id !== delId);
          if (selectedFeatureId === delId) selectedFeatureId = null;
          updateCharacterStageUI();
          return;
        }
        const item = e.target.closest('.char-feature-item');
        if (item && item.dataset.featureId) {
          selectedFeatureId = item.dataset.featureId;
          renderDistinctiveFeaturesEditor();
        }
      });
    }

    if (partSel) {
      partSel.addEventListener('change', () => {
        const sel = getSelected();
        if (!sel) return;
        sel.bodyPart = partSel.value;
        updateCharacterStageUI();
      });
    }

    if (shapeGrid) {
      shapeGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.feature-shape-btn');
        if (!btn) return;
        const sel = getSelected();
        if (!sel) return;
        sel.shape = btn.dataset.shape || 'slash';
        updateCharacterStageUI();
      });
    }

    if (sizeSlider) {
      sizeSlider.addEventListener('input', () => {
        const sel = getSelected();
        if (!sel) return;
        sel.size = parseInt(sizeSlider.value, 10) || 10;
        updateCharacterStageUI();
      });
    }

    if (rotSlider) {
      rotSlider.addEventListener('input', () => {
        const sel = getSelected();
        if (!sel) return;
        sel.rotation = parseInt(rotSlider.value, 10) || 0;
        updateCharacterStageUI();
      });
    }

    if (phiSlider) {
      phiSlider.addEventListener('input', () => {
        const sel = getSelected();
        if (!sel) return;
        sel.phi = parseInt(phiSlider.value, 10) || 0;
        updateCharacterStageUI();
      });
    }

    if (vSlider) {
      vSlider.addEventListener('input', () => {
        const sel = getSelected();
        if (!sel) return;
        sel.v = Math.max(0, Math.min(1, (parseInt(vSlider.value, 10) || 0) / 100));
        updateCharacterStageUI();
      });
    }

    if (swatchesEl) {
      swatchesEl.addEventListener('click', (e) => {
        const sw = e.target.closest('.color-swatch');
        if (!sw || !sw.dataset.color) return;
        const sel = getSelected();
        if (!sel) return;
        sel.color = sw.dataset.color;
        updateCharacterStageUI();
      });
    }

    if (colorPicker) {
      colorPicker.addEventListener('input', () => {
        const sel = getSelected();
        if (!sel) return;
        sel.color = colorPicker.value;
        updateCharacterStageUI();
      });
    }

    if (charFigureContainer) {
      charFigureContainer.addEventListener('click', (e) => {
        if (!isFeaturePlaceMode) return;
        const sel = getSelected();
        if (!sel) return;
        const svgEl = charFigureContainer.querySelector('svg');
        if (!svgEl) return;
        const rect = svgEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const vb = svgEl.viewBox.baseVal;
        const vbX = vb && vb.width ? vb.x : 0;
        const vbY = vb && vb.height ? vb.y : 0;
        const vbW = vb && vb.width ? vb.width : 220;
        const vbH = vb && vb.height ? vb.height : 600;
        const svgX = vbX + ((e.clientX - rect.left) / rect.width) * vbW;
        const svgY = vbY + ((e.clientY - rect.top) / rect.height) * vbH;
        const mapped = mapSvgPointToBodyPart(svgX, svgY, workingChar);
        sel.bodyPart = mapped.bodyPart;
        sel.phi = mapped.phi;
        sel.v = mapped.v;
        updateCharacterStageUI();
      });
    }
  }

  const FACIAL_FEATURE_SELECTS = [
    { id: 'charFaceShapeSelect', key: 'faceShape', def: 'oval' },
    { id: 'charEyeShapeSelect', key: 'eyeShape', def: 'almond' },
    { id: 'charBrowShapeSelect', key: 'browShape', def: 'arched' },
    { id: 'charNoseShapeSelect', key: 'noseShape', def: 'classic' },
    { id: 'charMouthShapeSelect', key: 'mouthShape', def: 'neutral' }
  ];

  const FACIAL_FEATURE_SLIDERS = [
    { id: 'charEyeHeightSlider', valId: 'charEyeHeightVal', key: 'eyeHeight', def: 100, unit: '%' },
    { id: 'charEyeWidthSlider', valId: 'charEyeWidthVal', key: 'eyeWidth', def: 100, unit: '%' },
    { id: 'charEyeAngleSlider', valId: 'charEyeAngleVal', key: 'eyeAngle', def: 0, unit: '°' },
    { id: 'charBrowHeightSlider', valId: 'charBrowHeightVal', key: 'browHeight', def: 100, unit: '%' },
    { id: 'charBrowWidthSlider', valId: 'charBrowWidthVal', key: 'browWidth', def: 100, unit: '%' },
    { id: 'charBrowAngleSlider', valId: 'charBrowAngleVal', key: 'browAngle', def: 0, unit: '°' },
    { id: 'charNoseHeightSlider', valId: 'charNoseHeightVal', key: 'noseHeight', def: 100, unit: '%' },
    { id: 'charNoseWidthSlider', valId: 'charNoseWidthVal', key: 'noseWidth', def: 100, unit: '%' },
    { id: 'charNoseAngleSlider', valId: 'charNoseAngleVal', key: 'noseAngle', def: 0, unit: '°' },
    { id: 'charMouthHeightSlider', valId: 'charMouthHeightVal', key: 'mouthHeight', def: 100, unit: '%' },
    { id: 'charMouthWidthSlider', valId: 'charMouthWidthVal', key: 'mouthWidth', def: 100, unit: '%' },
    { id: 'charMouthAngleSlider', valId: 'charMouthAngleVal', key: 'mouthAngle', def: 0, unit: '°' }
  ];

  function syncFacialFeaturesUI() {
    FACIAL_FEATURE_SELECTS.forEach(({ id, key, def }) => {
      const el = document.getElementById(id);
      if (el) el.value = workingChar[key] || def;
    });
    FACIAL_FEATURE_SLIDERS.forEach(({ id, valId, key, def, unit }) => {
      const el = document.getElementById(id);
      const valEl = document.getElementById(valId);
      const v = workingChar[key] !== undefined ? Number(workingChar[key]) : def;
      if (el && Number(el.value) !== v) el.value = v;
      if (valEl) valEl.textContent = `${v}${unit}`;
    });

    const exprCatBar = document.getElementById('charExpressionCatBar');
    const exprGrid = document.getElementById('charExpressionLibraryGrid');
    if (exprGrid) {
      const curExpr = workingChar.previewExpression || 'neutral';
      renderExpressionGridWithFilter(exprCatBar, exprGrid, curExpr);
    }
  }

  function setupFacialFeaturesHandlers() {
    FACIAL_FEATURE_SELECTS.forEach(({ id, key }) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        workingChar[key] = el.value;
        updateCharacterStageUI();
      });
    });

    FACIAL_FEATURE_SLIDERS.forEach(({ id, key, def }) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const parsed = parseInt(el.value, 10);
        workingChar[key] = Number.isFinite(parsed) ? parsed : def;
        updateCharacterStageUI();
      });
    });

    const exprCatBar = document.getElementById('charExpressionCatBar');
    const exprGrid = document.getElementById('charExpressionLibraryGrid');
    bindExpressionCategoryBar(
      exprCatBar,
      exprGrid,
      () => workingChar.previewExpression || 'neutral',
      (exprId) => {
        workingChar.previewExpression = exprId;
        updateCharacterStageUI();
      }
    );

    const clearExprBtn = document.getElementById('charClearExprPreviewBtn');
    if (clearExprBtn) {
      clearExprBtn.addEventListener('click', () => {
        workingChar.previewExpression = 'neutral';
        updateCharacterStageUI();
      });
    }

    const resetBtn = document.getElementById('resetFacialFeaturesBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        workingChar.earLength = 100;
        workingChar.earWidth = 100;
        workingChar.previewExpression = 'neutral';
        FACIAL_FEATURE_SELECTS.forEach(({ key, def }) => { workingChar[key] = def; });
        FACIAL_FEATURE_SLIDERS.forEach(({ key, def }) => { workingChar[key] = def; });
        updateCharacterStageUI();
      });
    }
  }

  const STANCE_NECK_SLIDERS = [
    { id: 'poseNeckFlexionSlider', valId: 'poseNeckFlexionVal', key: 'neckFlexion' },
    { id: 'poseNeckExtensionSlider', valId: 'poseNeckExtensionVal', key: 'neckExtension' },
    { id: 'poseNeckLeftTiltSlider', valId: 'poseNeckLeftTiltVal', key: 'neckLeftTilt' },
    { id: 'poseNeckRightTiltSlider', valId: 'poseNeckRightTiltVal', key: 'neckRightTilt' },
    { id: 'poseNeckLeftRotationSlider', valId: 'poseNeckLeftRotationVal', key: 'neckLeftRotation' },
    { id: 'poseNeckRightRotationSlider', valId: 'poseNeckRightRotationVal', key: 'neckRightRotation' }
  ];

  const STANCE_ARM_SLIDERS = [
    { id: 'poseLeftArmFlexionSlider', valId: 'poseLeftArmFlexionVal', key: 'leftArmFlexion' },
    { id: 'poseLeftArmExtensionSlider', valId: 'poseLeftArmExtensionVal', key: 'leftArmExtension' },
    { id: 'poseLeftArmAbductionSlider', valId: 'poseLeftArmAbductionVal', key: 'leftArmAbduction' },
    { id: 'poseLeftArmAdductionSlider', valId: 'poseLeftArmAdductionVal', key: 'leftArmAdduction' },
    { id: 'poseLeftElbowFlexionSlider', valId: 'poseLeftElbowFlexionVal', key: 'leftElbowFlexion' },
    { id: 'poseLeftElbowExtensionSlider', valId: 'poseLeftElbowExtensionVal', key: 'leftElbowExtension' },
    { id: 'poseLeftElbowPronationSlider', valId: 'poseLeftElbowPronationVal', key: 'leftElbowPronation' },
    { id: 'poseLeftElbowSupinationSlider', valId: 'poseLeftElbowSupinationVal', key: 'leftElbowSupination' },
    { id: 'poseLeftWristFlexionSlider', valId: 'poseLeftWristFlexionVal', key: 'leftWristFlexion' },
    { id: 'poseLeftWristExtensionSlider', valId: 'poseLeftWristExtensionVal', key: 'leftWristExtension' },
    { id: 'poseLeftWristRadialSlider', valId: 'poseLeftWristRadialVal', key: 'leftWristRadial' },
    { id: 'poseLeftWristUlnarSlider', valId: 'poseLeftWristUlnarVal', key: 'leftWristUlnar' },
    { id: 'poseLeftFingerCurlSlider', valId: 'poseLeftFingerCurlVal', key: 'leftFingerCurl' },
    { id: 'poseLeftFingerSpreadSlider', valId: 'poseLeftFingerSpreadVal', key: 'leftFingerSpread' },
    { id: 'poseLeftThumbCurlSlider', valId: 'poseLeftThumbCurlVal', key: 'leftThumbCurl' },
    { id: 'poseLeftIndexPointSlider', valId: 'poseLeftIndexPointVal', key: 'leftIndexPoint' },
    { id: 'poseRightArmFlexionSlider', valId: 'poseRightArmFlexionVal', key: 'rightArmFlexion' },
    { id: 'poseRightArmExtensionSlider', valId: 'poseRightArmExtensionVal', key: 'rightArmExtension' },
    { id: 'poseRightArmAbductionSlider', valId: 'poseRightArmAbductionVal', key: 'rightArmAbduction' },
    { id: 'poseRightArmAdductionSlider', valId: 'poseRightArmAdductionVal', key: 'rightArmAdduction' },
    { id: 'poseRightElbowFlexionSlider', valId: 'poseRightElbowFlexionVal', key: 'rightElbowFlexion' },
    { id: 'poseRightElbowExtensionSlider', valId: 'poseRightElbowExtensionVal', key: 'rightElbowExtension' },
    { id: 'poseRightElbowPronationSlider', valId: 'poseRightElbowPronationVal', key: 'rightElbowPronation' },
    { id: 'poseRightElbowSupinationSlider', valId: 'poseRightElbowSupinationVal', key: 'rightElbowSupination' },
    { id: 'poseRightWristFlexionSlider', valId: 'poseRightWristFlexionVal', key: 'rightWristFlexion' },
    { id: 'poseRightWristExtensionSlider', valId: 'poseRightWristExtensionVal', key: 'rightWristExtension' },
    { id: 'poseRightWristRadialSlider', valId: 'poseRightWristRadialVal', key: 'rightWristRadial' },
    { id: 'poseRightWristUlnarSlider', valId: 'poseRightWristUlnarVal', key: 'rightWristUlnar' },
    { id: 'poseRightFingerCurlSlider', valId: 'poseRightFingerCurlVal', key: 'rightFingerCurl' },
    { id: 'poseRightFingerSpreadSlider', valId: 'poseRightFingerSpreadVal', key: 'rightFingerSpread' },
    { id: 'poseRightThumbCurlSlider', valId: 'poseRightThumbCurlVal', key: 'rightThumbCurl' },
    { id: 'poseRightIndexPointSlider', valId: 'poseRightIndexPointVal', key: 'rightIndexPoint' }
  ];

  const STANCE_LEG_SLIDERS = [
    { id: 'poseLeftHipFlexionSlider', valId: 'poseLeftHipFlexionVal', key: 'leftHipFlexion' },
    { id: 'poseLeftHipExtensionSlider', valId: 'poseLeftHipExtensionVal', key: 'leftHipExtension' },
    { id: 'poseLeftHipAbductionSlider', valId: 'poseLeftHipAbductionVal', key: 'leftHipAbduction' },
    { id: 'poseLeftHipAdductionSlider', valId: 'poseLeftHipAdductionVal', key: 'leftHipAdduction' },
    { id: 'poseLeftKneeFlexionSlider', valId: 'poseLeftKneeFlexionVal', key: 'leftKneeFlexion' },
    { id: 'poseLeftKneeExtensionSlider', valId: 'poseLeftKneeExtensionVal', key: 'leftKneeExtension' },
    { id: 'poseLeftKneeIntRotSlider', valId: 'poseLeftKneeIntRotVal', key: 'leftKneeIntRot' },
    { id: 'poseLeftKneeExtRotSlider', valId: 'poseLeftKneeExtRotVal', key: 'leftKneeExtRot' },
    { id: 'poseLeftAnkleDorsiflexionSlider', valId: 'poseLeftAnkleDorsiflexionVal', key: 'leftAnkleDorsiflexion' },
    { id: 'poseLeftAnklePlantarflexionSlider', valId: 'poseLeftAnklePlantarflexionVal', key: 'leftAnklePlantarflexion' },
    { id: 'poseLeftAnkleInversionSlider', valId: 'poseLeftAnkleInversionVal', key: 'leftAnkleInversion' },
    { id: 'poseLeftAnkleEversionSlider', valId: 'poseLeftAnkleEversionVal', key: 'leftAnkleEversion' },
    { id: 'poseRightHipFlexionSlider', valId: 'poseRightHipFlexionVal', key: 'rightHipFlexion' },
    { id: 'poseRightHipExtensionSlider', valId: 'poseRightHipExtensionVal', key: 'rightHipExtension' },
    { id: 'poseRightHipAbductionSlider', valId: 'poseRightHipAbductionVal', key: 'rightHipAbduction' },
    { id: 'poseRightHipAdductionSlider', valId: 'poseRightHipAdductionVal', key: 'rightHipAdduction' },
    { id: 'poseRightKneeFlexionSlider', valId: 'poseRightKneeFlexionVal', key: 'rightKneeFlexion' },
    { id: 'poseRightKneeExtensionSlider', valId: 'poseRightKneeExtensionVal', key: 'rightKneeExtension' },
    { id: 'poseRightKneeIntRotSlider', valId: 'poseRightKneeIntRotVal', key: 'rightKneeIntRot' },
    { id: 'poseRightKneeExtRotSlider', valId: 'poseRightKneeExtRotVal', key: 'rightKneeExtRot' },
    { id: 'poseRightAnkleDorsiflexionSlider', valId: 'poseRightAnkleDorsiflexionVal', key: 'rightAnkleDorsiflexion' },
    { id: 'poseRightAnklePlantarflexionSlider', valId: 'poseRightAnklePlantarflexionVal', key: 'rightAnklePlantarflexion' },
    { id: 'poseRightAnkleInversionSlider', valId: 'poseRightAnkleInversionVal', key: 'rightAnkleInversion' },
    { id: 'poseRightAnkleEversionSlider', valId: 'poseRightAnkleEversionVal', key: 'rightAnkleEversion' }
  ];

  const STANCE_ALL_SLIDERS = [...STANCE_NECK_SLIDERS, ...STANCE_ARM_SLIDERS, ...STANCE_LEG_SLIDERS];

  const POSE_PRESETS = {
    neutral: {},
    sitting: {
      neckFlexion: 10,
      leftArmFlexion: 25,
      rightArmFlexion: 25,
      leftElbowFlexion: 45,
      rightElbowFlexion: 45,
      leftHipFlexion: 90,
      rightHipFlexion: 90,
      leftKneeFlexion: 90,
      rightKneeFlexion: 90
    },
    bending_down: {
      bodyLeanDeg: 42,
      neckExtension: 30,
      leftArmFlexion: 45,
      rightArmFlexion: 45,
      leftElbowFlexion: 15,
      rightElbowFlexion: 15,
      leftHipFlexion: 75,
      rightHipFlexion: 75,
      leftKneeFlexion: 25,
      rightKneeFlexion: 25,
      leftAnkleDorsiflexion: 12,
      rightAnkleDorsiflexion: 12
    },
    walking: {
      leftArmExtension: 20,
      leftElbowFlexion: 15,
      rightArmFlexion: 26,
      rightElbowFlexion: 25,
      leftHipFlexion: 28,
      leftKneeFlexion: 12,
      leftAnklePlantarflexion: 12,
      rightHipExtension: 22,
      rightKneeFlexion: 18,
      rightAnkleDorsiflexion: 10
    },
    running: {
      bodyLeanDeg: 18,
      neckFlexion: 10,
      leftArmExtension: 38,
      leftElbowFlexion: 85,
      rightArmFlexion: 55,
      rightElbowFlexion: 95,
      leftHipFlexion: 70,
      leftKneeFlexion: 80,
      leftAnkleDorsiflexion: 15,
      rightHipExtension: 30,
      rightKneeFlexion: 65,
      rightAnklePlantarflexion: 30
    },
    laying_down: {
      bodyRollDeg: 90,
      neckFlexion: 12,
      leftArmAbduction: 12,
      rightArmAbduction: 12,
      leftElbowFlexion: 18,
      rightElbowFlexion: 18,
      leftKneeFlexion: 10,
      rightKneeFlexion: 15,
      leftAnklePlantarflexion: 15,
      rightAnklePlantarflexion: 15
    }
  };

  function syncPosePresetButtons() {
    const active = workingChar.posePreset || 'neutral';
    document.querySelectorAll('#posePresetsGrid .pose-preset-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.posePreset === active);
    });
  }

  function applyPosePreset(presetKey) {
    const preset = POSE_PRESETS[presetKey];
    if (!preset) return;
    STANCE_ALL_SLIDERS.forEach(({ key }) => { workingChar[key] = 0; });
    workingChar.leftArmAngle = 0;
    workingChar.rightArmAngle = 0;
    workingChar.bodyLeanDeg = 0;
    workingChar.bodyRollDeg = 0;
    Object.entries(preset).forEach(([k, v]) => { workingChar[k] = v; });
    workingChar.posePreset = presetKey;
    updateCharacterStageUI();
  }

  function syncStanceUI() {
    STANCE_ALL_SLIDERS.forEach(({ id, valId, key }) => {
      const el = document.getElementById(id);
      const valEl = document.getElementById(valId);
      const v = Number(workingChar[key]) || 0;
      if (el && Number(el.value) !== v) el.value = v;
      if (valEl) valEl.textContent = `${v}°`;
    });
    syncPosePresetButtons();
  }

  function setupStanceHandlers() {
    STANCE_ALL_SLIDERS.forEach(({ id, key }) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const parsed = parseInt(el.value, 10);
        workingChar[key] = Number.isFinite(parsed) ? parsed : 0;
        workingChar.posePreset = 'custom';
        updateCharacterStageUI();
      });
    });

    const presetsGrid = document.getElementById('posePresetsGrid');
    if (presetsGrid) {
      presetsGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.pose-preset-btn');
        if (!btn) return;
        applyPosePreset(btn.dataset.posePreset);
      });
    }

    const openPoseBtn = document.getElementById('stanceOpenPoseCreatorBtn');
    if (openPoseBtn) {
      openPoseBtn.addEventListener('click', () => {
        setStageMode('sheet');
      });
    }

    const resetNeckBtn = document.getElementById('poseResetNeckBtn');
    if (resetNeckBtn) {
      resetNeckBtn.addEventListener('click', () => {
        STANCE_NECK_SLIDERS.forEach(({ key }) => { workingChar[key] = 0; });
        updateCharacterStageUI();
      });
    }

    const resetArmKeys = () => {
      STANCE_ARM_SLIDERS.forEach(({ key }) => { workingChar[key] = 0; });
      workingChar.leftArmAngle = 0;
      workingChar.rightArmAngle = 0;
    };

    const poseResetArmsBtn = document.getElementById('poseResetArmsBtn');
    if (poseResetArmsBtn) {
      poseResetArmsBtn.addEventListener('click', () => {
        resetArmKeys();
        updateCharacterStageUI();
      });
    }

    const poseResetLegsBtn = document.getElementById('poseResetLegsBtn');
    if (poseResetLegsBtn) {
      poseResetLegsBtn.addEventListener('click', () => {
        STANCE_LEG_SLIDERS.forEach(({ key }) => { workingChar[key] = 0; });
        updateCharacterStageUI();
      });
    }

    ['resetStanceBtn', 'poseResetAllBtn'].forEach((btnId) => {
      const resetAllBtn = document.getElementById(btnId);
      if (resetAllBtn) {
        resetAllBtn.addEventListener('click', () => applyPosePreset('neutral'));
      }
    });

    [
      ['posePresetsControlsCard', 'posePresetsCollapseBtn'],
      ['poseNeckControlsCard', 'poseNeckCollapseBtn'],
      ['poseCreatorControlsCard', 'poseArmsCollapseBtn'],
      ['poseLegsControlsCard', 'poseLegsCollapseBtn']
    ].forEach(([cardId, btnId]) => {
      const card = document.getElementById(cardId);
      const btn = document.getElementById(btnId);
      if (card && btn) {
        btn.addEventListener('click', () => {
          const collapsed = card.classList.toggle('is-collapsed');
          btn.setAttribute('aria-expanded', String(!collapsed));
        });
      }
    });

    document.querySelectorAll('#poseNeckControlsCard .pose-joint-group-toggle, #poseCreatorControlsCard .pose-joint-group-toggle, #poseLegsControlsCard .pose-joint-group-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const group = btn.closest('.pose-joint-group');
        if (!group) return;
        const collapsed = group.classList.toggle('is-collapsed');
        btn.setAttribute('aria-expanded', String(!collapsed));
      });
    });

    const wireSidePanel = (panelId, collapseBtnId, expandRailId) => {
      const panel = document.getElementById(panelId);
      const collapseBtn = document.getElementById(collapseBtnId);
      const expandRail = document.getElementById(expandRailId);
      if (!panel) return;
      const setCollapsed = (collapsed) => {
        panel.classList.toggle('is-collapsed', collapsed);
        if (collapseBtn) collapseBtn.setAttribute('aria-expanded', String(!collapsed));
      };
      if (collapseBtn) collapseBtn.addEventListener('click', () => setCollapsed(true));
      if (expandRail) expandRail.addEventListener('click', () => setCollapsed(false));
    };

    wireSidePanel('charStudioSidebar', 'charSidebarCollapseBtn', 'charSidebarExpandRail');
    wireSidePanel('charStudioRosterCol', 'charRosterCollapseBtn', 'charRosterExpandRail');

    const highlightSelect = document.getElementById('poseHighlightAngleSelect');
    if (highlightSelect) {
      highlightSelect.addEventListener('change', () => {
        const deg = parseInt(highlightSelect.value, 10);
        if (Number.isFinite(deg)) {
          workingChar.viewAngle = ((deg % 360) + 360) % 360;
          updateCharacterStageUI();
        }
      });
    }

    const highlightPrev = document.getElementById('poseHighlightPrevBtn');
    if (highlightPrev) {
      highlightPrev.addEventListener('click', () => {
        const cur = Number(workingChar.viewAngle) || 0;
        workingChar.viewAngle = (cur - 15 + 360) % 360;
        updateCharacterStageUI();
      });
    }

    const highlightNext = document.getElementById('poseHighlightNextBtn');
    if (highlightNext) {
      highlightNext.addEventListener('click', () => {
        const cur = Number(workingChar.viewAngle) || 0;
        workingChar.viewAngle = (cur + 15) % 360;
        updateCharacterStageUI();
      });
    }
  }

  function updateCharacterStageUI() {
    const activeProject = store.getActiveProject();
    if (!activeProject) return;

    const clampPct = (v) => Math.max(20, Math.min(300, parseInt(v, 10) || 100));

    const cm = workingChar.heightCm || 178;
    const ftIn = cmToFtIn(cm);
    const category = getHeightCategory(cm);
    const legLength = clampPct(workingChar.legLength);
    const armLength = clampPct(workingChar.armLength);
    const headLength = clampPct(workingChar.headLength);
    const headWidth = clampPct(workingChar.headWidth);
    const neckLength = clampPct(workingChar.neckLength);
    const neckWidth = clampPct(workingChar.neckWidth);
    const earLength = clampPct(workingChar.earLength);
    const earWidth = clampPct(workingChar.earWidth);
    const upperArmLength = clampPct(workingChar.upperArmLength);
    const upperArmWidth = clampPct(workingChar.upperArmWidth);
    const forearmLength = clampPct(workingChar.forearmLength);
    const forearmWidth = clampPct(workingChar.forearmWidth);
    const handLength = clampPct(workingChar.handLength);
    const handWidth = clampPct(workingChar.handWidth);
    const chestSize = clampPct(workingChar.chestSize);
    const breastSize = clampPct(workingChar.breastSize);
    const waistSize = clampPct(workingChar.waistSize);
    const lowerAbdomenSize = clampPct(workingChar.lowerAbdomenSize);
    const hipSize = clampPct(workingChar.hipSize);
    const thighSize = clampPct(workingChar.thighSize);
    const calfSize = clampPct(workingChar.calfSize);
    const footSize = clampPct(workingChar.footSize);

    const skinColor = workingChar.skinColor || '#e5b899';
    const eyeColor = workingChar.eyeColor || '#3b82f6';
    const gender = String(workingChar.gender || 'male').toLowerCase() === 'female' ? 'female' : 'male';
    const viewAngle = normalizeAngle15(workingChar.viewAngle);
    workingChar.viewAngle = viewAngle;
    const angleLabel = getAngleLabel(viewAngle);

    // 1. Text readouts
    if (charHeightImperialDisplay) charHeightImperialDisplay.textContent = ftIn.text;
    if (charHeightMetricDisplay) charHeightMetricDisplay.textContent = `${cm} cm`;
    if (charHeightCategoryBadge) charHeightCategoryBadge.textContent = `${category} (${ftIn.text})`;
    if (charHeightSliderVal) charHeightSliderVal.textContent = `${cm} cm`;
    if (charLegLengthVal) charLegLengthVal.textContent = getLimbProportionLabel(legLength);
    if (charArmLengthVal) charArmLengthVal.textContent = getLimbProportionLabel(armLength);
    if (charViewAngleVal) charViewAngleVal.textContent = `${viewAngle}° (${angleLabel})`;
    if (charPoseLabel) charPoseLabel.textContent = `${angleLabel} • Hands at Sides • Neutral`;

    if (charHeadLengthVal) charHeadLengthVal.textContent = `${headLength}%`;
    if (charHeadWidthVal) charHeadWidthVal.textContent = `${headWidth}%`;
    if (charNeckLengthVal) charNeckLengthVal.textContent = `${neckLength}%`;
    if (charNeckWidthVal) charNeckWidthVal.textContent = `${neckWidth}%`;
    if (charEarLengthVal) charEarLengthVal.textContent = `${earLength}%`;
    if (charEarWidthVal) charEarWidthVal.textContent = `${earWidth}%`;
    if (charUpperArmLengthVal) charUpperArmLengthVal.textContent = `${upperArmLength}%`;
    if (charUpperArmWidthVal) charUpperArmWidthVal.textContent = `${upperArmWidth}%`;
    if (charForearmLengthVal) charForearmLengthVal.textContent = `${forearmLength}%`;
    if (charForearmWidthVal) charForearmWidthVal.textContent = `${forearmWidth}%`;
    if (charHandLengthVal) charHandLengthVal.textContent = `${handLength}%`;
    if (charHandWidthVal) charHandWidthVal.textContent = `${handWidth}%`;
    if (charChestSizeVal) charChestSizeVal.textContent = `${chestSize}%`;
    if (charBreastSizeVal) charBreastSizeVal.textContent = `${breastSize}%`;
    if (charWaistSizeVal) charWaistSizeVal.textContent = `${waistSize}%`;
    if (charLowerAbdomenSizeVal) charLowerAbdomenSizeVal.textContent = `${lowerAbdomenSize}%`;
    if (charHipSizeVal) charHipSizeVal.textContent = `${hipSize}%`;
    if (charThighSizeVal) charThighSizeVal.textContent = `${thighSize}%`;
    if (charCalfSizeVal) charCalfSizeVal.textContent = `${calfSize}%`;
    if (charFootSizeVal) charFootSizeVal.textContent = `${footSize}%`;

    if (charSkinColorHex) charSkinColorHex.textContent = skinColor.toUpperCase();
    if (charEyeColorHex) charEyeColorHex.textContent = eyeColor.toUpperCase();
    if (charStageZoomReadout) charStageZoomReadout.textContent = `${charStageZoom}%`;

    // 2. Sync Height, Angle, Leg, Arm & Detail Sliders and Inputs
    if (charViewAngleSlider && parseInt(charViewAngleSlider.value, 10) !== viewAngle) charViewAngleSlider.value = viewAngle;
    if (charHeightSlider && parseInt(charHeightSlider.value, 10) !== cm) charHeightSlider.value = cm;
    if (charHeightCmInput && parseInt(charHeightCmInput.value, 10) !== cm) charHeightCmInput.value = cm;
    if (charHeightFtInput && parseInt(charHeightFtInput.value, 10) !== ftIn.feet) charHeightFtInput.value = ftIn.feet;
    if (charHeightInInput && parseInt(charHeightInInput.value, 10) !== ftIn.inches) charHeightInInput.value = ftIn.inches;
    if (charLegLengthSlider && parseInt(charLegLengthSlider.value, 10) !== legLength) charLegLengthSlider.value = legLength;
    if (charArmLengthSlider && parseInt(charArmLengthSlider.value, 10) !== armLength) charArmLengthSlider.value = armLength;

    if (charHeadLengthSlider && parseInt(charHeadLengthSlider.value, 10) !== headLength) charHeadLengthSlider.value = headLength;
    if (charHeadWidthSlider && parseInt(charHeadWidthSlider.value, 10) !== headWidth) charHeadWidthSlider.value = headWidth;
    if (charNeckLengthSlider && parseInt(charNeckLengthSlider.value, 10) !== neckLength) charNeckLengthSlider.value = neckLength;
    if (charNeckWidthSlider && parseInt(charNeckWidthSlider.value, 10) !== neckWidth) charNeckWidthSlider.value = neckWidth;
    if (charEarLengthSlider && parseInt(charEarLengthSlider.value, 10) !== earLength) charEarLengthSlider.value = earLength;
    if (charEarWidthSlider && parseInt(charEarWidthSlider.value, 10) !== earWidth) charEarWidthSlider.value = earWidth;
    if (charUpperArmLengthSlider && parseInt(charUpperArmLengthSlider.value, 10) !== upperArmLength) charUpperArmLengthSlider.value = upperArmLength;
    if (charUpperArmWidthSlider && parseInt(charUpperArmWidthSlider.value, 10) !== upperArmWidth) charUpperArmWidthSlider.value = upperArmWidth;
    if (charForearmLengthSlider && parseInt(charForearmLengthSlider.value, 10) !== forearmLength) charForearmLengthSlider.value = forearmLength;
    if (charForearmWidthSlider && parseInt(charForearmWidthSlider.value, 10) !== forearmWidth) charForearmWidthSlider.value = forearmWidth;
    if (charHandLengthSlider && parseInt(charHandLengthSlider.value, 10) !== handLength) charHandLengthSlider.value = handLength;
    if (charHandWidthSlider && parseInt(charHandWidthSlider.value, 10) !== handWidth) charHandWidthSlider.value = handWidth;
    if (charChestSizeSlider && parseInt(charChestSizeSlider.value, 10) !== chestSize) charChestSizeSlider.value = chestSize;
    if (charBreastSizeSlider && parseInt(charBreastSizeSlider.value, 10) !== breastSize) charBreastSizeSlider.value = breastSize;
    if (charWaistSizeSlider && parseInt(charWaistSizeSlider.value, 10) !== waistSize) charWaistSizeSlider.value = waistSize;
    if (charLowerAbdomenSizeSlider && parseInt(charLowerAbdomenSizeSlider.value, 10) !== lowerAbdomenSize) charLowerAbdomenSizeSlider.value = lowerAbdomenSize;
    if (charHipSizeSlider && parseInt(charHipSizeSlider.value, 10) !== hipSize) charHipSizeSlider.value = hipSize;
    if (charThighSizeSlider && parseInt(charThighSizeSlider.value, 10) !== thighSize) charThighSizeSlider.value = thighSize;
    if (charCalfSizeSlider && parseInt(charCalfSizeSlider.value, 10) !== calfSize) charCalfSizeSlider.value = calfSize;
    if (charFootSizeSlider && parseInt(charFootSizeSlider.value, 10) !== footSize) charFootSizeSlider.value = footSize;

    // Sync Gender Toggle
    if (charBaseGenderToggle) {
      charBaseGenderToggle.querySelectorAll('.gender-toggle-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gender === gender);
      });
    }

    // Sync Character Art Style Toggle & Badge
    const artStyle = workingChar.artStyle || 'european_bd';
    const artStyleMeta = {
      european_bd: { badge: 'European BD Style', desc: 'Ligne Claire Ink' },
      webcomic: { badge: 'Webcomic Style', desc: 'Expressive & Stylized' },
      noir_ink: { badge: 'Graphic Noir Style', desc: 'High-Contrast Ink' }
    }[artStyle] || { badge: 'European BD Style', desc: 'Ligne Claire Ink' };
    if (charArtStyleToggle) {
      charArtStyleToggle.querySelectorAll('.art-style-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.artStyle === artStyle);
      });
    }
    if (charArtStyleBadge) charArtStyleBadge.textContent = artStyleMeta.badge;
    if (charArtStyleDesc) charArtStyleDesc.textContent = artStyleMeta.desc;

    // Sync Skin & Eye Color Pickers and Swatches
    if (charSkinColorPicker && charSkinColorPicker.value.toLowerCase() !== skinColor.toLowerCase()) {
      charSkinColorPicker.value = skinColor;
    }
    if (charSkinColorSwatches) {
      charSkinColorSwatches.querySelectorAll('.color-swatch').forEach(s => {
        s.classList.toggle('active', s.dataset.color.toLowerCase() === skinColor.toLowerCase());
      });
    }

    if (charEyeColorPicker && charEyeColorPicker.value.toLowerCase() !== eyeColor.toLowerCase()) {
      charEyeColorPicker.value = eyeColor;
    }
    if (charEyeColorSwatches) {
      charEyeColorSwatches.querySelectorAll('.color-swatch').forEach(s => {
        s.classList.toggle('active', s.dataset.color.toLowerCase() === eyeColor.toLowerCase());
      });
    }

    // Sync Hair Styling & Hair Color
    const hairStyle = workingChar.hairStyle !== undefined ? workingChar.hairStyle : (gender === 'female' ? 'guinevere_braids' : 'knightly_waves');
    const hairColor = workingChar.hairColor || (gender === 'female' ? '#9c431b' : '#3a261a');
    workingChar.hairStyle = hairStyle;
    workingChar.hairColor = hairColor;

    if (charHairColorPicker && charHairColorPicker.value.toLowerCase() !== hairColor.toLowerCase()) {
      charHairColorPicker.value = hairColor;
    }
    if (charHairColorHex) charHairColorHex.textContent = hairColor.toUpperCase();

    const activeHairObj = HAIR_STYLE_CATALOG.find(item => item.id === hairStyle);
    if (charActiveHairNameLabel) {
      charActiveHairNameLabel.textContent = activeHairObj ? `${activeHairObj.name} (${activeHairObj.setting})` : 'Custom Style';
    }
    if (charHairStyleBadge) {
      charHairStyleBadge.textContent = activeHairObj ? activeHairObj.badge : '';
    }
    if (charHairStyleGrid) {
      charHairStyleGrid.querySelectorAll('.hair-style-card').forEach(card => {
        card.classList.toggle('active', card.dataset.styleId === hairStyle);
      });
    }
    if (charHairColorSwatches) {
      charHairColorSwatches.querySelectorAll('.color-swatch').forEach(s => {
        s.classList.toggle('active', s.dataset.color.toLowerCase() === hairColor.toLowerCase());
      });
    }

    // Sync Clothing Styling & Garment Colors
    const clothingStyle = workingChar.clothingStyle !== undefined ? workingChar.clothingStyle : (gender === 'female' ? 'bliaut_and_surcoat' : 'cotte_surcoat_nobleman');
    const clothingColor = workingChar.clothingColor || (gender === 'female' ? '#1e3a8a' : '#831843');
    const clothingSecondaryColor = workingChar.clothingSecondaryColor || (gender === 'female' ? '#f59e0b' : '#eab308');
    workingChar.clothingStyle = clothingStyle;
    workingChar.clothingColor = clothingColor;
    workingChar.clothingSecondaryColor = clothingSecondaryColor;

    if (charClothingColorPicker && charClothingColorPicker.value.toLowerCase() !== clothingColor.toLowerCase()) {
      charClothingColorPicker.value = clothingColor;
    }
    if (charClothingColorHex) charClothingColorHex.textContent = clothingColor.toUpperCase();

    if (charClothingSecondaryPicker && charClothingSecondaryPicker.value.toLowerCase() !== clothingSecondaryColor.toLowerCase()) {
      charClothingSecondaryPicker.value = clothingSecondaryColor;
    }
    if (charClothingSecondaryHex) charClothingSecondaryHex.textContent = clothingSecondaryColor.toUpperCase();

    const activeClothingObj = CLOTHING_STYLE_CATALOG.find(item => item.id === clothingStyle);
    if (charActiveClothingNameLabel) {
      charActiveClothingNameLabel.textContent = activeClothingObj ? `Attire: ${activeClothingObj.name}` : 'Attire: Custom';
    }
    if (charClothingStyleBadge) {
      charClothingStyleBadge.textContent = activeClothingObj ? activeClothingObj.badge : '';
    }
    if (charClothingStyleGrid) {
      charClothingStyleGrid.querySelectorAll('.clothing-style-card').forEach(card => {
        card.classList.toggle('active', card.dataset.clothingId === clothingStyle);
      });
    }
    if (charClothingColorSwatches) {
      charClothingColorSwatches.querySelectorAll('.color-swatch').forEach(s => {
        s.classList.toggle('active', s.dataset.color.toLowerCase() === clothingColor.toLowerCase());
      });
    }
    if (charClothingSecondarySwatches) {
      charClothingSecondarySwatches.querySelectorAll('.color-swatch').forEach(s => {
        s.classList.toggle('active', s.dataset.color.toLowerCase() === clothingSecondaryColor.toLowerCase());
      });
    }

    // 3. Highlight Preset Chip if exact match
    if (charHeightPresetChips) {
      charHeightPresetChips.querySelectorAll('.chip-btn').forEach(chip => {
        const chipCm = parseInt(chip.dataset.cm, 10);
        chip.classList.toggle('active', chipCm === cm);
      });
    }

    // 4. Update Stage Figure Height & Zoom Scaling Proportional to Ruler (240cm max)
    const zoomScale = charStageZoom / 100;
    const viewportBaseH = (charStageViewport && charStageViewport.clientHeight > 220)
      ? (charStageViewport.clientHeight - 48)
      : 640;
    const scaledStageH = Math.round(Math.max(560, viewportBaseH) * zoomScale);

    if (charHeightStage) {
      if (charStageZoom !== 100) {
        charHeightStage.style.height = `${scaledStageH}px`;
        charHeightStage.style.minHeight = `${scaledStageH}px`;
      } else {
        charHeightStage.style.height = '';
        charHeightStage.style.minHeight = '';
      }
    }

    const stageHeightPx = (charHeightStage && charHeightStage.clientHeight > 200) ? charHeightStage.clientHeight : scaledStageH;
    const figureHeightPx = Math.max(120, Math.min(Math.round(stageHeightPx * 0.98), Math.round((cm / 240) * stageHeightPx)));
    const figureWidthPx = Math.round(250 * zoomScale);

    if (charFigureContainer) {
      charFigureContainer.style.height = `${figureHeightPx}px`;
      charFigureContainer.style.width = `${figureWidthPx}px`;
    }

    // 5. Update Floating Height Tag Badge
    if (charFigureTagBadge) {
      charFigureTagBadge.textContent = `${ftIn.text} (${cm} cm)`;
    }

    // 6. Update Nameplate
    const displayName = (workingChar.name || '').trim() || 'New Character';
    const genderLabel = gender === 'female' ? 'Female Model' : 'Male Model';
    if (charNameplateName) charNameplateName.textContent = displayName;
    if (charNameplateMeta) {
      charNameplateMeta.textContent = `${genderLabel} • ${ftIn.text} • ${viewAngle}° (${angleLabel})`;
    }

    // 7. Render European Graphic Novel 2D Model SVG
    const showGuides = toggleHeadGuidesCheckbox ? toggleHeadGuidesCheckbox.checked : true;
    if (charFigureContainer) {
      charFigureContainer.innerHTML = getCharacterMannequinSvg(workingChar, workingChar.themeColor || '#6366f1', showGuides, viewAngle);
    }

    // 8. Update Topbar pill
    if (charStudioActivePill) {
      charStudioActivePill.textContent = `Editing: ${displayName}`;
    }

    // 9. Average Ghost Visibility
    if (charReferenceGhost) {
      const showGhost = toggleAverageShadowCheckbox ? toggleAverageShadowCheckbox.checked : true;
      charReferenceGhost.classList.toggle('hidden-ghost', !showGhost);
    }

    // 10. Delete Button in sidebar
    if (deleteCurrentCharBtn) {
      deleteCurrentCharBtn.hidden = !workingChar.id;
    }

    // 11. If Character Sheet is open, keep all 24 angle cards live-synced
    if (charStudioStageMode === 'sheet') {
      renderCharacterSheet();
    }

    // 12. Sync Distinctive Features Editor UI & badge
    renderDistinctiveFeaturesEditor();

    // 13. Sync Facial Features Editor controls
    syncFacialFeaturesUI();

    // 14. Sync Moveable Stance controls
    syncStanceUI();
  }

  function renderCharacterSheet() {
    if (!charSheetAnglesGrid) return;

    const displayName = (workingChar.name || '').trim() || 'New Character';
    const gender = String(workingChar.gender || 'male').toLowerCase() === 'female' ? 'Female' : 'Male';
    const cm = workingChar.heightCm || 178;
    const ftIn = cmToFtIn(cm);
    const activeAngle = normalizeAngle15(workingChar.viewAngle);

    if (charSheetTitleName) {
      charSheetTitleName.textContent = `Pose Creator: ${displayName}`;
    }
    if (charSheetSpecsSubtitle) {
      const formatArmSummary = (label, armPrefix, elbowPrefix) => {
        const parts = [
          ['Flex', `${armPrefix}Flexion`],
          ['Ext', `${armPrefix}Extension`],
          ['Abd', `${armPrefix}Abduction`],
          ['Add', `${armPrefix}Adduction`],
          ['E-Flex', `${elbowPrefix}Flexion`],
          ['E-Ext', `${elbowPrefix}Extension`],
          ['Pron', `${elbowPrefix}Pronation`],
          ['Sup', `${elbowPrefix}Supination`]
        ]
          .map(([shortName, key]) => {
            const val = Number(workingChar[key]) || 0;
            return val ? `${shortName} ${val}°` : '';
          })
          .filter(Boolean);
        return parts.length ? `${label}: ${parts.join(', ')}` : '';
      };
      const armSummaries = [
        formatArmSummary('L', 'leftArm', 'leftElbow'),
        formatArmSummary('R', 'rightArm', 'rightElbow')
      ].filter(Boolean);
      const poseDesc = armSummaries.length ? armSummaries.join(' • ') : 'Resting Stance (0°)';
      charSheetSpecsSubtitle.textContent = `${gender} Base Model • ${ftIn.text} (${cm} cm) • ${poseDesc} • 24 Turnaround Views (0°–345° in 15° increments)`;
    }

    const highlightSelect = document.getElementById('poseHighlightAngleSelect');
    if (highlightSelect) {
      if (highlightSelect.options.length === 0) {
        CHARACTER_SHEET_ANGLES.forEach(deg => {
          const opt = document.createElement('option');
          opt.value = String(deg);
          opt.textContent = `${deg}° — ${getAngleLabel(deg)}`;
          highlightSelect.appendChild(opt);
        });
      }
      highlightSelect.value = String(activeAngle);
    }

    const highlightBadge = document.getElementById('poseHighlightAngleBadge');
    if (highlightBadge) {
      highlightBadge.textContent = `${activeAngle}° — ${getAngleLabel(activeAngle)}`;
    }

    const highlightBox = document.getElementById('poseHighlightFigureBox');
    if (highlightBox) {
      highlightBox.innerHTML = getCharacterMannequinSvg(workingChar, workingChar.themeColor || '#6366f1', false, activeAngle);
    }

    if (charSheetFilterPills) {
      charSheetFilterPills.querySelectorAll('.chip-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.sheetFilter === charSheetFilter);
      });
    }

    const filteredAngles = CHARACTER_SHEET_ANGLES.filter(deg => {
      if (charSheetFilter === 'all') return true;
      return getAngleCategory(deg) === charSheetFilter;
    });

    charSheetAnglesGrid.innerHTML = '';

    filteredAngles.forEach(deg => {
      const card = document.createElement('div');
      const isSelected = deg === activeAngle;
      card.className = `char-sheet-angle-card ${isSelected ? 'active-angle' : ''}`;
      card.dataset.angle = deg;
      const label = getAngleLabel(deg);

      card.innerHTML = `
        <div class="char-sheet-card-header">
          <span class="char-sheet-deg-badge">${deg}°</span>
          <span class="char-sheet-view-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
        </div>
        <div class="char-sheet-figure-box">
          ${getCharacterMannequinSvg(workingChar, workingChar.themeColor || '#6366f1', false, deg)}
        </div>
        <div class="char-sheet-card-footer">
          <span>Standing • Neutral</span>
          <span class="char-sheet-inspect-hint">View on Stage →</span>
        </div>
      `;

      card.addEventListener('click', (e) => {
        workingChar.viewAngle = deg;
        if (e.target.closest('.char-sheet-inspect-hint')) {
          setStageMode('single');
          return;
        }
        updateCharacterStageUI();
      });

      card.addEventListener('dblclick', () => {
        workingChar.viewAngle = deg;
        setStageMode('single');
      });

      charSheetAnglesGrid.appendChild(card);
    });
  }

  let rosterSearchQuery = '';
  let rosterPageFilterVal = 'all';
  let rosterPanelFilterVal = 'all';
  let rosterGroupByPagePanel = true;
  const collapsedRosterGroups = new Set();

  function formatCharPagePanelLabel(char) {
    const pNum = Number(char?.pageNumber);
    const panNum = Number(char?.panelNumber);
    if (pNum > 0 && panNum > 0) return `Page ${pNum} • Panel ${panNum}`;
    if (pNum > 0) return `Page ${pNum}`;
    return 'Unassigned';
  }

  function populatePagePanelSelects(pageSel, panelSel, activeProject, characters, isFilterMode) {
    const pages = activeProject?.pages || [];
    const pageNums = new Set(pages.map(p => Number(p.pageNumber)).filter(n => n > 0));
    (characters || []).forEach(c => {
      if (Number(c.pageNumber) > 0) pageNums.add(Number(c.pageNumber));
    });
    const sortedPages = Array.from(pageNums).sort((a, b) => a - b);

    if (pageSel) {
      const prev = pageSel.value;
      const headOpts = isFilterMode
        ? '<option value="all">All Pages</option><option value="unassigned">Unassigned</option>'
        : '<option value="">Unassigned</option>';
      pageSel.innerHTML = headOpts + sortedPages.map(n => `<option value="${n}">Page ${n}</option>`).join('');
      if (Array.from(pageSel.options).some(o => o.value === prev)) {
        pageSel.value = prev;
      } else {
        pageSel.value = isFilterMode ? 'all' : '';
      }
    }

    if (panelSel) {
      const prevPanel = panelSel.value;
      const selPageNum = Number(pageSel?.value);
      let maxPanels = 0;
      if (selPageNum > 0) {
        const pg = pages.find(p => Number(p.pageNumber) === selPageNum);
        maxPanels = pg?.panels?.length || 0;
        (characters || []).forEach(c => {
          if (Number(c.pageNumber) === selPageNum && Number(c.panelNumber) > maxPanels) {
            maxPanels = Number(c.panelNumber);
          }
        });
      } else {
        pages.forEach(p => { maxPanels = Math.max(maxPanels, p.panels?.length || 0); });
        (characters || []).forEach(c => { maxPanels = Math.max(maxPanels, Number(c.panelNumber) || 0); });
      }
      if (!isFilterMode && selPageNum > 0 && maxPanels === 0) maxPanels = 6;

      const headOpt = isFilterMode ? '<option value="all">All Panels</option>' : '<option value="">Any Panel</option>';
      const panelOpts = Array.from({ length: maxPanels }, (_, idx) => {
        const n = idx + 1;
        return `<option value="${n}">Panel ${n}</option>`;
      }).join('');
      panelSel.innerHTML = headOpt + panelOpts;
      if (Array.from(panelSel.options).some(o => o.value === prevPanel)) {
        panelSel.value = prevPanel;
      } else {
        panelSel.value = isFilterMode ? 'all' : '';
      }
    }
  }

  function buildRosterCardEl(char) {
    const isActive = (workingChar && workingChar.id === char.id);
    const card = document.createElement('div');
    card.className = `char-roster-card ${isActive ? 'active' : ''}`;
    card.dataset.charId = char.id;

    const ftIn = cmToFtIn(char.heightCm);
    const skinFill = char.skinColor || '#e5b899';
    const eyeFill = char.eyeColor || '#3b82f6';
    const genderText = String(char.gender || 'male').toLowerCase() === 'female' ? 'Female' : 'Male';
    const verBadge = char.versionLabel ? `<span class="roster-version-badge">${escapeHtml(char.versionLabel)}</span>` : '';
    const locPill = `<span class="roster-folder-pill">${escapeHtml(formatCharPagePanelLabel(char))}</span>`;
    const displayTitle = char.characterGroup || char.name || 'Character';

    card.innerHTML = `
      <div class="roster-card-avatar" style="border-color: ${char.themeColor || 'var(--accent-primary)'};">
        <svg viewBox="0 0 100 100" width="24" height="24">
          <circle cx="50" cy="46" r="28" fill="${skinFill}" stroke="#1a1614" stroke-width="4"/>
          <circle cx="40" cy="44" r="3.5" fill="${eyeFill}"/>
          <circle cx="60" cy="44" r="3.5" fill="${eyeFill}"/>
          <line x1="42" y1="60" x2="58" y2="60" stroke="#1a1614" stroke-width="3" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="roster-card-body">
        <div class="roster-card-name">${escapeHtml(displayTitle)}${verBadge}</div>
        <div class="roster-card-meta">
          ${locPill}
          <span>${genderText}</span>
          <span>•</span>
          <span class="roster-card-height">${ftIn.text}</span>
        </div>
      </div>
      <button type="button" class="roster-card-del-btn" title="Delete ${escapeHtml(char.name)}" aria-label="Delete character">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
        </svg>
      </button>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.roster-card-del-btn')) {
        e.stopPropagation();
        confirmDeleteCharacter(char);
        return;
      }
      loadCharacterIntoEditor(char);
      renderCharacterRoster();
    });

    return card;
  }

  function renderCharacterRoster() {
    const activeProject = store.getActiveProject();
    if (!activeProject || !charRosterList) return;

    const allCharacters = store.getCharacters(activeProject.id);
    const pageFilterSel = document.getElementById('rosterPageFilter');
    const panelFilterSel = document.getElementById('rosterPanelFilter');
    populatePagePanelSelects(pageFilterSel, panelFilterSel, activeProject, allCharacters, true);
    rosterPageFilterVal = pageFilterSel?.value || 'all';
    rosterPanelFilterVal = panelFilterSel?.value || 'all';

    charRosterList.innerHTML = '';

    if (charRosterTotalBadge) {
      charRosterTotalBadge.textContent = allCharacters.length;
    }
    if (charStudioRosterCount) {
      charStudioRosterCount.textContent = `${allCharacters.length} Saved`;
    }

    if (allCharacters.length === 0) {
      charRosterList.innerHTML = `
        <div style="padding: 1.5rem 0.5rem; text-align: center; color: var(--text-dim); font-size: 0.75rem;">
          <p>No characters saved yet.</p>
          <span style="font-size: 0.68rem;">Configure character specs on the left and click "Save Character" or "+ Save As New Version".</span>
        </div>
      `;
      return;
    }

    const q = rosterSearchQuery.trim().toLowerCase();
    const filtered = allCharacters.filter(c => {
      const cPage = Number(c.pageNumber) || 0;
      const cPanel = Number(c.panelNumber) || 0;
      if (rosterPageFilterVal === 'unassigned') {
        if (cPage > 0) return false;
      } else if (rosterPageFilterVal !== 'all') {
        if (cPage !== Number(rosterPageFilterVal)) return false;
      }
      if (rosterPanelFilterVal !== 'all') {
        if (cPanel !== Number(rosterPanelFilterVal)) return false;
      }
      if (!q) return true;
      const locLabel = formatCharPagePanelLabel(c);
      const hay = `${c.name || ''} ${c.characterGroup || ''} ${c.versionLabel || ''} ${locLabel} ${c.tags || ''}`.toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      charRosterList.innerHTML = `
        <div style="padding: 1.2rem 0.5rem; text-align: center; color: var(--text-dim); font-size: 0.74rem;">
          No saved characters match your filter.
        </div>
      `;
      return;
    }

    if (!rosterGroupByPagePanel) {
      filtered.forEach(char => charRosterList.appendChild(buildRosterCardEl(char)));
      return;
    }

    const groups = new Map();
    filtered.forEach(char => {
      const pNum = Number(char.pageNumber) || 0;
      const panNum = Number(char.panelNumber) || 0;
      const gKey = pNum > 0
        ? (panNum > 0 ? `Page ${pNum} • Panel ${panNum}` : `Page ${pNum} • Any Panel`)
        : 'Unassigned';
      if (!groups.has(gKey)) {
        groups.set(gKey, { pNum: pNum || Number.MAX_SAFE_INTEGER, panNum, items: [] });
      }
      groups.get(gKey).items.push(char);
    });

    const sortedEntries = Array.from(groups.entries()).sort((a, b) => {
      if (a[1].pNum !== b[1].pNum) return a[1].pNum - b[1].pNum;
      return a[1].panNum - b[1].panNum;
    });

    sortedEntries.forEach(([groupName, groupData]) => {
      const items = groupData.items;
      const block = document.createElement('div');
      block.className = 'roster-group-block';
      const isCollapsed = collapsedRosterGroups.has(groupName);

      const header = document.createElement('div');
      header.className = 'roster-group-header';
      header.innerHTML = `
        <span>${isCollapsed ? '▸' : '▾'} ${escapeHtml(groupName)}</span>
        <span class="roster-group-count">${items.length} character${items.length === 1 ? '' : 's'}</span>
      `;
      header.addEventListener('click', () => {
        if (collapsedRosterGroups.has(groupName)) collapsedRosterGroups.delete(groupName);
        else collapsedRosterGroups.add(groupName);
        renderCharacterRoster();
      });
      block.appendChild(header);

      if (!isCollapsed) {
        items.forEach(char => block.appendChild(buildRosterCardEl(char)));
      }
      charRosterList.appendChild(block);
    });
  }

  function setupRosterOrganizationHandlers() {
    const searchInput = document.getElementById('rosterSearchInput');
    const pageFilter = document.getElementById('rosterPageFilter');
    const panelFilter = document.getElementById('rosterPanelFilter');
    const groupToggleBtn = document.getElementById('rosterGroupToggleBtn');
    const openSaveVerBtn = document.getElementById('rosterSaveVersionBtn');
    const saveBox = document.getElementById('charVersionSaveBox');
    const confirmVerBtn = document.getElementById('confirmSaveVersionBtn');
    const cancelVerBtn = document.getElementById('cancelSaveVersionBtn');
    const groupInput = document.getElementById('versionGroupInput');
    const labelInput = document.getElementById('versionLabelInput');
    const pageSel = document.getElementById('versionPageSelect');
    const panelSel = document.getElementById('versionPanelSelect');
    const tagsInput = document.getElementById('versionTagsInput');

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        rosterSearchQuery = searchInput.value;
        renderCharacterRoster();
      });
    }

    if (pageFilter) {
      pageFilter.addEventListener('change', () => {
        rosterPageFilterVal = pageFilter.value;
        const activeProject = store.getActiveProject();
        if (activeProject) {
          populatePagePanelSelects(pageFilter, panelFilter, activeProject, store.getCharacters(activeProject.id), true);
        }
        renderCharacterRoster();
      });
    }

    if (panelFilter) {
      panelFilter.addEventListener('change', () => {
        rosterPanelFilterVal = panelFilter.value;
        renderCharacterRoster();
      });
    }

    if (groupToggleBtn) {
      groupToggleBtn.addEventListener('click', () => {
        rosterGroupByPagePanel = !rosterGroupByPagePanel;
        groupToggleBtn.classList.toggle('active', rosterGroupByPagePanel);
        groupToggleBtn.querySelector('span').textContent = rosterGroupByPagePanel ? 'By Page/Panel' : 'Flat List';
        renderCharacterRoster();
      });
    }

    if (pageSel) {
      pageSel.addEventListener('change', () => {
        const activeProject = store.getActiveProject();
        if (activeProject) {
          populatePagePanelSelects(pageSel, panelSel, activeProject, store.getCharacters(activeProject.id), false);
        }
      });
    }

    if (openSaveVerBtn && saveBox) {
      openSaveVerBtn.addEventListener('click', () => {
        saveBox.hidden = !saveBox.hidden;
        if (!saveBox.hidden) {
          const activeProject = store.getActiveProject();
          const chars = activeProject ? store.getCharacters(activeProject.id) : [];
          if (groupInput) groupInput.value = workingChar.characterGroup || workingChar.name || 'Character';
          if (labelInput) labelInput.value = '';
          if (activeProject) {
            populatePagePanelSelects(pageSel, panelSel, activeProject, chars, false);
          }
          if (pageSel) pageSel.value = workingChar.pageNumber ? String(workingChar.pageNumber) : '';
          if (activeProject) {
            populatePagePanelSelects(pageSel, panelSel, activeProject, chars, false);
          }
          if (panelSel) panelSel.value = workingChar.panelNumber ? String(workingChar.panelNumber) : '';
          if (tagsInput) tagsInput.value = workingChar.tags || '';
          if (labelInput) labelInput.focus();
        }
      });
    }

    if (cancelVerBtn && saveBox) {
      cancelVerBtn.addEventListener('click', () => {
        saveBox.hidden = true;
      });
    }

    if (confirmVerBtn && saveBox) {
      confirmVerBtn.addEventListener('click', () => {
        const activeProject = store.getActiveProject();
        if (!activeProject) return;
        const baseGroup = (groupInput?.value || workingChar.characterGroup || workingChar.name || 'Character').trim();
        const verLabel = (labelInput?.value || '').trim() || `v${(store.getCharacters(activeProject.id).length + 1)}`;
        const pageNumber = pageSel?.value ? parseInt(pageSel.value, 10) : null;
        const panelNumber = (pageNumber && panelSel?.value) ? parseInt(panelSel.value, 10) : null;
        const tags = (tagsInput?.value || '').trim();

        const cloned = JSON.parse(JSON.stringify(workingChar));
        delete cloned.previewExpression;
        cloned.id = generateId('char');
        cloned.characterGroup = baseGroup;
        cloned.versionLabel = verLabel;
        cloned.pageNumber = pageNumber;
        cloned.panelNumber = panelNumber;
        cloned.tags = tags;
        cloned.name = `${baseGroup} (${verLabel})`;

        const saved = store.saveCharacter(activeProject.id, cloned);
        if (saved) {
          workingChar = JSON.parse(JSON.stringify(saved));
          saveBox.hidden = true;
          updateCharacterStageUI();
          renderCharacterRoster();
          showToast(`Saved "${saved.name}" under ${formatCharPagePanelLabel(saved)} ✓`, 'success');
        }
      });
    }
  }

  function renderCharacterLineup() {
    const activeProject = store.getActiveProject();
    if (!activeProject || !charLineupContainer) return;

    const characters = store.getCharacters(activeProject.id);
    charLineupContainer.innerHTML = '';

    if (characters.length === 0) {
      charLineupContainer.innerHTML = `
        <div style="color: var(--text-dim); text-align: center; margin-bottom: 2rem;">
          <p>No characters in roster yet.</p>
          <span style="font-size: 0.75rem;">Create characters to view side-by-side height comparisons.</span>
        </div>
      `;
      return;
    }

    const stageHeightPx = (charHeightStage && charHeightStage.clientHeight > 200) ? charHeightStage.clientHeight : 640;

    characters.forEach((char) => {
      const item = document.createElement('div');
      item.className = `char-lineup-item ${workingChar && workingChar.id === char.id ? 'active' : ''}`;
      item.title = `Click to edit ${char.name}`;

      const cm = char.heightCm || 178;
      const ftIn = cmToFtIn(cm);
      const figureHeightPx = Math.max(120, Math.min(Math.round(stageHeightPx * 0.98), Math.round((cm / 240) * stageHeightPx)));

      item.innerHTML = `
        <span class="lineup-height-marker">${ftIn.text} (${cm}cm)</span>
        <div class="lineup-figure-wrapper" style="height: ${figureHeightPx}px;">
          ${getCharacterMannequinSvg(char, char.themeColor || '#6366f1', false)}
        </div>
        <div class="lineup-nameplate">${escapeHtml(char.name)}</div>
      `;

      item.addEventListener('click', () => {
        loadCharacterIntoEditor(char);
        setStageMode('single');
      });

      charLineupContainer.appendChild(item);
    });
  }

  function setStageMode(mode) {
    charStudioStageMode = mode;
    if (stageModeSingleBtn) stageModeSingleBtn.classList.toggle('active', mode === 'single');
    if (stageModeLineupBtn) stageModeLineupBtn.classList.toggle('active', mode === 'lineup');
    if (stageModeSheetBtn) stageModeSheetBtn.classList.toggle('active', mode === 'sheet');
    if (topCharacterSheetBtn) topCharacterSheetBtn.classList.toggle('active', mode === 'sheet');

    if (mode === 'sheet') {
      if (charStageViewport) charStageViewport.hidden = true;
      if (charStageZoomControls) charStageZoomControls.hidden = true;
      if (charStageGuideToggles) charStageGuideToggles.hidden = true;
      if (characterSheetSection) characterSheetSection.hidden = false;
      updateCharacterStageUI();
    } else if (mode === 'lineup') {
      if (characterSheetSection) characterSheetSection.hidden = true;
      if (charStageViewport) charStageViewport.hidden = false;
      if (charStageZoomControls) charStageZoomControls.hidden = false;
      if (charStageGuideToggles) charStageGuideToggles.hidden = false;
      if (charActiveFigureWrapper) charActiveFigureWrapper.hidden = true;
      if (charReferenceGhost) charReferenceGhost.hidden = true;
      if (charLineupContainer) {
        charLineupContainer.hidden = false;
        renderCharacterLineup();
      }
    } else {
      if (characterSheetSection) characterSheetSection.hidden = true;
      if (charStageViewport) charStageViewport.hidden = false;
      if (charStageZoomControls) charStageZoomControls.hidden = false;
      if (charStageGuideToggles) charStageGuideToggles.hidden = false;
      if (charActiveFigureWrapper) charActiveFigureWrapper.hidden = false;
      if (charReferenceGhost) charReferenceGhost.hidden = false;
      if (charLineupContainer) charLineupContainer.hidden = true;
      updateCharacterStageUI();
    }
  }

  function stepCharacterAngle(deltaDeg) {
    const current = normalizeAngle15(workingChar.viewAngle);
    workingChar.viewAngle = normalizeAngle15(current + deltaDeg);
    updateCharacterStageUI();
  }

  function loadCharacterIntoEditor(char) {
    if (!char) {
      workingChar = createDefaultCharacter('male');
    } else {
      const isFemale = String(char.gender || (char.name === 'Female' ? 'female' : 'male')).toLowerCase().includes('female');
      workingChar = {
        ...createDefaultCharacter(isFemale ? 'female' : 'male'),
        ...JSON.parse(JSON.stringify(char)),
        gender: isFemale ? 'female' : 'male',
        legLength: parseInt(char.legLength, 10) || 100,
        armLength: parseInt(char.armLength, 10) || 100,
        headLength: parseInt(char.headLength, 10) || 100,
        headWidth: parseInt(char.headWidth, 10) || 100,
        neckLength: parseInt(char.neckLength, 10) || 100,
        neckWidth: parseInt(char.neckWidth, 10) || 100,
        earLength: parseInt(char.earLength, 10) || 100,
        earWidth: parseInt(char.earWidth, 10) || 100,
        upperArmLength: parseInt(char.upperArmLength, 10) || 100,
        upperArmWidth: parseInt(char.upperArmWidth, 10) || 100,
        forearmLength: parseInt(char.forearmLength, 10) || 100,
        forearmWidth: parseInt(char.forearmWidth, 10) || 100,
        handLength: parseInt(char.handLength, 10) || 100,
        handWidth: parseInt(char.handWidth, 10) || 100,
        chestSize: parseInt(char.chestSize, 10) || 100,
        breastSize: parseInt(char.breastSize, 10) || 100,
        waistSize: parseInt(char.waistSize, 10) || 100,
        lowerAbdomenSize: parseInt(char.lowerAbdomenSize, 10) || 100,
        hipSize: parseInt(char.hipSize, 10) || 100,
        thighSize: parseInt(char.thighSize, 10) || 100,
        calfSize: parseInt(char.calfSize, 10) || 100,
        footSize: parseInt(char.footSize, 10) || 100,
        skinColor: char.skinColor || (isFemale ? '#f3cfb6' : '#e5b899'),
        eyeColor: char.eyeColor || (isFemale ? '#3b82f6' : '#5c4033'),
        hairStyle: char.hairStyle !== undefined ? char.hairStyle : (isFemale ? 'guinevere_braids' : 'knightly_waves'),
        hairColor: char.hairColor || (isFemale ? '#9c431b' : '#3a261a'),
        viewAngle: normalizeAngle15(char.viewAngle)
      };
    }

    if (charNameInput) charNameInput.value = workingChar.name || '';
    if (charArchetypeSelect) charArchetypeSelect.value = workingChar.archetype || 'athletic';

    const color = workingChar.themeColor || '#6366f1';
    if (charThemeColorPicker) charThemeColorPicker.value = color;
    if (charThemeColorSwatches) {
      charThemeColorSwatches.querySelectorAll('.color-swatch').forEach(swatch => {
        swatch.classList.toggle('active', swatch.dataset.color.toLowerCase() === color.toLowerCase());
      });
    }

    renderHairLibrary();
    renderClothingLibrary();
    updateCharacterStageUI();
    renderCharacterRoster();
  }

  async function generateCharacterAssetCard(character, project) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');

      // Card Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, 560);
      bgGrad.addColorStop(0, '#0d1117');
      bgGrad.addColorStop(1, '#161e2e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 400, 560);

      // Accent border
      const themeColor = character.themeColor || '#6366f1';
      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 392, 552);

      // Inner subtle border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(10, 10, 380, 540);

      // Header Tag: Base Model Pill
      const genderUpper = String(character.gender || 'male').toUpperCase();
      ctx.fillStyle = themeColor;
      ctx.fillRect(20, 20, 130, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(`${genderUpper} MODEL`, 85, 32);

      // Character Name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(character.name || 'Unnamed Character', 20, 72);

      // View Angle Subtitle
      const angleDeg = normalizeAngle15(character.viewAngle);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px sans-serif';
      ctx.fillText(`Angle: ${angleDeg}° (${getAngleLabel(angleDeg)})`, 20, 94);

      // Height Badge in header
      const ftIn = cmToFtIn(character.heightCm);
      const heightText = `${ftIn.text} (${character.heightCm}cm)`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(250, 20, 130, 24);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.strokeRect(250, 20, 130, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(heightText, 315, 32);

      // Stage ground floor line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(30, 480);
      ctx.lineTo(370, 480);
      ctx.stroke();

      // Render European BD mannequin SVG to canvas
      const svgString = getCharacterMannequinSvg(character, character.themeColor, false, angleDeg);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const DOMURL = window.URL || window.webkitURL || window;
      const url = DOMURL.createObjectURL(svgBlob);

      const img = new Image();
      await new Promise((resolve) => {
        img.onload = () => {
          const charCardH = Math.max(120, Math.min(350, Math.round((character.heightCm / 240) * 360)));
          const charCardW = Math.round(charCardH * (250 / 600));
          const drawX = Math.round(200 - (charCardW / 2));
          const drawY = 480 - charCardH;

          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.beginPath();
          ctx.ellipse(200, 480, Math.round(charCardW * 0.7), 8, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.drawImage(img, drawX, drawY, charCardW, charCardH);
          DOMURL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = () => {
          DOMURL.revokeObjectURL(url);
          resolve();
        };
        img.src = url;
      });

      // Footer Meta
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(10, 495, 380, 50);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Model: ${genderUpper} • ${(character.archetype || 'Athletic').toUpperCase()}`, 24, 516);
      ctx.fillText(`Legs: ${character.legLength || 100}% • Arms: ${character.armLength || 100}%`, 24, 532);

      ctx.textAlign = 'right';
      ctx.font = '9px monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText('100% HUMAN-MADE • ZERO GENERATIVE AI', 376, 516);
      ctx.fillText('EUROPEAN BD VECTOR MODEL', 376, 532);

      const dataUrl = canvas.toDataURL('image/png');
      const assetId = character.assetId || generateId('asset');

      const assetRecord = {
        id: assetId,
        projectId: project.id,
        name: `${character.name} (Model Sheet)`,
        category: 'characters',
        dataUrl,
        type: 'image/png',
        size: Math.round(dataUrl.length * 0.75),
        width: 400,
        height: 560,
        createdAt: Date.now()
      };

      await dbSaveAsset(assetRecord);
      character.assetId = assetId;
      await refreshProjectAssets();
      return assetRecord;
    } catch (err) {
      console.warn('Could not generate character asset sheet:', err);
      return null;
    }
  }

  async function saveCurrentCharacter(returnToComic = false) {
    const activeProject = store.getActiveProject();
    if (!activeProject) return;

    // Read current form inputs
    workingChar.name = (charNameInput ? charNameInput.value.trim() : '') || 'New Character';
    workingChar.archetype = charArchetypeSelect ? charArchetypeSelect.value : 'athletic';
    workingChar.viewAngle = normalizeAngle15(charViewAngleSlider ? charViewAngleSlider.value : workingChar.viewAngle);
    workingChar.heightCm = parseInt(charHeightCmInput ? charHeightCmInput.value : workingChar.heightCm, 10) || 178;
    workingChar.legLength = parseInt(charLegLengthSlider ? charLegLengthSlider.value : workingChar.legLength, 10) || 100;
    workingChar.armLength = parseInt(charArmLengthSlider ? charArmLengthSlider.value : workingChar.armLength, 10) || 100;
    workingChar.headLength = parseInt(charHeadLengthSlider ? charHeadLengthSlider.value : workingChar.headLength, 10) || 100;
    workingChar.headWidth = parseInt(charHeadWidthSlider ? charHeadWidthSlider.value : workingChar.headWidth, 10) || 100;
    workingChar.neckLength = parseInt(charNeckLengthSlider ? charNeckLengthSlider.value : workingChar.neckLength, 10) || 100;
    workingChar.neckWidth = parseInt(charNeckWidthSlider ? charNeckWidthSlider.value : workingChar.neckWidth, 10) || 100;
    workingChar.earLength = parseInt(charEarLengthSlider ? charEarLengthSlider.value : workingChar.earLength, 10) || 100;
    workingChar.earWidth = parseInt(charEarWidthSlider ? charEarWidthSlider.value : workingChar.earWidth, 10) || 100;
    workingChar.upperArmLength = parseInt(charUpperArmLengthSlider ? charUpperArmLengthSlider.value : workingChar.upperArmLength, 10) || 100;
    workingChar.upperArmWidth = parseInt(charUpperArmWidthSlider ? charUpperArmWidthSlider.value : workingChar.upperArmWidth, 10) || 100;
    workingChar.forearmLength = parseInt(charForearmLengthSlider ? charForearmLengthSlider.value : workingChar.forearmLength, 10) || 100;
    workingChar.forearmWidth = parseInt(charForearmWidthSlider ? charForearmWidthSlider.value : workingChar.forearmWidth, 10) || 100;
    workingChar.handLength = parseInt(charHandLengthSlider ? charHandLengthSlider.value : workingChar.handLength, 10) || 100;
    workingChar.handWidth = parseInt(charHandWidthSlider ? charHandWidthSlider.value : workingChar.handWidth, 10) || 100;
    workingChar.chestSize = parseInt(charChestSizeSlider ? charChestSizeSlider.value : workingChar.chestSize, 10) || 100;
    workingChar.breastSize = parseInt(charBreastSizeSlider ? charBreastSizeSlider.value : workingChar.breastSize, 10) || 100;
    workingChar.waistSize = parseInt(charWaistSizeSlider ? charWaistSizeSlider.value : workingChar.waistSize, 10) || 100;
    workingChar.lowerAbdomenSize = parseInt(charLowerAbdomenSizeSlider ? charLowerAbdomenSizeSlider.value : workingChar.lowerAbdomenSize, 10) || 100;
    workingChar.hipSize = parseInt(charHipSizeSlider ? charHipSizeSlider.value : workingChar.hipSize, 10) || 100;
    workingChar.thighSize = parseInt(charThighSizeSlider ? charThighSizeSlider.value : workingChar.thighSize, 10) || 100;
    workingChar.calfSize = parseInt(charCalfSizeSlider ? charCalfSizeSlider.value : workingChar.calfSize, 10) || 100;
    workingChar.footSize = parseInt(charFootSizeSlider ? charFootSizeSlider.value : workingChar.footSize, 10) || 100;
    if (charSkinColorPicker) workingChar.skinColor = charSkinColorPicker.value;
    if (charEyeColorPicker) workingChar.eyeColor = charEyeColorPicker.value;
    if (charHairColorPicker) workingChar.hairColor = charHairColorPicker.value;
    if (charClothingColorPicker) workingChar.clothingColor = charClothingColorPicker.value;
    if (charClothingSecondaryPicker) workingChar.clothingSecondaryColor = charClothingSecondaryPicker.value;

    // Save character to store
    const savedChar = store.saveCharacter(activeProject.id, workingChar);
    if (savedChar) {
      workingChar = JSON.parse(JSON.stringify(savedChar));
      // Generate & update character asset card in IndexedDB
      await generateCharacterAssetCard(savedChar, activeProject);
      // Update store state with assetId
      store.saveCharacter(activeProject.id, savedChar);
    }

    renderCharacterRoster();
    updateCharacterStageUI();

    // Visual feedback on save button
    if (charStudioSaveBtn) {
      const origText = charStudioSaveBtn.querySelector('span');
      if (origText) {
        const prev = origText.textContent;
        origText.textContent = 'Saved ✓';
        charStudioSaveBtn.classList.add('btn-success');
        setTimeout(() => {
          origText.textContent = prev;
          charStudioSaveBtn.classList.remove('btn-success');
        }, 1600);
      }
    }

    if (returnToComic) {
      closeCharacterStudio();
    }
  }

  function confirmDeleteCharacter(char) {
    if (!char) return;
    openConfirmDialog({
      title: `Delete Character "${char.name}"?`,
      message: `Are you sure you want to delete ${char.name}? Any linked asset sheet in your project will also be removed.`,
      okText: 'Delete Character',
      onConfirm: async () => {
        const activeProject = store.getActiveProject();
        if (char.assetId) {
          try {
            await dbDeleteAsset(char.assetId);
            await refreshProjectAssets();
          } catch (e) {
            console.warn('Could not remove asset for deleted character:', e);
          }
        }

        store.deleteCharacter(char.id, activeProject.id);

        const remaining = store.getCharacters(activeProject.id);
        if (remaining.length > 0) {
          loadCharacterIntoEditor(remaining[0]);
        } else {
          loadCharacterIntoEditor(createDefaultCharacter('male'));
        }

        renderCharacterRoster();
        if (charStudioStageMode === 'lineup') {
          renderCharacterLineup();
        }
      }
    });
  }

  function safeViewTransition(fn, useTransition = true) {
    if (useTransition && document.startViewTransition) {
      try {
        let ran = false;
        const vt = document.startViewTransition(() => {
          ran = true;
          fn();
        });
        if (vt) {
          if (vt.ready) vt.ready.catch(() => {});
          if (vt.finished) vt.finished.catch(() => {});
          if (vt.updateCallbackDone) vt.updateCallbackDone.catch(() => {});
        }
        setTimeout(() => {
          if (!ran) {
            ran = true;
            fn();
          }
        }, 150);
        return vt;
      } catch (err) {
        fn();
      }
    } else {
      fn();
    }
  }

  function openCharacterStudio(charId = null, preloadedModel = null, fromWorkspace = 'comic') {
    let activeProject = store.getActiveProject();
    if (!activeProject) {
      if (store.state.projects.length > 0) {
        store.setActiveProject(store.state.projects[0].id);
        activeProject = store.getActiveProject();
      }
    }
    if (!activeProject) return;

    lastWorkspaceBeforeCharStudio = fromWorkspace;

    const doOpen = () => {
      if (appHeader) appHeader.hidden = true;
      if (comicStudioWorkspace) comicStudioWorkspace.hidden = true;
      if (studioHomeWorkspace) studioHomeWorkspace.hidden = true;
      if (characterStudioWorkspace) characterStudioWorkspace.hidden = false;

      if (charStudioProjectCrumb) {
        charStudioProjectCrumb.textContent = activeProject.title || 'Untitled Graphic Novel';
      }

      renderStageRuler();

      if (preloadedModel) {
        const isFemale = String(preloadedModel.gender || (preloadedModel.name === 'Female' ? 'female' : 'male')).toLowerCase().includes('female');
        // Pre-populate editor with the selected Human Model or template
        workingChar = {
          id: null,
          name: preloadedModel.name || 'Custom Character',
          gender: isFemale ? 'female' : 'male',
          heightCm: preloadedModel.heightCm || (isFemale ? 168 : 180),
          legLength: preloadedModel.legLength || 100,
          armLength: preloadedModel.armLength || 100,
          headLength: preloadedModel.headLength || 100,
          headWidth: preloadedModel.headWidth || 100,
          neckLength: preloadedModel.neckLength || 100,
          neckWidth: preloadedModel.neckWidth || 100,
          earLength: preloadedModel.earLength || 100,
          earWidth: preloadedModel.earWidth || 100,
          upperArmLength: preloadedModel.upperArmLength || 100,
          upperArmWidth: preloadedModel.upperArmWidth || 100,
          forearmLength: preloadedModel.forearmLength || 100,
          forearmWidth: preloadedModel.forearmWidth || 100,
          handLength: preloadedModel.handLength || 100,
          handWidth: preloadedModel.handWidth || 100,
          chestSize: preloadedModel.chestSize || 100,
          breastSize: preloadedModel.breastSize || 100,
          waistSize: preloadedModel.waistSize || 100,
          lowerAbdomenSize: preloadedModel.lowerAbdomenSize || 100,
          hipSize: preloadedModel.hipSize || 100,
          thighSize: preloadedModel.thighSize || 100,
          calfSize: preloadedModel.calfSize || 100,
          footSize: preloadedModel.footSize || 100,
          skinColor: preloadedModel.skinColor || (isFemale ? '#f3cfb6' : '#e5b899'),
          eyeColor: preloadedModel.eyeColor || (isFemale ? '#3b82f6' : '#5c4033'),
          hairStyle: preloadedModel.hairStyle !== undefined ? preloadedModel.hairStyle : (isFemale ? 'guinevere_braids' : 'knightly_waves'),
          hairColor: preloadedModel.hairColor || (isFemale ? '#9c431b' : '#3a261a'),
          viewAngle: normalizeAngle15(preloadedModel.viewAngle),
          pose: preloadedModel.pose || 'frontal_neutral',
          archetype: preloadedModel.archetype || (isFemale ? 'slender' : 'athletic'),
          themeColor: preloadedModel.themeColor || (isFemale ? '#ec4899' : '#6366f1'),
          assetId: null
        };
        loadCharacterIntoEditor(workingChar);
      } else {
        const characters = store.getCharacters(activeProject.id);
        let targetChar = null;

        if (charId) {
          targetChar = characters.find(c => c.id === charId);
        }

        if (!targetChar && characters.length > 0) {
          targetChar = characters[0];
        }

        if (!targetChar) {
          targetChar = createDefaultCharacter('male');
        }

        loadCharacterIntoEditor(targetChar);
      }

      renderCharacterRoster();
      setStageMode('single');
    };

    safeViewTransition(() => doOpen());
  }

  function closeCharacterStudio() {
    const doClose = () => {
      if (characterStudioWorkspace) characterStudioWorkspace.hidden = true;

      if (lastWorkspaceBeforeCharStudio === 'home') {
        if (studioHomeWorkspace) studioHomeWorkspace.hidden = false;
        if (appHeader) appHeader.hidden = true;
        if (comicStudioWorkspace) comicStudioWorkspace.hidden = true;
        updateHomeStats();
        renderHomeProjects();
      } else {
        if (comicStudioWorkspace) comicStudioWorkspace.hidden = false;
        if (appHeader) appHeader.hidden = false;
        if (studioHomeWorkspace) studioHomeWorkspace.hidden = true;
        render();
        setTimeout(() => fitZoom(), 60);
      }
    };

    safeViewTransition(() => doClose());
  }

  function setupCharacterStudioHandlers() {
    // 1. Navigation / Open & Close
    if (openCharacterStudioBtn) {
      openCharacterStudioBtn.addEventListener('click', () => openCharacterStudio(null, null, 'comic'));
    }

    if (charStudioHomeBtn) {
      charStudioHomeBtn.addEventListener('click', () => {
        closeCharacterStudio();
        openStudioHome('projects');
      });
    }

    if (exitCharStudioBtn) {
      exitCharStudioBtn.addEventListener('click', closeCharacterStudio);
    }

    if (charStudioSaveBtn) {
      charStudioSaveBtn.addEventListener('click', () => saveCurrentCharacter(false));
    }

    if (charStudioSaveAndReturnBtn) {
      charStudioSaveAndReturnBtn.addEventListener('click', () => saveCurrentCharacter(true));
    }

    if (charStudioNewBtn) {
      charStudioNewBtn.addEventListener('click', () => loadCharacterIntoEditor(createDefaultCharacter(workingChar.gender || 'male')));
    }

    if (rosterAddCharBtn) {
      rosterAddCharBtn.addEventListener('click', () => loadCharacterIntoEditor(createDefaultCharacter(workingChar.gender || 'male')));
    }

    // 2. Identity, Base Gender & View Angle (15° Increments)
    if (charNameInput) {
      charNameInput.addEventListener('input', (e) => {
        workingChar.name = e.target.value;
        const displayName = e.target.value.trim() || 'New Character';
        if (charStudioActivePill) charStudioActivePill.textContent = `Editing: ${displayName}`;
        if (charNameplateName) charNameplateName.textContent = displayName;
        if (charSheetTitleName) charSheetTitleName.textContent = `Character Sheet: ${displayName}`;
      });
    }

    if (charBaseGenderToggle) {
      charBaseGenderToggle.addEventListener('click', (e) => {
        const btn = e.target.closest('.gender-toggle-btn');
        if (!btn) return;
        const selectedGender = btn.dataset.gender === 'female' ? 'female' : 'male';
        if (workingChar.gender !== selectedGender) {
          workingChar.gender = selectedGender;
          if (selectedGender === 'female' && workingChar.hairStyle === 'knightly_waves') {
            workingChar.hairStyle = 'guinevere_braids';
            if (workingChar.hairColor === '#3a261a') workingChar.hairColor = '#9c431b';
          } else if (selectedGender === 'male' && workingChar.hairStyle === 'guinevere_braids') {
            workingChar.hairStyle = 'knightly_waves';
            if (workingChar.hairColor === '#9c431b') workingChar.hairColor = '#3a261a';
          }
          if (selectedGender === 'female' && workingChar.clothingStyle === 'cotte_surcoat_nobleman') {
            workingChar.clothingStyle = 'bliaut_and_surcoat';
            workingChar.clothingColor = '#1e3a8a';
            workingChar.clothingSecondaryColor = '#f59e0b';
          } else if (selectedGender === 'male' && workingChar.clothingStyle === 'bliaut_and_surcoat') {
            workingChar.clothingStyle = 'cotte_surcoat_nobleman';
            workingChar.clothingColor = '#831843';
            workingChar.clothingSecondaryColor = '#eab308';
          }
          if (workingChar.name === 'Female' || workingChar.name === 'Male') {
            workingChar.name = selectedGender === 'female' ? 'Female' : 'Male';
            if (charNameInput) charNameInput.value = workingChar.name;
          }
          renderHairLibrary();
          renderClothingLibrary();
          updateCharacterStageUI();
        }
      });
    }

    if (charArtStyleToggle) {
      charArtStyleToggle.addEventListener('click', (e) => {
        const btn = e.target.closest('.art-style-btn');
        if (!btn) return;
        const selectedStyle = btn.dataset.artStyle || 'european_bd';
        if (workingChar.artStyle !== selectedStyle) {
          workingChar.artStyle = selectedStyle;
          updateCharacterStageUI();
          if (charStudioStageMode === 'sheet') {
            renderCharacterSheetGrid();
          }
        }
      });
    }

    if (charViewAngleSlider) {
      charViewAngleSlider.addEventListener('input', (e) => {
        workingChar.viewAngle = normalizeAngle15(e.target.value);
        updateCharacterStageUI();
      });
    }

    if (charAnglePrevBtn) {
      charAnglePrevBtn.addEventListener('click', () => stepCharacterAngle(-15));
    }

    if (charAngleNextBtn) {
      charAngleNextBtn.addEventListener('click', () => stepCharacterAngle(15));
    }

    // Character Sheet Open / Close / Filter / Turntable Controls
    const toggleOrOpenSheet = () => {
      if (charStudioStageMode === 'sheet') {
        setStageMode('single');
      } else {
        setStageMode('sheet');
      }
    };

    if (topCharacterSheetBtn) {
      topCharacterSheetBtn.addEventListener('click', toggleOrOpenSheet);
    }

    if (sidebarCharacterSheetBtn) {
      sidebarCharacterSheetBtn.addEventListener('click', () => setStageMode('sheet'));
    }

    if (stageModeSheetBtn) {
      stageModeSheetBtn.addEventListener('click', () => setStageMode('sheet'));
    }

    if (closeCharacterSheetBtn) {
      closeCharacterSheetBtn.addEventListener('click', () => setStageMode('single'));
    }

    if (charSheetFilterPills) {
      charSheetFilterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.chip-btn');
        if (!pill || !pill.dataset.sheetFilter) return;
        charSheetFilter = pill.dataset.sheetFilter;
        renderCharacterSheet();
      });
    }

    // 3. Height, Leg Length & Arm Length Sliders
    if (charHeightSlider) {
      charHeightSlider.addEventListener('input', (e) => {
        const cm = parseInt(e.target.value, 10);
        workingChar.heightCm = cm;
        updateCharacterStageUI();
      });
    }

    if (charHeightCmInput) {
      charHeightCmInput.addEventListener('input', (e) => {
        const cm = Math.max(90, Math.min(250, parseInt(e.target.value, 10) || 178));
        workingChar.heightCm = cm;
        updateCharacterStageUI();
      });
    }

    const handleFtInInput = () => {
      const feet = parseInt(charHeightFtInput ? charHeightFtInput.value : 5, 10) || 0;
      const inches = parseInt(charHeightInInput ? charHeightInInput.value : 10, 10) || 0;
      workingChar.heightCm = ftInToCm(feet, inches);
      updateCharacterStageUI();
    };

    if (charHeightFtInput) {
      charHeightFtInput.addEventListener('input', handleFtInInput);
    }
    if (charHeightInInput) {
      charHeightInInput.addEventListener('input', handleFtInInput);
    }

    if (charLegLengthSlider) {
      charLegLengthSlider.addEventListener('input', (e) => {
        workingChar.legLength = parseInt(e.target.value, 10) || 100;
        updateCharacterStageUI();
      });
    }

    if (charArmLengthSlider) {
      charArmLengthSlider.addEventListener('input', (e) => {
        workingChar.armLength = parseInt(e.target.value, 10) || 100;
        updateCharacterStageUI();
      });
    }

    if (resetLimbProportionsBtn) {
      resetLimbProportionsBtn.addEventListener('click', () => {
        workingChar.legLength = 100;
        workingChar.armLength = 100;
        updateCharacterStageUI();
      });
    }

    // 3b. Details Settings: Individual Body Part Sliders (20% to 300%)
    const bodyDetailSliders = [
      { el: charHeadLengthSlider, key: 'headLength' },
      { el: charHeadWidthSlider, key: 'headWidth' },
      { el: charNeckLengthSlider, key: 'neckLength' },
      { el: charNeckWidthSlider, key: 'neckWidth' },
      { el: charEarLengthSlider, key: 'earLength' },
      { el: charEarWidthSlider, key: 'earWidth' },
      { el: charUpperArmLengthSlider, key: 'upperArmLength' },
      { el: charUpperArmWidthSlider, key: 'upperArmWidth' },
      { el: charForearmLengthSlider, key: 'forearmLength' },
      { el: charForearmWidthSlider, key: 'forearmWidth' },
      { el: charHandLengthSlider, key: 'handLength' },
      { el: charHandWidthSlider, key: 'handWidth' },
      { el: charChestSizeSlider, key: 'chestSize' },
      { el: charBreastSizeSlider, key: 'breastSize' },
      { el: charWaistSizeSlider, key: 'waistSize' },
      { el: charLowerAbdomenSizeSlider, key: 'lowerAbdomenSize' },
      { el: charHipSizeSlider, key: 'hipSize' },
      { el: charThighSizeSlider, key: 'thighSize' },
      { el: charCalfSizeSlider, key: 'calfSize' },
      { el: charFootSizeSlider, key: 'footSize' }
    ];

    bodyDetailSliders.forEach(({ el, key }) => {
      if (el) {
        el.addEventListener('input', (e) => {
          workingChar[key] = parseInt(e.target.value, 10) || 100;
          updateCharacterStageUI();
        });
      }
    });

    if (resetBodyDetailsBtn) {
      resetBodyDetailsBtn.addEventListener('click', () => {
        workingChar.headLength = 100;
        workingChar.headWidth = 100;
        workingChar.neckLength = 100;
        workingChar.neckWidth = 100;
        workingChar.earLength = 100;
        workingChar.earWidth = 100;
        workingChar.upperArmLength = 100;
        workingChar.upperArmWidth = 100;
        workingChar.forearmLength = 100;
        workingChar.forearmWidth = 100;
        workingChar.handLength = 100;
        workingChar.handWidth = 100;
        workingChar.chestSize = 100;
        workingChar.breastSize = 100;
        workingChar.waistSize = 100;
        workingChar.lowerAbdomenSize = 100;
        workingChar.hipSize = 100;
        workingChar.thighSize = 100;
        workingChar.calfSize = 100;
        workingChar.footSize = 100;
        updateCharacterStageUI();
      });
    }

    // 4. Quick Height Preset Chips
    if (charHeightPresetChips) {
      charHeightPresetChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip-btn');
        if (!chip) return;
        const cm = parseInt(chip.dataset.cm, 10);
        if (cm) {
          workingChar.heightCm = cm;
          updateCharacterStageUI();
        }
      });
    }

    // 5. Skin Color & Eye Color Pickers and Swatches
    if (charSkinColorPicker) {
      charSkinColorPicker.addEventListener('input', (e) => {
        workingChar.skinColor = e.target.value;
        updateCharacterStageUI();
      });
    }

    if (charSkinColorSwatches) {
      charSkinColorSwatches.addEventListener('click', (e) => {
        const swatch = e.target.closest('.color-swatch');
        if (!swatch) return;
        workingChar.skinColor = swatch.dataset.color;
        updateCharacterStageUI();
      });
    }

    if (charEyeColorPicker) {
      charEyeColorPicker.addEventListener('input', (e) => {
        workingChar.eyeColor = e.target.value;
        updateCharacterStageUI();
      });
    }

    if (charEyeColorSwatches) {
      charEyeColorSwatches.addEventListener('click', (e) => {
        const swatch = e.target.closest('.color-swatch');
        if (!swatch) return;
        workingChar.eyeColor = swatch.dataset.color;
        updateCharacterStageUI();
      });
    }

    // 5b. Hair Library & Styling Handlers
    if (charHairFilterChips) {
      charHairFilterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip-btn');
        if (!chip || !chip.dataset.hairFilter) return;
        charHairFilter = chip.dataset.hairFilter;
        charHairFilterChips.querySelectorAll('.chip-btn').forEach(c => {
          c.classList.toggle('active', c === chip);
        });
        renderHairLibrary();
      });
    }

    if (charHairColorPicker) {
      charHairColorPicker.addEventListener('input', (e) => {
        workingChar.hairColor = e.target.value;
        if (charHairColorHex) charHairColorHex.textContent = e.target.value.toUpperCase();
        renderHairLibrary();
        updateCharacterStageUI();
      });
    }

    if (charClearHairBtn) {
      charClearHairBtn.addEventListener('click', () => {
        workingChar.hairStyle = 'none';
        renderHairLibrary();
        updateCharacterStageUI();
      });
    }

    // Mode Tabs Switcher (Anatomy vs Style)
    initCharacterStudioTabs();

    // Clothing Controls & Events
    if (charClothingFilterChips) {
      charClothingFilterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip-btn');
        if (!chip || !chip.dataset.clothingFilter) return;
        charClothingFilter = chip.dataset.clothingFilter;
        charClothingFilterChips.querySelectorAll('.chip-btn').forEach(c => {
          c.classList.toggle('active', c === chip);
        });
        renderClothingLibrary();
      });
    }

    if (charClothingColorPicker) {
      charClothingColorPicker.addEventListener('input', (e) => {
        workingChar.clothingColor = e.target.value;
        workingChar.customPrimaryColorPicked = true;
        if (charClothingColorHex) charClothingColorHex.textContent = e.target.value.toUpperCase();
        renderClothingLibrary();
        updateCharacterStageUI();
      });
    }

    if (charClothingSecondaryPicker) {
      charClothingSecondaryPicker.addEventListener('input', (e) => {
        workingChar.clothingSecondaryColor = e.target.value;
        workingChar.customSecondaryColorPicked = true;
        if (charClothingSecondaryHex) charClothingSecondaryHex.textContent = e.target.value.toUpperCase();
        renderClothingLibrary();
        updateCharacterStageUI();
      });
    }

    if (charClearClothingBtn) {
      charClearClothingBtn.addEventListener('click', () => {
        workingChar.clothingStyle = 'studio_undergarments';
        renderClothingLibrary();
        updateCharacterStageUI();
      });
    }

    // 6. Archetype & Theme Color
    if (charArchetypeSelect) {
      charArchetypeSelect.addEventListener('change', (e) => {
        workingChar.archetype = e.target.value;
        updateCharacterStageUI();
      });
    }

    if (charThemeColorSwatches) {
      charThemeColorSwatches.addEventListener('click', (e) => {
        const swatch = e.target.closest('.color-swatch');
        if (!swatch) return;
        const color = swatch.dataset.color;
        workingChar.themeColor = color;
        if (charThemeColorPicker) charThemeColorPicker.value = color;
        charThemeColorSwatches.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        updateCharacterStageUI();
      });
    }

    if (charThemeColorPicker) {
      charThemeColorPicker.addEventListener('input', (e) => {
        workingChar.themeColor = e.target.value;
        if (charThemeColorSwatches) {
          charThemeColorSwatches.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        }
        updateCharacterStageUI();
      });
    }

    // 7. Delete Current Character
    if (deleteCurrentCharBtn) {
      deleteCurrentCharBtn.addEventListener('click', () => {
        if (workingChar && workingChar.id) {
          confirmDeleteCharacter(workingChar);
        }
      });
    }

    // 8. Stage Toolbar (Mode, Zoom In/Out & Guides)
    if (stageModeSingleBtn) {
      stageModeSingleBtn.addEventListener('click', () => setStageMode('single'));
    }
    if (stageModeLineupBtn) {
      stageModeLineupBtn.addEventListener('click', () => setStageMode('lineup'));
    }
    if (charStageZoomInBtn) {
      charStageZoomInBtn.addEventListener('click', () => setCharStageZoom(charStageZoom + 25));
    }
    if (charStageZoomOutBtn) {
      charStageZoomOutBtn.addEventListener('click', () => setCharStageZoom(charStageZoom - 25));
    }
    if (charStageZoomResetBtn) {
      charStageZoomResetBtn.addEventListener('click', () => setCharStageZoom(100));
    }
    if (charStageViewport) {
      charStageViewport.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 25 : -25;
          setCharStageZoom(charStageZoom + delta);
        }
      }, { passive: false });

      // Drag-to-pan when zoomed in
      let isPanning = false;
      let startX = 0;
      let startY = 0;
      let scrollL = 0;
      let scrollT = 0;
      charStageViewport.addEventListener('mousedown', (e) => {
        if (charStageZoom <= 100) return;
        isPanning = true;
        startX = e.pageX - charStageViewport.offsetLeft;
        startY = e.pageY - charStageViewport.offsetTop;
        scrollL = charStageViewport.scrollLeft;
        scrollT = charStageViewport.scrollTop;
      });
      window.addEventListener('mouseup', () => {
        isPanning = false;
      });
      charStageViewport.addEventListener('mousemove', (e) => {
        if (!isPanning) return;
        e.preventDefault();
        const x = e.pageX - charStageViewport.offsetLeft;
        const y = e.pageY - charStageViewport.offsetTop;
        charStageViewport.scrollLeft = scrollL - (x - startX);
        charStageViewport.scrollTop = scrollT - (y - startY);
      });
    }
    if (toggleAverageShadowCheckbox) {
      toggleAverageShadowCheckbox.addEventListener('change', updateCharacterStageUI);
    }
    if (toggleHeadGuidesCheckbox) {
      toggleHeadGuidesCheckbox.addEventListener('change', updateCharacterStageUI);
    }

    // 10. Fullscreen & Responsive Resize
    if (charStudioFullscreenBtn) {
      charStudioFullscreenBtn.addEventListener('click', toggleFullscreen);
    }

    window.addEventListener('resize', () => {
      if (characterStudioWorkspace && !characterStudioWorkspace.hidden) {
        if (charStudioStageMode === 'single') {
          updateCharacterStageUI();
        } else {
          renderCharacterLineup();
        }
      }
    });

    renderHairLibrary();
    renderClothingLibrary();
    initCharacterStudioTabs();
  }

  /* ==========================================================================
     Chrome Browser Optimizations & Web Platform Integrations
     ========================================================================== */
  async function updateChromeStorageQuota() {
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        const usedMb = ((estimate.usage || 0) / (1024 * 1024)).toFixed(1);
        const totalMb = Math.round((estimate.quota || 0) / (1024 * 1024));
        const totalGb = (totalMb / 1024).toFixed(1);

        const textEl = document.getElementById('chromeStorageText');
        if (textEl) {
          textEl.textContent = `Chrome Storage: ${usedMb} MB used of ${totalGb} GB`;
        }
      } catch (err) {
        console.warn('Chrome storage estimate error:', err);
      }
    }
  }

  function initChromePersistentStorage() {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().then(isPersisted => {
        if (isPersisted) {
          const textEl = document.getElementById('chromeStorageText');
          if (textEl && !textEl.textContent.includes('Protected')) {
            textEl.title = 'Storage is persistent and protected by Chrome';
          }
        }
      });
    }
  }

  function setupChromeClipboardPaste() {
    document.addEventListener('paste', async (e) => {
      // Ignore paste events occurring inside input fields or textareas
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      const imageFiles = [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const renamed = new File([file], `Pasted_Artwork_${timestamp}.png`, { type: file.type });
            imageFiles.push(renamed);
          }
        }
      }

      if (imageFiles.length > 0) {
        e.preventDefault();
        await handleFilesUpload(imageFiles);
        showToast(`Ingested ${imageFiles.length} pasted image${imageFiles.length > 1 ? 's' : ''} into Project Assets ✓`, 'success');
      }
    });
  }

  let deferredPwaPrompt = null;

  function setupChromePwaInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      if (installAppBtn) {
        installAppBtn.hidden = false;
      }
    });

    if (installAppBtn) {
      installAppBtn.addEventListener('click', async () => {
        if (!deferredPwaPrompt) {
          showToast('In Chrome, click the Install icon in the address bar to install Graphic Novel Studio.', 'info');
          return;
        }
        deferredPwaPrompt.prompt();
        const { outcome } = await deferredPwaPrompt.userChoice;
        if (outcome === 'accepted') {
          showToast('Graphic Novel Studio installed to Chrome Desktop! ✓', 'success');
          installAppBtn.hidden = true;
        }
        deferredPwaPrompt = null;
      });
    }

    window.addEventListener('appinstalled', () => {
      if (installAppBtn) installAppBtn.hidden = true;
      showToast('Graphic Novel Studio installed successfully!', 'success');
    });

    // Register Service Worker in Chrome (for offline caching and PWA eligibility)
    if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:' || window.location.protocol === 'file:')) {
      try {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      } catch (err) {}
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        showToast('Entered Fullscreen Presentation Mode (Press Esc or F11 to exit)', 'info');
      }).catch(err => {
        console.warn('Fullscreen request:', err);
      });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function setupChromeFullscreen() {
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', toggleFullscreen);
    }
    if (toolbarFullscreenBtn) {
      toolbarFullscreenBtn.addEventListener('click', toggleFullscreen);
    }
    document.addEventListener('fullscreenchange', () => {
      const isFull = !!document.fullscreenElement;
      if (fullscreenBtn) {
        fullscreenBtn.classList.toggle('active', isFull);
        fullscreenBtn.title = isFull ? 'Exit Fullscreen (Esc)' : 'Fullscreen Presentation (F11)';
      }
      setTimeout(() => fitZoom(), 80);
    });
  }

  function setupChromeFileOpening() {
    if (openProjectFromDiskBtn) {
      openProjectFromDiskBtn.addEventListener('click', async () => {
        if (window.showOpenFilePicker) {
          try {
            const [handle] = await window.showOpenFilePicker({
              types: [{
                description: 'Graphic Novel Studio Projects (.gnstudio, .json)',
                accept: {
                  'application/json': ['.gnstudio', '.json']
                }
              }]
            });
            const file = await handle.getFile();
            const text = await file.text();
            const parsed = JSON.parse(text);

            if (parsed.id && parsed.pages) {
              const existingIdx = store.state.projects.findIndex(p => p.id === parsed.id);
              if (existingIdx !== -1) {
                parsed.id = generateId('proj');
              }
              store.state.projects.unshift(parsed);
              store.state.activeProjectId = parsed.id;
              store.state.activePageId = parsed.pages[0]?.id || null;
              store.saveState();

              projectsModal.close();
              showToast(`Opened project "${parsed.title}" from disk ✓`, 'success');
              setTimeout(() => fitZoom(), 80);
            } else {
              alert('Invalid project file format.');
            }
          } catch (err) {
            if (err.name === 'AbortError') return; // Cancelled
            console.error('File open error:', err);
            alert('Could not open file: ' + err.message);
          }
        } else {
          // Standard file input fallback
          const tempInput = document.createElement('input');
          tempInput.type = 'file';
          tempInput.accept = '.gnstudio,.json';
          tempInput.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (parsed.id && parsed.pages) {
              store.state.projects.unshift(parsed);
              store.state.activeProjectId = parsed.id;
              store.state.activePageId = parsed.pages[0]?.id || null;
              store.saveState();
              projectsModal.close();
              showToast(`Opened "${parsed.title}" ✓`, 'success');
              setTimeout(() => fitZoom(), 80);
            }
          };
          tempInput.click();
        }
      });
    }
  }

  function setupChromeOptimizations() {
    initChromePersistentStorage();
    setupChromeClipboardPaste();
    setupChromePwaInstall();
    setupChromeFullscreen();
    setupChromeFileOpening();
    updateChromeStorageQuota();
  }

  /* ==========================================================================
     Studio Homepage & System Library Controller
     ========================================================================== */
  function getSystemAssetPreviewSvg(asset) {
    if (!asset) return '';
    if (asset.category === 'human-models') {
      return getCharacterMannequinSvg(asset, asset.themeColor || '#6366f1', false);
    }
    if (asset.layoutId || asset.category === 'layouts') {
      return getLayoutPreviewSvg(asset.layoutId || 'classic_6_grid', 200, 280);
    }
    if (asset.id === 'sys_layout_standard_grid') {
      return `<svg viewBox="0 0 200 280" width="100%" height="100%" style="background:#0f172a; border-radius:6px; padding:10px; box-sizing:border-box;"><rect x="10" y="10" width="85" height="80" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="105" y="10" width="85" height="80" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="10" y="100" width="85" height="80" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="105" y="100" width="85" height="80" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="10" y="190" width="85" height="80" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><rect x="105" y="190" width="85" height="80" rx="4" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/></svg>`;
    }
    if (asset.id === 'sys_layout_manga_diagonal') {
      return `<svg viewBox="0 0 200 280" width="100%" height="100%" style="background:#0f172a; border-radius:6px; padding:10px; box-sizing:border-box;"><polygon points="10,10 190,10 140,85 10,85" fill="#1e293b" stroke="#ec4899" stroke-width="2"/><polygon points="148,10 190,10 190,180 100,180" fill="#1e293b" stroke="#ec4899" stroke-width="2"/><polygon points="10,95 90,95 70,270 10,270" fill="#1e293b" stroke="#ec4899" stroke-width="2"/><polygon points="80,190 190,190 190,270 80,270" fill="#1e293b" stroke="#ec4899" stroke-width="2"/></svg>`;
    }
    if (asset.id === 'sys_layout_cinematic_widescreen') {
      return `<svg viewBox="0 0 200 280" width="100%" height="100%" style="background:#0f172a; border-radius:6px; padding:10px; box-sizing:border-box;"><rect x="10" y="12" width="180" height="76" rx="4" fill="#1e293b" stroke="#eab308" stroke-width="2"/><rect x="10" y="102" width="180" height="76" rx="4" fill="#1e293b" stroke="#eab308" stroke-width="2"/><rect x="10" y="192" width="180" height="76" rx="4" fill="#1e293b" stroke="#eab308" stroke-width="2"/></svg>`;
    }
    if (asset.id === 'sys_sfx_boom') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:#18181b; border-radius:6px;"><polygon points="100,12 125,68 185,48 145,95 195,130 135,142 140,190 95,150 50,188 65,130 10,110 65,85 30,35 85,60" fill="#f59e0b" stroke="#ef4444" stroke-width="3"/><text x="100" y="112" font-family="Impact, sans-serif" font-size="32" font-weight="bold" fill="#ffffff" stroke="#7f1d1d" stroke-width="1.5" text-anchor="middle" transform="rotate(-6 100 100)">BOOM!</text></svg>`;
    }
    if (asset.id === 'sys_sfx_crash') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:#18181b; border-radius:6px;"><polygon points="100,10 130,65 190,30 150,90 195,145 130,135 150,195 90,145 35,185 55,125 5,95 65,75 25,20 85,55" fill="#3b82f6" stroke="#1d4ed8" stroke-width="3"/><text x="100" y="112" font-family="Impact, sans-serif" font-size="30" font-weight="bold" fill="#ffffff" stroke="#1e3a8a" stroke-width="1.5" text-anchor="middle" transform="rotate(8 100 100)">CRASH!</text></svg>`;
    }
    if (asset.id === 'sys_bubble_dialogue') {
      return `<svg viewBox="0 0 200 180" width="100%" height="100%" style="background:#18181b; border-radius:6px;"><path d="M25 75 C25 35, 175 35, 175 75 C175 115, 110 115, 75 115 L45 145 L55 112 C32 108, 25 92, 25 75 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3"/><line x1="50" y1="62" x2="150" y2="62" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/><line x1="60" y1="82" x2="140" y2="82" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/></svg>`;
    }
    if (asset.id === 'sys_bubble_shout') {
      return `<svg viewBox="0 0 200 180" width="100%" height="100%" style="background:#18181b; border-radius:6px;"><polygon points="30,40 65,20 100,35 140,15 165,45 190,75 165,110 185,140 140,130 120,165 95,130 55,160 50,125 15,115 30,80 10,55" fill="#fef08a" stroke="#ca8a04" stroke-width="3"/><text x="100" y="98" font-family="Impact, sans-serif" font-size="24" font-weight="bold" fill="#854d0e" text-anchor="middle">WATCH OUT!</text></svg>`;
    }
    if (asset.id === 'sys_bg_speedlines') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:#0f172a; border-radius:6px;"><g stroke="#38bdf8" stroke-width="2" opacity="0.85"><line x1="10" y1="10" x2="80" y2="80"/><line x1="100" y1="5" x2="100" y2="70"/><line x1="190" y1="10" x2="120" y2="80"/><line x1="195" y1="100" x2="130" y2="100"/><line x1="190" y1="190" x2="120" y2="120"/><line x1="100" y1="195" x2="100" y2="130"/><line x1="10" y1="190" x2="80" y2="120"/><line x1="5" y1="100" x2="70" y2="100"/></g><circle cx="100" cy="100" r="16" fill="none" stroke="#38bdf8" stroke-dasharray="3,3" opacity="0.6"/></svg>`;
    }
    if (asset.id === 'sys_bg_city_skyline') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:linear-gradient(180deg, #090d16 0%, #1e1b4b 100%); border-radius:6px;"><rect x="15" y="70" width="35" height="130" fill="#030712"/><rect x="60" y="40" width="45" height="160" fill="#090d16"/><polygon points="82,20 75,40 90,40" fill="#38bdf8"/><rect x="115" y="85" width="30" height="115" fill="#030712"/><rect x="155" y="60" width="35" height="140" fill="#090d16"/><circle cx="70" cy="60" r="1.5" fill="#fef08a"/><circle cx="85" cy="75" r="1.5" fill="#fef08a"/><circle cx="70" cy="90" r="1.5" fill="#fef08a"/><circle cx="125" cy="105" r="1.5" fill="#38bdf8"/><circle cx="170" cy="80" r="1.5" fill="#fef08a"/></svg>`;
    }
    if (asset.id === 'sys_bg_galaxy') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:radial-gradient(circle at 60% 40%, #4c1d95, #0f172a 70%); border-radius:6px;"><circle cx="30" cy="40" r="1.5" fill="#fff"/><circle cx="150" cy="30" r="2" fill="#fff" opacity="0.9"/><circle cx="175" cy="140" r="1" fill="#fff"/><circle cx="80" cy="160" r="1.5" fill="#38bdf8"/><circle cx="120" cy="90" r="2.5" fill="#e879f9" opacity="0.7"/><circle cx="45" cy="120" r="1" fill="#fff"/></svg>`;
    }
    if (asset.id === 'sys_tex_halftone_dot') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:#18181b; border-radius:6px;"><pattern id="p_halftone_lib" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="4.5" fill="#94a3b8"/></pattern><rect width="200" height="200" fill="url(#p_halftone_lib)"/></svg>`;
    }
    if (asset.id === 'sys_tex_crosshatch') {
      return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:#18181b; border-radius:6px;"><pattern id="p_cross_lib" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0,0 L16,16 M16,0 L0,16" stroke="#94a3b8" stroke-width="1.5"/></pattern><rect width="200" height="200" fill="url(#p_cross_lib)"/></svg>`;
    }
    return `<svg viewBox="0 0 200 200" width="100%" height="100%" style="background:#1e293b; border-radius:6px;"><rect x="20" y="20" width="160" height="160" rx="8" fill="#334155"/><text x="100" y="105" font-family="sans-serif" font-size="14" fill="#94a3b8" text-anchor="middle">Asset Preview</text></svg>`;
  }

  function updateHomeStats() {
    const stats = store.getProjectStats();
    if (homeStatProjectsCount) homeStatProjectsCount.textContent = stats.totalProjects;
    if (homeStatPagesCount) homeStatPagesCount.textContent = stats.totalPages;
    if (homeStatCharactersCount) homeStatCharactersCount.textContent = stats.totalCharacters;

    const humanModelsCount = SYSTEM_LIBRARY_ASSETS.filter(a => a.category === 'human-models').length;
    if (homeStatModelsCount) homeStatModelsCount.textContent = humanModelsCount;

    const activeProj = store.getActiveProject();
    if (homeResumeProjectTitle && activeProj) {
      homeResumeProjectTitle.textContent = activeProj.title || 'Untitled Graphic Novel';
    }
  }

  function openStudioHome(activeTab = 'projects', useTransition = true) {
    const doOpen = () => {
      if (appHeader) appHeader.hidden = true;
      if (comicStudioWorkspace) comicStudioWorkspace.hidden = true;
      if (characterStudioWorkspace) characterStudioWorkspace.hidden = true;
      if (studioHomeWorkspace) studioHomeWorkspace.hidden = false;

      updateHomeStats();
      switchStudioHomeTab(activeTab);
    };

    safeViewTransition(() => doOpen(), useTransition);
  }

  function closeStudioHome(target = 'comic') {
    const doClose = () => {
      if (studioHomeWorkspace) studioHomeWorkspace.hidden = true;

      if (target === 'charStudio') {
        openCharacterStudio(null, null, 'comic');
      } else {
        if (comicStudioWorkspace) comicStudioWorkspace.hidden = false;
        if (appHeader) appHeader.hidden = false;
        render();
        setTimeout(() => fitZoom(), 60);
      }
    };

    safeViewTransition(() => doClose());
  }

  function switchStudioHomeTab(tabName, category = null) {
    homeActiveTab = tabName;

    if (category) {
      homeSysLibraryCategory = category;
    }

    if (homeTabProjectsBtn) {
      homeTabProjectsBtn.classList.toggle('active', tabName === 'projects');
    }
    if (homeTabLibraryBtn) {
      homeTabLibraryBtn.classList.toggle('active', tabName === 'library');
    }

    if (homeProjectsSection) {
      homeProjectsSection.hidden = (tabName !== 'projects');
    }
    if (homeLibrarySection) {
      homeLibrarySection.hidden = (tabName !== 'library');
    }

    if (tabName === 'projects') {
      renderHomeProjects();
    } else if (tabName === 'library') {
      renderHomeSystemLibrary(homeSysLibraryCategory);
    }
  }

  function browseHumanModels() {
    homeSysLibraryCategory = 'human-models';
    switchStudioHomeTab('library', 'human-models');
    if (homeLibrarySection) {
      setTimeout(() => {
        homeLibrarySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
  }

  function renderHomeProjects(filterPreset = homeProjectFilterPreset, searchQuery = homeProjectSearchQuery) {
    if (!homeProjectsGrid) return;
    homeProjectsGrid.innerHTML = '';

    // 1. "+ New Graphic Novel" Action Card
    const createCard = document.createElement('div');
    createCard.className = 'project-create-card';
    createCard.setAttribute('role', 'button');
    createCard.setAttribute('tabindex', '0');
    createCard.innerHTML = `
      <div class="create-card-icon">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </div>
      <div class="create-card-title">New Graphic Novel</div>
      <div class="create-card-desc">Start a fresh comic project with custom size, margins, and page templates.</div>
      <span class="create-card-action-pill">+ Create Project</span>
    `;

    const triggerNewProj = () => {
      renderProjectsList();
      projectsModal.showModal();
      newProjectTitleInput.value = '';
      setTimeout(() => newProjectTitleInput.focus(), 60);
    };

    createCard.addEventListener('click', triggerNewProj);
    createCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerNewProj();
      }
    });
    homeProjectsGrid.appendChild(createCard);

    // 2. Filter & Render Project Cards
    const projects = store.state.projects || [];
    const activeProjectId = store.state.activeProjectId;
    const q = (searchQuery || '').trim().toLowerCase();

    const filtered = projects.filter(p => {
      const presetKey = p.settings?.preset || 'us-comic';
      const matchesPreset = (filterPreset === 'all') || (presetKey === filterPreset);
      const matchesSearch = !q || (p.title || '').toLowerCase().includes(q);
      return matchesPreset && matchesSearch;
    });

    filtered.forEach(project => {
      const isCurrentActive = (project.id === activeProjectId);
      const presetKey = project.settings?.preset || 'us-comic';
      const preset = SIZE_PRESETS[presetKey] || SIZE_PRESETS['us-comic'];
      const pageCount = project.pages?.length || 0;
      const charCount = project.characters?.length || 0;

      const dateStr = new Date(project.updatedAt || project.createdAt || Date.now()).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      const borderColor = project.defaults?.border?.color || '#334155';
      const borderWidth = Math.max(2, Math.min(6, Math.round((project.defaults?.border?.width || 3) * 0.8)));
      const borderRadius = Math.max(0, Math.min(8, Math.round((project.defaults?.border?.radius || 0) * 0.4)));
      const bgColor = project.defaults?.background?.color || '#ffffff';

      const card = document.createElement('div');
      card.className = `project-card ${isCurrentActive ? 'is-active-project' : ''}`;
      card.dataset.projectId = project.id;

      card.innerHTML = `
        <div class="project-card-cover">
          <div class="project-cover-preview" style="background-color: ${bgColor}; border: ${borderWidth}px solid ${borderColor}; border-radius: ${borderRadius}px;">
            <div class="cover-mini-panels">
              <div class="mini-panel" style="border: 1px solid ${borderColor};"></div>
              <div class="mini-panel" style="border: 1px solid ${borderColor};"></div>
              <div class="mini-panel wide" style="border: 1px solid ${borderColor};"></div>
            </div>
            <div class="cover-mini-title">${escapeHtml(project.title)}</div>
          </div>
          ${isCurrentActive ? '<span class="project-active-badge">Active Project</span>' : ''}
          <span class="project-format-badge">${escapeHtml(preset.name)}</span>
        </div>
        <div class="project-card-body">
          <div class="project-card-header">
            <h3 class="project-card-title" title="${escapeHtml(project.title)}">${escapeHtml(project.title)}</h3>
            <span class="project-card-date">${dateStr}</span>
          </div>
          <div class="project-card-meta-chips">
            <span class="meta-chip">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              </svg>
              ${pageCount} ${pageCount === 1 ? 'Page' : 'Pages'}
            </span>
            <span class="meta-chip">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              ${charCount} ${charCount === 1 ? 'Character' : 'Characters'}
            </span>
          </div>
          <div class="project-card-actions">
            <button type="button" class="btn btn-primary btn-sm btn-open-comic" title="Open in Comic Studio">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span>Open Studio</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm btn-open-chars" title="Open Character Creator Studio for this project">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="7" r="4"/>
                <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
              </svg>
              <span>Characters</span>
            </button>
            <button type="button" class="btn btn-ghost btn-sm btn-proj-export" title="Export graphic novel">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            </button>
            <button type="button" class="btn btn-ghost btn-sm btn-proj-duplicate" title="Duplicate project">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
            </button>
            <button type="button" class="btn btn-ghost btn-sm btn-proj-delete text-danger" title="Delete project">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      `;

      // Event Listeners for Project Card
      const openComicBtn = card.querySelector('.btn-open-comic');
      const openCharsBtn = card.querySelector('.btn-open-chars');
      const exportBtn = card.querySelector('.btn-proj-export');
      const dupBtn = card.querySelector('.btn-proj-duplicate');
      const delBtn = card.querySelector('.btn-proj-delete');

      openComicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        store.setActiveProject(project.id);
        closeStudioHome('comic');
      });

      openCharsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        store.setActiveProject(project.id);
        openCharacterStudio(null, null, 'home');
      });

      exportBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        store.setActiveProject(project.id);
        closeStudioHome('comic');
        setTimeout(() => openExportModal(), 90);
      });

      dupBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const copy = store.duplicateProject(project.id);
        if (copy) {
          showToast(`Duplicated "${project.title}" ✓`, 'success');
          updateHomeStats();
          renderHomeProjects();
        }
      });

      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (store.state.projects.length <= 1) {
          showToast('Cannot delete the only graphic novel project.', 'info');
          return;
        }
        openConfirmDialog({
          title: `Delete "${project.title}"?`,
          message: `Are you sure you want to delete this project and all ${pageCount} page(s)? This action cannot be undone.`,
          okText: 'Delete Project',
          onConfirm: () => {
            store.deleteProject(project.id);
            showToast(`Deleted "${project.title}"`, 'info');
            updateHomeStats();
            renderHomeProjects();
          }
        });
      });

      // Clicking the card body or cover also opens the comic
      card.addEventListener('click', (e) => {
        if (!e.target.closest('button')) {
          store.setActiveProject(project.id);
          closeStudioHome('comic');
        }
      });

      homeProjectsGrid.appendChild(card);
    });
  }

  function renderHomeSystemLibrary(category = homeSysLibraryCategory, searchQuery = homeSysLibrarySearchQuery) {
    if (!sysLibraryGrid) return;
    sysLibraryGrid.innerHTML = '';

    // Update active category pill in category bar
    if (sysLibraryCategoryBar) {
      sysLibraryCategoryBar.querySelectorAll('.sys-category-btn, .sys-cat-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === category);
      });
    }

    const q = (searchQuery || '').trim().toLowerCase();
    const filtered = SYSTEM_LIBRARY_ASSETS.filter(asset => {
      const matchesCat = (category === 'all') || (asset.category === category);
      const matchesSearch = !q ||
        asset.name.toLowerCase().includes(q) ||
        (asset.subtitle && asset.subtitle.toLowerCase().includes(q)) ||
        (asset.description && asset.description.toLowerCase().includes(q)) ||
        (asset.archetype && asset.archetype.toLowerCase().includes(q)) ||
        (asset.tags && asset.tags.some(t => t.toLowerCase().includes(q)));
      return matchesCat && matchesSearch;
    });

    if (filtered.length === 0) {
      sysLibraryGrid.innerHTML = `
        <div class="sys-empty-state" style="grid-column: 1 / -1; padding: 4rem 2rem; text-align: center; color: var(--text-dim);">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <h3 style="color: var(--text-main); font-size: 1.1rem; margin-bottom: 0.35rem;">No system assets found</h3>
          <p style="font-size: 0.85rem;">Try adjusting your search terms or select another category above.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(asset => {
      const isHuman = (asset.category === 'human-models');
      const card = document.createElement('div');

      if (isHuman) {
        card.className = 'sys-model-card';
        const ftIn = cmToFtIn(asset.heightCm);
        const stature = getHeightCategory(asset.heightCm);
        const tagsHtml = (asset.tags || []).map(t => `<span class="sys-meta-tag">${escapeHtml(t)}</span>`).join('');

        card.innerHTML = `
          <div class="sys-model-preview-box">
            <span class="sys-model-stature-pill">${stature}</span>
            <span class="sys-model-height-badge">${ftIn.text} • ${asset.heightCm} cm</span>
            <div class="sys-model-figure-wrap">
              ${getCharacterMannequinSvg(asset, asset.themeColor, false)}
            </div>
          </div>
          <div class="sys-model-body">
            <div class="sys-model-header">
              <h3 class="sys-model-title">${escapeHtml(asset.name)}</h3>
              <span class="sys-model-archetype-badge">${(asset.archetype || 'Athletic').toUpperCase()}</span>
            </div>
            <p class="sys-model-desc">${escapeHtml(asset.subtitle || asset.description)}</p>
            <div class="sys-model-anatomy-snippet">
              <strong>Anatomy:</strong> ${escapeHtml(asset.anatomicalNotes || asset.proportions || '')}
            </div>
            <div class="sys-model-tags-row">
              ${tagsHtml}
            </div>
            <div class="sys-model-actions">
              <button type="button" class="btn btn-primary btn-sm btn-customize-char" title="Customize this human model in Character Creator Studio">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 20h9"/>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
                <span>Customize in Studio</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm btn-add-project" title="Add this human model sheet to active project assets">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>Add to Assets</span>
              </button>
              <button type="button" class="btn btn-ghost btn-sm btn-inspect-asset" title="Inspect model specifications and proportions">
                <span>Inspect</span>
              </button>
            </div>
          </div>
        `;

        const customizeBtn = card.querySelector('.btn-customize-char');
        const addProjectBtn = card.querySelector('.btn-add-project');
        const inspectBtn = card.querySelector('.btn-inspect-asset');

        customizeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openCharacterStudio(null, asset, 'home');
        });

        addProjectBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await addSystemAssetToActiveProject(asset.id);
        });

        inspectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openSystemAssetModal(asset.id);
        });

        card.addEventListener('click', () => {
          openSystemAssetModal(asset.id);
        });
      } else {
        // Standard System Library Asset (Layout, SFX, Background, Texture)
        card.className = 'sys-template-card';
        const tagsHtml = (asset.tags || []).map(t => `<span class="sys-meta-tag">${escapeHtml(t)}</span>`).join('');

        card.innerHTML = `
          <div class="sys-template-preview-box">
            ${getSystemAssetPreviewSvg(asset)}
          </div>
          <div class="sys-template-body">
            <div class="sys-template-header">
              <h3 class="sys-template-title">${escapeHtml(asset.name)}</h3>
              <span class="sys-template-cat-badge">${escapeHtml(asset.category)}</span>
            </div>
            <p class="sys-template-desc">${escapeHtml(asset.subtitle || asset.description)}</p>
            <div class="sys-model-tags-row">
              ${tagsHtml}
            </div>
            <div class="sys-template-actions">
              <button type="button" class="btn btn-primary btn-sm btn-add-project" title="Add to active project assets">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>Add to Assets</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm btn-inspect-asset" title="Inspect asset">
                <span>Inspect</span>
              </button>
            </div>
          </div>
        `;

        const addBtn = card.querySelector('.btn-add-project');
        const inspectBtn = card.querySelector('.btn-inspect-asset');

        addBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          await addSystemAssetToActiveProject(asset.id);
        });

        inspectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openSystemAssetModal(asset.id);
        });

        card.addEventListener('click', () => {
          openSystemAssetModal(asset.id);
        });
      }

      sysLibraryGrid.appendChild(card);
    });
  }

  function openSystemAssetModal(assetId) {
    const asset = SYSTEM_LIBRARY_ASSETS.find(a => a.id === assetId);
    if (!asset || !sysAssetModal) return;
    activeViewingSysAsset = asset;

    const isHuman = (asset.category === 'human-models');
    const modalBody = document.getElementById('sysAssetModalBody');
    const modalFooter = document.getElementById('sysAssetModalFooter');

    if (sysAssetModalTitle) sysAssetModalTitle.textContent = asset.name;
    const modalSubtitle = document.getElementById('sysAssetModalSubtitle');
    if (modalSubtitle) {
      modalSubtitle.textContent = isHuman 
        ? `Human Model • European Graphic Novel Blank Slate (${asset.name})`
        : `System Library Asset • ${asset.category.toUpperCase()}`;
    }

    const ftIn = isHuman ? cmToFtIn(asset.heightCm) : null;
    const stature = isHuman ? getHeightCategory(asset.heightCm) : 'Standard';
    const tagsHtml = (asset.tags || []).map(t => `<span class="sys-meta-tag">${escapeHtml(t)}</span>`).join('');

    const previewSvg = isHuman 
      ? getCharacterMannequinSvg(asset, asset.themeColor, true)
      : getSystemAssetPreviewSvg(asset);

    const anatomyHtml = (isHuman && asset.anatomicalNotes) ? `
      <div class="sys-modal-anatomy-box" style="margin-top: 1rem; padding: 0.85rem; background: rgba(0,0,0,0.25); border-radius: 6px; border-left: 3px solid var(--accent-primary);">
        <h4 style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent-primary); margin-bottom: 0.35rem;">Anatomical Construction</h4>
        <p style="font-size: 0.8rem; line-height: 1.5; color: var(--text-main); margin: 0;">${escapeHtml(asset.anatomicalNotes)}</p>
      </div>
    ` : '';

    const specsHtml = (asset.specs && Object.keys(asset.specs).length > 0) ? `
      <div class="sys-modal-specs-box" style="margin-top: 0.85rem; padding: 0.85rem; background: rgba(0,0,0,0.25); border-radius: 6px;">
        <h4 style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--accent-secondary); margin-bottom: 0.35rem;">Model Specifications</h4>
        <ul style="list-style: none; padding: 0; margin: 0; font-size: 0.78rem; display: grid; gap: 0.35rem;">
          ${Object.entries(asset.specs).map(([k, v]) => `<li><strong style="color: var(--text-dim); text-transform: capitalize;">${escapeHtml(k)}:</strong> <span style="color: var(--text-main);">${escapeHtml(v)}</span></li>`).join('')}
        </ul>
      </div>
    ` : '';

    if (modalBody) {
      modalBody.innerHTML = `
        <div class="sys-modal-content-grid" style="display: grid; grid-template-columns: minmax(240px, 320px) 1fr; gap: 1.5rem; align-items: start;">
          <div class="sys-modal-preview-box" style="height: 380px; background: #0c101c; border-radius: 8px; border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; padding: 1rem;">
            ${isHuman ? `<span class="sys-model-height-badge" style="position: absolute; top: 12px; right: 12px;">${ftIn.text} • ${asset.heightCm} cm</span>` : ''}
            <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
              ${previewSvg}
            </div>
          </div>
          <div class="sys-modal-info-col">
            <div style="display: flex; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap;">
              <span class="badge badge-accent">${isHuman ? 'HUMAN MODEL' : asset.category.toUpperCase()}</span>
              <span class="badge badge-subtle">${isHuman ? stature : 'VECTOR ASSET'}</span>
            </div>
            <p style="font-size: 0.9rem; line-height: 1.5; color: var(--text-main); margin-bottom: 1rem;">${escapeHtml(asset.description || asset.subtitle || '')}</p>
            <div class="sys-model-tags-row" style="margin-bottom: 1rem;">
              ${tagsHtml}
            </div>
            ${anatomyHtml}
            ${specsHtml}
          </div>
        </div>
      `;
    }

    if (modalFooter) {
      modalFooter.innerHTML = `
        <button type="button" class="btn btn-ghost" id="cancelSysAssetModalBtn">Close</button>
        ${isHuman ? `
          <button type="button" class="btn btn-secondary" id="sysAssetModalCustomizeBtn">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 20h9"/>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
            <span>Customize in Studio</span>
          </button>
        ` : ''}
        <button type="button" class="btn btn-primary" id="sysAssetModalAddToProjectBtn">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span>Add to Project Assets</span>
        </button>
      `;

      const cancelBtn = modalFooter.querySelector('#cancelSysAssetModalBtn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => sysAssetModal.close());
      }

      const customizeBtn = modalFooter.querySelector('#sysAssetModalCustomizeBtn');
      if (customizeBtn) {
        customizeBtn.addEventListener('click', () => {
          sysAssetModal.close();
          openCharacterStudio(null, asset, studioHomeWorkspace.hidden ? 'comic' : 'home');
        });
      }

      const addBtn = modalFooter.querySelector('#sysAssetModalAddToProjectBtn');
      if (addBtn) {
        addBtn.addEventListener('click', async () => {
          await addSystemAssetToActiveProject(asset.id);
          sysAssetModal.close();
        });
      }
    }

    sysAssetModal.showModal();
  }

  async function addSystemAssetToActiveProject(assetId) {
    let activeProj = store.getActiveProject();
    if (!activeProj) {
      if (store.state.projects.length > 0) {
        store.setActiveProject(store.state.projects[0].id);
        activeProj = store.getActiveProject();
      }
    }
    if (!activeProj) {
      showToast('Please create or open a project first', 'error');
      return;
    }

    const asset = SYSTEM_LIBRARY_ASSETS.find(a => a.id === assetId);
    if (!asset) return;

    if (asset.category === 'human-models') {
      const mockChar = {
        id: generateId('char'),
        name: asset.name,
        gender: asset.gender || (asset.name === 'Female' ? 'female' : 'male'),
        role: 'Protagonist',
        alias: '',
        heightCm: asset.heightCm,
        legLength: asset.legLength || 100,
        armLength: asset.armLength || 100,
        skinColor: asset.skinColor || '#e5b899',
        eyeColor: asset.eyeColor || '#3b82f6',
        pose: asset.pose || 'frontal_neutral',
        archetype: asset.archetype,
        themeColor: asset.themeColor,
        notes: asset.description
      };
      const savedCard = await generateCharacterAssetCard(mockChar, activeProj);
      if (savedCard) {
        showToast(`Added Human Model "${asset.name}" sheet to project assets ✓`, 'success');
        await refreshProjectAssets();
      }
    } else {
      // Render SVG onto 400x400 canvas
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 400, 400);

        const svgCode = getSystemAssetPreviewSvg(asset);
        const svgBlob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        const img = new Image();

        await new Promise((resolve) => {
          img.onload = () => {
            ctx.drawImage(img, 20, 20, 360, 360);
            URL.revokeObjectURL(url);
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve();
          };
          img.src = url;
        });

        const dataUrl = canvas.toDataURL('image/png');
        const assetRecord = {
          id: generateId('asset'),
          projectId: activeProj.id,
          name: asset.name,
          category: asset.category,
          dataUrl,
          type: 'image/png',
          size: Math.round(dataUrl.length * 0.75),
          width: 400,
          height: 400,
          createdAt: Date.now()
        };

        await dbSaveAsset(assetRecord);
        await refreshProjectAssets();
        showToast(`Added "${asset.name}" to project assets ✓`, 'success');
      } catch (err) {
        console.warn('Could not add system asset to project:', err);
      }
    }
  }

  function setupStudioHomeHandlers() {
    // 1. App Header Navigation to Home
    if (headerBrandHome) {
      headerBrandHome.addEventListener('click', () => openStudioHome('projects'));
      headerBrandHome.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openStudioHome('projects');
        }
      });
    }

    if (headerHomeBtn) {
      headerHomeBtn.addEventListener('click', () => openStudioHome('projects'));
    }

    // 2. Studio Home Workspace Topbar
    if (homeTopBrandBtn) {
      homeTopBrandBtn.addEventListener('click', () => switchStudioHomeTab('projects'));
    }

    if (homeTabProjectsBtn) {
      homeTabProjectsBtn.addEventListener('click', () => switchStudioHomeTab('projects'));
    }

    if (homeTabLibraryBtn) {
      homeTabLibraryBtn.addEventListener('click', () => browseHumanModels());
    }

    if (homeTabCharStudioBtn) {
      homeTabCharStudioBtn.addEventListener('click', () => {
        openCharacterStudio(null, null, 'home');
      });
    }

    if (homeFullscreenBtn) {
      homeFullscreenBtn.addEventListener('click', toggleFullscreen);
    }

    if (homeOpenDiskBtn && homeDiskFileInput) {
      homeOpenDiskBtn.addEventListener('click', () => homeDiskFileInput.click());
      homeDiskFileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (parsed.id && parsed.pages) {
            store.state.projects.unshift(parsed);
            store.state.activeProjectId = parsed.id;
            store.state.activePageId = parsed.pages[0]?.id || null;
            store.saveState();
            showToast(`Loaded "${parsed.title}" from disk ✓`, 'success');
            updateHomeStats();
            renderHomeProjects();
          } else {
            alert('Invalid graphic novel project file.');
          }
        } catch (err) {
          alert('Could not read project file: ' + err.message);
        }
        homeDiskFileInput.value = '';
      });
    }

    if (homeNewProjectQuickBtn) {
      homeNewProjectQuickBtn.addEventListener('click', () => {
        renderProjectsList();
        projectsModal.showModal();
        newProjectTitleInput.value = '';
        setTimeout(() => newProjectTitleInput.focus(), 60);
      });
    }

    if (homeResumeProjectBtn) {
      homeResumeProjectBtn.addEventListener('click', () => closeStudioHome('comic'));
    }

    // 3. Hero Spotlight Cards & Human Models Shortcuts
    if (homeLaunchCharStudioBtn) {
      homeLaunchCharStudioBtn.addEventListener('click', () => openCharacterStudio(null, null, 'home'));
    }

    if (spotlightCharStudioCard) {
      spotlightCharStudioCard.addEventListener('click', (e) => {
        if (!e.target.closest('button')) {
          openCharacterStudio(null, null, 'home');
        }
      });
      spotlightCharStudioCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCharacterStudio(null, null, 'home');
        }
      });
    }

    if (homeLaunchSystemLibraryBtn) {
      homeLaunchSystemLibraryBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        browseHumanModels();
      });
    }

    if (spotlightSystemLibraryCard) {
      spotlightSystemLibraryCard.addEventListener('click', () => {
        browseHumanModels();
      });
      spotlightSystemLibraryCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          browseHumanModels();
        }
      });
    }

    if (homeStatModelsCard) {
      homeStatModelsCard.addEventListener('click', () => {
        browseHumanModels();
      });
      homeStatModelsCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          browseHumanModels();
        }
      });
    }

    // 4. Projects View Filters & Search
    if (homeProjectSearchInput) {
      homeProjectSearchInput.addEventListener('input', (e) => {
        homeProjectSearchQuery = e.target.value;
        renderHomeProjects();
      });
    }

    if (homeFormatFilterPills) {
      homeFormatFilterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        homeFormatFilterPills.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        homeProjectFilterPreset = pill.dataset.preset || 'all';
        renderHomeProjects();
      });
    }

    // 5. System Library View Filters & Search
    if (homeSysLibrarySearchInput) {
      homeSysLibrarySearchInput.addEventListener('input', (e) => {
        homeSysLibrarySearchQuery = e.target.value;
        renderHomeSystemLibrary();
      });
    }

    if (sysLibraryCategoryBar) {
      sysLibraryCategoryBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.sys-category-btn, .sys-cat-btn');
        if (!btn) return;
        homeSysLibraryCategory = btn.dataset.category || 'all';
        renderHomeSystemLibrary();
      });
    }

    // 6. System Asset Modal Handlers
    if (closeSysAssetModalBtn) {
      closeSysAssetModalBtn.addEventListener('click', () => sysAssetModal.close());
    }
    if (cancelSysAssetModalBtn) {
      cancelSysAssetModalBtn.addEventListener('click', () => sysAssetModal.close());
    }

    if (sysAssetModalAddToProjectBtn) {
      sysAssetModalAddToProjectBtn.addEventListener('click', async () => {
        if (activeViewingSysAsset) {
          await addSystemAssetToActiveProject(activeViewingSysAsset.id);
          sysAssetModal.close();
        }
      });
    }

    if (sysAssetModalCustomizeBtn) {
      sysAssetModalCustomizeBtn.addEventListener('click', () => {
        if (activeViewingSysAsset) {
          const asset = activeViewingSysAsset;
          sysAssetModal.close();
          openCharacterStudio(null, asset, studioHomeWorkspace.hidden ? 'comic' : 'home');
        }
      });
    }

    // 7. Sidebar Assets Source Toggle (In Comic Studio)
    if (sourceProjectAssetsBtn) {
      sourceProjectAssetsBtn.addEventListener('click', () => {
        sidebarAssetSource = 'project';
        renderAssetsGallery();
      });
    }

    if (sourceSystemLibraryBtn) {
      sourceSystemLibraryBtn.addEventListener('click', () => {
        sidebarAssetSource = 'system';
        renderAssetsGallery();
      });
    }
  }

  /* ==========================================================================
     Inline Project Title Editor
     ========================================================================== */
  function setupInlineTitleEditor() {
    let previousValue = '';

    projectTitleInput.addEventListener('focus', () => {
      previousValue = projectTitleInput.value;
      projectTitleInput.select();
    });

    const commitTitle = () => {
      const activeProject = store.getActiveProject();
      if (!activeProject) return;

      const newTitle = projectTitleInput.value.trim();
      if (!newTitle) {
        projectTitleInput.value = previousValue;
        return;
      }

      if (newTitle !== activeProject.title) {
        store.renameProject(activeProject.id, newTitle);
        saveStatus.textContent = 'Saved ✓';
        saveStatus.classList.add('saved');
        setTimeout(() => {
          saveStatus.textContent = 'Saved';
          saveStatus.classList.remove('saved');
        }, 1800);
      }
    };

    projectTitleInput.addEventListener('blur', commitTitle);
    projectTitleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        projectTitleInput.blur();
      } else if (e.key === 'Escape') {
        projectTitleInput.value = previousValue;
        projectTitleInput.blur();
      }
    });

    renameProjectBtn.addEventListener('click', () => {
      projectTitleInput.focus();
    });
  }

  function setupLayoutLibraryHandlers() {
    // 1. Header quick expand button
    if (openLayoutModalQuickBtn) {
      openLayoutModalQuickBtn.addEventListener('click', () => {
        openLayoutModal();
      });
    }

    // 2. Stage toolbar layout button
    if (pageLayoutBtn) {
      pageLayoutBtn.addEventListener('click', () => {
        openLayoutModal();
      });
    }

    // 3. Sidebar filter chips
    if (layoutFilterChips) {
      layoutFilterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip-btn');
        if (!chip) return;
        layoutFilterChips.querySelectorAll('.chip-btn').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        layoutSidebarFilter = chip.dataset.layoutFilter || 'all';
        renderLayoutsLibrary();
      });
    }

    // 4. Sidebar search input
    if (layoutSearchInput) {
      layoutSearchInput.addEventListener('input', (e) => {
        layoutSidebarSearch = e.target.value;
        renderLayoutsLibrary();
      });
    }

    // 5. Modal filter chips
    if (modalLayoutFilterChips) {
      modalLayoutFilterChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip-btn');
        if (!chip) return;
        modalLayoutFilterChips.querySelectorAll('.chip-btn').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        layoutModalFilter = chip.dataset.layoutFilter || 'all';
        renderLayoutsLibrary();
      });
    }

    // 6. Modal search input
    if (modalLayoutSearchInput) {
      modalLayoutSearchInput.addEventListener('input', (e) => {
        layoutModalSearch = e.target.value;
        renderLayoutsLibrary();
      });
    }

    // 7. Modal close buttons
    if (closeLayoutLibraryModalBtn) {
      closeLayoutLibraryModalBtn.addEventListener('click', () => {
        layoutLibraryModal?.close();
      });
    }
    if (closeLayoutLibraryModalFooterBtn) {
      closeLayoutLibraryModalFooterBtn.addEventListener('click', () => {
        layoutLibraryModal?.close();
      });
    }

    // 8. Gutter size select
    if (modalGutterSizeSelect) {
      modalGutterSizeSelect.addEventListener('change', (e) => {
        const activePage = store.getActivePage();
        if (activePage) {
          store.setPageGutter(activePage.id, parseInt(e.target.value, 10));
        }
      });
    }

    // 9. Apply layout to all pages in project
    if (applyLayoutToAllPagesBtn) {
      applyLayoutToAllPagesBtn.addEventListener('click', () => {
        const activePage = store.getActivePage();
        if (!activePage) return;
        const lid = activePage.layout || 'classic_6_grid';
        store.setAllPagesLayout(lid);
        const applied = COMIC_LAYOUT_CATALOG.find(x => x.id === lid);
        showToast(`Applied ${applied?.name || 'layout'} across all project pages!`, 'success');
        layoutLibraryModal?.close();
      });
    }
  }

  function performQuickSave() {
    const project = store.getActiveProject();
    if (!project) return;
    project.updatedAt = Date.now();
    store.saveState();
    const statusEl = document.getElementById('saveStatus');
    if (statusEl) {
      statusEl.textContent = 'Saved • Just now';
      statusEl.classList.add('saved-flash');
      setTimeout(() => statusEl.classList.remove('saved-flash'), 1200);
    }
    showToast(`Project "${project.title}" saved!`, 'success');
  }

  function performSaveToDisk() {
    const project = store.getActiveProject();
    if (!project) return;
    project.updatedAt = Date.now();
    store.saveState();
    const cleanTitle = (project.title || 'Graphic_Novel').replace(/[^a-z0-9]/gi, '_');
    const backupData = JSON.stringify(project, null, 2);
    const blob = new Blob([backupData], { type: 'application/json' });
    triggerBlobDownload(blob, `${cleanTitle}.gnstudio`);
  }

  function setupSaveProjectHandlers() {
    const saveBtn = document.getElementById('saveProjectBtn');
    const saveMenuBtn = document.getElementById('saveProjectMenuBtn');
    const saveDropdownMenu = document.getElementById('saveDropdownMenu');
    const saveDropdownContainer = document.getElementById('saveProjectDropdown');
    const saveBrowserActionBtn = document.getElementById('saveBrowserActionBtn');
    const saveToDiskActionBtn = document.getElementById('saveToDiskActionBtn');

    if (saveBtn) {
      saveBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (saveDropdownMenu) saveDropdownMenu.hidden = true;
        performQuickSave();
      });
    }

    if (saveMenuBtn && saveDropdownMenu) {
      saveMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        saveDropdownMenu.hidden = !saveDropdownMenu.hidden;
      });
    }

    if (saveBrowserActionBtn) {
      saveBrowserActionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (saveDropdownMenu) saveDropdownMenu.hidden = true;
        performQuickSave();
      });
    }

    if (saveToDiskActionBtn) {
      saveToDiskActionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (saveDropdownMenu) saveDropdownMenu.hidden = true;
        performSaveToDisk();
      });
    }

    document.addEventListener('click', (e) => {
      if (saveDropdownMenu && !saveDropdownMenu.hidden && saveDropdownContainer && !saveDropdownContainer.contains(e.target)) {
        saveDropdownMenu.hidden = true;
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        performQuickSave();
      }
    });
  }

  window.performQuickSave = performQuickSave;
  window.performSaveToDisk = performSaveToDisk;

  /* ==========================================================================
     All Event Listeners
     ========================================================================== */
  function setupEventListeners() {
    // 1. ADD PAGE DROPDOWN BEHAVIOR
    addPageBtn.addEventListener('click', (e) => {
      toggleAddPageMenu(e);
    });

    toolbarAddPageBtn.addEventListener('click', (e) => {
      tabPagesBtn.click();
      toggleAddPageMenu(e);
      pagesSidebarPanel.scrollTop = 0;
    });

    addBlankPageAction.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAddPageMenu();
      store.addPage();
    });

    insertAfterPageAction.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAddPageMenu();
      const activeProject = store.getActiveProject();
      const activePage = store.getActivePage();
      if (activeProject && activePage) {
        store.addPage(activeProject.id, { insertAfterId: activePage.id });
      } else {
        store.addPage();
      }
    });

    duplicatePageAction.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAddPageMenu();
      const activeProject = store.getActiveProject();
      const activePage = store.getActivePage();
      if (activeProject && activePage) {
        store.addPage(activeProject.id, {
          insertAfterId: activePage.id,
          duplicatePageId: activePage.id
        });
      } else {
        store.addPage();
      }
    });

    document.addEventListener('click', (e) => {
      if (!addPageDropdownContainer.contains(e.target)) {
        closeAddPageMenu();
      }
    });

    // 2. DELETE CURRENT PAGE
    deleteCurrentPageBtn.addEventListener('click', () => {
      const activePage = store.getActivePage();
      if (activePage) {
        confirmDeletePage(activePage);
      }
    });

    // 3. SIDEBAR TABS (Pages / Layouts / Assets)
    tabPagesBtn.addEventListener('click', () => {
      activateSidebarTab('pages');
    });

    if (tabLayoutsBtn) {
      tabLayoutsBtn.addEventListener('click', () => {
        activateSidebarTab('layouts');
      });
    }

    tabAssetsBtn.addEventListener('click', () => {
      activateSidebarTab('assets');
    });

    // Setup Layout Library handlers
    setupLayoutLibraryHandlers();

    // Setup Panel Settings Context Menu handlers
    setupPanelSettingsMenuHandlers();

    // Setup Add Content Popover & Text Inspector handlers
    setupAddContentMenuHandlers();
    setupTextInspectorHandlers();
    setupSaveProjectHandlers();
    setupPanelActionToolbarHandlers();
    setupDistinctiveFeaturesHandlers();
    setupFacialFeaturesHandlers();
    setupStanceHandlers();
    setupRosterOrganizationHandlers();

    // 4. ASSETS ACTIONS
    assetCategoryPills.addEventListener('click', (e) => {
      const pill = e.target.closest('.category-pill');
      if (!pill) return;
      assetCategoryPills.querySelectorAll('.category-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentAssetCategory = pill.dataset.category;
      renderAssetsGallery();
    });

    assetSearchInput.addEventListener('input', (e) => {
      currentAssetSearchQuery = e.target.value.trim();
      renderAssetsGallery();
    });

    uploadAssetBtn.addEventListener('click', () => assetFileInput.click());
    assetDropzone.addEventListener('click', () => assetFileInput.click());

    assetFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFilesUpload(Array.from(e.target.files));
        assetFileInput.value = '';
      }
    });

    assetDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      assetDropzone.classList.add('dragover');
    });
    assetDropzone.addEventListener('dragleave', () => {
      assetDropzone.classList.remove('dragover');
    });
    assetDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      assetDropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFilesUpload(Array.from(e.dataTransfer.files));
      }
    });

    closeAssetDetailBtn.addEventListener('click', () => assetDetailModal.close());
    closeAssetDetailFooterBtn.addEventListener('click', () => assetDetailModal.close());

    saveAssetDetailBtn.addEventListener('click', async () => {
      if (!activeEditingAsset) return;
      activeEditingAsset.name = assetNameInput.value.trim() || activeEditingAsset.name;
      activeEditingAsset.category = assetCategorySelect.value;
      activeEditingAsset.updatedAt = Date.now();
      await dbSaveAsset(activeEditingAsset);
      await refreshProjectAssets();
      assetDetailModal.close();
    });

    deleteAssetBtn.addEventListener('click', () => {
      if (!activeEditingAsset) return;
      openConfirmDialog({
        title: `Delete "${activeEditingAsset.name}"?`,
        message: 'Are you sure you want to remove this asset? This action cannot be undone.',
        okText: 'Delete Asset',
        onConfirm: async () => {
          await dbDeleteAsset(activeEditingAsset.id);
          assetDetailModal.close();
          await refreshProjectAssets();
        }
      });
    });

    // 5. PROJECT SETTINGS SETUP
    setupProjectSettingsHandlers();

    // 6. PAGE SETTINGS SETUP
    setupPageSettingsHandlers();

    // 7. EXPORT SETUP
    setupExportHandlers();

    // 8. CHARACTER CREATOR STUDIO SETUP
    setupCharacterStudioHandlers();

    // 8b. CHROME BROWSER OPTIMIZATIONS SETUP
    setupChromeOptimizations();

    // 8c. STUDIO HOMEPAGE & SYSTEM LIBRARY SETUP
    setupStudioHomeHandlers();

    // 9. PROJECTS MODAL ACTIONS
    manageProjectsBtn.addEventListener('click', () => {
      renderProjectsList();
      projectsModal.showModal();
      newProjectTitleInput.value = '';
    });

    newProjectBtn.addEventListener('click', () => {
      renderProjectsList();
      projectsModal.showModal();
      newProjectTitleInput.value = '';
      setTimeout(() => newProjectTitleInput.focus(), 50);
    });

    closeProjectsModalBtn.addEventListener('click', () => projectsModal.close());
    closeProjectsModalFooterBtn.addEventListener('click', () => projectsModal.close());

    const handleCreateProject = () => {
      const title = newProjectTitleInput.value.trim() || 'Untitled Graphic Novel';
      const preset = newProjectSizePresetSelect.value || 'us-comic';
      store.createProject(title, preset);
      newProjectTitleInput.value = '';
      projectsModal.close();
      closeStudioHome('comic');
    };

    createProjectConfirmBtn.addEventListener('click', handleCreateProject);
    newProjectTitleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleCreateProject();
    });

    // 10. CONFIRM MODAL ACTIONS
    confirmCancelBtn.addEventListener('click', () => {
      confirmModal.close();
      pendingConfirmAction = null;
    });

    confirmOkBtn.addEventListener('click', () => {
      if (typeof pendingConfirmAction === 'function') {
        pendingConfirmAction();
      }
      confirmModal.close();
      pendingConfirmAction = null;
    });

    // Backdrop clicks to close dialogs
    [projectsModal, projectSettingsModal, pageSettingsModal, assetDetailModal, confirmModal, exportModal, sysAssetModal, layoutLibraryModal].forEach((modal) => {
      if (!modal) return;
      modal.addEventListener('click', (e) => {
        const rect = modal.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          modal.close();
        }
      });
    });

    // 10. VIEW MODE & SPREAD NAVIGATION
    singlePageViewBtn.addEventListener('click', () => {
      if (viewMode !== 'single') {
        viewMode = 'single';
        render();
        fitZoom();
      }
    });

    spreadViewBtn.addEventListener('click', () => {
      if (viewMode !== 'spread') {
        viewMode = 'spread';
        render();
        fitZoom();
      }
    });

    // Clicking pages in spread mode switches active focused page
    leftComicPage.addEventListener('click', () => {
      if (viewMode === 'spread') {
        const activeProj = store.getActiveProject();
        const activePage = store.getActivePage();
        if (!activeProj || !activePage || activePage.pageNumber <= 1) return;
        const leftPageNum = (activePage.pageNumber % 2 === 0) ? activePage.pageNumber : activePage.pageNumber - 1;
        const leftPage = activeProj.pages.find(p => p.pageNumber === leftPageNum);
        if (leftPage && activePage.id !== leftPage.id) {
          store.setActivePage(leftPage.id);
        }
      }
    });

    comicPage.addEventListener('click', () => {
      if (viewMode === 'spread') {
        const activeProj = store.getActiveProject();
        const activePage = store.getActivePage();
        if (!activeProj || !activePage || activePage.pageNumber <= 1) return;
        const leftPageNum = (activePage.pageNumber % 2 === 0) ? activePage.pageNumber : activePage.pageNumber - 1;
        const rightPageNum = leftPageNum + 1;
        const rightPage = activeProj.pages.find(p => p.pageNumber === rightPageNum);
        if (rightPage && activePage.id !== rightPage.id) {
          store.setActivePage(rightPage.id);
        }
      }
    });

    const handleNavigatePrev = () => {
      const activeProj = store.getActiveProject();
      const activePage = store.getActivePage();
      if (!activeProj || !activePage) return;

      if (viewMode === 'single') {
        if (activePage.pageNumber > 1) {
          const target = activeProj.pages.find(p => p.pageNumber === activePage.pageNumber - 1);
          if (target) store.setActivePage(target.id);
        }
      } else {
        // Spread navigation: Page 1 is Standalone Cover, Spreads start at Pages 2 & 3
        if (activePage.pageNumber === 1) return;
        const leftPageNum = (activePage.pageNumber % 2 === 0) ? activePage.pageNumber : activePage.pageNumber - 1;
        if (leftPageNum === 2) {
          // Go back to Page 1 (Cover)
          const p1 = activeProj.pages.find(p => p.pageNumber === 1);
          if (p1) store.setActivePage(p1.id);
        } else {
          // Go to previous spread's left page
          const prevTarget = activeProj.pages.find(p => p.pageNumber === leftPageNum - 2);
          if (prevTarget) store.setActivePage(prevTarget.id);
        }
      }
    };

    const handleNavigateNext = () => {
      const activeProj = store.getActiveProject();
      const activePage = store.getActivePage();
      if (!activeProj || !activePage) return;

      if (viewMode === 'single') {
        if (activePage.pageNumber < activeProj.pages.length) {
          const target = activeProj.pages.find(p => p.pageNumber === activePage.pageNumber + 1);
          if (target) store.setActivePage(target.id);
        }
      } else {
        // Spread navigation
        if (activePage.pageNumber === 1) {
          // Move from Cover to first spread (Page 2)
          const p2 = activeProj.pages.find(p => p.pageNumber === 2);
          if (p2) store.setActivePage(p2.id);
        } else {
          const leftPageNum = (activePage.pageNumber % 2 === 0) ? activePage.pageNumber : activePage.pageNumber - 1;
          const nextTargetNum = leftPageNum + 2;
          const nextTarget = activeProj.pages.find(p => p.pageNumber === nextTargetNum);
          if (nextTarget) {
            store.setActivePage(nextTarget.id);
          }
        }
      }
    };

    prevSpreadBtn.addEventListener('click', handleNavigatePrev);
    nextSpreadBtn.addEventListener('click', handleNavigateNext);

    // 11. ZOOM BUTTONS
    zoomInBtn.addEventListener('click', () => setZoom(currentZoom + 0.15));
    zoomOutBtn.addEventListener('click', () => setZoom(currentZoom - 0.15));
    zoomFitBtn.addEventListener('click', fitZoom);

    // 12. KEYBOARD SHORTCUTS
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAddPageMenu();
      }

      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        store.addPage();
      } else if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        e.preventDefault();
        if (viewMode !== 'single') {
          viewMode = 'single';
          render();
          fitZoom();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === '2') {
        e.preventDefault();
        if (viewMode !== 'spread') {
          viewMode = 'spread';
          render();
          fitZoom();
        }
      } else if (e.key === 'ArrowLeft') {
        handleNavigatePrev();
      } else if (e.key === 'ArrowRight') {
        handleNavigateNext();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom(currentZoom + 0.15);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setZoom(currentZoom - 0.15);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        setZoom(1.0);
      }
    });

    setTimeout(() => fitZoom(), 80);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  /* ==========================================================================
     Bootstrap Application
     ========================================================================== */
  function start() {
    window.graphicNovelStore = store;
    window.getCharacterMannequinSvg = getCharacterMannequinSvg;
    window.buildCharacterHairSvg = buildCharacterHairSvg;
    window.buildCharacterClothingSvg = buildCharacterClothingSvg;
    window.CLOTHING_STYLE_CATALOG = CLOTHING_STYLE_CATALOG;
    try {
      setupEventListeners();
      setupInlineTitleEditor();
      render();
      store.subscribe(() => render());
      openStudioHome('projects', false);
    } catch (e) {
      console.warn("Bootstrap partial init:", e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
