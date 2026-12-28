// Every word with personality lives here. These are Jeremy's own, copied from Weather Hub v47.
// Verbatim: don't edit, reword, recase or fix the spelling without asking him.

// The verdicts. Seven bands of feels-like, taking turns on every open and refresh.
const MOOD_LINES = {
  freezing: ['bruh are you in antarctica or something.', 'wtf ok ice ice bbygirl'],
  cold: ['cold asf stay home ngl', "it ain't fkn warm is it"],
  chilly: ["bruh it's cold ngl wear the cute puffer", 'bring da namaste tf away heat pack'],
  mild: ["don't be like jewemy wear a sweater", 'hold my hand steal the warmth'],
  nice: ['nice day innit', 'an sVb good day'],
  warm: ['kinda like u rn', 'good day for a VB'],
  hot: ['r u in hell', 'cool down bbygirl'],
};

// Join the rotation while it rains, or while it is sunny in daylight.
const RAIN_MOOD_LINE = "Rain Rain Rain Rain x2.... it's fun";

const SUN_MOOD_LINE = "Sun Sun Sun Sun x2.... it's fun";

// Joins the rotation on a grey or foggy day that isn't raining. Added for 2027.
const GLOOM_MOOD_LINE = '🎺 🎺🎺🎺🎺🎺 kinda day';

// The title of the Day screen when it shows tomorrow.
const TOMORROW_VERDICT = "tomorrow's weather";

// The outfit for each band: [icon, label, note]. Tap an item in the app to read its note.
const BAND_WEAR = {
  freezing: [['puffer', 'Big puffer', 'The longest, puffiest one you own.'], ['scarf', 'Scarf', 'Wrap it twice.'], ['gloves', 'Gloves', 'Fingers are not optional today.']],
  cold:     [['coat', 'Coat', 'A proper one, zipped to the top.'], ['scarf', 'Scarf', 'Your neck will thank you.'], ['trousers', 'Trousers', 'Long, not cropped.']],
  chilly:   [['puffer', 'Cute puffer', 'The cute one. You know which.'], ['trousers', 'Jeans', 'Denim holds the warmth.']],
  mild:     [['sweater', 'Sweater', 'Knit over a tee, peel it off later.'], ['trousers', 'Jeans', 'Or chinos, same energy.']],
  nice:     [['tshirt', 'T-shirt', 'Maybe a light layer for tonight.'], ['trousers', 'Jeans', 'Easy, nothing heavy.']],
  warm:     [['tshirt', 'T-shirt', 'Breathable, light colour.'], ['shorts', 'Shorts', "Legs out, it's allowed."]],
  hot:      [['tshirt', 'Linen tee', 'Loose and light, nothing dark.'], ['shorts', 'Shorts', 'The shortest acceptable ones.'], ['water', 'Water', 'Bring a bottle. Refill it.']],
};

// Fwea's birthday. Month and day, every year.
const BIRTHDAY = { month: 11, day: 8 };

const COUNTDOWN_DAYS = 3;

const BIRTHDAY_VERDICTS = ['happy birthday bbygirl', "it's ur day innit"];

const BIRTHDAY_EVE_VERDICT = 'birthday weather';

const CHRISTMAS = { month: 12, day: 25 };

// The characters. c1 is the colour of the medallion.
const CHARACTERS = [
  { key: 'rocky',  name: 'Rocky',  role: 'Eridian engineer', initial: 'R', c1: '#c79a6b', c2: '#7a5230' },
  { key: 'walle',  name: 'WALL-E', role: 'Compactor unit',   initial: 'W', c1: '#f0c64e', c2: '#9a6f12' },
  { key: 'remy',   name: 'Remy',   role: 'Chef',             initial: 'R', c1: '#9aa6bf', c2: '#4b5873' },
  { key: 'orange', name: 'Orange', role: 'The fruit',        initial: 'O', c1: '#ffab45', c2: '#d45a08' },
];

