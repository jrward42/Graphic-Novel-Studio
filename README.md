# Graphic Novel Studio

A modern, browser-based creative interface for creating graphic novels, setting project formats, configuring page borders & margins, adjusting publication & binding options, managing pages, and organizing project assets.

## Core Features

### 1. View Modes: Single Page vs. Two-Page Spread
- **Single Page View (`Ctrl+1`)**: Focus on individual pages in isolation with dedicated margin and border inspections.
- **Two-Page Spread View (`Ctrl+2`)**: View facing pages side-by-side as they appear in a printed graphic novel or physical book.
- **Page 1 Standalone Rule**:
  - Page 1 is treated as the cover/title page and is **never** paired into a spread.
  - Spreads begin at every two pages:
    - **Spread 1**: Page 2 (Left) & Page 3 (Right)
    - **Spread 2**: Page 4 (Left) & Page 5 (Right)
    - **Spread N**: Page `2N` (Left) & Page `2N + 1` (Right)
- **Interactive Facing Pages**:
  - Center book crease / spine fold divider between facing pages.
  - Active focused page is highlighted with a crisp accent ring.
  - Clicking either facing page immediately selects and focuses that page for editing borders or inspecting metadata.
  - Smart unassigned facing page placeholder if project ends on an even page.
- **Spread-Aware Sidebar Thumbnails**:
  - In Spread mode, the sidebar visually groups facing pages into spread pairs with mini spine creases, letting you navigate directly to any spread with a single click.
- **Navigation & Shortcuts**:
  - Dedicated Previous/Next buttons (`prevSpreadBtn`, `nextSpreadBtn`) and keyboard arrow navigation (`ArrowLeft` / `ArrowRight`) seamlessly step through spreads.
  - Auto-fit zoom adapts to double-page spread width (`1174px`) so facing pages fit neatly on screen without clipping.

### 2. Publication & Binding Options (Print vs Digital)
- **Publication Targets**:
  - **Digital Publication** (Web, Tablets, PDF): Symmetric borders with zero spine binding offset.
  - **Physical Print Publication**: Adds an asymmetrical gutter allowance on the bound edge so artwork and text are not lost in the book spine or fold.
- **Binding Edge Options**:
  - **None (Digital / Loose Leaf)**: Equal margins, no spine offset.
  - **Left Binding**: Standard Western books & comics (left-to-right reading).
  - **Right Binding**: Traditional Manga format (right-to-left reading).
  - **Top Binding**: Calendar / notepad / flip-pad format.
  - **Alternating Spreads**: Smart facing-page margins (odd pages have left spine gutter, even pages have right spine gutter).
- **Gutter Allowance**:
  - Quick chips: Slim (+12px), Standard (+20px), Wide (+32px), or slider from +4px to +48px.
- **Spine Guide Overlay**:
  - Non-printing visual hatched indicator on the bound edge of the active page showing the exact spine binding zone.
- **Sidebar Thumbnail Reflection**:
  - Miniature page thumbnails proportionally reflect the binding gutter offset on each page.

### 3. Settings Architecture: Project Defaults vs. Page Overrides
- **Unified "Project Settings" Menu (`#projectSettingsBtn`)**:
  - Accessible directly from the top header bar.
  - **Defaults Tab**: Define project-wide default borders (Standard, Manga, Graphic Novel, Webtoon, Full Bleed, Custom) and default background color (Full Page vs. Live Art Area).
  - **Canvas Size & Format Tab**: Configure project dimensions (US Comic, Manga, European Album, Webtoon Strip, Square Novel, or Custom px dimensions).
  - **Publication & Binding Tab**: Set physical book binding edge (Left, Right, Top, None), gutter allowance width, and non-printing spine guides.
  - **Image Quality Tab (Project Settings Only)**: Configure global resolution, asset downscaling, and compression fidelity across the project:
    - **Draft / Web**: 72 DPI, 60% quality, JPEG, max 1200px (~350 KB/page).
    - **Standard HD**: 150 DPI, 80% quality, WebP/Auto, max 2048px (~850 KB/page).
    - **High Definition (Print Ready)**: 300 DPI, 92% quality, Auto, max 4096px (~1.6 MB/page).
    - **Ultra / Archival**: 600 DPI, 100% uncompressed lossless PNG, original dimensions (~4.5 MB/page).
    - **Fine-Tuning Controls**: Interactive quality percentage slider (50–100%), target DPI selector (72, 150, 300, 600 DPI), compression format selector (Auto, WebP, JPEG, PNG), and downscaling cap (Original, 4K, 2K, 1200px).
    - **Live Quality & Storage Inspection Card**: Real-time fidelity rating, storage estimation, and recommended output target.
    - **Asset Upload Optimization**: Automatically optimizes newly uploaded assets to conform to the project's active image quality settings.
