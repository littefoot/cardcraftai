/**
 * Hero Showcase & 5-Card Interactive Folded Carousel for CardCraft AI.
 *
 * Placed directly beneath `TopStudioBar` at the top of the Creation Wizard.
 * Combines:
 *   1. An editorial light-themed split hero introducing the studio with a
 *      smooth-scroll CTA into `#card-wizard`.
 *   2. A horizontally scrollable 5-card interactive folded greeting-card
 *      carousel using sharp 0px cardstock geometry (`rounded-none`) and CSS 3D
 *      `perspective` + hinged `rotateY` cover swing:
 *      - Rest: `-16deg` (slightly ajar so the white interior & punchline peek out)
 *      - Hover: `-26deg` (entices the visitor to click/tap open)
 *      - Open: `-158deg` (swings wide to reveal the full interior punchline)
 */
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';

export interface ShowcaseCard {
  id: string;
  pill: string;
  /** Distinct print typography class from `src/index.css` so adjacent cards vary visually. */
  fontClass: string;
  /** Varied front headline size & weight per card so typography is expressive, not uniform. */
  frontSizeClass: string;
  /** Varied vertical placement on the front cover (`top` | `middle` | `bottom`). */
  textPosition: 'top' | 'middle' | 'bottom';
  image: string;
  imageAlt: string;
  frontHeadline: string;
  insidePunchline: string;
  insideSignature: string;
}

/**
 * Five studio-crafted greeting card examples spanning five distinct visual
 * mediums (DBZ Anime -> Watercolor -> 3D Claymation -> Bold Risograph ->
 * Pop Art Screenprint), five distinct print fonts, and varied sizes & placements.
 */
