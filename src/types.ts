export type ExperienceStage =
  | 'rose-entry'
  | 'setup'
  | 'birthday-experience'
  | 'universe-intro'
  | 'universe-reveal'
  | 'universe-reveal-heart'
  | 'universe-galaxy'
  | 'universe-heart'
  | 'countdown-321'
  | 'passcode'
  | 'curtains'
  | 'photo-portrait'
  | 'bouquet-reveal'
  | 'intro-note'
  | 'puzzle'
  | 'scratch'
  | 'yes-no'
  | 'wish-card'
  | 'memory-garden'
  | 'proposal'
  | 'congrats'
  | 'quiz'
  | 'quiz-score'
  | 'letter'

export type OccasionPreset =
  | 'birthday'
  | 'love'
  | 'anniversary'
  | 'friendship'
  | 'custom'

export interface WishConfig {
  recipientName: string
  senderName: string
  occasion: OccasionPreset
  birthdayYear?: number | null
  specialYear?: string
  secretPin?: string
  passwordHint?: string
  customWishTitle: string
  customWishMessage: string
  proposalQuestion: string
  customLetter: string
  savedNames: string[]
}

export interface PhotoMemory {
  id: string
  dataUrl: string
  caption: string
  dateLabel: string
  createdAt: number
}

export interface QuizQuestion {
  question: string
  options: string[]
  correctIndex: number
  partialIndex?: number
  hint?: string
}

export interface MemoryChapter {
  title: string
  tag: string
  body: string
}

export interface OccasionTemplate {
  label: string
  emoji: string
  titlePrefix: string
  quizTitle: string
  congratsTitle: string
  congratsSubtitle: (name: string) => string
  bouquetTheme: 'crimson' | 'blush' | 'peach'
  bouquetTag: (name: string) => string
  bouquetHeadlinePre: string
  bouquetHeadlineItalic: string
  bouquetMatter: (name: string, sender: string) => string
  defaultMessage: (name: string) => string
  defaultProposal: string
  defaultMemories: (name: string) => MemoryChapter[]
  defaultQuiz: (name: string) => QuizQuestion[]
  defaultLetter: (name: string, sender: string) => string
}