- **Unified "Page Settings" Menu (`#pageSettingsBtn`)**:
  - Accessible on the canvas toolbar with active swatch preview and status pill (`Default`, `Border Override`, `Bg Override`, `Custom Overrides`).
  - Configure borders and background color specifically for the active page.
  - For each setting type (Border and Background), toggle between:
    - **Project default (Inherit)**: Dynamically inherits project defaults.
    - **Custom Page Override**: Sets independent custom borders or background color for this page.
  - Includes a one-click **"Match All Project Defaults"** action to reset both border and background back to project defaults.
- **Inheritance & Override Preservation Rules**:
  - **Strict Hierarchy**: Page settings always override project settings.
  - **Override Protection**: Updating project defaults updates all inheriting pages immediately, but **preserves pages that have custom overrides** for that setting type (e.g. if Page 2 has a custom blue background and project default background is changed to red, Page 2 remains blue).
  - **Default Reversion**: Selecting "Project default" on any page dynamically attaches it back to the project default values.
- **Clear Individual Page Settings in Project Settings**:
  - **Clear Page Borders (`#projClearBorderOverridesBtn`)**: Clears custom border overrides on all pages across the project and sets every page's border back to the project default border.
  - **Clear Page Backgrounds (`#projClearBgOverridesBtn`)**: Clears custom background overrides on all pages across the project and sets every page's background back to the project default background.
  - **Clear All Page Overrides (`#projClearAllOverridesBtn`)**: Reverts all pages in the project to project defaults for both borders and backgrounds simultaneously.
  - **Live Override Indicators**: Each setting type displays real-time override status badges and counters indicating exactly how many pages currently have custom overrides.

### 4. Page Management
- Unified Add Page dropdown: Add at End, Insert After Current Page, Duplicate Current Page.
- Dynamic sequential page re-numbering.
- Single-page deletion protection.

### 5. Project Assets Space
- High-capacity IndexedDB storage for images.
- Drag-and-drop dropzone & file picker.
- Categories: Characters, Backgrounds, Props, SFX & Textures.
- Live search & Asset detail lightbox with editing & metadata.

### 6. Export Finished Project (PDF, CBZ, ZIP, Single Image, Project Backup)
- **Top Bar Export Button (`#exportProjectBtn`)**:
  - Prominently featured in the header bar with a vibrant indigo-to-purple gradient.
- **Multiple Supported Export Formats**:
  - **PDF Document (`.pdf`)** *(Recommended)*: Complete multi-page standard PDF 1.4 document with embedded high-resolution JPEG streams, ready for print shops, digital readers, or tablet viewing.
  - **Comic Book Archive (`.cbz`)**: Standard comic e-reader package containing ordered high-resolution images (`page_001.jpg`, `page_002.jpg`, etc.) and a standardized `ComicInfo.xml` metadata file, fully compatible with Chunky, Panels, CDisplayEx, and ComicRack.
  - **Image Archive (`.zip`)**: ZIP package of standalone numbered high-resolution images encoded in PNG (lossless), JPEG, or WebP.
  - **Active Page Image**: Fast single image download (`.png`, `.jpg`, `.webp`) of the currently focused page or spread.
  - **Project Data Backup (`.gnstudio` / `.json`)**: Complete project JSON archive containing all pages, borders, backgrounds, publication gutters, canvas sizes, and image quality settings for archiving or restoring.
- **Export Options & Range**:
  - **Page Range**: All Pages (Entire Project), Active Page Only, Active Two-Page Spread, or Custom Page Range (e.g. `1-3, 5`).
  - **Page Layout**: Individual Sequential Pages vs. Facing Two-Page Spreads (Book View with Page 1 standalone cover and paired facing pages).
  - **Quality & Resolution**: Match Project Settings (recommended), Print Ready (300 DPI • 92% Quality), Standard HD (150 DPI • 80% Quality), Draft / Web (72 DPI • 60% Quality), or Ultra / Archival (600 DPI • Lossless).
  - **Binding & Gutter Checkbox**: Option to include publication binding gutter offset on bound edges.
  - **Page Numbering Checkbox**: Option to include centered page footer marks (`- 1 -`).
