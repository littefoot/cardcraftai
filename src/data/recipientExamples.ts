/**
 * Prebuilt relationship-specific example library for Wizard Step 1.
 *
 * Gives users 4 vivid, hyper-specific placeholder examples per field for every
 * relationship (Mom, Dad, Brother, Sister, Grandma, Grandpa, Son, Daughter,
 * Grandson, Partner, Friend, Coworker, Sibling, Custom). Users can cycle through
 * them with ‹ / › arrows to spark ideas—or tap "Use" to drop one straight in.
 */
import type { RelationshipOption } from '../types/card';

export interface FieldExampleSet {
  ageOrStage: string[];
  interests: string[];
  insideJokes: string[];
  senderSignature: string[];
}

export const RECIPIENT_EXAMPLES: Record<RelationshipOption, FieldExampleSet> = {
  Mom: {
    ageOrStage: [
      '62, retired gardener & meat-eating vegetarian',
      '58, empty-nester who still texts "Did you eat?"',
      '67, crossword shark & unofficial neighborhood mayor',
      '52, runs the entire family calendar on pure caffeine',
    ],
    interests: [
      'Experimental cooking that never quite works, Netflix slop drama, feeding backyard squirrels & midnight rats',
      'Sourdough starters, true crime podcasts, rescuing clearance-rack houseplants',
      'Early-morning power walks, Costco sample tours, forwarding 14 Facebook reels a day',
      'Thrifting vintage mugs, murder-mystery novels, rearranging the living room at 10 p.m.',
    ],
    insideJokes: [
      'Always says "I don\'t want anything" then hangs Uber Eats ramen packaging as wall art',
      'Calls every video game console "the Nintendo" and insists she never loses her glasses',
      'Still brings up the one time I forgot a jacket in 2009 as proof I need supervision',
      'Starts every phone call with "Don\'t panic, nobody died" before asking about dinner',
    ],
    senderSignature: [
      'Love, your favorite child',
      'Love, Jared',
      'Forever your unpaid tech support',
      'Love you more than you love clearance plants',
    ],
  },
  Dad: {
    ageOrStage: [
      '65, supreme guardian of the household thermostat',
      '59, retired engineer who measures sandwiches with a ruler',
      '54, weekend grillmaster & reluctant cat owner',
      '70, still insists his 2008 minivan "has another decade in her"',
    ],
    interests: [
      'Grilling in a snowstorm, WWII documentaries, 3-hour Home Depot pilgrimages',
      'Golfing poorly, lawn fertilization spreadsheets, falling asleep 6 minutes into movies',
      'Classic rock trivia, hardware store clearance bins, explaining how roads used to be',
      'Smoked brisket, weather radar apps, fixing things that were not broken yet',
    ],
    insideJokes: [
      'Can hear someone nudge the thermostat up one degree from two floors away',
      'Arrives at the airport 4 hours early just to stand near the gate and judge boarding',
      'Swears he "doesn\'t want a dog" then cooks the dog its own scrambled eggs every morning',
      'Replies to a 4-paragraph text with a single thumbs-up emoji',
    ],
    senderSignature: [
      'Your favorite kid (don\'t tell the others)',
      'Promising not to touch the thermostat',
      'Love, your slightly-late-to-the-airport kid',
      'Love, Jared',
    ],
  },
  Brother: {
    ageOrStage: [
      '31, still thinks he can beat me at Mario Kart',
      '26, gym rat who survives on iced coffee and protein powder',
      '38, suburban dad who just discovered smoking meats',
      '22, college senior living off 3 a.m. pizza and sheer luck',
    ],
    interests: [
      'Fantasy football trades, overly complicated coffee setups, quoting 2000s comedies',
      'Disc golf, sneaker drops, arguing about movie endings nobody asked about',
      'Craft IPAs, late-night gaming lobbies, buying power tools for one shelf',
      'Mountain biking, crypto charts he won\'t talk about anymore, hot sauce hoarding',
    ],
    insideJokes: [
      'Still denies breaking the living room lamp in 2011 despite overwhelming forensic evidence',
      'Borrows a hoodie for "one weekend" and returns it three fiscal years later',
      'Claims he\'s "5 minutes away" while still in the shower',
      'Gives unsolicited stock advice after reading half a Reddit thread',
    ],
    senderSignature: [
      'From the clearly superior sibling',
      'Mom\'s actual favorite',
      'Your lifelong rival & biggest fan',
      'Love, your older/wiser sibling',
    ],
  },
  Sister: {
    ageOrStage: [
      '29, iced-latte CEO & group-chat investigative journalist',
      '34, plant mom with 47 succulents and zero shelf space',
      '24, thriving on chaos, astrology memes, and oat milk',
      '41, organized enough to color-code everyone else\'s vacations',
    ],
    interests: [
      'Reality TV deep dives, boutique Pilates, rating every bakery croissant in town',
      'True crime documentaries, thrifting oversized blazers, 2-hour voice notes',
      'Travel itineraries, Taylor Swift lore, adopting every stray coffee mug',
      'Skincare routines with 11 steps, weekend brunch rankings, dog-spotting',
    ],
    insideJokes: [
      'Still remembers the exact sweater I ruined in 2014 and brings it up in negotiations',
      'Sends a 9-minute voice note that starts with "Quick update!"',
      'Orders "just a bite" of my fries and finishes half the plate',
      'Can find someone\'s entire life history online in 45 seconds flat',
    ],
    senderSignature: [
      'From your favorite built-in best friend',
      'Still not paying you back for that sweater',
      'Love, your chaotic sibling',
      'Your #1 fan & occasional menace',
    ],
  },
  Grandma: {
    ageOrStage: [
      '82, undefeated pie champion & neighbourhood intel chief',
      '78, sweet as sugar until someone plays the wrong card at bridge',
      '86, sharper than everyone else at the table combined',
      '74, retired globe-trotter who still out-walks the grandkids',
    ],
    interests: [
      'Baking three pies for four people, birdwatching, competitive jigsaw puzzles',
      'Knitting heirloom blankets, Jeopardy! every night at 7, rose gardening',
      'Collecting tins that definitely hold sewing supplies instead of cookies',
      'Family photo albums, bridge club gossip, slipping $20 bills like a secret agent',
    ],
    insideJokes: [
      'Insists I look "far too thin" five minutes after serving a second plate of roast',
      'Hands over birthday cash folded like a covert spy drop so my parents don\'t see',
      'Stores buttons in every single Danish butter cookie tin in the house',
      'Accidentally calls FaceTime pointed straight at the ceiling fan',
    ],
    senderSignature: [
      'Love, your favorite grandchild',
      'Save me a slice of pie, love Jared',
      'Your #1 secret-cash recipient',
      'All my love, always',
    ],
  },
  Grandpa: {
    ageOrStage: [
      '84, retired legend with a garage full of mysterious jars of screws',
      '79, master of the 20-minute story with a 4-second punchline',
      '81, still wakes up at 5:30 a.m. strictly out of principle',
      '76, undefeated at cribbage and unsolicited weather forecasts',
    ],
    interests: [
      'Woodworking, classic Westerns, checking the morning paper cover to cover',
      'Fishing stories where the fish grows 4 inches every year, backyard bird feeders',
      'Tinkering with lawnmowers, crossword puzzles in pen, strong black coffee',
      'Old baseball stats, antique radios, offering everyone butterscotch candies',
    ],
    insideJokes: [
      'Has told the exact same 1974 fishing story 60 times and still laughs at the punchline',
      'Claims he\'s "just resting his eyes" while snoring loud enough to rattle windows',
      'Still carries a pocketknife capable of fixing a tractor or peeling an apple',
      'Measures every road trip in exact minutes saved by taking "the back way"',
    ],
    senderSignature: [
      'Love, your favorite grandkid',
      'Ready for the 1974 fishing story again',
      'Love always, Jared',
      'Your proud grandchild',
    ],
  },
  Son: {
    ageOrStage: [
      '14, fluent in slang nobody over 25 understands',
      '9, future Lego architect & certified dinosaur expert',
      '21, college student who thinks laundry is an extreme sport',
      '17, newly licensed driver who treats every trip like Formula 1',
    ],
    interests: [
      'Minecraft redstone builds, skateboarding, demolishing an entire fridge in 20 minutes',
      'Soccer practice, superhero lore, asking "Can we get McDonald\'s?" at every intersection',
      'Gaming with friends at 110 decibels, sneakers, late-night ramen engineering',
      'Guitar riffs, sci-fi movies, leaving exactly 1 tablespoon of milk in the carton',
    ],
    insideJokes: [
      'Swears his room is "organized chaos" and knows where every single sock lives',
      'Takes 45 seconds to eat dinner and 45 minutes to put on two shoes',
      'Texts only when he needs a ride, Wi-Fi help, or emergency snack funding',
      'Still insists he wasn\'t even tired right before falling asleep on the couch',
    ],
    senderSignature: [
      'So proud of you — Love, Mom & Dad',
      'Love, Dad',
      'Your #1 fan (and Uber driver)',
      'Always cheering for you',
    ],
  },
  Daughter: {
    ageOrStage: [
      '12, already smarter and funnier than both parents combined',
      '19, college freshman thriving on iced coffee and late-night study playlists',
      '8, fearless artist, gymnast, and chief negotiator of bedtime',
      '25, crushing her career while still asking Dad to check her tire pressure',
    ],
    interests: [
      'Sketchbooks, indie playlists, turning every bedroom corner into a cozy aesthetic',
      'Horseback riding, fantasy novels, befriending every dog within a 3-block radius',
      'Baking elaborate desserts, thrift-store treasure hunts, drama club',
      'Photography, iced matcha, curating Spotify playlists for hyper-specific moods',
    ],
    insideJokes: [
      'Can turn a 5-minute Target run into a 90-minute cultural expedition',
      'Always says "I have nothing to wear" while standing in front of 40 sweaters',
      'Negotiates bedtime / curfew like a Supreme Court trial lawyer',
      'Rates every family meal like a Michelin food critic',
    ],
    senderSignature: [
      'So proud of who you are — Love always',
      'Love, Mom & Dad',
      'Your biggest fans forever',
      'Love you to the moon and back',
    ],
  },
  Grandson: {
    ageOrStage: [
      '10, nonstop energy powered by pancakes and curiosity',
      '16, towering over Grandpa now and still hungry every 45 minutes',
      '7, chief Lego engineer & backyard bug collector',
      '20, growing up way too fast but still loves Grandma\'s cookies',
    ],
    interests: [
      'Video games, hockey practice, building pillow forts that violate building codes',
      'Skateboarding, comic books, asking 100 brilliant questions per car ride',
      'Robotics club, pizza, beating everyone at board games',
      'Fishing trips with Grandpa, sports stats, giant bowls of cereal',
    ],
    insideJokes: [
      'Somehow grows two inches every single time we blink',
      'Can smell fresh-baked cookies from the driveway before the car stops',
      'Claims he\'s "not tired at all" five minutes before passing out mid-sentence',
      'Still thinks Grandma\'s secret cookie stash is top-secret intelligence',
    ],
    senderSignature: [
      'Love, Grandma & Grandpa',
      'So proud of you, buddy!',
      'Love always, Nana',
      'Your #1 cheering section',
    ],
  },
  Partner: {
    ageOrStage: [
      '34, my favourite weirdo & lifelong co-conspirator',
      '29, the only person I\'d share the good blanket with',
      '42, still gives me butterflies (and steals my fries)',
      '31, my calm in the storm and partner in bad takeout decisions',
    ],
    interests: [
      'Late-night Thai takeout, cozy Sunday coffees, arguing over what to watch for 40 minutes',
      'Weekend road trips, obscure documentaries, adopting every stray plant we see',
      'Cooking together, live concerts, pretending we\'re going to bed at 9:30 p.m.',
      'Hiking trails, artisan pastries, rating hotels like we own a travel magazine',
    ],
    insideJokes: [
      'Spends 45 minutes picking a Netflix movie only to fall asleep during the opening credits',
      'Says "I\'m not hungry" and then casually eats 60% of my plate',
      'Turns the shower temperature to "surface of the sun" and calls it cozy',
      'Still brings up the IKEA bookshelf assembly incident of 2022',
    ],
    senderSignature: [
      'Still weirdly obsessed with you',
      'Love you more than takeout, Jared',
      'Yours forever (even when you hog the blanket)',
      'All my love, always',
    ],
  },
  Friend: {
    ageOrStage: [
      '32, surviving adulthood on iced coffee and dark humour',
      '27, chaotic neutral with a heart of gold',
      '39, my go-to person for brutally honest advice',
      '24, always one text away from a terrible brilliant idea',
    ],
    interests: [
      'Patio beers, overanalyzing group chats, spontaneous weekend road trips',
      'Board game nights, terrible 90s action movies, spicy ramen hunting',
      'Pickleball rivalries, vinyl records, ranking neighbourhood coffee shops',
      'Trivia nights, concert tickets, sending memes at 1:47 a.m.',
    ],
    insideJokes: [
      'Still defends the 2019 camping rainstorm as "character building"',
      'Says "just one drink" and suddenly it\'s 2 a.m. at a diner',
      'Knows way too many of my secrets to ever stop being friends',
      'Replies to texts either in 0.4 seconds or 4 business days',
    ],
    senderSignature: [
      'Cheers to another chaotic year',
      'Your partner in questionable decisions',
      'Glad we\'re friends so I don\'t have to explain myself',
      'Best, Jared',
    ],
  },
  Coworker: {
    ageOrStage: [
      'Senior miracle-worker who keeps the whole team afloat',
      'Work bestie & certified survivor of "quick 5-minute syncs"',
      'Project lead who deserves a medal and a 3-week vacation',
      'Spreadsheet wizard & emergency Slack therapist',
    ],
    interests: [
      'Strong office espresso, muting themselves on Zoom just in time, Friday at 4:59 p.m.',
      'Clean dashboards, avoiding reply-all storms, desk snacks',
      'Walking meetings, dry corporate humour, pretending to love icebreakers',
      'Shortcut keys, lunch-spot rankings, surviving Q4 deadlines',
    ],
    insideJokes: [
      'Master of the subtle side-eye during meetings that could have been an email',
      'Translation expert for "Per my last email" and "Let\'s circle back"',
      'Somehow fixes the broken slide deck 4 minutes before the client call',
      'Carries the entire team\'s morale on iced coffee and sarcasm',
    ],
    senderSignature: [
      'Best, your favourite desk neighbour',
      'Surviving another quarter together',
      'Per my last card — cheers!',
      'Best, Jared',
    ],
  },
  Sibling: {
    ageOrStage: [
      '30, lifelong co-conspirator & childhood witness',
      '25, somehow still getting away with everything',
      '36, proof that our parents were definitely winging it',
      '28, my favourite person to roast and defend in the same breath',
    ],
    interests: [
      'Nostalgic 2000s cartoons, coffee runs, decoding our parents\' group texts',
      'Road trips, competitive Monopoly, raiding each other\'s closets',
      'Cooking experiments, live music, terrible reality TV recaps',
      'Memes, late-night snacks, sharing one streaming password forever',
    ],
    insideJokes: [
      'Still shares the same family streaming login we set up in 2016',
      'We communicate 80% through obscure childhood quotes nobody else gets',
      'Always teams up immediately the second Mom starts giving unsolicited advice',
      'Never forgets a single embarrassing photo from 2007',
    ],
    senderSignature: [
      'From Mom\'s actual favourite',
      'Your lifelong partner in crime',
      'Love, your favourite sibling',
      'Always in your corner',
    ],
  },
  Custom: {
    ageOrStage: [
      'Legendary neighbour who always saves our packages',
      'Coach / mentor who somehow keeps everyone on track',
      'Favourite aunt/uncle with the best stories at every gathering',
      'Brilliant human who deserves way more credit',
    ],
    interests: [
      'Good coffee, local hidden gems, great conversation, pets',
      'Gardening, weekend markets, live music, cooking for friends',
      'Travel stories, books, outdoor walks, trying new restaurants',
      'Classic movies, DIY projects, puzzles, community events',
    ],
    insideJokes: [
      'Always shows up with the exact thing nobody remembered to bring',
      'Has a legendary story for literally every situation',
      'Somehow makes even the most chaotic days look effortless',
      'Never fails to make the whole room laugh at the right moment',
    ],
    senderSignature: [
      'Warmly, Jared',
      'With huge appreciation',
      'Cheers to you!',
      'Best, Jared',
    ],
  },
};