export const OCCASION_TEMPLATES: Record<OccasionPreset, OccasionTemplate> = {
  birthday: {
    label: 'Birthday Wish',
    emoji: '🎂',
    titlePrefix: 'Happy Birthday',
    quizTitle: 'Romantic Birthday Quiz 🎂',
    congratsTitle: 'Forever My Favorite! 🎉',
    congratsSubtitle: (name) =>
      `Every birthday wish in my heart belongs to you, ${name} 💗`,
    bouquetTheme: 'crimson',
    bouquetTag: (name) => `01 • BIRTHDAY ROSES FOR ${name.toUpperCase()}`,
    bouquetHeadlinePre: 'BLOOM BRIGHTER',
    bouquetHeadlineItalic: 'every year.',
    bouquetMatter: (name, sender) =>
      `Every red rose in this bouquet celebrates the day the world was gifted with you, ${name}. May this year wrap you in unforgettable joy, warm love, and moments that never fade.${sender ? ` — Sent with all my heart by ${sender}.` : ''}`,
    defaultMessage: (name) =>
      `Today isn't just another date on the calendar — it's the day the universe gave me my favorite person, ${name}. Thank you for filling my life with gentle warmth, breathless laughter, late-night talks, and memories my heart replays every single day. On your birthday, I wish you every dream your heart holds — and I hope I get to stay right beside you for all of them. Happy Birthday, my love! 🎂💗`,
    defaultProposal:
      'Will you let me celebrate every birthday beside you forever? 🎂💍',
    defaultMemories: (name) => [
      {
        title: 'The Day My Heart Recognized You',
        tag: 'Chapter 01 • Birthday Magic',
        body: `Before you walked into my life, days moved along in ordinary patterns. Knowing you, ${name}, turned simple moments into my favorite memories and reminded me how rare it feels when someone lights up your whole world just by existing.`,
      },
      {
        title: 'Your Unforgettable Smile',
        tag: 'Chapter 02 • My Favorite View',
        body: `There is a quiet magic in the way your eyes light up and your smile softens the entire room. Even on my heaviest days, one moment with you, ${name}, makes everything feel calmer, warmer, and deeply worth cherishing.`,
      },
      {
        title: 'Late Nights & Little Moments',
        tag: 'Chapter 03 • Just Us',
        body: `It's never only the grand celebrations that stay with me — it's the unplanned laughs, the lingering glances, the voice notes, and all the tender little moments with you that quietly became the sweetest chapters of my heart.`,
      },
      {
        title: 'The Way You Love & Care',
        tag: 'Chapter 04 • Rare Soul',
        body: `What makes you truly irreplaceable isn't just how breathtaking you are, ${name} — it's the softness in your heart, the way you listen, and how effortlessly you make being loved feel like coming home.`,
      },
      {
        title: 'Every Birthday Ahead Together',
        tag: 'Chapter 05 • Forever Wish',
        body: `As you step into a brand new year around the sun, my favorite birthday wish isn't just for today — it's that every candle you blow out from now on finds me cheering closest beside you, loving you more each year.`,
      },
    ],
    defaultQuiz: (name) => [
      {
        question: `Why does today feel like the most romantic & special day of the year?`,
        options: [
          'Just an ordinary date',
          `Because my favorite person ${name} was born today! 🎂💗`,
          'A random calendar update',
          'Because it is a new week',
        ],
        correctIndex: 1,
        partialIndex: 3,
        hint: `Think about whose birthday we are celebrating at midnight — look for ${name}'s name! 🎂`,
      },
      {
        question: `What makes my heart skip a beat around ${name}?`,
        options: [
          'Endless traffic',
          'A quiet evening together',
          `${name}'s smile, warmth & presence ✨`,
          'Waiting in long lines',
        ],
        correctIndex: 2,
        partialIndex: 1,
        hint: `A quiet evening is sweet, too — but what is the one thing only ${name} brings into a room? ✨`,
      },
      {
        question: `What is my biggest birthday wish for ${name}?`,
        options: [
          'Another alarm clock',
          'Endless love, joy & celebrating every year together 💍',
          'A relaxing weekend break',
          'A dusty textbook',
        ],
        correctIndex: 1,
        partialIndex: 2,
        hint: `Relaxing weekends are nice, yet my biggest wish goes way further — all the way to every year together! 💍`,
      },
      {
        question: 'How would I describe the memories we have created?',
        options: [
          'Completely forgettable',
          'Pure magic worth holding onto forever 📸💗',
          'Sweet everyday moments',
          'Pure coincidence',
        ],
        correctIndex: 1,
        partialIndex: 2,
        hint: `Everyday moments are lovely, and together with you they turn into pure magic worth keeping forever! 📸`,
      },
      {
        question: `Who owns the brightest place in my heart tonight?`,
        options: [
          'Someone lucky',
          'My laptop screen',
          `My birthday star, ${name} 🎂💖`,
          'The starry sky',
        ],
        correctIndex: 2,
        partialIndex: 3,
        hint: `The starry sky is pretty, sure — but tonight is all about the birthday star herself/himself: ${name}! 🌟`,
      },
    ],
    defaultLetter: (name, sender) =>
      `Dear ${name},\n\nHappy Birthday, my favorite person! Tonight, as the clock struck midnight and the stars rearranged above us, I wanted to give you a little universe built purely out of everything you mean to me.\n\nSometimes words feel too small for what the heart holds, especially when someone like you makes ordinary days feel softer, sweeter, and infinitely more alive. Every shared laugh, every quiet conversation, and every memory we've built lives right at the center of my heart.\n\nOn your birthday, I hope you feel deeply cherished, effortlessly happy, and surrounded by a love that matches the warmth you give so freely.\n\nMay this new year bring every dream straight to your hands — and may I always be lucky enough to celebrate every milestone right beside you, ${name}. ❤️${sender ? `\n\nForever yours,\n${sender}` : ''}`,
  },

  love: {
    label: 'Special Love Wish',
    emoji: '💖',
    titlePrefix: 'Forever Yours,',
    quizTitle: 'Love Quiz 💗',
    congratsTitle: 'Congratulations! 🎉',
    congratsSubtitle: (name) => `You won my whole heart, ${name} 💗`,
    bouquetTheme: 'crimson',
    bouquetTag: (name) => `01 • FOREVER YOURS, ${name.toUpperCase()}`,
    bouquetHeadlinePre: 'SAY IT BEFORE THE',
    bouquetHeadlineItalic: 'petals fall.',
    bouquetMatter: (name, sender) =>
      `Some things are better said in scarlet roses, ${name}. Every petal carries a promise of forever — to hold your hand, choose you every morning, and love you endlessly.${sender ? ` — Always yours, ${sender}.` : ''}`,
    defaultMessage: (name) =>
      `Out of billions of stars scattered across endless galaxies, my heart still chooses you as its favorite place in the universe, ${name}. Thank you for being my calm in every storm, my brightest smile in the morning, and the sweetest chapter of my entire life. Every moment beside you feels like magic I never want to end. 💖`,
    defaultProposal: 'Will you marry me & stay in my universe forever? 💍',
    defaultMemories: (name) => [
      {
        title: 'The First Spark',
        tag: 'Chapter 01 • Where It Began',
        body: `I still remember how effortlessly everything shifted the moment you became part of my world, ${name}. What started as simple moments quickly turned into the thing I looked forward to most every single day.`,
      },
      {
        title: 'My Favorite Safe Place',
        tag: 'Chapter 02 • Peace & Warmth',
        body: `Whenever life feels loud or overwhelming, just hearing your voice or holding your hand brings instant stillness. Being with you feels like coming home — effortless, warm, safe, and deeply real.`,
      },
      {
        title: 'Laughing Without Reason',
        tag: 'Chapter 03 • Pure Happiness',
        body: `Half of my favorite memories with you are the ones where we couldn't stop laughing at something nobody else would even understand. You turn ordinary errands, late-night snacks, and quiet evenings into pure gold.`,
      },
      {
        title: 'Every Little Detail About You',
        tag: 'Chapter 04 • Adoration',
        body: `It's the tiny things you don't even realize you do — your expressions, your thoughtfulness, the sparkle in your eyes when you're excited — that make me fall for you all over again every single day, ${name}.`,
      },
      {
        title: 'All Our Tomorrows Together',
        tag: 'Chapter 05 • Forever',
        body: `As magical as every memory behind us has been, my favorite part of our story is knowing how many adventures, quiet mornings, and lifetimes of love are still waiting ahead for the two of us.`,
      },
    ],
    defaultQuiz: (name) => [
      {
        question: 'Where did our favorite story truly come alive?',
        options: [
          'In a quiet daydream',
          'At the exact moment our paths crossed ✨',
          'Inside a spreadsheet',
          'Nowhere special',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Daydreams are close, yet real magic started the moment our paths crossed! ✨`,
      },
      {
        question: `What makes my heart feel happiest around ${name}?`,
        options: [
          'Endless deadlines',
          'Comfortable silence',
          'Seeing your smile & hearing your laugh 💗',
          'Cold rainy Mondays',
        ],
        correctIndex: 2,
        partialIndex: 1,
        hint: `Comfortable silence is peaceful, and even better is seeing your smile and hearing your laugh! 💗`,
      },
      {
        question: 'Which phrase describes our love story best?',
        options: [
          'A sweet chapter',
          'My favorite place in the universe 🌌',
          'Just passing time',
          'Random',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Remember the message inside the 3D galaxy? You're my favorite place in the universe! 🌌`,
      },
      {
        question: 'If I had one wish for the rest of my life, what would I choose?',
        options: [
          'One million rupees',
          'A dreamy vacation together',
          `A lifetime of moments beside ${name} 💍`,
          'A solo island trip',
        ],
        correctIndex: 2,
        partialIndex: 1,
        hint: `One vacation is fun, yet nothing beats an entire lifetime of moments beside ${name}! 💍`,
      },
      {
        question: 'Who holds the brightest, permanent place in my heart?',
        options: [
          'Someone special',
          'My phone',
          `${name}, always & forever 💗`,
          'My laptop',
        ],
        correctIndex: 2,
        partialIndex: 0,
        hint: `Look for the option that spells out your exact name: ${name}! 💗`,
      },
    ],
    defaultLetter: (name, sender) =>
      `Dear ${name},\n\nEvery single day with you feels like a constellation falling gently and effortlessly into place.\n\nBefore you, I never truly understood how one person could feel like both an exciting adventure and the safest, calmest home all at once. Thank you for every smile you've given me, every late-night conversation, and every quiet moment that turned ordinary days into unforgettable magic.\n\nWhenever I picture my future, every single dream looks brighter because you are right there beside me in it.\n\nNo matter how many stars shine across the sky, my heart will always find its way straight back to you, ${name}. I love you endlessly. ❤️${sender ? `\n\nForever yours,\n${sender}` : ''}`,
  },

  anniversary: {
    label: 'Anniversary',
    emoji: '💍',
    titlePrefix: 'Happy Anniversary',
    quizTitle: 'Anniversary Quiz 💍',
    congratsTitle: 'Forever & Always! 🥂',
    congratsSubtitle: (name) =>
      `Here's to every milestone behind us & ahead of us, ${name} 💗`,
    bouquetTheme: 'crimson',
    bouquetTag: (name) => `01 • OUR MILESTONE ROSES, ${name.toUpperCase()}`,
    bouquetHeadlinePre: 'STILL CHOOSING YOU',
    bouquetHeadlineItalic: 'every lifetime.',
    bouquetMatter: (name, sender) =>
      `A bouquet of deep crimson roses for every laugh, every quiet comfort, and every beautiful year we've built side by side, ${name}. I'd say yes to you all over again.${sender ? ` — Forever yours, ${sender}.` : ''}`,
    defaultMessage: (name) =>
      `Another unforgettable orbit around the sun together, and somehow every chapter with you only grows deeper, sweeter, and brighter, ${name}. Thank you for your patience, your laughter, your unwavering support, and for choosing to walk hand-in-hand through every season. Happy Anniversary to my favorite partner in everything! 💍💗`,
    defaultProposal: 'Ready for a thousand more years together? 💍',
    defaultMemories: (name) => [
      {
        title: 'Day One of Us',
        tag: 'Milestone 01 • The Beginning',
        body: `Thinking back to where we started makes me smile every time, ${name}. We had no idea just how deeply our lives would intertwine or how many incredible chapters we were about to write side by side.`,
      },
      {
        title: 'Growing Stronger Together',
        tag: 'Milestone 02 • Through Every Season',
        body: `Every couple shares sunny days, but what makes us extraordinary is how we stand together when things get busy or tough — lifting each other up with patience, grace, and quiet understanding.`,
      },
      {
        title: 'Our Favorite Traditions',
        tag: 'Milestone 03 • Little Rituals',
        body: `From inside jokes nobody else gets to our favorite spots, songs, and spontaneous celebrations — these shared little traditions with you, ${name}, are the heartbeat of our bond.`,
      },
      {
        title: 'Frames Full of Smiles',
        tag: 'Milestone 04 • Captured Time',
        body: `Every photograph we take tells only half the story — behind every frame is a moment of pure laughter, warmth, and gratitude that I wouldn't trade for anything in the world.`,
      },
      {
        title: 'Our Next Horizon',
        tag: 'Milestone 05 • Years to Come',
        body: `Happy Anniversary, ${name}! If the years behind us were this beautiful, I cannot wait to see every dream, destination, and celebration still waiting for us ahead.`,
      },
    ],
    defaultQuiz: (name) => [
      {
        question: 'What makes our bond stronger with every passing year?',
        options: [
          'Shared adventures',
          'Choosing love, patience & laughter every day 💗',
          'Forgetting dates',
          'Pure luck',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Adventures help for sure — and choosing love, patience & laughter every day makes us unbreakable! 💗`,
      },
      {
        question: `What is the best part of every anniversary with ${name}?`,
        options: [
          'Great food & cake',
          'Looking back at how far we have come together ✨',
          'Sitting in traffic',
          'Checking emails',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Cake is delicious, yet looking back at how far we've come together is the true magic! ✨`,
      },
      {
        question: 'What turns an ordinary weekend into our favorite memory?',
        options: [
          'Watching a movie',
          'Spending unhurried time laughing together 💖',
          'Losing Wi-Fi',
          'Alarm clocks at 5 AM',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Movies are cozy, and spending unhurried time laughing together makes any day unforgettable! 💖`,
      },
      {
        question: 'How many more years of memories am I hoping for?',
        options: [
          'Many decades ahead',
          'A lifetime & a thousand more orbits together 💍',
          'Maybe two days',
          'Not sure',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Decades are a good start — aim even higher for a lifetime & a thousand more orbits! 💍`,
      },
      {
        question: `Who is still my #1 favorite partner for every adventure?`,
        options: [
          'My best teammate',
          'My phone',
          `${name}, always! 💗`,
          'A stranger',
        ],
        correctIndex: 2,
        partialIndex: 0,
        hint: `Look for ${name}'s name right in the choices! 💗`,
      },
    ],
    defaultLetter: (name, sender) =>
      `Dear ${name},\n\nHappy Anniversary! Looking back through all the memories we have built together fills my heart with so much gratitude.\n\nThank you for choosing me day after day, for growing beside me through every change, for forgiving my silly mistakes, and for turning every ordinary week into a life worth celebrating.\n\nWhat we share isn't just measured in calendar dates — it's measured in every quiet comfort, every loud laugh, and every moment we've held onto together.\n\nHere is to today, to every memory behind us, and to a lifetime more of love ahead, ${name}. ❤️${sender ? `\n\nAlways yours,\n${sender}` : ''}`,
  },

  friendship: {
    label: 'Best Friend',
    emoji: '✨',
    titlePrefix: 'You Are Amazing,',
    quizTitle: 'Friendship Quiz ✨',
    congratsTitle: 'Besties Forever! 🙌',
    congratsSubtitle: (name) =>
      `No galaxy could match a friendship as real as ours, ${name} ✨`,
    bouquetTheme: 'blush',
    bouquetTag: (name) => `01 • GOLDEN FRIENDSHIP FOR ${name.toUpperCase()}`,
    bouquetHeadlinePre: 'SOFTER THAN',
    bouquetHeadlineItalic: 'ordinary days.',
    bouquetMatter: (name, sender) =>
      `Because real friendship deserves a whole bouquet, ${name}! Thank you for every crazy laugh, late-night talk, and loyal moment across every season.${sender ? ` — Your bestie, ${sender}.` : ''}`,
    defaultMessage: (name) =>
      `To someone who makes every chaotic day lighter, funnier, and infinitely brighter — thank you for being one of the rarest and truest stars in my life, ${name}! From nonstop laughter to honest advice when it counts most, life is genuinely better just because you're in it. Here's to endless memories together! ✨💛`,
    defaultProposal: 'Best friends across every universe? ✨',
    defaultMemories: (name) => [
      {
        title: 'How Our Chaos Started',
        tag: 'Memory 01 • Day One',
        body: `Think back to when we first became friends, ${name} — nobody would have guessed how fast we'd go from casual conversations to sharing every random thought, meme, and life update within seconds.`,
      },
      {
        title: 'Nonstop Laugh Attacks',
        tag: 'Memory 02 • Comedy Gold',
        body: `Some of the hardest laughs of my entire life happened right beside you over things that weren't even supposed to be that funny. One look across the room and we both already know what the other is thinking.`,
      },
      {
        title: 'Always Showing Up',
        tag: 'Memory 03 • Real Support',
        body: `Anyone can be around during easy times, ${name}, but you've been the friend who listens without judgment, hypes me up when I doubt myself, and stands steady when things get messy.`,
      },
      {
        title: 'Spontaneous Plans & Detours',
        tag: 'Memory 04 • Adventures',
        body: `Whether it's late-night food runs, unplanned hangouts, or long talks that go way past midnight, every memory with you turns into a story we still bring up months and years later.`,
      },
      {
        title: 'Cheers to Many More Years',
        tag: 'Memory 05 • Forever Crew',
        body: `No matter how busy life gets or where our paths take us next, you will always have a front-row seat in my life, ${name}. Wishing you massive wins, wild joy, and zero stress ahead!`,
      },
    ],
    defaultQuiz: (name) => [
      {
        question: `What happens almost immediately whenever ${name} & I hang out?`,
        options: [
          'Good music & snacks',
          'Unstoppable laughter & inside jokes 😂✨',
          'Doing tax paperwork',
          'Falling asleep at 6 PM',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Snacks are great, and unstoppable laughter & inside jokes are our signature combo! 😂✨`,
      },
      {
        question: `What kind of friend has ${name} always been?`,
        options: [
          'Fun to talk to',
          'Loyal, hilarious & always supportive 💛',
          'Completely serious 24/7',
          'A stranger',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Think of the one that includes loyal, hilarious & always supportive! 💛`,
      },
      {
        question: 'What turns a boring day around fastest?',
        options: [
          'A good meme',
          'A hangout, call, or random voice note from a bestie ✨',
          'Monday morning traffic',
          'Low battery at 2%',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Memes definitely help, and a real call or hangout from a bestie beats everything! ✨`,
      },
      {
        question: 'How long is this friendship squad lasting?',
        options: [
          'Through many years',
          'Across every universe & every chapter 🚀',
          'Two weeks max',
          'Just until lunch',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Think cosmic scale — across every universe & every chapter! 🚀`,
      },
      {
        question: 'Who is officially one of the coolest humans on the planet?',
        options: [
          'A true legend',
          'My alarm clock',
          `${name}, 100%! 🌟`,
          'A traffic cone',
        ],
        correctIndex: 2,
        partialIndex: 0,
        hint: `Look for ${name}'s name right there! 🌟`,
      },
    ],
    defaultLetter: (name, sender) =>
      `Dear ${name},\n\nLife moves pretty fast, and sometimes we forget to actually say out loud how grateful we are for the friends who make the ride unforgettable.\n\nThank you for every hilarious moment, every late-night rant you patiently listened to, every piece of honest advice, and for always having my back when it matters most.\n\nNo matter how many seasons change or how busy schedules get, I'm endlessly thankful to have a friend like you in my corner.\n\nWishing you huge achievements, peaceful days, and a lifetime of unforgettable memories, ${name}! ✨${sender ? `\n\nYour friend always,\n${sender}` : ''}`,
  },

  custom: {
    label: 'Special Wish',
    emoji: '🌟',
    titlePrefix: 'Special Wishes,',
    quizTitle: 'Memory Quiz 🌟',
    congratsTitle: 'You Shine Bright! 🌟',
    congratsSubtitle: (name) =>
      `The stars themselves are cheering for you today, ${name} 💗`,
    bouquetTheme: 'peach',
    bouquetTag: (name) => `01 • SPECIAL BLOOMS FOR ${name.toUpperCase()}`,
    bouquetHeadlinePre: 'MADE TO SHINE',
    bouquetHeadlineItalic: 'brighter today.',
    bouquetMatter: (name, sender) =>
      `A fresh bouquet gathered under starlight to remind you how deeply appreciated, admired, and celebrated you truly are, ${name}.${sender ? ` — Warmly, ${sender}.` : ''}`,
    defaultMessage: (name) =>
      `Someone rearranged the stars tonight just to remind you how deeply appreciated, valued, and cherished you are, ${name}. May every step ahead bring you joy, clarity, warmth, and unforgettable moments worth treasuring forever. 🌟💗`,
    defaultProposal: 'Keep shining bright in my universe? ✨',
    defaultMemories: (name) => [
      {
        title: 'A Light Worth Celebrating',
        tag: 'Chapter 01 • Appreciation',
        body: `Not every special moment needs a calendar holiday — sometimes you simply want to remind someone like ${name} how much warmth and brightness they bring into the world.`,
      },
      {
        title: 'Moments That Stay',
        tag: 'Chapter 02 • Gratitude',
        body: `From thoughtful words to cheerful smiles, the memories we've shared have left a lasting glow that makes looking back feel effortless and heartwarming.`,
      },
      {
        title: 'Your Quiet Brilliance',
        tag: 'Chapter 03 • Inspiration',
        body: `There is something truly inspiring about the way you handle challenges with grace and still find ways to uplift everyone around you, ${name}.`,
      },
      {
        title: 'Captured Under the Stars',
        tag: 'Chapter 04 • Treasured Frames',
        body: `Every shared smile and snapshot holds a story worth keeping close — reminders that the best parts of life are the people we share them with.`,
      },
      {
        title: 'Endless Bright Horizons',
        tag: 'Chapter 05 • Wishes Ahead',
        body: `May every chapter waiting ahead of you bring peace, exciting breakthroughs, laughter, and magic far beyond what you hoped for, ${name}!`,
      },
    ],
    defaultQuiz: (name) => [
      {
        question: 'Why was this 3D cosmic experience created tonight?',
        options: [
          'For a fun surprise',
          `To celebrate & appreciate ${name}! 🌟`,
          'Just to test a clock',
          'For no reason',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Yes, it's a surprise — made specifically to celebrate & appreciate ${name}! 🌟`,
      },
      {
        question: `What makes ${name} stand out in any crowd?`,
        options: [
          'A bright smile',
          'Genuine warmth, kindness & positive energy ✨',
          'Standing in traffic',
          'Reading manuals',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `A bright smile is part of it — paired with genuine warmth, kindness & positive energy! ✨`,
      },
      {
        question: 'Which word describes our best shared moments?',
        options: [
          'Cheerful',
          'Meaningful & unforgettable 💖',
          'Ordinary',
          'Rushed',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Cheerful for sure, and even more: meaningful & unforgettable! 💖`,
      },
      {
        question: 'What do I wish most for your path ahead?',
        options: [
          'Good luck',
          'Peace, joy, success & bright memories 🌟',
          'Lost keys',
          'Empty batteries',
        ],
        correctIndex: 1,
        partialIndex: 0,
        hint: `Good luck plus peace, joy, success & bright memories all rolled into one! 🌟`,
      },
      {
        question: 'Who is tonight’s shining star?',
        options: [
          'Someone wonderful',
          'My keyboard',
          `${name} 🌟`,
          'A random cloud',
        ],
        correctIndex: 2,
        partialIndex: 0,
        hint: `Pick the one with ${name}'s name on it! 🌟`,
      },
    ],
    defaultLetter: (name, sender) =>
      `Dear ${name},\n\nI wanted to build something memorable tonight just to remind you how genuinely appreciated and special you are.\n\nIn a world that moves too fast, the kindness, warmth, and energy you bring into the lives around you deserve to be celebrated properly.\n\nMay the days ahead bring you endless peace, proud milestones, genuine laughter, and unforgettable memories. ❤️${sender ? `\n\nWarmly,\n${sender}` : ''}`,
  },
}

export const DEFAULT_SAVED_NAMES = [
  'Ananya',
  'Thangoo',
  'Priya',
  'Narasimha',
  'Arjun',
  'Sana',
]