- **Live Summary & Progress**:
  - Real-time readout of target format, page count, canvas dimensions, color profile, and estimated file size.
  - Animated progress bar with percentage readout and step-by-step rendering feedback.
  - Quick **"Print via Browser..."** action with dedicated `@media print` CSS rules for clean, standalone page-break printing.
- **Zero Backend Dependencies**:
  - 100% pure client-side standard PDF 1.4 compiler, standard PKZip archive generator with IEEE 802.3 CRC-32 checksums, and HTML5 Canvas renderer with zero external libraries.

### 7. Character Creator Studio (Full-Page Workspace)
- **Full-Page Immersive Interface**:
  - The Character Creator Studio is a dedicated, full-page workspace (`100vw` × `100vh`) designed for deep character design without screen clutter.
  - Opening the studio automatically hides the main comic app header and comic canvas, allocating the entire display to character modeling, measurement, and roster management.
  - Dedicated studio topbar with project breadcrumb (`Project / Character Creator Studio`), active character indicator, fullscreen presentation toggle (`#charStudioFullscreenBtn`), "New Character", "Save Character", and "Save & Return".
- **Access via Assets Sidebar (`#openCharacterStudioBtn`)**:
  - Prominent launch banner in the Assets panel with a dynamic live character counter badge.
  - Smooth View Transitions API morph between comic pages and full-page character studio.
- **Character Identity & View Angles**:
  - **Character Name**: Displayed live across the topbar breadcrumbs, active editing pill, stage floating height tag, floor nameplate, and Character Sheet header.
  - **View Angle Controls (`0°`–`345°` in `15°` Increments)**: Rotate the character in `15°` increments on the main stage using the angle slider (`#charViewAngleSlider`) or `-15°` / `+15°` step buttons (`#charAnglePrevBtn`, `#charAngleNextBtn`).
- **Character Sheet Section (`#characterSheetSection`)**:
  - Accessible via the **"Character Sheet"** button in the studio topbar (`#topCharacterSheetBtn`), left sidebar (`#sidebarCharacterSheetBtn`), or stage view toolbar (`#stageModeSheetBtn`).
  - Displays the character in **24 turnaround positions** (`0°`, `15°`, `30°`, `45°`, `60°`, `75°`, `90°`, `105°`, `120°`, `135°`, `150°`, `165°`, `180°`, `195°`, `210°`, `225°`, `240°`, `255°`, `270°`, `285°`, `300°`, `315°`, `330°`, `345°`) standing facing forward, neutral expression, hands at sides.
  - Includes an interactive **15° Turntable Focus** bar (`#sheetTurntableSlider`) and view filter chips (`All 24 Angles`, `Front & 3/4 Front`, `Side Profiles`, `Back & 3/4 Back`).
  - Adjusting any height, proportion, or body-part detail slider on the left sidebar updates all 24 angle cards in the Character Sheet in real time. Clicking `"View on Stage →"` (or double-clicking any angle card) loads that angle directly onto the main measurement stage.
