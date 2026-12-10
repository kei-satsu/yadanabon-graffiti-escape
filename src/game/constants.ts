import { Difficulty, DifficultyConfig, Landmark, PassageLanguage } from './types';

export const TRACK_LENGTH_METERS = 360;
export const INITIAL_GUARD_GAP_METERS = 26;
export const INTRO_DURATION_SECONDS = 2.6;

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  beginner: {
    id: 'beginner',
    label: 'Level 1 · Beginner',
    labelMy: 'အဆင့် ၁ · စတင်လေ့ကျင့်သူ',
    trackLength: 440,
    initialGuardGapMeters: 46,
    guardBaseSpeed: 0.25,
    guardAccel: 0.001,
    guardMaxSpeed: 0.85,
    description: '440m campus sprint · very slow guard and extra head start',
  },
  easy: {
    id: 'easy',
    label: 'Level 2 · Easy',
    labelMy: 'အဆင့် ၂ · အေးဆေး',
    trackLength: 440,
    initialGuardGapMeters: INITIAL_GUARD_GAP_METERS,
    guardBaseSpeed: 2.1,
    guardAccel: 0.068,
    guardMaxSpeed: 5.8,
    description: '440m campus sprint · gentle guard acceleration (~42 WPM)',
  },
  normal: {
    id: 'normal',
    label: 'Level 3 · Normal',
    labelMy: 'အဆင့် ၃ · အလယ်အလတ်',
    trackLength: 440,
    initialGuardGapMeters: INITIAL_GUARD_GAP_METERS,
    guardBaseSpeed: 2.5,
    guardAccel: 0.098,
    guardMaxSpeed: 7.4,
    description: '440m campus sprint · balanced guard chase (~55 WPM)',
  },
  hard: {
    id: 'hard',
    label: 'Level 4 · Hard',
    labelMy: 'အဆင့် ၄ · အမြန်လိုက်ဖမ်း',
    trackLength: 440,
    initialGuardGapMeters: INITIAL_GUARD_GAP_METERS,
    guardBaseSpeed: 3.1,
    guardAccel: 0.135,
    guardMaxSpeed: 9.1,
    description: '440m campus sprint · relentless guard sprint (~68 WPM)',
  },
};

export const getLandmarksForTrack = (trackLength: number): Landmark[] => [
  {
    id: 'entrance',
    distance: 0,
    titleMy: 'ရတနာပုံ ကျောင်းဝင်ပေါက်',
    titleEn: 'Yadanabon Entrance Gate',
    kind: 'entrance',
  },
  {
    id: 'department-east',
    distance: Math.round(trackLength * 0.1),
    titleMy: 'တက္ကသိုလ်ဌာနဆောင်',
    titleEn: 'Faculty Departments',
    kind: 'department',
  },
  {
    id: 'classroom',
    distance: Math.round(trackLength * 0.2),
    titleMy: 'စာသင်ခန်းဆောင်',
    titleEn: 'Lecture Halls',
    kind: 'classroom',
  },
  {
    id: 'library',
    distance: Math.round(trackLength * 0.37),
    titleMy: 'စာကြည့်တိုက်',
    titleEn: 'Campus Library',
    kind: 'library',
  },
  {
    id: 'department-west',
    distance: Math.round(trackLength * 0.5),
    titleMy: 'သိပ္ပံနှင့် ကွန်ပျူတာဌာန',
    titleEn: 'Science & Computer Studies',
    kind: 'department',
  },
  {
    id: 'canteen',
    distance: Math.round(trackLength * 0.63),
    titleMy: 'ကန်တင်း',
    titleEn: 'Campus Canteen · G&G',
    kind: 'canteen',
  },
  {
    id: 'dhamma-hall',
    distance: Math.round(trackLength * 0.73),
    titleMy: 'ဓမ္မာရုံ',
    titleEn: 'Dhamma Hall',
    kind: 'dhammaHall',
  },
  {
    id: 'sports',
    distance: Math.round(trackLength * 0.83),
    titleMy: 'ဘောလုံးကွင်း',
    titleEn: 'Sports Field',
    kind: 'sports',
  },
  {
    id: 'pagoda',
    distance: Math.round(trackLength * 0.92),
    titleMy: 'တက္ကသိုလ်စေတီတော်',
    titleEn: 'Campus Pagoda',
    kind: 'pagoda',
  },
  {
    id: 'exit',
    distance: trackLength,
    titleMy: 'ကျောင်းအထွက်ပေါက်',
    titleEn: 'Campus Exit Gate',
    kind: 'exit',
  },
];