const CHARACTER_LINES = {
  rocky: {
    freezing: [
      'Temperature is very very low. Human-body will stop. Wear all fabric, question?',
      'I check number three times. Still cold. Sad sad sad.',
      'Outside is like space. Space is bad place for leaving house.',
      'You have more than one coat, question? Wear both. Is good science.',
      'Cold like this make hands slow. Your hands also. Gloves, yes.',
      'Stay inside, friend. Inside is warm-place. Amaze warm-place.',
    ],
    cold: [
      'Is cold. For me always cold, but today also cold for you. Fair.',
      'Coat is good invention. Human make coat. Amaze.',
      'Wind take heat from body. Coat stop wind. Simple engineering.',
      'Outside number is small. Small number bad for human, question? Yes.',
      'You shiver, I hear. Put on warm-layer now.',
      'Cold day. Good day for work at bench. Stay, question?',
    ],
    chilly: [
      'Air is cool-cool. Not dangerous. Only annoying.',
      'Puffer-jacket is jacket with air inside. Clever. Wear.',
      'Is chilly. Chilly is small cold. I learn this word today. Amaze.',
      'Morning cold, afternoon less cold. Bring layer, remove layer. Easy.',
      'Jeans plus jacket. I calculate. Is correct answer.',
      'Sun is weak today. Sad sun.',
    ],
    mild: [
      'Temperature is medium. Medium is good for human. Good good.',
      'Sweater is correct amount of fabric. I do math.',
      'Not cold, not warm. Is like nothing. Nothing-weather, question?',
      'You go outside now. Weather will not hurt you. Probably.',
      'Mild. Word mean gentle. Weather is gentle today. Amaze.',
      'Wear sweater. If warm later, remove sweater. Human is modular.',
    ],
    nice: [
      'Today is good day. Rocky approve.',
      'Sun out, temperature correct. Go outside, friend. Is suggestion. Strong suggestion.',
      'Nice day. For Eridian still too cold, but you are happy. I am happy you are happy.',
      'T-shirt day. Small fabric. Much efficient.',
      'Weather is good-good. No problem to solve. Rare. Amaze.',
      'Go walk. Walking in good weather is human hobby, question? Yes.',
    ],
    warm: [
      'Is warm! Now almost comfortable for Rocky. Almost.',
      'Heat is good. More heat is more good. I say this always.',
      'You wear small clothes today. Correct choice.',
      'Warm day. Drink water. Human leak water from skin. Strange but true.',
      'Warmer than yesterday. Science say is good trend.',
      'Finally, weather with sense. Amaze.',
    ],
    hot: [
      'Hot! Finally hot! Is like home. Happy happy happy.',
      'For you is too hot, question? For me is nice. We disagree. Is okay.',
      'Human cannot handle heat well. Sad design. Drink water.',
      'Hot day. Stay in shadow. Shadow is free.',
      'Temperature is big number. Rocky proud of this planet today.',
      'Take water. Take more water. Is not suggestion.',
    ],
  },
  walle: {
    freezing: ['Brrrrr! Coat coat coat!', 'Eeee! Too cold! Stay in-side!', 'Whoaaa. Ice-y. Ice-y.', 'Shiv-er shiv-er. Glo-ves?', 'Beep. Bee-oop. Way too cold!', 'Hug the heat-er! Heat-er!'],
    cold: ['Ooh! Cold cold! Co-at!', 'Brrr. Scarf-y? Scarf-y!', 'Eee! Wind-y! Zip it up!', 'Beep boop. Cold one to-day.', 'Tuck in! Snug-gle! Warm!', 'Whoa! Chil-ly! Big coat!'],
    chilly: ['Puf-fer! Puf-fer! Cute one!', 'Ooh. Nip-py. Jack-et!', 'Beep! Lay-ers, lay-ers!', 'Hmm. Cool-ish. Bring it!', 'Eee! Cute puf-fer time!', 'Whirr. Jeans and jack-et!'],
    mild: ['Ooh! Swea-ter! Swea-ter!', 'Beep. Just right-ish!', 'Hmm hmm. Knit-ted one!', 'Ta-da! Nice and com-fy!', 'Mild! Mild! Swea-ter day!', 'Whirr. No coat. Yay-yay!'],
    nice: ['Ooooh! Pret-ty day!', 'Ta-da! T-shirt! T-shirt!', 'Beep boop! Sun-shine! Yay!', 'Eeee! Out-side! Go go go!', 'Wow. Look at the sky!', 'Hap-py! Hap-py! Nice day!'],
    warm: ['Ooh! Warm-y warm-y!', 'Shorts! Shorts! Yay-yay!', 'Beep. Sun is hug-ging!', 'Whee! Toast-y day!', 'Eee! Wa-ter! Drink up!', 'So-lar charge! Full bat-t\'ry!'],
    hot: ['Eeee! Too hot! Too hot!', 'So-lar o-ver-load! Ahh!', 'Wa-ter! Wa-ter! Now!', 'Beep... melt-ing... help...', 'Shade! Find shade! Quick!', 'Whoa! Siz-zle! Siz-zle!'],
  },
  remy: {
    freezing: [
      'Mon dieu, it is colder than the walk-in freezer. Layer like a mille-feuille.',
      'The air bites like a frozen baguette. Scarf, gloves, everything.',
      'Non, non. This is weather for soup, not for going outside.',
      'Dress like a croissant today: many, many layers.',
      'The chef, he is frozen. Stay in, make a stew.',
      'Cold enough to chill champagne on the windowsill. Bundle up, mon ami.',
    ],
    cold: [
      'A cold day. Like a good sorbet, but you do not want to live in the sorbet.',
      'Wear the coat. A chef does not serve a dish without its sauce.',
      'Brisk, like the fridge door left open. Wrap up.',
      'Weather for cassoulet and a big coat. In that order.',
      'The cold firms the butter and the spirit. Wear a scarf.',
      'Outside is un peu glacial. Dress warm, then eat something warm.',
    ],
    chilly: [
      'Chilly, like a crisp apple. Refreshing, but wear the puffer.',
      'A little cold, a little bite. Like a good vinaigrette.',
      'Wear the cute puffer. It is the crème fraîche of jackets.',
      'The morning is cool like fresh cream. The afternoon, a little warmer.',
      'Jeans and a jacket. Simple, like bread and butter. Parfait.',
      'Chilly weather is soup weather. I am just saying, mon ami.',
    ],
    mild: [
      'Ah, mild. Like a good brie, soft and agreeable.',
      'Wear the sweater, the way a pastry wears its glaze.',
      'Not hot, not cold. Room temperature, like a good red wine.',
      'Today is a gentle simmer, not a boil. Sweater weather.',
      'A mild day. Go to the market, buy tomatoes. Wear a sweater.',
      'Balanced, like a well-seasoned sauce. Nothing to complain about.',
    ],
    nice: [
      'Magnifique! A day for a picnic by the water.',
      'The sun is out, the air is perfect. Like a soufflé that did not fall.',
      'Nice day. Eat lunch outside. It is required.',
      'T-shirt weather. Light, like a meringue.',
      'Today tastes like fresh herbs and sunshine. Go, enjoy.',
      'Perfection. I would not change one grain of salt.',
    ],
    warm: [
      'Warm like bread fresh from the oven. Lovely, but do not overproof.',
      'Shorts today. Keep it light, like a summer salad.',
      'Ah, warm. The tomatoes are happy. You will be happy too.',
      'A day for gelato. Two scoops, it is the law.',
      'Warm like a kitchen on a busy night. Drink water.',
      'Linen and lemonade. That is the menu today.',
    ],
    hot: [
      'It is hotter than my stove. And my stove is very hot.',
      'You will cook like a crêpe on the pan. Stay in the shade.',
      'In this heat even the cheese is sweating. Drink water.',
      'Mon dieu, the kitchen outside is at full fire. Dress light.',
      'Hot enough to poach an egg on the footpath. Please do not try.',
      'Water, shade, and cold soup. Gazpacho weather.',
    ],
  },
  orange: {
    freezing: [
      "HEY. HEY. IT'S FREEZING. I'M GONNA BE A POPSICLE.",
      "HEY, you know what's frozen? ME. AND YOU SOON.",
      "Hey hey hey. Don't go out there. Seriously. Hey.",
      "IT'S SO COLD MY PEEL IS SHIVERING. HEY.",
      'HEY. Gloves. HEY. Scarf. HEY. Why are you still reading this.',
      "Knock knock. Who's there? FROSTBITE. HEY.",
    ],
    cold: [
      "HEY. It's cold. Just wanted you to know. HEY.",
      'Hey! Hey! Coat! Coat! Hey!',
      'Cold outside. HEY. I said COLD. Were you listening?',
      "HEY, what's cold and orange? ME. Wear a coat.",
      'Hey. Hey. Hey. Scarf. Hey.',
      "HEYYY it's cold. That's it. That's the take.",
    ],
    chilly: [
      'HEY. Wear the cute puffer. You know the one. HEY.',
      "Hey, it's chilly! Like a chilli but NOT HOT. HEY.",
      'Brr! HEY! Brr! HEY!',
      'HEY. Jacket. Now. Please. HEY.',
      "It's a little cold, HEY, a little cold, HEY.",
      'Hey you. Yeah you. Puffer. HEY.',
    ],
    mild: [
      'HEY. Sweater. Do it. HEY.',
      "Hey, it's fine out. Boring fine. HEY.",
      "HEY! Don't be like jewemy! Sweater!",
      'Mild. HEY. Mild. HEY. What does mild even mean. HEY.',
      "Hey, it's not hot, it's not cold. It's MEDIUM. HEY.",
      'HEY sweater weather HEY sweater weather HEY.',
    ],
    nice: [
      "HEY! It's NICE! Go outside! HEY!",
      'Hey hey! T-shirt! Hey!',
      'HEY. Look up. SUN. HEY.',
      "It's so nice out, HEY, I'm juicy with joy. HEY.",
      "Hey! Nice day! Don't waste it! HEY!",
      'HEY. Picnic? PICNIC. HEY.',
    ],
    warm: [
      "HEY. It's warm. Like me. I'm warm. HEY.",
      'Shorts! HEY! Shorts!',
      "Hey, you know what's great in the heat? Juice. Not ME juice though. HEY.",
      "HEY it's toasty HEY.",
      'Warm day! HEY! Drink water! HEY!',
      "HEY. Sun's out. Peel's out. HEY.",
    ],
    hot: [
      "HEY. HEY. IT'S HOT. I'M BASICALLY MARMALADE.",
      "HEY! I'M COOKING! HELP! HEY!",
      "It's SO hot. HEY. WATER. HEY.",
      'HEY. Stay inside. The sun is not your friend today. HEY.',
      "HEY, is it hot or is it just me? It's both. HEY.",
      "HEYYYY I'M MELTING HEYYYY.",
    ],
  },
};