- **2D Sim-Creator Style Proportional Controls**:
  - **Base Human Model Toggle (`#charBaseGenderToggle`)**: Switch between **Female Model** and **Male Model** anatomical blank slates.
  - **Height Slider (`#charHeightSlider`)**: Fine-grained stature adjustment from 90 cm to 230 cm with bidirectional Imperial (`ft`/`in`) and Metric (`cm`) inputs.
  - **Leg Length Slider (`#charLegLengthSlider`)**: Adjust lower-body femur/tibia length from `20%` (Short) to `300%` (Long), dynamically shifting hip, waist, and knee articulation while anchoring feet to the 240cm stage floor.
  - **Arm Length Slider (`#charArmLengthSlider`)**: Adjust overall arm reach from `20%` (Short) to `300%` (Long), dynamically scaling elbow, wrist, and hand positions by the character's sides.
  - **Details Settings (Individual Body Part Sliders — `#charDetailsSettingsCard`, all ranging from `20%` to `300%`)**:
    - **Head Length (`#charHeadLengthSlider`) & Head Width (`#charHeadWidthSlider`)**: `20%`–`300%` cranial/jaw vertical length and horizontal breadth, automatically scaling facial features and adjusting neck/shoulder attachment so larger heads never overlap the torso.
    - **Neck Length (`#charNeckLengthSlider`) & Neck Width (`#charNeckWidthSlider`)**: `20%`–`300%` neck height and breadth, smoothly shifting shoulder/torso landmarks and scaling anterior/posterior neck depth across all 24 angles.
    - **Ear Length (`#charEarLengthSlider`) & Ear Width (`#charEarWidthSlider`)**: `20%`–`300%` vertical ear height and lateral projection from the cranium.
    - **Upper Arm Length (`#charUpperArmLengthSlider`) & Upper Arm Width (`#charUpperArmWidthSlider`)**: `20%`–`300%` shoulder-to-elbow length and bicep/tricep thickness.
    - **Forearm Length (`#charForearmLengthSlider`) & Forearm Width (`#charForearmWidthSlider`)**: `20%`–`300%` elbow-to-wrist length and forearm breadth.
    - **Hand Length (`#charHandLengthSlider`) & Hand Width (`#charHandWidthSlider`)**: `20%`–`300%` palm/finger length and hand breadth.
    - **Chest Size (`#charChestSizeSlider`)**: `20%`–`300%` upper torso and ribcage breadth.
    - **Breast Size (`#charBreastSizeSlider`)**: `20%`–`300%` bust/pectoral volume, lower contour drop, outer swell, and under-bust cel-shading.
    - **Waist Size (`#charWaistSizeSlider`)**: `20%`–`300%` natural waist taper.
    - **Lower Abdomen Size (`#charLowerAbdomenSizeSlider`)**: `20%`–`300%` lower belly width and contour between the waist and hips.
    - **Hip Size (`#charHipSizeSlider`)**: `20%`–`300%` pelvic and outer hip breadth.
    - **Thigh Size (`#charThighSizeSlider`)**: `20%`–`300%` upper-leg outer and inner thigh fullness.
    - **Calf Size (`#charCalfSizeSlider`)**: `20%`–`300%` lower-leg gastrocnemius curve.
    - **Foot Size (`#charFootSizeSlider`)**: `20%`–`300%` foot spread, width, and instep height.
    - **Reset Details (`#resetBodyDetailsBtn`)**: One-click reset of all 20 body-part detail sliders back to `100%`.
  - **Skin Color Picker & Swatches (`#charSkinColorPicker`)**: Full custom color picker plus 7 curated European comic skin tone swatches with automatic algorithmic cel-shading (derived base, highlight, shadow, deep shadow, and lip tones).
  - **Eye Color Picker & Swatches (`#charEyeColorPicker`)**: Full custom color picker plus 7 iris swatches that update the character's irises in real time.
  - **Hair Library & Styling (`#charHairSectionCard`)**:
    - Tailored for settings bridging realistic 13th-century European chivalry/history and mythical Arthurian fantasy.
    - **15 Authentic & Mythic Hairstyle Options**:
      1. **13th C. Squire & Knight Pageboy** (`pageboy_bob`): Authentic High Medieval blunt chin bob with brow fringe bangs.
      2. **Chivalric Shoulder Waves** (`knightly_waves`): Shoulder-length flowing waves popular among questing Arthurian knights.
      3. **13th C. Clerical Tonsure** (`monastic_tonsure`): Authentic clerical shaven crown patch encircled by a dark parietal hair ring.
      4. **Queen Guinevere's Twin Plaits** (`guinevere_braids`): Long front chest braids bound with golden and silk ribbon ties.
      5. **Merlin's Arch-Mage Flow** (`merlin_locks`): Flowing arch-mage locks cascading over the shoulders and upper chest.
      6. **Morgan le Fay Cascade** (`enchantress_cascade`): Dramatic undulating wave cascade reaching down to the waist.
      7. **High Noble Coronet / Braided Halo Arch** (`crown_braid`): Regal braided coronet framing the crown with low chignon.
      8. **Crusader / Paladin Layered Mane** (`warrior_flow`): Layered chivalric mane falling naturally under chainmail coifs.
      9. **Yeoman Archer's Short Crop** (`archers_crop`): Practical medieval short crop with textured crown bangs.
      10. **Lady of the Lake Curtain Waves** (`lake_waves`): Ethereal, undulating curtain waves drifting past the collarbones.
      11. **Barbette Chignon / Aristocratic Low Bun** (`noble_chignon`): Refined aristocratic hair gathering at the nape.
      12. **Court Maiden's Loose Tresses** (`maiden_tresses`): Center-parted natural flow resting across the upper back.
      13. **Shieldmaiden Half-Up Plait** (`shieldmaiden_braid`): Crown braids pulled into a central plait with loose sides.
      14. **Celtic / Briton Battle Plait** (`warrior_braid`): Single warrior braid hanging down the spine.
      15. **Bald / Clean Anatomical Scalp** (`none`): Clean anatomical scalp for bald figures, helmets, or coifs.
    - **Category Filter Chips (`#charHairFilterChips`)**: Filter hairstyles instantly by `All`, `13th C. Realistic`, `Arthurian Mythic`, `Short/Medium`, or `Long/Braided`.
    - **14 Historical & Mythical Hair Color Palettes (`#charHairColorSwatches`)**:
      - *Realistic 13th C. / Natural European Medieval*: Raven Black, Dark Chestnut, Walnut Brown, Russet Auburn, Highland Copper (Celtic Red), Sunset Amber, Golden Honey, Pale Flaxen, Ash Brown, Slate Grey.
      - *Mythical Arthurian Fantasy*: Merlin Silver (Moonlit), Morgan Midnight (Blue-Black), Avalon Pearl (Fae Starlight), Forest Moss (Green Knight).
    - **360° Multi-Layer Vector Depth Sorting**:
      - *Layer 1.5 (`backBehind`)*: Long hair tresses falling behind the shoulders in front and 3/4 views.
      - *Layer 3.5 (`backOver`)*: Hair cascading over the back in rear views (`c < -0.15`).
      - *Layer 4.5 (`crown`)*: Hair cap volume, brow fringe, halo braid, or shaven tonsure crown over cranium and ears.
      - *Layer 4.6 (`frontChest`)*: Front twin plaits with ribbon ties draped over the chest and garments.
    - **Live 24-Angle Turnaround Synchronization**: Hair updates seamlessly across all 24 turnaround angles in the Character Sheet (`0°`–`345°`).