export const CAMPUS_LANDMARKS: Landmark[] = getLandmarksForTrack(TRACK_LENGTH_METERS);

export const PASSAGES: Record<PassageLanguage, string[]> = {
  en: [
    'Spray paint drips down the Yadanabon entrance wall beneath the bright morning sun across the concrete courtyard. Drop the aerosol can into your backpack, pull your cap low, and sprint past the main notice board before the morning whistle echoes behind you. Footsteps ring loudly down the lecture hall corridor while chalk dust drifts past the open classroom windows and empty wooden desks.',
    'Cut sharply around the corner of the campus library, keeping a steady rhythm past tall wooden shelves packed with textbooks and quiet study lamps. Ahead through the trees, striped awnings and round tables mark the empty canteen patio where morning tea kettles are still cooling down. Do not slow down now because the security guard is picking up speed along the brick walkway behind you.',
    'Dash across the edge of the football field where white chalk lines mark the dusty campus running track beneath the tall stadium floodlights. Your breath is getting shorter, yet every accurate word keeps your stride ahead of the swinging flashlight beam. Beyond the final row of trees, the open Yadanabon exit gate glows under the main road streetlamps, waiting for your final sprint to freedom.',
  ],
  my: [
    'ရတနာပုံကျောင်းဝင်ပေါက်နံရံပေါ်မှာ ဆေးမှုတ်နေတုန်း နောက်က လုံခြုံရေးဓာတ်မီးရောင် ရုတ်တရက် ထိုးလာပါပြီ။ ဆေးဘူးကို ကျောပိုးအိတ်ထဲ အမြန်ထည့်ပြီး ဝီစီသံမမြည်ခင် စာသင်ခန်းဆောင် စင်္ကြံလမ်းတစ်လျှောက် အားကုန်စပြေးလိုက်ပါ။ စာသင်ခန်းပြတင်းပေါက်တွေနဲ့ စာရေးခုံတန်းတွေကို ကျော်ဖြတ်ရင်း ခြေသံတွေက ကျောင်းဝင်းထဲမှာ ပဲ့တင်ထပ်နေပါတယ်။',
    'စာကြည့်တိုက်အဆောက်အဦဘေးကနေ ကွေ့ပတ်ပြေးရင်း စာအုပ်စင်တန်းတွေနဲ့ စာဖတ်မီးအိမ်တွေကို ဖြတ်ကျော်ခဲ့ပါ။ ရှေ့နားက ကန်တင်းစားပွဲဝိုင်းတွေနဲ့ လက်ဖက်ရည်ဆိုင်တန်းရှေ့ကနေ အရှိန်မပျက် ဆက်ပြေးဖို့ လိုအပ်နေပါပြီ။ နောက်က လုံခြုံရေးက တဖြည်းဖြည်း အရှိန်မြင့်လာနေပြီမို့ စာလုံးတိုင်းကို မမှားအောင် အာရုံစိုက်ရိုက်ပါ။',
    'ဘောလုံးကွင်းဘေးက အဖြူရောင်မျဉ်းကြောင်းတွေရှိတဲ့ ပြေးလမ်းအတိုင်း မီးတိုင်ကြီးတွေအောက်ကနေ အားကုန်သုံးပြီး ဆက်လက်ပြေးပါ။ ဘယ်လောက်ပဲ မောပန်းနေပါစေ စာရိုက်နှုန်း မနှေးသွားမှသာ နောက်ကဓာတ်မီးရောင်နဲ့ ဝေးဝေးပြေးနိုင်မှာပါ။ ရှေ့ကသစ်ပင်တန်းတွေအလွန်မှာ ကျောင်းအထွက်ပေါက်ဂိတ် မြင်နေရပြီမို့ နောက်ဆုံးအရှိန်နဲ့ လွတ်မြောက်အောင် ပြေးထွက်လိုက်ပါ။',
  ],
};