export const SHOWCASE_CARDS: ShowcaseCard[] = [
  {
    id: 'dad-xmas',
    pill: 'Dad · Xmas',
    fontClass: 'font-card-display',
    frontSizeClass: 'text-[21px] leading-[1.14] font-bold tracking-tight',
    textPosition: 'top',
    image: '/showcase/card-1-dad-line.webp',
    imageAlt:
      'Minimalist fine-liner ink line drawing of a stern dad in a holiday sweater guarding a wall thermostat behind a velvet rope',
    frontHeadline: 'When Dad senses someone touched the thermostat.',
    insidePunchline:
      'Step away from the dial and nobody gets lectured about heating bills. Merry Christmas — I got you a cozy sweater so we can keep the house at a strict 66°F.',
    insideSignature: '— Your perpetually freezing kid',
  },
  {
    id: 'mom-xmas',
    pill: 'Mom · Xmas',
    fontClass: 'font-card-editorial',
    frontSizeClass: 'text-[21px] leading-[1.22] italic font-medium',
    textPosition: 'top',
    image: '/showcase/card-1-mom-xmas.webp',
    imageAlt:
      'Watercolor cardinal, squirrel, and mouse inspecting a holiday skillet on a snowy railing',
    frontHeadline: 'The backyard wildlife has submitted their annual Michelin review.',
    insidePunchline:
      'Four stars out of five. The cardinal loved the seeds, the squirrels survived the burnt risotto, and the 2 a.m. rat insists your cooking is visionary. Merry Christmas, Mom!',
    insideSignature: '— Your favorite taste-tester',
  },
  {
    id: 'brother-xmas',
    pill: 'Brother · Xmas',
    fontClass: 'font-card-grotesk',
    frontSizeClass: 'text-[20px] leading-[1.14] font-extrabold tracking-tight',
    textPosition: 'top',
    image: '/showcase/card-3-brother-dbz.webp',
    imageAlt:
      '1990s cel-shaded shonen anime illustration of a brother in an oversized borrowed hoodie powering up with golden lightning aura',
    frontHeadline: "When your brother finally returns the hoodie he 'borrowed' in 2022.",
    insidePunchline:
      "Power level: 4 years of questionable life choices and still zero regrets. Merry Christmas to Mom's second-favorite kid!",
    insideSignature: '— From the clearly superior sibling',
  },
  {
    id: 'family-xmas',
    pill: 'Family · Xmas',
    fontClass: 'font-card-hand',
    frontSizeClass: 'text-[21px] leading-[1.18] font-semibold',
    textPosition: 'middle',
    image: '/showcase/card-3-claymation-xmas.webp',
    imageAlt:
      'Handcrafted 3D claymation miniature scene of two clay characters on a couch staring in horror at a blinking red Wi-Fi router beside a tiny Christmas tree',
    frontHeadline: 'Surviving 14 minutes when the Wi-Fi went out on Christmas.',
    insidePunchline:
      'We had to make actual eye contact and talk about the weather. Truly brave of us. Merry Christmas!',
    insideSignature: '— Your favorite sibling',
  },
  {
    id: 'partner-vday',
    pill: 'Partner · Vday',
    fontClass: 'font-card-grotesk',
    frontSizeClass: 'text-[23px] leading-[1.1] font-extrabold tracking-tight',
    textPosition: 'top',
    image: '/showcase/card-4-partner-vday.webp',
    imageAlt:
      'Two-tone vermilion and cobalt risograph print of a cozy couple on a couch with popcorn',
    frontHeadline: 'Roses are red, I love you to bits...',
    insidePunchline:
      "Even when you spend 45 minutes picking a Netflix movie and fall asleep during the opening credits. Happy Valentine's Day!",
    insideSignature: '— Still saving you popcorn',
  },
  {
    id: 'friend-bday',
    pill: 'Friend · Bday',
    fontClass: 'font-card-mono',
    frontSizeClass: 'text-[17.5px] leading-[1.25] font-bold tracking-tight',
    textPosition: 'bottom',
    image: '/showcase/card-5-popart-bday.webp?v=2',
    imageAlt:
      'Bold Pop Art screenprint illustration with halftone dots of a cheerful friend dashing out the door with one shoe on, a ringing phone, hairdryer, and birthday gift',
    frontHeadline: "'I'm 5 minutes away' — sent from the shower.",
    insidePunchline:
      "Happy Birthday to my favorite chronic time-optimist. Don't worry, we told you the party started an hour early.",
    insideSignature: '— See you 40 minutes late',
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

  /** Smoothly scrolls the page down to the How It Works & 8.5" x 11" printouts section. */
  const handleScrollToHowItWorks = () => {
    const target = document.getElementById('how-it-works');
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
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleScrollToWizard}
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
            >
              <span>Start Crafting</span>
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleScrollToHowItWorks}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-950"
            >
              <span>How It Works</span>
            </button>
          </div>
        </div>

        {/* Right column: Sunlit editorial lifestyle photograph */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-[#fbfbfd] shadow-xs">
            <img
              src="/showcase/hero-receiving-cards.webp?v=4"
              alt="Soft editorial watercolor illustration of a multicultural family with three kids printing, folding, and laughing while opening folded greeting cards at home"
              width={1200}
              height={760}
              className="aspect-[1200/760] w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* 2. Full-Width Interactive Folded Carousel (no scrollbar, soft edge fade-outs) */}
      <div className="border-t border-neutral-200 bg-[#fbfbfd] py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex items-center justify-between gap-4">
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
        </div>

        {/* Full-bleed viewport-width carousel track with soft left/right edge fade masks */}
        <div className="relative w-full">
          {/* Left edge fade mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 w-10 bg-gradient-to-r from-[#fbfbfd] via-[#fbfbfd]/80 to-transparent sm:w-20 lg:w-28"
          />
          {/* Right edge fade mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 bg-gradient-to-l from-[#fbfbfd] via-[#fbfbfd]/80 to-transparent sm:w-20 lg:w-28"
          />

          <div
            ref={carouselRef}
            className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto px-8 pt-2 pb-4 sm:px-16 lg:px-28"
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
                    {/* Inside Right Page (revealed underneath as the front cover swings open; sharp 0px cardstock corners) */}
                    <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-none border border-neutral-300/90 bg-white p-5 shadow-sm">
                      {/* Subtle interior paper fold shadow along the left spine */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-5"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(10,10,10,0.09) 0%, rgba(10,10,10,0.025) 45%, transparent 100%)',
                        }}
                      />

                      {/* Realistic cast shadow thrown onto the inside page by the slightly-ajar front cover */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                          isOpen ? 'opacity-0' : 'opacity-100 group-hover:opacity-80'
                        }`}
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(10,10,10,0.20) 0%, rgba(10,10,10,0.12) 72%, rgba(10,10,10,0.03) 88%, transparent 100%)',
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

                      <div className="relative my-auto px-0.5 text-center">
                        <p
                          className={`${card.fontClass} text-[14px] leading-relaxed text-neutral-950`}
                        >
                          {card.insidePunchline}
                        </p>
                      </div>

                      <p className="relative text-center text-xs font-medium text-neutral-500">
                        {card.insideSignature}
                      </p>
                    </div>

                    {/* Hinged 3D Front Cover Leaf: rests slightly open (-16deg), opens further on hover (-26deg), swings full (-158deg) on tap */}
                    <div
                      className={`absolute inset-0 rounded-none ${
                        isOpen
                          ? '[transform:rotateY(-158deg)]'
                          : '[transform:rotateY(-16deg)] group-hover:[transform:rotateY(-26deg)]'
                      }`}
                      style={{
                        transformOrigin: 'left center',
                        transformStyle: 'preserve-3d',
                        transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    >
                      {/* Outer Front Cover Face (sharp 0px cardstock edges + tactile shadow) */}
                      <div
                        className="absolute inset-0 overflow-hidden rounded-none border border-neutral-300/90 bg-[#faf8f4] shadow-[4px_6px_14px_rgba(0,0,0,0.10)] transition-shadow group-hover:shadow-[8px_10px_20px_rgba(0,0,0,0.14)]"
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        <img
                          src={card.image}
                          alt={card.imageAlt}
                          width={560}
                          height={700}
                          loading="lazy"
                          className="h-full w-full rounded-none object-cover"
                        />

                        {/* Expressive typography overlay sitting directly on each card's native paper negative space */}
                        <div
                          className={`absolute inset-x-0 flex flex-col px-4 ${
                            card.textPosition === 'middle'
                              ? 'top-[10%]'
                              : card.textPosition === 'bottom'
                              ? 'bottom-0 pb-6 px-5'
                              : 'top-0 pt-5'
                          }`}
                        >
                          <p
                            className={`${card.fontClass} ${card.frontSizeClass} text-center text-neutral-950`}
                          >
                            {card.frontHeadline}
                          </p>
                        </div>

                        {/* Matte folded-paper crease highlight & shadow along the left spine */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-3.5"
                          style={{
                            background:
                              'linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.48) 28%, rgba(0,0,0,0.04) 55%, transparent 100%)',
                          }}
                        />
                      </div>

                      {/* Inside Left Cover Reverse (visible when swung open to -158deg; sharp 0px corners) */}
                      <div
                        className="absolute inset-0 rounded-none border border-neutral-300/90 bg-[#f7f6f2] shadow-inner"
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