- **Stage Zoom In / Out & Closer Inspection (`#charStageZoomControls`)**:
  - **Zoom Out (`#charStageZoomOutBtn`)**, **Zoom Readout / Reset (`#charStageZoomResetBtn`)**, and **Zoom In (`#charStageZoomInBtn`)** controls in the stage toolbar scale the vector character and ruler from `75%` up to `300%` (also supports `Ctrl + Wheel` zooming and drag-to-pan when zoomed in).
- **European Graphic Novel (*Bande Dessinée* / *Ligne Claire*) Blank-Slate Figure Renderer**:
  - **Pose & Multi-Angle Turnaround**: Standing orthographic pose, arms and hands relaxed by the sides, neutral expression, rendered across all 24 angles in `15°` increments (`0°`–`345°`) with 3D depth-sorted limbs, balanced anterior/posterior sagittal contours, natural sloping trapezius and rounded deltoid shoulder caps, and Fritsch-Carlson monotone cubic Bezier splines (`buildSmoothVerticalSpline`) for $C^1$-smooth silhouettes even when Waist, Lower Abdomen, and Hips are at `300%`.
  - **360° Facial Feature & Ear Projection**: Continuous 3D perspective projection for eyes, nose, mouth, and ears. Strict anatomical ear depth-sorting ensures the near ear is anchored behind the jaw on the side of the head, occluded far ears are hidden behind the cranium, and ears never overlap facial features. Profile angles (`90°`, `270°`, and near-profiles) feature dedicated European *Ligne Claire* facial silhouettes (forehead, nasion, nose tip, lips, mentolabial groove, and chin bulb) with 100% opaque ink and crisp graphic-novel wedge profile eyes. Mouth projection utilizes a continuous signed-angle dental arch projection (`signedRad`) ensuring upper and lower lip volume (`skin.lip`), crisp parting cleft lines, commissure accents, and mentolabial under-lip shadows are rendered across all front, 3/4, and profile turnaround angles.
  - **Crisp India Ink Linework**: Distinct `#1a1614` ink outlines with anatomical ink detailing (clavicles, sternum, spine, scapulae, kneecaps, ankles, facial planes, and articulated fingers) and cel-shaded shadow planes.
  - **Dual Measurement Ruler**: Vertical ruler calibrated up to 240 cm (8 ft max) featuring metric ticks (every 10cm) and imperial foot marks (3ft, 4ft, 5ft, 6ft, 7ft) with horizontal reference lines across the stage.
  - **Body Build Archetypes**: Select between Athletic / Heroic, Slender / Lean, Muscular / Brawny, Stocky / Heavy, or Stylized Comic (8.5-head figure).
  - **Theme Colors & Studio Accents**: Choose from a signature palette or custom color picker to tint the studio garments, rim glow, and character sheets.
  - **Reference & Guide Toggles**: Compare against a 5'9" (175cm) Average Human reference ghost silhouette and toggle 8-head comic proportion division lines.
  - **View Modes**: Switch between `Single Character`, `All Characters Lineup`, and `Character Sheet` (`24` angles in `15°` increments).
