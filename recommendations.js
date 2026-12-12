/**
 * recommendations.js
 * Mesin rekomendasi personal untuk Mekap, Aksesoris, dan Kacamata
 * berdasarkan hasil analisis geometri wajah, mata, warna kulit, dan skrining mata.
 */

const FACE_SHAPES = {
  oval: {
    name: "Wajah Oval",
    summary: "Proporsi wajah seimbang dengan garis rahang melengkung lembut dan panjang wajah sedikit lebih besar dari lebar tulang pipi.",
    blushPlacement:
      "Aplikasikan blush di atas tulang pipi lalu baurkan miring tipis ke arah pelipis untuk menjaga kesegaran alami tanpa mengubah proporsi seimbang Anda.",
    contourDesc: "Kontur tipis di bawah tulang pipi dan sedikit di sisi dahi bagian atas agar dimensi foto makin tegas.",
    highlightDesc: "Highlight di puncak tulang pipi, tulang hidung bagian atas, dan cupid's bow.",
    earringTitle: "Hampir Semua Model Anting Cocok untuk Wajah Oval",
    earringDesc: "Struktur oval yang seimbang memberi kebebasan luas; pilih ukuran medium agar tetap proporsional.",
    earringDo: ["Stud mutiara atau berlian kecil-medium", "Teardrop & oval hoop elegan", "Geometric dangle modern"],
    earringDont: ["Anting terlalu panjang hingga melewati dagu secara ekstrem", "Model sangat lebar jika leher cenderung pendek"],
    neckDesc: "Kalung panjang princess (40–45 cm), collar, maupun liontin minimalis V-shape semuanya terlihat serasi.",
    hairDesc: "Belahan tengah maupun samping sama-sama cocok. Untuk hijab, lipatan santai di pipi menonjolkan tulang pipi.",
    frames: [
      { id: "browline", name: "Browline / Clubmaster", why: "Menambah struktur tegas di bagian atas mata" },
      { id: "cateye", name: "Soft Cat-Eye", why: "Mengangkat sudut wajah dengan kesan chic" },
      { id: "rectangular", name: "Rectangular Tipis", why: "Memberi kesan rapi, profesional, dan tajam" }
    ],
    glassesSummary: "Wajah oval fleksibel untuk hampir seluruh siluet frame. Pilih lebar bingkai yang sejajar dengan bagian terlebar tulang pipi."
  },
  round: {
    name: "Wajah Bulat (Round)",
    summary: "Lebar tulang pipi dan panjang wajah hampir seimbang dengan garis rahang dan dagu yang membulat lembut.",
    blushPlacement:
      "Terapkan teknik draped blush sedikit lebih tinggi di tulang pipi bagian luar mengarah serong ke pelipis untuk efek wajah lebih tirus dan terangkat.",
    contourDesc: "Kontur di sepanjang sisi luar pelipis, bawah tulang pipi secara diagonal, serta sedikit di sudut rahang bawah.",
    highlightDesc: "Fokuskan highlight secara vertikal: tengah dahi, batang hidung, dan titik tengah dagu untuk memberi ilusi panjang.",
    earringTitle: "Anting Panjang & Bersudut untuk Memanjangkan Siluet",
    earringDesc: "Pilih anting vertikal atau bersudut guna mengimbangi lekuk pipi yang lembut.",
    earringDo: ["Linear drop & bar earrings tipis", "Teardrop memanjang atau persegi panjang", "Dangle geometris ringan"],
    earringDont: ["Hoop bulat tebal dan besar", "Button studs berukuran jumbo di daun telinga"],
    neckDesc: "Kalung berliontin V-neck atau Y-necklace (45–55 cm) sangat membantu menciptakan garis vertikal yang memanjangkan leher.",
    hairDesc: "Belahan samping dengan volume ringan di puncak kepala atau layer panjang melewati dagu. Untuk hijab, bentuk puncak agak tegak (tidak menempel rata).",
    frames: [
      { id: "rectangular", name: "Rectangular / Kotak", why: "Garis tegasnya memberi definisi & efek tirus" },
      { id: "cateye", name: "Angular Cat-Eye", why: "Sudut naik di pelipis mengangkat pipi bulat" },
      { id: "browline", name: "Browline Tegas", why: "Memperkuat struktur garis alis dan wajah atas" }
    ],
    glassesSummary: "Pilih frame bersudut (kotak, persegi panjang, atau cat-eye tajam) agar wajah tampak lebih terstruktur. Hindari frame bulat kecil."
  },
  square: {
    name: "Wajah Persegi (Square)",
    summary: "Dahi, tulang pipi, dan garis rahang memiliki lebar yang hampir sama dengan sudut rahang yang tegas dan berkarakter.",
    blushPlacement:
      "Aplikasikan blush di bagian apple of the cheeks dengan gerakan memutar lembut ke arah telinga untuk melembutkan sudut rahang yang tegas.",
    contourDesc: "Kontur halus pada sudut luar dahi dan sudut rahang bawah agar garis rahang terasa lebih membulat harmonis.",
    highlightDesc: "Highlight lembut di tengah dahi, puncak pipi bagian tengah, dan sedikit di dagu.",
    earringTitle: "Anting Melengkung & Bulat untuk Melembutkan Rahang",
    earringDesc: "Garis kurva yang halus menyeimbangkan ketegasan tulang rahang Anda.",
    earringDo: ["Medium hoop bulat atau oval", "Teardrop melengkung & mutiara organik", "Chandelier melingkar lembut"],
    earringDont: ["Anting kotak/persegi bersudut tajam", "Anting berujung datar sejajar garis rahang"],
    neckDesc: "Kalung model bulat (collar/princess 40–45 cm) dengan liontin melingkar atau organik melembutkan tampilan garis leher.",
    hairDesc: "Gelombang lembut (soft waves) atau poni tirai tipis di sisi rahang. Untuk hijab, draping longgar di bawah dagu memberi kesan lembut.",
    frames: [
      { id: "round", name: "Round / Oval Tipis", why: "Lengkungan bulat melembutkan sudut rahang tegas" },
      { id: "aviator", name: "Soft Aviator", why: "Lengkungan bawah lensa memberi keseimbangan dinamis" },
      { id: "cateye", name: "Rounded Cat-Eye", why: "Mengalihkan fokus ke bagian atas wajah" }
    ],
    glassesSummary: "Frame melingkar, oval, atau aviator dengan bingkai tipis-sedang paling efektif melembutkan rahang tegas."
  },
  heart: {
    name: "Wajah Hati (Heart)",
    summary: "Dahi dan pelipis lebih lebar dibanding rahang, dengan dagu yang cenderung meruncing manis.",
    blushPlacement:
      "Pulaskan blush tepat di bagian tengah-bawah tulang pipi dan baurkan ke arah luar secara horizontal agar area tengah wajah terasa lebih penuh seimbang.",
    contourDesc: "Kontur lembut di sisi luar pelipis/dahi serta ujung dagu bila terasa terlalu lancip, tanpa membuat rahang semakin sempit.",
    highlightDesc: "Highlight di bawah tulang pipi luar dan tengah dagu untuk menambah dimensi di area bawah wajah.",
    earringTitle: "Anting Lebar di Bagian Bawah (Teardrop / Chandelier)",
    earringDesc: "Volume di bagian bawah anting menyeimbangkan dahi yang lebar dan dagu yang ramping.",
    earringDo: ["Teardrop terbalik / pear-shape", "Triangular atau chandelier ringan", "Hoop medium yang sedikit lebar di bawah"],
    earringDont: ["Anting berbentuk hati terbalik yang makin meruncing ke bawah", "Stud sangat kecil jika rambut digerai penuh"],
    neckDesc: "Choker lembut atau kalung pendek berbandul bulat (38–42 cm) membantu mengisi proporsi area leher dan dagu.",
    hairDesc: "Poni tipis (wispy bangs) atau belahan samping untuk melembutkan lebar dahi. Untuk hijab, hindari lipatan pelipis terlalu melebar.",
    frames: [
      { id: "aviator", name: "Aviator", why: "Siluet bawah lebih lebar, menyeimbangkan dagu runcing" },
      { id: "round", name: "Round Wire Tipis", why: "Ringan dan tidak membebani bagian dahi atas" },
      { id: "rectangular", name: "Rimless / Semi-Kotak", why: "Bingkai tipis menjaga proporsi dahi tetap ringan" }
    ],
    glassesSummary: "Pilih frame yang ringan di bagian atas atau lebih lebar di bagian bawah (aviator, oval tipis, atau rimless) agar dahi tidak tampak dominan."
  },
  diamond: {
    name: "Wajah Berlian (Diamond)",
    summary: "Tulang pipi merupakan bagian terlebar dan paling menonjol, sementara dahi dan dagu sama-sama meruncing.",
    blushPlacement:
      "Aplikasikan blush di puncak tulang pipi mengarah lurus ke tengah (bukan terlalu miring ke pelipis) agar tulang pipi tidak tampak terlalu menonjol ke samping.",
    contourDesc: "Kontur ringan di titik terlebar tulang pipi (sisi luar), lalu biarkan dahi dan rahang tetap cerah.",
    highlightDesc: "Highlight di tengah dahi, bawah mata bagian dalam, dan dagu agar area atas-bawah tampak lebih lebar.",
    earringTitle: "Anting Pendek hingga Medium dengan Volume Melengkung",
    earringDesc: "Menambah keseimbangan di area rahang tanpa menambah lebar di bagian pelipis/tulang pipi.",
    earringDo: ["Hoop kecil-medium", "Teardrop pendek & stud berkilau", "Cluster earrings ringan"],
    earringDont: ["Anting sangat lebar tepat sejajar tulang pipi", "Anting runcing panjang yang mengikuti bentuk dagu"],
    neckDesc: "Kalung pendek princess atau choker bertekstur lembut menciptakan kontras horizontal yang harmonis.",
    hairDesc: "Volume lembut di bagian pelipis dan poni samping membantu menyeimbangkan dahi yang sempit.",
    frames: [
      { id: "cateye", name: "Cat-Eye Elegan", why: "Menambah lebar visual di pelipis & menonjolkan mata" },
      { id: "browline", name: "Oval Browline", why: "Aksen atasnya menyeimbangkan dahi yang sempit" },
      { id: "round", name: "Oval / Round Frame", why: "Melembutkan sudut tulang pipi yang tinggi" }
    ],
    glassesSummary: "Frame dengan detail pada bagian atas (Cat-Eye atau Browline) membantu menyeimbangkan dahi yang sempit terhadap tulang pipi tinggi."
  },
  oblong: {
    name: "Wajah Panjang (Oblong)",
    summary: "Panjang wajah terlihat lebih dominan dibanding lebar dahi, pipi, dan rahang yang relatif sejajar.",
    blushPlacement:
      "Gunakan teknik W-blush atau pulaskan blush secara horizontal melintasi tulang pipi dan sedikit di batang hidung untuk menciptakan efek lebar yang segar.",
    contourDesc: "Kontur di garis rambut dahi bagian atas dan ujung bawah dagu untuk memendekkan ilusi panjang wajah.",
    highlightDesc: "Highlight di tulang pipi bagian luar secara melebar untuk memberi dimensi horizontal.",
    earringTitle: "Anting Lebar & Bulat untuk Menambah Dimensi Horizontal",
    earringDesc: "Bentuk melebar membantu menyeimbangkan rasio panjang wajah.",
    earringDo: ["Hoop bulat medium-besar", "Button studs menonjol atau bentuk bulat", "Cluster / cuff telinga"],
    earringDont: ["Dangle tipis sangat panjang menjuntai", "Bar earrings vertikal lurus"],
    neckDesc: "Choker atau kalung pendek (35–40 cm) memotong garis vertikal leher agar proporsi wajah tampak lebih seimbang.",
    hairDesc: "Poni depan/tirai dan gelombang bervolume di samping telinga sangat cocok. Untuk hijab, bingkai lembut di sisi pipi tanpa puncak yang tinggi.",
    frames: [
      { id: "aviator", name: "Oversized Aviator", why: "Tinggi lensanya memecah panjang wajah dengan pas" },
      { id: "round", name: "Round / Wayfarer Lebar", why: "Menambah lebar visual pada bagian tengah wajah" },
      { id: "cateye", name: "Wide Cat-Eye", why: "Memberi tarikan horizontal yang segar" }
    ],
    glassesSummary: "Pilih frame dengan tinggi lensa yang cukup dalam dan gagang tegas (Round besar, Aviator, atau Wayfarer) untuk memutus kesan panjang wajah."
  }
};

