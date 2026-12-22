"""
CardCraft AI — 8.5" x 11" Neighbourhood Printout Flyer PDF Generator.

High-Level Intent:
Generates a single-page, home-printer-ready 8.5" x 11" US Letter PDF flyer for
posting in neighbourhood coffee shops, community boards, and local corridors.

Mechanics & Logic Flow:
1. Generates a high-contrast, error-corrected vector SVG QR code pointing directly
   to `https://cardcraftai.web.app` using Python `qrcode`.
2. Embeds the pure-white studio hero photograph of a hand fanning 5 actual
   CardCraft AI cards + the real Mom Christmas watercolor art as inline base64
   data URLs so the HTML artboard renders with zero external network calls.
3. Renders the exact 8.5" x 11" HTML/CSS artboard through headless Chromium
   (Playwright) to produce both:
     - `cardcraftai-neighbourhood-flyer-8.5x11.pdf` (exact 1-page Letter PDF)
     - `cardcraftai-neighbourhood-flyer-preview.png` (visual QA preview)
"""
import base64
import datetime
import io
import os
import shutil
import qrcode
import qrcode.image.svg
from PIL import Image
from playwright.sync_api import sync_playwright

OUT_DIR = r"c:\Projects\cardcraftai\print-marketing"
ASSETS_DIR = os.path.join(OUT_DIR, "assets")
LEGACY_DIR = os.path.join(OUT_DIR, "legacy")
os.makedirs(ASSETS_DIR, exist_ok=True)
os.makedirs(LEGACY_DIR, exist_ok=True)

HERO_SRC = r"C:\Users\jared\.gemini\antigravity\brain\7349023c-5b20-4620-b2df-4f1fa602dfd3\cardcraft_fan_v2_1797962850549.jpg"
HERO_DEST = os.path.join(ASSETS_DIR, "hero-5-cards-hand.jpg")
MOM_CARD_SRC = r"c:\Projects\cardcraftai\public\showcase\card-1-mom-xmas.webp"

PDF_OUT = os.path.join(OUT_DIR, "cardcraftai-neighbourhood-flyer-8.5x11.pdf")
PNG_PREVIEW_OUT = os.path.join(OUT_DIR, "cardcraftai-neighbourhood-flyer-preview.png")