// Used instead when it is raining or likely to. {RAIN} becomes the chance.
const RAIN_LINES = {
  rocky: [
    'Water fall from sky. Human planet very strange. Take umbrella.',
    'Rain today. Umbrella is small roof you carry. Amaze invention.',
    'Wet outside. Wet human is sad human. Cover head.',
    'Sky leak. Is normal here, question? Okay. Umbrella.',
    'Rain chance high. I would not go. You must go, I know. Sad.',
  ],
  walle: ['Uh-oh! Rain-y! Um-brel-la!', 'Eee! Wet wet! Cov-er up!', 'Beep! Rain! Rust! No no!', 'Pit-ter pat-ter! Brol-ly!', 'Splash! Splash! Um-brel-la!'],
  remy: [
    'It rains like the pasta water boiling over. Umbrella, s\'il vous plaît.',
    'A soggy chef is a sad chef. Take the umbrella.',
    'The rain is seasoning the city. Do not get seasoned.',
    'Rain today. Stay dry, like a good pastry crust.',
    'Pluie! Bring the umbrella, and maybe a baguette for morale.',
  ],
  orange: [
    'HEY. {RAIN}% chance of rain. HEY. Umbrella.',
    "HEY! It's gonna rain! {RAIN}%! Did I say HEY?",
    "Hey hey hey, {RAIN}% rain. Don't get soggy. HEY.",
    "{RAIN}% rain. HEY. That's a lot of HEY.",
    'HEY. Umbrella. {RAIN}%. HEY. Umbrella.',
  ],
};