const EYE_TIPS = {
  almond: {
    label: "Mata Almond",
    makeup: "Bentuk paling fleksibel: winged eyeliner tipis mengikuti sudut luar mata dan gradasi eyeshadow medium di lipatan kelopak.",
    brow: "Alis lengkung lembut (soft arch) dengan ekor sedikit memanjang seimbang."
  },
  round: {
    label: "Mata Bulat",
    makeup: "Fokuskan eyeliner lebih tebal di sepertiga sudut luar dan tarik wing memanjang ke samping agar mata tampak lebih panjang (elongated).",
    brow: "Alis bersudut lebih tegas (high/defined arch) memberi keseimbangan pada kelopak yang bulat."
  },
  upturned: {
    label: "Mata Upturned (Cat-Eye Alami)",
    makeup: "Pertegas garis bulu mata bagian bawah luar dengan eyeshadow cokelat/smoke tipis agar sudut mata atas dan bawah seimbang.",
    brow: "Alis lurus-lengkung natural; hindari ekor alis menukik terlalu tinggi."
  },
  downturned: {
    label: "Mata Downturned",
    makeup: "Mulai wing eyeliner sedikit lebih awal sebelum ujung mata dan arahkan naik ke atas (puppy-lift) untuk efek mata terangkat segar.",
    brow: "Pastikan ekor alis tidak turun lebih rendah dari pangkal alis agar tatapan tampak cerah."
  },
  hooded: {
    label: "Kelopak Hooded / Monolid",
    makeup: "Gunakan teknik tightlining di garis bulu mata atas dan aplikasikan transisi eyeshadow sedikit di atas lipatan alami saat mata terbuka.",
    brow: "Alis terangkat rapi dengan ruang kelopak bersih di bawah lengkungan alis."
  }
};

