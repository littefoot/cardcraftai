/**
 * Hero Showcase & 5-Card Interactive Folded Carousel for CardCraft AI.
 *
 * Placed directly beneath `TopStudioBar` at the top of the Creation Wizard.
 * Combines:
 *   1. An editorial light-themed split hero introducing the studio with a
 *      smooth-scroll CTA into `#card-wizard`.
 *   2. A horizontally scrollable 5-card interactive folded greeting-card
 *      carousel using CSS 3D `perspective` + `rotateY(-155deg)` cover swing
 *      so visitors can tap/click any card to open it and read the punchline.
 */
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';

interface ShowcaseCard {
  id: string;
  pill: string;
  image: string;
  imageAlt: string;
  frontHeadline: string;
  insidePunchline: string;
  insideSignature: string;
}

/** Five studio-crafted greeting card examples spanning family, romance, and work. */
const SHOWCASE_CARDS: ShowcaseCard[] = [
  {
    id: 'mom-xmas',
    pill: 'Mom · Xmas',
    image: '/showcase/card-1-mom-xmas.webp',
    imageAlt: 'Watercolor cardinal, squirrel, and mouse inspecting a holiday skillet on a snowy railing',
    frontHeadline: 'The backyard wildlife committee reviewed your holiday gravy.',
    insidePunchline:
      'Unanimous verdict: still the best meal of the year—even when the smoke alarm sang backup.',
    insideSignature: 'Love always, your favorite taste-tester',
  },
  {
    id: 'dad-xmas',
    pill: 'Dad · Xmas',
    image: '/showcase/card-2-dad-xmas.webp',
    imageAlt: 'Ink and sepia editorial illustration of a dad guarding a wall thermostat behind a velvet rope',
    frontHeadline: 'All I want for Christmas is 71°F without an interrogation.',
    insidePunchline:
      'Consider this card my official peace treaty. I brought a sweater. Merry Christmas, Dad!',
    insideSignature: '— Your perpetually freezing kid',
  },
  {
    id: 'brother-xmas',
    pill: 'Brother · Xmas',
    image: '/showcase/card-3-brother-xmas.webp',
    imageAlt: 'Sunday comic strip illustration of a guy in an oversized borrowed hoodie surrounded by gifts',
    frontHeadline: "I didn't buy a sweater—I just returned yours from 2022.",
    insidePunchline:
      "Okay fine, there's a real present too. Merry Christmas to the world's most patient closet!",
    insideSignature: '— Your favorite sibling',
  },
  {
    id: 'partner-vday',
    pill: 'Partner · Vday',
    image: '/showcase/card-4-partner-vday.webp',
    imageAlt: 'Two-tone vermilion and cobalt risograph print of a cozy couple on a couch with popcorn',
    frontHeadline: 'Roses are red, our movie queue is deep...',
    insidePunchline:
      "You picked the film, and six minutes in, you're asleep. Still wouldn't share a couch with anyone else.",
    insideSignature: "Happy Valentine's Day",
  },
  {
    id: 'coworker-bday',
    pill: 'Coworker · Bday',
    image: '/showcase/card-5-coworker-bday.webp',
    imageAlt: 'Mid-century modern gouache illustration of a confetti-filled office mug and birthday cupcake',
    frontHeadline: 'To the only reason 9 AM standup is survivable.',
    insidePunchline:
      'May your coffee stay hot, your Slack stay quiet, and every meeting turn into an email today.',
    insideSignature: 'Happy Birthday from the team!',
  },
];