// The first time the app is opened.
const SHREK_WELCOME_LINES = [
  'Oi. Welcome to the swamp. This is where you check the weather.',
  'Tap the button in the corner any time. Someone in here will have an opinion.',
  "Pull down to refresh. That's the whole tour. Off you go then.",
];

const BIRTHDAY_CHARACTER_LINES = {
  rocky: [
    'Today is birth-day of Fwea. One more orbit of star complete. Amaze amaze amaze!',
    'Happy birthday, Fwea. I make you gift. Is very good gift. Is weather, question? Yes.',
  ],
  walle: ['Hap-py birth-day, Fwea! Ta-da!', 'Fwe-a! Fwe-a! Par-ty! Beep boop!'],
  remy: [
    'Bon anniversaire, Fwea! Today the cake is the main course.',
    'Happy birthday, Fwea. Like a fine wine, you only get better, mon amie.',
  ],
  orange: [
    'HEY. HEY FWEA. HAPPY BIRTHDAY. HEY.',
    "HEY! It's Fwea's birthday! Did I say HEY? HAPPY BIRTHDAY! HEY!",
  ],
};

const CHRISTMAS_CHARACTER_LINES = {
  rocky: [
    'Merry Christmas, Fwea! Human put tree inside house and give gifts under it. Strange. Amaze.',
    'Christmas in summer, question? Hot Christmas. Best Christmas. Rocky approve.',
  ],
  walle: ['Mer-ry Christ-mas, Fwea! Ta-da!', 'Pres-ents! Pres-ents! Beep boop! Jin-gle!'],
  remy: [
    'Joyeux Noël, Fwea! Today the pudding is the main course. And the entrée. And dessert.',
    'Merry Christmas, mon amie. Prawns on the barbecue, pavlova in the fridge. Parfait.',
  ],
  orange: [
    'HEY. HEY FWEA. MERRY CHRISTMAS. HEY.',
    "HEY! It's CHRISTMAS! Did I say HEY? HO HO HEY!",
  ],
};