- **Asset Integration & Model Sheets**:
  - Automatically generates a 400×560px character model sheet asset card upon saving (recording Height, View Angle, Leg %, Arm %, Skin hex, and Eye hex).
  - Saved directly into the project's IndexedDB assets gallery under the "Characters" category for use throughout your comic panels.
- **Project Roster Management**:
  - Project roster column displaying all characters with thumbnails, base model type, heights, and active highlights.
### 8. Chrome Browser Optimizations & Web Platform Enhancements
- **Progressive Web App (PWA) & Desktop Installation**:
  - Web App Manifest (`manifest.json`) and high-resolution vector app icons (`icon.svg`).
  - Seamless desktop app installation in Chrome with dedicated topbar button (`#installAppBtn`) listening to `beforeinstallprompt`.
  - Offline caching via lightweight Service Worker (`sw.js`).
- **Native File System Access API**:
  - Direct local file save via `window.showSaveFilePicker` for exports (PDF, CBZ, ZIP, PNG, JSON/GNStudio), allowing users to pick destination folders without download dialog clutter.
  - Native file opening via `window.showOpenFilePicker` (`#openProjectFromDiskBtn`) in the Projects modal to load `.gnstudio` or `.json` backups directly from disk.
- **Direct Clipboard Image Ingestion (`Ctrl+V`)**:
  - Automatic ingestion of images copied from Photoshop, Clip Studio Paint, or screenshots directly into Project Assets with instant toast confirmation.
- **View Transitions API (`document.startViewTransition`)**:
  - Butter-smooth cinematic morphs and cross-fades when transitioning between the Comic Pages Studio and the Character Creator Studio.
- **Rendering & Scroll Performance**:
  - `content-visibility: auto` and `contain-intrinsic-size` applied to large scrollable lists (assets gallery, character roster, page thumbnails) to skip off-screen rendering.
  - `overscroll-behavior: none` to prevent Chrome's elastic bounce and history swipe navigation.
  - Custom dark Chromium scrollbars (`::-webkit-scrollbar`).
  - Hardware acceleration hints (`will-change: transform`, `transform: translateZ(0)`).
- **Persistent Storage & Quota Management**:
  - Automatic persistent storage reservation via `navigator.storage.persist()`.
  - Real-time disk quota inspection in the Assets sidebar footer via `navigator.storage.estimate()`.
- **Fullscreen Presentation Mode**:
  - Toggle presentation mode via `#fullscreenBtn` or `F11` key (`document.documentElement.requestFullscreen`) for distraction-free reading of facing spreads.

### 9. Graphic Novel Studio Homepage & Multi-Project Hub
- **Dedicated Homepage Workspace (`#studioHomeWorkspace`)**:
  - Full-screen dashboard showing all graphic novel projects in a responsive grid.
  - Accessible at any time via the top navigation bar Home button (`#headerHomeBtn`) or brand logo (`#headerBrandHome`).
  - Seamless animated transition between Comic Studio, Character Studio, and the Homepage.
- **Top Bar & Segmented Navigation Tabs**:
  - **Projects Tab (`#homeTabProjectsBtn`)**: View and manage all user novels.
  - **System Library Tab (`#homeTabLibraryBtn`)**: Access built-in assets and human anatomical models.
  - **Character Creator Studio Tab (`#homeTabCharStudioBtn`)**: One-click direct shortcut into the full-page character studio.
  - **Quick Project Actions**: Create new project (`+ New Graphic Novel`), open `.gnstudio` or `.json` backups directly from disk (`#homeOpenDiskBtn`), and resume the active novel (`#homeResumeProjectBtn`).