const EYE_SPACING_TIPS = {
  close: "Jarak antar mata agak rapat: tambahkan shimmer/highlighter di sudut dalam mata (inner corner) dan fokuskan maskara/eyeliner di sudut luar. Pilih bridge kacamata bening/tipis.",
  balanced: "Jarak antar mata proporsional (sekitar 1 lebar mata): bebas memakai hampir semua teknik eyeliner maupun model bridge kacamata.",
  wide: "Jarak antar mata agak lebar: pertegas pangkal alis dan sudut dalam mata dengan eyeliner lembut untuk menyatukan fokus tatapan. Pilih bridge kacamata yang agak tegas/berwarna."
};

const DEPTH_LABELS = {
  fair: "Fair / Cerah",
  light: "Light / Kuning Langsat",
  medium: "Medium / Sawo Matang Muda",
  tan: "Tan / Sawo Matang",
  deep: "Deep / Gelap Eksotis"
};

const UNDERTONE_LABELS = {
  warm: "Warm (Hangat)",
  cool: "Cool (Sejuk)",
  neutral: "Neutral (Seimbang)",
  olive: "Olive (Zaitun-Netral)"
};

const CONTRAST_LABELS = {
  low: "Kontras Rendah (Soft)",
  medium: "Kontras Sedang",
  high: "Kontras Tinggi (Tegas)"
};