// Hold the temperature on a weekday. 1 is Monday.
const MAWIE_LINES = {
  1: ["mawie says stand up desk today. monday legs, let's go",
      'mawie says sitting is so last week',
      "mawie says i'm ready, i'm ready, i'm ready... to stand at the desk"],
  2: ['mawie says the stand up desk misses you',
      'mawie says your chair needs a day off too',
      'mawie says is sitting an instrument? no patrick. stand up'],
  3: ['mawie says halfway there, stand for it',
      'mawie says the desk goes up, the posture goes up',
      "mawie says one eternity later... you're still sitting. desk up"],
  4: ['mawie says raise the desk, raise the standards',
      'mawie says stand up desk, stand up king',
      'mawie says firmly grasp the desk. raise it'],
  5: ['mawie says stand up desk now, sit down with a drink later',
      "mawie says one meeting standing, that's all she asks",
      'mawie says be spongebob at the grill, not patrick under the rock'],
};

// One-tap places.
const PRESETS = [
  { name: 'Sydney CBD', lat: -33.8688, lon: 151.2093 },
  { name: 'North Sydney CBD', lat: -33.8390, lon: 151.2070 },
  { name: 'Newcastle', lat: -32.9283, lon: 151.7817 },
];

// Shrek's walkthrough, in order. `at` is what gets lit up and `on` is the screen it is on.
// SHREK_WELCOME_LINES are Jeremy's, verbatim. The other lines are DRAFTS until he approves or rewrites them.
const TOUR = [
  { on: 'glance', say: SHREK_WELCOME_LINES[0] },
  { on: 'glance', at: '#placeBtn', say: "This is where you are. Tap it to look somewhere else. Just not my swamp." },
  { on: 'glance', at: '#temp, #feels, #uv', say: 'How warm it is, how warm it feels, and the UV. If it says sunscreen, you slap on the la roche ok???' },
  { on: 'glance', at: '#verdict, #highlight', say: 'The big words are the mood. The wee line under it is the one thing to know today.' },
  { on: 'glance', at: '#wear', say: 'What to wear. I know a thing or two about layers. Tap anything here to find out why.' },
  { on: 'glance', at: '#chatBtn', say: SHREK_WELCOME_LINES[1] },
  { on: 'glance', at: '#glance .next', say: "Want more? Scroll down, or tap here. It won't bite." },
  { on: 'day', at: '#scrub', say: "Here's your whole day. Drag this along and watch the sky change. Aye, it's fancy." },
  { on: 'day', at: '#tips', say: 'The best time to go out, and how to sleep tonight. You can thank me later.' },
  { on: 'all', at: '#days li:nth-child(-n+3)', say: 'Ten days of weather. Tap a day to see it hour by hour.' },
  { on: 'all', at: '#radar', say: "And that's the rain. Press play to see where it's been, then stay out of it." },
  { on: 'glance', say: SHREK_WELCOME_LINES[2] },
];

// Beside the UV on the home screen, only when it is 3 or more: the point where sunscreen is needed. Jeremy's words.
const SUNSCREEN_LINE = 'Use the La roche P';

// Always in the list of places, in this order. PRESETS are the three from v47.
const PINNED = [...PRESETS, { name: 'Thrissur', lat: 10.5276, lon: 76.2144 }];

// Their pictures, square, next to index.html. Take one out and the character goes back to a coloured letter.
const PORTRAITS = { rocky: 'face-rocky.jpg', walle: 'face-walle.jpg', remy: 'face-remy.jpg', orange: 'face-orange.jpg', shrek: 'face-shrek.jpg' };

function countdownLine(days) {
  if (days === 0) return "it's the big day";
  if (days === 1) return "tomorrow's the big day";
  return `${days} days till the big day`;
}
const LAWT = "it's like a lawt";
if (typeof module !== 'undefined') module.exports = { MOOD_LINES, RAIN_MOOD_LINE, SUN_MOOD_LINE, GLOOM_MOOD_LINE, BAND_WEAR };