export function HeroShowcase() {
  const carouselRef = useRef<HTMLDivElement>(null);
  // Track which showcase cards are currently swung open (supports opening multiple at once)
  const [openCards, setOpenCards] = useState<Record<string, boolean>>({});

  /** Smoothly scrolls the page down to the 4-step Creation Wizard anchor. */
  const handleScrollToWizard = () => {
    const target = document.getElementById('card-wizard');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  /** Toggles the 3D folded cover open/closed for a specific card. */
  const toggleCard = (id: string) => {
    setOpenCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  /** Scrolls the horizontal card track left or right by one card width on desktop. */
  const scrollCarousel = (direction: -1 | 1) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: direction * 300,
      behavior: 'smooth',
    });
  };

  return (
    <section className="no-print border-b border-neutral-200 bg-white">
      {/* 1. Editorial Hero Split Band */}
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <h1 className="text-4xl leading-[1.08] font-[450] tracking-tight text-neutral-950 sm:text-5xl lg:text-[54px]">
            Craft genuinely funny cards. Print &amp; fold at home.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-base">
            Personalized multi-agent comedy, custom Nano Banana artwork, and exact
            8.5&quot; &times; 11&quot; Quarter-Fold or Half-Fold PDFs ready for your home printer.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={handleScrollToWizard}
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
            >
              <span>Start Crafting</span>
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right column: Sunlit editorial lifestyle photograph */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-[#fbfbfd] shadow-xs">
            <img
              src="/showcase/hero-receiving-cards.webp"
              alt="Smiling family laughing around a sunlit living-room table while opening folded greeting cards"
              width={1200}
              height={760}
              className="aspect-[1200/760] w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* 2. 5-Card Interactive Folded Carousel */}
      <div className="border-t border-neutral-200 bg-[#fbfbfd] py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-xl leading-[1.18] font-[450] tracking-tight text-neutral-950 sm:text-2xl">
              Real Folded Cards — Tap Any Card to Open Inside
            </h2>

            {/* Desktop horizontal scroll controls */}
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll cards left"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-950 hover:text-neutral-950"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll cards right"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-950 hover:text-neutral-950"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Horizontal snap carousel: smooth swipe on mobile, arrow-scrollable on desktop */}
          <div
            ref={carouselRef}
            className="flex snap-x snap-mandatory gap-5 overflow-x-auto pt-2 pb-4 pl-1"
          >
            {SHOWCASE_CARDS.map((card) => {
              const isOpen = Boolean(openCards[card.id]);
              return (
                <div
                  key={card.id}
                  className="w-[248px] shrink-0 snap-center sm:w-[264px]"
                  style={{ perspective: '1300px' }}
                >
                  <button
                    type="button"
                    onClick={() => toggleCard(card.id)}
                    aria-expanded={isOpen}
                    aria-label={`${card.pill} card — ${isOpen ? 'tap to close' : 'tap to open inside'}`}
                    className="group relative block aspect-[4/5] w-full cursor-pointer text-left focus:outline-none"
                  >
                    {/* Inside Right Page (revealed underneath as the front cover swings open) */}
                    <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-r-xl rounded-l-[3px] border border-neutral-200 bg-white p-5 shadow-sm">
                      {/* Subtle interior paper fold shadow along the left spine */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-5"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(10,10,10,0.08) 0%, rgba(10,10,10,0.02) 45%, transparent 100%)',
                        }}
                      />

                      <div className="relative flex items-center justify-between">
                        <span className="rounded-full border border-neutral-200 bg-[#fbfbfd] px-2.5 py-0.5 text-[10px] font-semibold text-neutral-700">
                          {card.pill}
                        </span>
                        <span className="text-[10px] font-medium text-neutral-400">
                          Tap to close
                        </span>
                      </div>

                      <div className="relative my-auto px-1 text-center">
                        <p className="font-card-editorial text-[15px] leading-relaxed text-neutral-950">
                          {card.insidePunchline}
                        </p>
                      </div>

                      <p className="relative text-center text-xs font-medium text-neutral-500">
                        {card.insideSignature}
                      </p>
                    </div>

                    {/* Hinged 3D Front Cover Leaf (rotates around the left folded spine) */}
                    <div
                      className="absolute inset-0 rounded-r-xl rounded-l-[3px]"
                      style={{
                        transformOrigin: 'left center',
                        transformStyle: 'preserve-3d',
                        transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
                        transform: isOpen ? 'rotateY(-155deg)' : 'rotateY(0deg)',
                      }}
                    >
                      {/* Outer Front Cover Face */}
                      <div
                        className="absolute inset-0 overflow-hidden rounded-r-xl rounded-l-[3px] border border-neutral-200 bg-[#faf8f4] shadow-sm transition-shadow group-hover:shadow-md"
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        <img
                          src={card.image}
                          alt={card.imageAlt}
                          width={560}
                          height={700}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />

                        {/* Top negative-space typography overlay */}
                        <div className="absolute inset-x-0 top-0 flex flex-col gap-2 px-4 pt-3.5">
                          <div className="flex items-center justify-between">
                            <span className="rounded-full border border-neutral-200/90 bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-neutral-800 shadow-2xs">
                              {card.pill}
                            </span>
                          </div>
                          <p className="font-card-editorial text-center text-[14px] leading-snug font-medium text-neutral-950">
                            {card.frontHeadline}
                          </p>
                        </div>

                        {/* Matte folded-paper crease highlight & shadow along the left spine */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-3.5"
                          style={{
                            background:
                              'linear-gradient(90deg, rgba(0,0,0,0.12) 0%, rgba(255,255,255,0.45) 28%, rgba(0,0,0,0.04) 55%, transparent 100%)',
                          }}
                        />
                      </div>

                      {/* Inside Left Cover Reverse (visible when swung open to -155deg) */}
                      <div
                        className="absolute inset-0 rounded-l-xl rounded-r-[3px] border border-neutral-200 bg-[#f7f6f2] shadow-inner"
                        style={{
                          backfaceVisibility: 'hidden',
                          transform: 'rotateY(180deg)',
                        }}
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 right-0 w-5"
                          style={{
                            background:
                              'linear-gradient(270deg, rgba(10,10,10,0.08) 0%, transparent 100%)',
                          }}
                        />
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