const COLOR_PALETTES = {
  warm: {
    foundationTip: "Cari shade berlabel Warm / Golden / Yellow undertone (mis. kode W, G, atau Sand/Honey).",
    blush: [
      { name: "Warm Peach", hex: "#E48B6E" },
      { name: "Terracotta Coral", hex: "#CC6B52" },
      { name: "Apricot Glow", hex: "#E39B74" }
    ],
    lips: [
      { name: "Peach Nude", hex: "#C8826B" },
      { name: "Spiced Cinnamon", hex: "#AD5343" },
      { name: "Warm Terracotta", hex: "#B54837" },
      { name: "Caramel Gloss", hex: "#A8644E" }
    ],
    metalTitle: "Emas Kuning, Champagne Gold & Kuningan Hangat",
    metalDesc: "Undertone hangat paling bercahaya saat dipasangkan dengan perhiasan bernuansa keemasan atau batu alam hangat.",
    metalPills: ["Yellow Gold 18K", "Champagne Gold", "Tortoiseshell", "Mutiara Krem / Amber"],
    frameColors: "Tortoiseshell (motif penyu), Gold metalik, Cokelat karamel, Olive hangat, atau Champagne transparan."
  },
  cool: {
    foundationTip: "Cari shade berlabel Cool / Rosy / Pink undertone (mis. kode C, R, atau Porcelain/Rose Beige).",
    blush: [
      { name: "Cool Rose", hex: "#D6778B" },
      { name: "Soft Berry", hex: "#AE5172" },
      { name: "Petal Pink", hex: "#E38FA3" }
    ],
    lips: [
      { name: "Rosewood MLBB", hex: "#AE6172" },
      { name: "Mauve Berry", hex: "#8E4460" },
      { name: "Blue-Based Red", hex: "#A82438" },
      { name: "Plum Sheer", hex: "#763856" }
    ],
    metalTitle: "Perak (Silver), White Gold & Platinum",
    metalDesc: "Logam bernuansa sejuk membuat kulit cool undertone tampak bersih, cerah, dan elegan.",
    metalPills: ["Sterling Silver", "White Gold / Platinum", "Mutiara Putih", "Kristal / Rhodium"],
    frameColors: "Hitam klasik, Silver, Gunmetal, Navy, Burgundy, atau Bening Kristal."
  },
  neutral: {
    foundationTip: "Cari shade berlabel Neutral / Beige seimbang (kode N) agar tidak tampak terlalu kuning maupun terlalu merah muda.",
    blush: [
      { name: "Dusty Rose", hex: "#C87979" },
      { name: "Soft Coral Rose", hex: "#D97C6F" },
      { name: "Muted Mauve", hex: "#B47582" }
    ],
    lips: [
      { name: "Nude Mauve", hex: "#B06D6E" },
      { name: "Rosy Terracotta", hex: "#B85955" },
      { name: "Classic Crimson", hex: "#A42E38" },
      { name: "Honey Rose", hex: "#9E5C54" }
    ],
    metalTitle: "Rose Gold, Champagne & Mix Gold-Silver",
    metalDesc: "Undertone netral sangat fleksibel memadukan logam hangat maupun sejuk, terutama Rose Gold dan Champagne.",
    metalPills: ["Rose Gold", "Champagne Gold", "Two-Tone Silver & Gold", "Mutiara Natural"],
    frameColors: "Rose Gold, Cokelat Espresso, Matte Black, Clear/Nude Transparan, atau Slate Blue."
  },
  olive: {
    foundationTip: "Cari shade Neutral-Olive atau Golden-Olive agar wajah tidak terlihat keabu-abuan atau terlalu oranye.",
    blush: [
      { name: "Muted Terracotta", hex: "#C26D5B" },
      { name: "Fig Berry", hex: "#9E5360" },
      { name: "Warm Rosewood", hex: "#B86B6B" }
    ],
    lips: [
      { name: "Spiced Fig", hex: "#954B53" },
      { name: "Brick Rose", hex: "#A44E4A" },
      { name: "Toasted Almond", hex: "#9C6554" },
      { name: "Deep Berry", hex: "#7B3245" }
    ],
    metalTitle: "Antique Gold, Brushed Brass & Pewter",
    metalDesc: "Nuansa emas redup (brushed gold) maupun pewter gelap memperkaya rona zaitun kulit Anda.",
    metalPills: ["Brushed Gold", "Rose Gold Gelap", "Oxidized Silver / Pewter", "Emerald / Jade Accent"],
    frameColors: "Olive/Sage Green, Antique Gold, Havana Gelap, Espresso, atau Burgundy Tua."
  }
};