- **Hero Banner & Studio Statistics Strip**:
  - Real-time stat counters: Total Projects, Total Pages across all novels, Characters Created, and Calibrated Human Models.
  - Spotlight Cards:
    - **Character Creator Studio Spotlight**: Direct shortcut to design characters, calibrate heights on the 240cm ruler, and generate model sheets.
    - **System Library & Human Models Spotlight**: Direct access to calibrated human anatomical models.
- **Project Cards Grid (`#homeProjectsGrid`)**:
  - **Dynamic Cover Previews**: Real-time miniature graphic novel cover reflecting the project's default border color, border thickness, border radius, and page background color.
  - **Format & Metadata Badges**: Format pill (US Comic, Manga, European Album, Webtoon Strip, Square Novel), active project tag, page count, and character count.
  - **Card Actions**:
    - **Open Studio**: Launches the novel in Comic Studio.
    - **Characters**: Opens Character Creator Studio specifically for this novel.
    - **Export**: Opens the complete multi-format export dialog (PDF, CBZ, ZIP, PNG, Backup).
    - **Duplicate**: Deep-clones the project (pages, characters, and settings) with updated title and IDs.
    - **Delete**: Confirmed deletion with single-project protection.
  - **Search & Format Filters**:
    - Live search input filtering projects by title.
    - Format filter chips: All Formats, US Comic, Manga, European Album, Webtoon Strip, Square Memoir.

### 10. System Asset Library & Calibrated Human Models (Zero Generative AI • 100% Human-Made)
- **Built-in System Library**:
  - Universal repository of professional assets built directly into the studio, usable across all graphic novel projects without needing external downloads or network connectivity.
  - Accessible from the Studio Homepage System Library view and directly within the Comic Studio Assets sidebar via the `#assetsSourceToggle` (`Project Assets` vs `System Library`).
- **Strict Rule: Zero Generative AI — 100% Human-Made Art Guarantee**:
  - All character models, mannequins, and model sheets are rendered deterministically by local computer vector geometry and algorithmic canvas routines.
  - No generative AI models, APIs, prompts, or synthetic diffusion artifacts are used anywhere in the pipeline.
  - End users can legally and technically declare that their work is 100% human-made, copyright-clean, and free from third-party generative AI datasets.
- **Calibrated System Human Models (European Graphic Novel Blank Slates)**:
  - Exactly two calibrated 2D blank-slate anatomical models rendered in a classic European *Bande Dessinée* / *Ligne Claire* style (standing straight forward, hands relaxed by sides, neutral expression):
    1. **Female**: 168 cm (5'6") • 7.5-Head natural female blank-slate model (`#ec4899`), customizable for height, leg length, arm length, skin color, and eye color.
    2. **Male**: 180 cm (5'11") • 7.8-Head athletic male blank-slate model (`#6366f1`), customizable for height, leg length, arm length, skin color, and eye color.
- **Human Model Actions & Integrations**:
  - **Customize in Character Studio**: Pre-populates the selected human model's gender, height, leg length, arm length, skin color, eye color, and build onto the 240cm stage inside Character Creator Studio for immediate customization.
  - **Add to Project Assets**: Converts the human model into a 400×560px character model sheet asset card (stamped with `100% HUMAN-MADE • ZERO GENERATIVE AI`) and stores it in the active project's IndexedDB assets gallery.
  - **Inspect Details**: Opens the System Asset modal displaying high-resolution vector previews, head-to-body ratios, anatomical construction notes, and genre styling guidance.
- **Additional System Categories**:
  - **Page Layout Templates**: Standard 6-Panel Grid, Dynamic Manga Diagonal Slices, Cinematic 3-Tier Widescreen.
  - **Comic SFX & Speech Bubbles**: Action SFX (BOOM!, CRASH!), Standard Dialogue Oval Bubble, Jagged Shout / Burst Balloon.
  - **Backgrounds & Scenery**: Manga Radial Speedlines, Noir Metropolis Skyline, Deep Cosmos & Nebula Starfield.
  - **Textures & Screentones**: Classic Halftone 40% Screentone, Cross-Hatch Noir Shading.

## How to Run
Open `index.html` in your web browser:
```powershell
Start-Process index.html
```