def image_to_data_url(path: str, crop_top_pct: float = 0.0) -> str:
    """Loads an image, optionally trims excess top white space, and returns a JPEG/PNG data URL."""
    img = Image.open(path).convert("RGB")
    if crop_top_pct > 0:
        crop_y = int(img.height * crop_top_pct)
        img = img.crop((0, crop_y, img.width, img.height))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=93, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def build_qr_svg(url: str) -> str:
    """Builds a clean inline SVG QR code with high error correction for effortless street-level scanning."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=1,
    )
    qr.add_data(url)
    qr.make(fit=True)
    factory = qrcode.image.svg.SvgPathImage
    svg_img = qr.make_image(image_factory=factory)
    buf = io.BytesIO()
    svg_img.save(buf)
    svg_text = buf.getvalue().decode("utf-8")
    # Ensure SVG scales cleanly inside its CSS box
    svg_text = svg_text.replace("<svg ", '<svg style="width:100%;height:100%;display:block;" ')
    return svg_text


def archive_if_exists(filepath: str) -> None:
    """Archives an existing output file into `legacy/` with a timestamp before overwriting (Rule 6)."""
    if os.path.exists(filepath):
        ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
        base, ext = os.path.splitext(os.path.basename(filepath))
        archived = os.path.join(LEGACY_DIR, f"{base}-{ts}{ext}")
        shutil.copy2(filepath, archived)


def main() -> None:
    # Archive previous outputs into legacy/ before regenerating (Rule 6: Zero Deletion)
    archive_if_exists(HERO_DEST)
    archive_if_exists(PDF_OUT)
    archive_if_exists(PNG_PREVIEW_OUT)

    # Copy studio hero photo into project print-marketing/assets for clean archival
    if os.path.exists(HERO_SRC):
        shutil.copy2(HERO_SRC, HERO_DEST)

    # Trim ~14% excess top whitespace from the 3:2 hero so the 5 fanned cards sit large & balanced
    hero_data_url = image_to_data_url(HERO_DEST, crop_top_pct=0.14)
    mom_card_data_url = image_to_data_url(MOM_CARD_SRC)
    qr_svg = build_qr_svg("https://cardcraftai.web.app")

    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @page {{
    size: 8.5in 11in;
    margin: 0;
  }}
  * {{
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }}
  html, body {{
    width: 8.5in;
    height: 11in;
    background: #ffffff;
    color: #0a0a0a;
    font-family: "Inter", "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    overflow: hidden;
  }}

  .sheet {{
    width: 8.5in;
    height: 11in;
    padding: 0.28in 0.52in 0.68in 0.52in;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #ffffff;
  }}

  /* 1. Top Brand Header */
  .topbar {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 0.04in;
    padding-bottom: 0.20in;
    border-bottom: 1.5px solid #e5e5e5;
  }}
  .brand {{
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .brand-title {{
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 16pt;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #0a0a0a;
  }}
  .brand-sub {{
    font-size: 9pt;
    color: #525252;
    margin-top: 1px;
  }}
  .url-pill {{
    font-size: 10.5pt;
    font-weight: 700;
    color: #0a0a0a;
    border: 1.5px solid #0a0a0a;
    border-radius: 999px;
    padding: 5px 14px;
    letter-spacing: -0.01em;
  }}

  /* 2. Headline */
  .headline-block {{
    text-align: center;
    margin-top: 0.14in;
  }}
  .headline-block h1 {{
    font-size: 29pt;
    line-height: 1.08;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: #0a0a0a;
  }}
  .headline-block p {{
    margin-top: 7px;
    font-size: 11.5pt;
    color: #404040;
    line-height: 1.35;
  }}

  /* 3. Pure-White Studio Hero (Hand Holding 5 Actual Cards) */
  .hero-wrap {{
    width: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    margin-top: 0.08in;
  }}
  .hero-wrap img {{
    width: 100%;
    max-height: 3.05in;
    object-fit: contain;
    display: block;
  }}

  /* 4. Simple 3-Step Strip */
  .steps {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-top: 0.08in;
  }}
  .step-card {{
    border: 1.25px solid #e5e5e5;
    border-radius: 10px;
    background: #fbfbfd;
    padding: 10px 12px;
  }}
  .step-num {{
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #737373;
  }}
  .step-title {{
    font-size: 10.5pt;
    font-weight: 700;
    color: #0a0a0a;
    margin-top: 3px;
  }}
  .step-desc {{
    font-size: 8.8pt;
    line-height: 1.35;
    color: #525252;
    margin-top: 3px;
  }}

  /* 5. Bottom Split: Actual 1-Sheet PDF Print Preview + Large Scannable QR Code */
  .bottom-split {{
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 18px;
    align-items: stretch;
    margin-top: 0.14in;
    padding-top: 0.14in;
    border-top: 1.5px solid #e5e5e5;
  }}

  /* Left: Real 8.5 x 11 4-Panel Print Preview */
  .preview-box {{
    display: flex;
    gap: 14px;
    align-items: center;
    background: #fbfbfd;
    border: 1.25px solid #e5e5e5;
    border-radius: 12px;
    padding: 14px;
  }}
  .mini-sheet {{
    width: 1.74in;
    height: 2.25in;
    flex-shrink: 0;
    background: #ffffff;
    border: 1.25px solid #a3a3a3;
    box-shadow: 0 3px 10px rgba(0,0,0,0.08);
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    overflow: hidden;
  }}
  .mini-sheet::before {{
    content: "";
    position: absolute;
    left: 0; right: 0; top: 50%;
    border-top: 1px dashed #a3a3a3;
    pointer-events: none;
    z-index: 5;
  }}
  .mini-sheet::after {{
    content: "";
    position: absolute;
    top: 0; bottom: 0; left: 50%;
    border-left: 1px dashed #a3a3a3;
    pointer-events: none;
    z-index: 5;
  }}
  .panel-front {{
    position: relative;
    background: #faf8f4;
    transform: rotate(180deg);
    overflow: hidden;
  }}
  .panel-front img {{
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }}
  .panel-front-text {{
    position: absolute;
    top: 5px;
    left: 5px;
    right: 5px;
    text-align: center;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 5.2pt;
    line-height: 1.15;
    font-weight: 700;
    color: #0a0a0a;
  }}
  .panel-back {{
    transform: rotate(180deg);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 6px;
    background: #ffffff;
    font-size: 4pt;
    color: #a3a3a3;
  }}
  .panel-inside-left {{
    background: #ffffff;
  }}
  .panel-inside-right {{
    background: #ffffff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 6px;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 4.9pt;
    line-height: 1.3;
    color: #171717;
  }}
  .panel-inside-sig {{
    margin-top: 4px;
    font-size: 4.3pt;
    color: #525252;
    font-family: sans-serif;
  }}

  .preview-copy h2 {{
    font-size: 11.5pt;
    font-weight: 700;
    color: #0a0a0a;
    line-height: 1.25;
  }}
  .preview-copy p {{
    margin-top: 6px;
    font-size: 8.8pt;
    line-height: 1.4;
    color: #404040;
  }}
  .preview-bullets {{
    margin-top: 8px;
    list-style: none;
    font-size: 8.5pt;
    color: #171717;
    line-height: 1.5;
  }}
  .preview-bullets li {{
    font-weight: 600;
  }}

  /* Right: Large Prominent Scannable QR Code */
  .qr-box {{
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    border: 2px solid #0a0a0a;
    border-radius: 12px;
    background: #ffffff;
    padding: 12px 14px;
  }}
  .qr-frame {{
    width: 1.66in;
    height: 1.66in;
    padding: 4px;
    background: #ffffff;
  }}
  .qr-cta {{
    margin-top: 6px;
    font-size: 12pt;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #0a0a0a;
  }}
  .qr-url {{
    font-size: 10pt;
    font-weight: 700;
    color: #171717;
    margin-top: 1px;
  }}
  .qr-price {{
    margin-top: 4px;
    font-size: 8pt;
    color: #525252;
    line-height: 1.3;
  }}
</style>
</head>
<body>
  <div class="sheet">
    <!-- 1. Top Brand Header -->
    <div class="topbar">
      <div class="brand">
        <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
          <path d="M6.5 5.5H25.5V25.5H21.5" stroke="#0a0a0a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M6.5 5.5L21.5 7.5V27.5L6.5 25.5V5.5Z" fill="#ffffff" stroke="#0a0a0a" stroke-width="1.7" stroke-linejoin="round" />
          <path d="M14 20.1C14 20.1 10.2 17.6 10.2 15.1C10.2 13.8 11.2 12.9 12.3 12.9C13.1 12.9 13.7 13.4 14 14C14.3 13.4 14.9 12.9 15.7 12.9C16.8 12.9 17.8 13.8 17.8 15.1C17.8 17.6 14 20.1 14 20.1Z" stroke="#0a0a0a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div>
          <div class="brand-title">
            <span>CardCraft AI</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#dc2626">
              <path d="M12 1.5l-1.95 4.25-2.15-.95.85 4.55-3.4-2.1-.6 1.75L2 9.45l1.95 2.9-.9 1.65 3.85.95-.55 2.15 4.9-.55-.1 5.95h1.7l-.1-5.95 4.9.55-.55-2.15 3.85-.95-.9-1.65L22 9.45l-2.75-.45-.6-1.75-3.4 2.1.85-4.55-2.15.95L12 1.5z" />
            </svg>
          </div>
          <div class="brand-sub">8.5&quot; &times; 11&quot; Home Print Studio &middot; A protoss.ca brand</div>
        </div>
      </div>
      <div class="url-pill">cardcraftai.web.app</div>
    </div>

    <!-- 2. Bold Headline -->
    <div class="headline-block">
      <h1>Make genuinely funny cards.<br />Print &amp; fold at home.</h1>
      <p>Skip the $8 drugstore card. Custom jokes, custom art &mdash; 1 regular sheet of paper, 2 easy folds.</p>
    </div>

    <!-- 3. Hand Holding 5 Actual Cards on Pure White -->
    <div class="hero-wrap">
      <img src="{hero_data_url}" alt="Hand holding 5 actual CardCraft AI folded greeting cards" />
    </div>

    <!-- 4. Simple 3-Step Guide -->
    <div class="steps">
      <div class="step-card">
        <div class="step-num">STEP 01</div>
        <div class="step-title">Share a few inside jokes</div>
        <div class="step-desc">Tell CardCraft AI who it&apos;s for, pick a vibe (funny, roast, or sincere), and choose an art style.</div>
      </div>
      <div class="step-card">
        <div class="step-num">STEP 02</div>
        <div class="step-title">Print on 1 normal sheet</div>
        <div class="step-desc">Works on any regular 8.5&quot; &times; 11&quot; home printer. No 2-sided printing, scissors, or glue needed.</div>
      </div>
      <div class="step-card">
        <div class="step-num">STEP 03</div>
        <div class="step-title">Fold twice &mdash; done!</div>
        <div class="step-desc">Fold top-to-bottom, then left-to-right. Hand over a 1-of-a-kind card nobody else has.</div>
      </div>
    </div>

    <!-- 5. Bottom Split: Actual 1-Sheet PDF Print Preview + Large Scannable QR -->
    <div class="bottom-split">
      <div class="preview-box">
        <!-- Authentic scaled 8.5 x 11 Quarter-Fold printout sheet -->
        <div class="mini-sheet">
          <div class="panel-front">
            <img src="{mom_card_data_url}" alt="Mom Christmas watercolor cover" />
            <div class="panel-front-text">The backyard wildlife has submitted their annual Michelin review.</div>
          </div>
          <div class="panel-back">CardCraft AI</div>
          <div class="panel-inside-left"></div>
          <div class="panel-inside-right">
            <div>Four stars out of five. The cardinal loved the seeds, the squirrels survived the quince jam, and the patio agrees your cooking is legendary. Merry Christmas, Mom!</div>
            <div class="panel-inside-sig">&mdash; Your favorite taste-tester</div>
          </div>
        </div>
        <div class="preview-copy">
          <h2>Actual 8.5&quot; &times; 11&quot; Printout</h2>
          <p>All 4 sides print on <strong>one single sheet</strong>. The top half prints upside-down on purpose so it flips right-side up when folded.</p>
          <ul class="preview-bullets">
            <li>&#10003; Birthdays, Christmas &amp; Valentine&apos;s</li>
            <li>&#10003; 16+ art styles (Watercolor to Pop Art)</li>
            <li>&#10003; $5 CAD for ~8&ndash;10 cards (no subscription)</li>
          </ul>
        </div>
      </div>

      <div class="qr-box">
        <div class="qr-frame">{qr_svg}</div>
        <div class="qr-cta">Scan to Try It Now</div>
        <div class="qr-url">cardcraftai.web.app</div>
        <div class="qr-price">No app to install &middot; Works on any phone or computer</div>
      </div>
    </div>
  </div>
</body>
</html>
"""

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Render exact 8.5in x 11in at 96dpi (816x1056) with 2x scale for crisp PNG preview
        page = browser.new_page(viewport={"width": 816, "height": 1056}, device_scale_factor=2)
        page.set_content(html, wait_until="networkidle")
        page.wait_for_timeout(300)
        page.pdf(
            path=PDF_OUT,
            width="8.5in",
            height="11in",
            print_background=True,
            margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
        )
        page.screenshot(path=PNG_PREVIEW_OUT, full_page=True)
        browser.close()

    print(f"PDF generated: {PDF_OUT} ({os.path.getsize(PDF_OUT) // 1024} KB)")
    print(f"PNG preview:   {PNG_PREVIEW_OUT} ({os.path.getsize(PNG_PREVIEW_OUT) // 1024} KB)")


if __name__ == "__main__":
    main()