function generateFoundationSwatches(rgb, depthId) {
  const clamp = (v) => Math.max(25, Math.min(245, Math.round(v)));
  const toHex = (r, g, b) => `#${[r, g, b].map((x) => clamp(x).toString(16).padStart(2, "0")).join("")}`;
  return [
    { name: `Match Utama (${DEPTH_LABELS[depthId].split(" / ")[0]})`, hex: toHex(rgb.r, rgb.g, rgb.b) },
    { name: "Concealer (+1 Cerah)", hex: toHex(rgb.r + 14, rgb.g + 13, rgb.b + 11) },
    { name: "Bronzer / Contour (-2 Gelap)", hex: toHex(rgb.r - 28, rgb.g - 32, rgb.b - 34) }
  ];
}

export function buildRecommendations(geometry, skin) {
  const shape = FACE_SHAPES[geometry.shapeId] || FACE_SHAPES.oval;
  const eye = EYE_TIPS[geometry.eyeShape] || EYE_TIPS.almond;
  const palette = COLOR_PALETTES[skin.undertoneId] || COLOR_PALETTES.neutral;

  const contrastTip =
    skin.contrastId === "high"
      ? "Kontras fitur Anda tinggi: riasan dengan definisi eyeliner & warna bibir lebih tegas (bold/rich) akan terlihat sangat hidup."
      : skin.contrastId === "low"
      ? "Kontras fitur Anda lembut: gradasi eyeshadow soft, maskara cokelat/hitam tipis, dan warna bibir MLBB terasa paling harmonis."
      : "Kontras fitur Anda seimbang: fleksibel memakai riasan soft sehari-hari maupun tampilan statement di malam hari.";

  const finishTip =
    skin.depthId === "fair" || skin.depthId === "light"
      ? "Satin atau dewy ringan menjaga kulit tampak segar tanpa terlihat berat."
      : "Satin-matte atau velvet finish menonjolkan dimensi kulit dengan kilau sehat terkontrol.";

  const bridgeFit =
    geometry.eyeSpacing === "close"
      ? "Lebar bridge kecil–sedang (16–18 mm) dengan nose pad ramping agar mata tidak terlihat terlalu berdekatan."
      : geometry.eyeSpacing === "wide"
      ? "Bridge sedikit lebih tebal atau beraksen (18–20 mm) untuk membantu memusatkan proporsi di tengah wajah."
      : "Bridge standar (17–19 mm) dengan lebar lensa sejajar lebar tulang pipi terluar.";

  return {
    shapeName: shape.name,
    shapeSummary: shape.summary,
    skinLabel: `${DEPTH_LABELS[skin.depthId]} · ${UNDERTONE_LABELS[skin.undertoneId]}`,
    contrastLabel: CONTRAST_LABELS[skin.contrastId],
    metrics: [
      { label: "Rasio Panjang/Lebar", value: `${geometry.lengthToWidthRatio}x` },
      { label: "Dahi vs Rahang", value: `${geometry.foreheadToJawRatio}x` },
      { label: "Bentuk Mata", value: eye.label },
      { label: "Jarak Mata", value: geometry.eyeSpacing === "close" ? "Rapat" : geometry.eyeSpacing === "wide" ? "Lebar" : "Seimbang" }
    ],
    makeup: {
      baseTitle: `${DEPTH_LABELS[skin.depthId]} · ${UNDERTONE_LABELS[skin.undertoneId]}`,
      baseDesc: `${palette.foundationTip} Pilih hasil akhir ${finishTip} ${contrastTip}`,
      foundationSwatches: generateFoundationSwatches(skin.rgb, skin.depthId),
      sculptTitle: `Teknik Blush & Kontur untuk ${shape.name}`,
      blushPlacement: shape.blushPlacement,
      blushPalette: palette.blush,
      contourDesc: shape.contourDesc,
      highlightDesc: `Highlight: ${shape.highlightDesc}`,
      eyeTitle: `${eye.label} (${geometry.eyeSpacing === "close" ? "Rapat" : geometry.eyeSpacing === "wide" ? "Lebar" : "Proporsional"})`,
      eyeDesc: `${eye.makeup} ${EYE_SPACING_TIPS[geometry.eyeSpacing]}`,
      browDesc: eye.brow,
      lipTitle: `Palet Bibir ${UNDERTONE_LABELS[skin.undertoneId]} (${CONTRAST_LABELS[skin.contrastId]})`,
      lipDesc:
        skin.contrastId === "high"
          ? "Anda sangat cocok dengan pigmen bibir yang tegas (berry, terracotta pekat, atau merah klasik) maupun MLBB berdefinisi."
          : "Warna bibir bernuansa lembut hingga medium dengan aplikasi tepi agak blurred memberi kesan effortless & natural.",
      lipPalette: palette.lips
    },
    accessories: {
      metalTitle: palette.metalTitle,
      metalDesc: palette.metalDesc,
      metalPills: palette.metalPills,
      earringTitle: shape.earringTitle,
      earringDesc: shape.earringDesc,
      earringDo: shape.earringDo,
      earringDont: shape.earringDont,
      neckTitle: `Keseimbangan Leher & Framing untuk ${shape.name}`,
      neckDesc: shape.neckDesc,
      hairDesc: shape.hairDesc
    },
    glasses: {
      frameTitle: `Rekomendasi Frame Terbaik untuk ${shape.name}`,
      frameDesc: shape.glassesSummary,
      frames: shape.frames,
      fitDesc: `${bridgeFit} Pastikan puncak atas frame mengikuti garis lengkung bawah alis dan pipi tidak menyentuh bingkai bawah saat tersenyum.`,
      colorDesc: palette.frameColors
    }
  };
}

