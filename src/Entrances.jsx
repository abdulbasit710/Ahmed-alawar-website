import React from "react";

export function Entrances({ lang }) {
  const t = (en, ar) => (lang === "ar" ? ar : en);
  return (
    <>
      <div
        id="intro"
        className="intro"
        role="dialog"
        aria-modal="true"
        aria-label="The Book of Worlds opening"
        hidden
      >
        <canvas className="cinema-scenery" aria-hidden="true"></canvas>
        <canvas className="cinema-fallback" aria-hidden="true"></canvas>
        <canvas className="cinema-tome" aria-hidden="true"></canvas>
        <canvas className="cinema-effects" aria-hidden="true"></canvas>
        <div className="intro-scene"></div>
        <div className="intro-vignette"></div>
        <div className="sparks" aria-hidden="true"></div>
        <div className="physical-tome" aria-hidden="true">
          <div className="tome-body">
            <div className="tome-back"></div>
            <div className="tome-pages"></div>
            <div className="tome-binding"></div>
            <div className="tome-page left-page"></div>
            <div className="tome-page right-page"></div>
            <div className="tome-leaf leaf1"></div>
            <div className="tome-leaf leaf2"></div>
            <div className="tome-leaf leaf3"></div>
            <div className="tome-leaf leaf4"></div>
            <div className="tome-cover">
              <div className="tome-cover-front"></div>
              <div className="tome-cover-inner"></div>
            </div>
          </div>
        </div>
        <div className="intro-book" aria-hidden="true">
          <div className="book-pages"></div>
          <div className="book-lid left-lid">
            <i></i>
            <span>ع</span>
          </div>
          <div className="book-lid right-lid">
            <i></i>
            <span>ع</span>
          </div>
        </div>
        <div className="intro-copy">
          <div className="intro-mark">ع</div>
          <p>{t("AHMAD ALAWAR", "أحمد العَوَر")}</p>
          <h2>
            {t(
              <>
                The Book
                <br />
                of Worlds
              </>,
              <>
                كتاب
                <br />
                العوالم
              </>,
            )}
          </h2>
          <div className="intro-line"></div>
        </div>
        <button
          className="cinema-sound"
          data-action="sound"
          aria-pressed="false"
          type="button"
        >
          Enable sound
        </button>
        <button className="skip-intro" data-action="skip" type="button">
          {t("Skip opening", "تخطّى المقدمة")}
        </button>
      </div>
      <div
        id="portal"
        className="portal"
        role="dialog"
        aria-modal="true"
        aria-label="Entering book world"
        hidden
      >
        <canvas className="cinema-scenery" aria-hidden="true"></canvas>
        <canvas className="cinema-fallback" aria-hidden="true"></canvas>
        <canvas className="cinema-effects" aria-hidden="true"></canvas>
        <div className="portal-glow"></div>
        <div className="portal-symbol" aria-hidden="true"></div>
        <div className="portal-panel left">
          <div></div>
        </div>
        <div className="portal-panel right">
          <div></div>
        </div>
        <div className="sparks portal-sparks" aria-hidden="true"></div>
        <div className="portal-word">
          <p id="portal-label">ENTERING THE WORLD OF</p>
          <h2 id="portal-title"></h2>
          <span id="portal-sub"></span>
        </div>
        <button
          className="cinema-sound"
          data-action="sound"
          aria-pressed="false"
          type="button"
        >
          Enable sound
        </button>
        <button className="skip-intro" data-action="skip-portal" type="button">
          {t("Skip opening", "تخطّى المقدمة")}
        </button>
      </div>
    </>
  );
}