/**
 * Evaluasi skrining kebutuhan kacamata (gabungan hasil scan + kuesioner visual mini).
 */
export function evaluateVisionNeed(geometry, answers) {
  const blur = Number(answers.blur || 0);
  const astig = Number(answers.astig || 0);
  const screen = Number(answers.screen || 0);
  const symptom = Number(answers.symptom || 0);
  const squintBonus = geometry?.squintDetected ? 1 : 0;

  const refractiveScore = blur * 2 + astig * 2 + symptom + squintBonus;

  if (blur >= 2 || astig >= 2 || refractiveScore >= 4) {
    return {
      level: "high",
      badge: "Disarankan Pemeriksaan Optik / Dokter Mata",
      title: "Anda Berpotensi Membutuhkan Kacamata Koreksi (Minus / Silinder)",
      desc:
        (geometry?.squintDetected
          ? "Scan juga mendeteksi kecenderungan mata menyipit. "
          : "") +
        "Keluhan huruf kecil agak buram, perbedaan garis silinder, atau mata cepat lelah mengarah pada kebutuhan lensa koreksi. Sebaiknya lakukan tes refraksi resmi di optik atau klinik mata sebelum memesan lensa."
    };
  }

  if (blur === 1 || astig === 1 || screen >= 2 || symptom >= 1 || squintBonus > 0) {
    return {
      level: "warn",
      badge: "Direkomendasikan Kacamata Pelindung / Cek Berkala",
      title: "Pertimbangkan Kacamata Anti-Radiasi / Bluelight (atau Cek Minus Ringan)",
      desc:
        "Intensitas menatap layar tinggi atau kelelahan ringan berisiko memicu digital eye strain. Kacamata dengan lapisan anti-reflektif / bluelight (atau resep minus rendah setelah dicek di optik) akan membantu kenyamanan mata Anda."
    };
  }

  return {
    level: "ok",
    badge: "Indikasi Penglihatan Baik",
    title: "Belum Terindikasi Kebutuhan Kacamata Resep",
    desc:
      "Ketajaman jarak dekat dan garis silinder terindikasi baik. Anda tetap bisa memakai kacamata plano (lensa normal anti-UV/anti-bluelight) sebagai aksesoris gaya untuk menunjang proporsi wajah."
  };
}
