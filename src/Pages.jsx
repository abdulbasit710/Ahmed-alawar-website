import React, { useState } from "react";
import { books } from "./books.js";

const A = "/assets/";
const official = "https://ahmadalawar.com/";
const originalBook = (b) =>
  official +
  "#novel-" +
  { end: "nihaya", beginning: "bidaya", wheels: "wils", beyond: "beyond" }[
    b.id
  ];
const bookLink = (b, label, cls = "btn") => (
  <React.Fragment key={b.id}>
    <button className={cls} data-world={b.id}>
      {label}
    </button>
  </React.Fragment>
);
const ext = (href, label, cls = "btn secondary") => (
  <React.Fragment key={href}>
    <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  </React.Fragment>
);

function translator(lang) {
  return (en, ar) => (lang === "ar" ? ar : en);
}
export function Footer({ lang }) {
  const t = translator(lang);
  const title = (b) => t(b.name, b.ar);
  return (
    <footer className="footer" id="footer">
      <>
        <div className="footer-grid">
          <div>
            <h3>{t("Ahmad Alawar", "أحمد العَوَر")}</h3>
            <p>
              {t(
                "Novels in Arabic and English, reading reflections, and writing on leadership and education.",
                "روايات بالعربية والإنجليزية، وتأملات في القراءة، ومقالات في القيادة والتربية.",
              )}
            </p>
          </div>
          <div>
            <h3>{t("The literary worlds", "العوالم الأدبية")}</h3>
            {books.map((b) => bookLink(b, title(b), "footer-link"))}
          </div>
          <div>
            <h3>{t("Connect", "تواصل")}</h3>
            {ext(
              "https://www.instagram.com/byahmadalawar/",
              "Instagram · @byahmadalawar",
              "",
            )}
            {ext(
              "https://www.instagram.com/alawarahmad/",
              "Instagram · @alawarahmad",
              "",
            )}
            {ext(official, t("Official website", "الموقع الرسمي"), "")}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© Ahmad Alawar</span>
          <span>
            {t(
              "Literary illustrations are interpretive.",
              "الصور تصوّرات فنية أدبية.",
            )}
          </span>
        </div>
      </>
    </footer>
  );
}
function WorldFinder({ lang }) {
  const [selected, setSelected] = useState(0);
  const t = translator(lang);
  const book = books[selected];
  return <section className="finder wrap" aria-labelledby="finder-title">
    <div className="finder-intro"><span className="eyebrow">{t("Your next chapter", "???? ??????")}</span>
      <h2 id="finder-title">{t("Let curiosity choose.", "?? ?????? ?????.")}</h2>
      <p>{t("Choose a feeling. Discover a world that stays with you.", "???? ?????? ?????? ?????? ???? ???.")}</p>
      <div className="finder-tabs" role="group" aria-label={t("Choose a story", "???? ???")}>
        {books.map((b, i) => <button key={b.id} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}>{t(b.name, b.ar)}</button>)}
      </div>
    </div>
    <div className="finder-result" aria-live="polite" aria-atomic="true">
      <img key={book.id} src={A + book.cover} alt={t(book.name, book.ar)} loading="lazy" />
      <div><span className="eyebrow">{t(book.tag, book.tagAr)}</span><h3>{t(book.name, book.ar)}</h3><p>{t(book.hook, book.hookAr)}</p>{bookLink(book, t("Open this world", "???? ??? ??????"), "btn primary")}</div>
    </div>
  </section>;
}
export function Home({ lang }) {
  const t = translator(lang);
  const title = (b) => t(b.name, b.ar);
  const card = (b) => (
    <React.Fragment key={b.id}>
      <article
        className="book-card"
        style={{ "--scene": "url(" + A + b.art + ")" }}
      >
        <div className="card-scene"></div>
        <img
          className="card-cover"
          src={A + b.cover}
          alt={b.name + " book cover"}
          loading="lazy"
        />
        <span className="language-tag">
          {t(
            b.id === "beyond"
              ? "English · 2026"
              : b.id === "wheels"
                ? "Arabic · 2026"
                : "Arabic · 2025",
            b.id === "beyond"
              ? "الإنجليزية · ٢٠٢٦"
              : b.id === "wheels"
                ? "العربية · ٢٠٢٦"
                : "العربية · ٢٠٢٥",
          )}
        </span>
        <h3>{title(b)}</h3>
        <div className="arabic-title">
          {b.id === "beyond"
            ? t("Reflective fiction", "رواية تأملية")
            : t(b.ar, b.subtitle)}
        </div>
        <p>{t(b.hook, b.hookAr)}</p>
        {bookLink(b, t("Enter this world", "ادخل هذا العالم"), "btn secondary")}
      </article>
    </React.Fragment>
  );
  return (
    <>
      <section className="hero" id="home">
        <div className="sparks" aria-hidden="true"></div>
        <div className="hero-inner">
          <p className="hero-kicker">
            {t(
              "The literary worlds of Ahmad Alawar",
              "العوالم الأدبية لأحمد العَوَر",
            )}
          </p>
          <h1>
            {t(
              <>
                The Book
                <br />
                <em>of Worlds</em>
              </>,
              <>
                كتاب
                <br />
                <em>العوالم</em>
              </>,
            )}
          </h1>
          <p className="hero-sub">
            {t(
              "Every story opens a door into another world.",
              "كل حكاية تفتح باباً إلى عالم آخر.",
            )}
          </p>
          <div className="hero-buttons">
            <a href="#library" className="btn primary">
              {t("Explore the novels", "اكتشف الروايات")}
            </a>
            <a href="#about" className="btn secondary">
              {t("Meet the author", "تعرّف إلى الكاتب")}
            </a>
          </div>
        </div>
        <div className="hero-footer">
          <button type="button" data-action="replay">
            ↻ {t("Replay opening", "أعد المقدمة")}
          </button>
          <a href="#library">{t("Discover the worlds", "اكتشف العوالم")}</a>
        </div>
      </section>
      <WorldFinder lang={lang} />
      <section className="section library" id="library">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">{t("The library", "المكتبة")}</div>
              <h2>
                {t(
                  <>
                    Four worlds.
                    <br />
                    One author.
                  </>,
                  <>
                    أربعة عوالم.
                    <br />
                    كاتب واحد.
                  </>,
                )}
              </h2>
            </div>
            <p>
              {t(
                "Explore Ahmad’s four published novels in publication order. Enter each world to discover the story, its characters and the places to find your copy.",
                "اكتشف روايات أحمد الأربع المنشورة بترتيب صدورها. ادخل كل عالم للتعرّف إلى الحكاية وشخصياتها وأماكن اقتناء نسختك.",
              )}
            </p>
          </div>
          <div className="book-grid">{books.map(card)}</div>
          <div className="choice">
            <div>
              <h3>
                {t("Where would you like to begin?", "من أين تحب أن تبدأ؟")}
              </h3>
              <p>
                {t(
                  "Choose the question that speaks to you.",
                  "اختر السؤال الأقرب إليك.",
                )}
              </p>
            </div>
            <div className="choice-list">
              {books.map((b) => bookLink(b, t(b.choice, b.choiceAr), ""))}
            </div>
          </div>
        </div>
      </section>
      <section className="section about" id="about">
        <div className="wrap about-layout">
          <div className="author-emblem">
            <div>
              <div className="symbol">ع</div>
              <div className="name">أحمد العَوَر</div>
            </div>
          </div>
          <div className="about-copy">
            <div className="eyebrow">{t("The author", "الكاتب")}</div>
            <h2>{t("Dr. Ahmad Alawar", "الدكتور أحمد العَوَر")}</h2>
            <div className="role">
              {t(
                "Emirati author · Higher education leader",
                "كاتب إماراتي وقيادي في التعليم العالي",
              )}
            </div>
            <p>
              {t(
                "Ahmad Alawar brings together literature, engineering and education. His stories explore human intention, the origins of existence, and the question of identity through contrasting fictional worlds.",
                "يجمع أحمد العَوَر بين الأدب والهندسة والتعليم، وتستكشف رواياته النية الإنسانية وبدايات الوجود وسؤال الهوية عبر عوالم روائية متباينة.",
              )}
            </p>
            <p>
              {t(
                "His professional background includes higher education leadership in the UAE and a doctorate in materials science. Alongside fiction, he shares reflections on leadership, education and literature.",
                "تشمل مسيرته المهنية القيادة في التعليم العالي في الإمارات، وهو حاصل على الدكتوراه في علم المواد. وإلى جانب الرواية، يشارك تأملاته في القيادة والتربية والأدب.",
              )}
            </p>
            {ext(
              "https://www.instagram.com/byahmadalawar/",
              t("Follow Ahmad", "تابع أحمد"),
              "btn secondary",
            )}
          </div>
        </div>
      </section>
      <section className="section journal" id="journal">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">
                {t("Beyond the novels", "ما وراء الروايات")}
              </div>
              <h2>{t("Ideas worth exploring.", "أفكار تستحق التأمل.")}</h2>
            </div>
          </div>
          <div className="journal-grid">
            <article className="article">
              <span className="eyebrow">
                {t("A Novel & an Idea", "رواية وفكرة")}
              </span>
              <h3>
                {t("The Alchemist — Paulo Coelho", "الخيميائي — باولو كويلو")}
              </h3>
              <p>
                {t(
                  "A reading reflection on dreams, the fear of failure, and the value of the journey towards a goal.",
                  "تأمل في الأحلام والخوف من الفشل وقيمة الرحلة في سبيل الهدف.",
                )}
              </p>
              {ext(
                "https://www.instagram.com/byahmadalawar/",
                t("Explore the series", "استكشف السلسلة"),
              )}
            </article>
            <article className="article">
              <span className="eyebrow">
                {t("Leadership & education", "القيادة والتربية")}
              </span>
              <h3>
                {t(
                  "Justice is not always sameness",
                  "العدل لا يعني المساواة في كل شيء",
                )}
              </h3>
              <p>
                {t(
                  "Reflections on fair leadership, care for people and responding to their distinct needs.",
                  "تأملات في القيادة العادلة ورعاية الإنسان والاستجابة لاختلاف احتياجاته.",
                )}
              </p>
              {ext(official, t("Read the articles", "اقرأ المقالات"))}
            </article>
          </div>
        </div>
      </section>
      <section className="wrap faq">
        <h2>{t("Before you read", "قبل القراءة")}</h2>
        <details>
          <summary>
            {t("Where can I buy the novels?", "أين أشتري الروايات؟")}
          </summary>
          <p>
            {t(
              "Every world includes links to the retailers listed by the author. The Arabic End and Beginning are available at Neel wa Furat; Wheels at Amazon UAE and noon; the English Beyond the End has international retailer links.",
              "يتضمن كل عالم روابط المتاجر المدرجة لدى الكاتب. قصة النهاية وقصة البداية لدى النيل والفرات، وويلز لدى أمازون الإمارات ونون، والنسخة الإنجليزية لدى متاجر عالمية.",
            )}
          </p>
        </details>
        <details>
          <summary>
            {t(
              "Is the English book a translation?",
              "هل الرواية الإنجليزية ترجمة؟",
            )}
          </summary>
          <p>
            {t(
              "The English Story Beyond the End is an expanded independent edition of Qissat al-Nihaya, with an author’s note and glossary.",
              "الرواية الإنجليزية نسخة موسّعة ومستقلة من قصة النهاية، مع ملاحظة المؤلف ومسرد للمصطلحات.",
            )}
          </p>
        </details>
        <details>
          <summary>
            {t(
              "Are the images literal religious representations?",
              "هل الصور تصوير حرفي للعوالم الغيبية؟",
            )}
          </summary>
          <p>
            {t(
              "No. The landscapes are symbolic artistic interpretations of literary themes, not authoritative depictions of religious matters or plot revelations.",
              "لا. المناظر تصوّرات فنية رمزية للموضوعات الأدبية، وليست وصفاً دينياً قطعياً أو كشفاً لأحداث الرواية.",
            )}
          </p>
        </details>
      </section>
      <section className="wrap review-strip" id="reviews">
        <div>
          <h2>
            {t("Your voice is part of the story.", "صوتك جزء من الحكاية.")}
          </h2>
          <p>
            {t(
              "Read a novel? Share your thoughts through Ahmad’s official site, where reader comments are reviewed before publication.",
              "هل قرأت رواية؟ شارك رأيك عبر الموقع الرسمي لأحمد، حيث تُراجع التعليقات قبل نشرها.",
            )}
          </p>
        </div>
        {ext(official, t("Official reader reviews", "آراء القراء الرسمية"))}
      </section>
    </>
  );
}
export function World({ lang, book: b }) {
  const t = translator(lang);
  const title = (b) => t(b.name, b.ar);
  const isEnglish = b.id === "beyond";
  const i = books.indexOf(b);
  const next = books[(i + 1) % books.length],
    prev = books[(i + books.length - 1) % books.length];
  const artnote = ["beyond", "beginning"].includes(b.id) ? (
    <>
      <p className="art-note">
        {t(
          "A symbolic literary landscape, not a literal depiction of the unseen.",
          "منظر أدبي رمزي، لا تصوير حرفي للغيب.",
        )}
      </p>
    </>
  ) : null;
  return (
    <>
      <div
        className={"world " + b.id}
        style={{ "--scene": "url(" + A + b.art + ")", "--accent": b.accent }}
      >
        <section className="world-hero">
          <div className="world-art"></div>
          <div className="sparks"></div>
          <div className="world-grid">
            <div>
              <a href="#library" className="back">
                {t("Back to the library", "العودة إلى المكتبة")}
              </a>
              <div className="eyebrow">
                {t(
                  isEnglish ? "English novel" : "Published Arabic novel",
                  isEnglish ? "رواية إنجليزية" : "رواية عربية منشورة",
                )}{" "}
                · {t(b.tag, b.tagAr)}
              </div>
              <h1>{title(b)}</h1>
              <div className="world-sub">
                {t(b.id === "wheels" ? b.ar : b.subtitle, b.subtitleAr)}
              </div>
              <p>{t(b.hook, b.hookAr)}</p>
              <div className="world-actions">
                <a className="btn primary" href={"#buy-" + b.id}>
                  {t("Get your copy", "اقتَنِ نسختك")}
                </a>
                <button className="btn secondary" data-world={b.id}>
                  {t("Replay world opening", "أعد افتتاح العالم")}
                </button>
              </div>
              {artnote}
            </div>
            <img
              className="world-cover"
              src={A + b.cover}
              alt={b.name + " original book cover"}
            />
          </div>
        </section>
        <section className="section">
          <div className="wrap world-reading">
            <div>
              <div className="eyebrow">{t("The story", "الحكاية")}</div>
              <h2>{t("Step inside the novel.", "ادخل إلى الرواية.")}</h2>
              <p>{t(b.summary, b.summaryAr)}</p>
              <p>{t(b.detail, b.detailAr)}</p>
            </div>
            <div className="world-facts">
              <div className="fact">
                <span>{t("Language", "اللغة")}</span>
                <b>
                  {t(
                    isEnglish ? "English" : "Arabic",
                    isEnglish ? "الإنجليزية" : "العربية",
                  )}
                </b>
              </div>
              <div className="fact">
                <span>{t("Publication", "النشر")}</span>
                <b>{t(b.edition, b.editionAr)}</b>
              </div>
              <div className="fact">
                <span>{t("Genre", "النوع")}</span>
                <b>{t(b.tag, b.tagAr)}</b>
              </div>
              <div className="fact">
                <span>{t("Author", "المؤلف")}</span>
                <b>{t("Ahmad Alawar", "أحمد العَوَر")}</b>
              </div>
            </div>
          </div>
        </section>
        <section className="world-moments section">
          <div className="wrap">
            <div className="eyebrow">
              {t("Inside this world", "داخل هذا العالم")}
            </div>
            <h2>
              {t(
                b.id === "end" || b.id === "beyond"
                  ? "The four friends"
                  : "Life within the pages",
                b.id === "end" || b.id === "beyond"
                  ? "الأصدقاء الأربعة"
                  : "الحياة بين الصفحات",
              )}
            </h2>
            <div className="moment-grid">
              {b.moments.map((m, index) => (
                <React.Fragment key={index}>
                  {
                    <>
                      <article className="moment">
                        <h3>{t(m[0], m[2])}</h3>
                        <p>{t(m[1], m[3])}</p>
                      </article>
                    </>
                  }
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>
        <section className="reflection">
          <div className="eyebrow">{t("A question for you", "سؤال لك")}</div>
          <h2>{t(b.question, b.questionAr)}</h2>
          <p>
            {t(
              "You can carry this question beyond the final page.",
              "يمكنك أن تحمل هذا السؤال معك بعد الصفحة الأخيرة.",
            )}
          </p>
        </section>
        <section id={"buy-" + b.id} className="section">
          <div className="wrap">
            <div className="eyebrow">{t("Read the book", "اقرأ الرواية")}</div>
            <h2>{t("Get your copy.", "اقتَنِ نسختك.")}</h2>
            <p>
              {t(
                "Retailer links from Ahmad Alawar’s existing website. Availability and prices may vary.",
                "روابط المتاجر من الموقع الحالي لأحمد العَوَر. قد تختلف الأسعار والتوفر.",
              )}
            </p>
            <div className="retail-list">
              {b.buy.map((x) => ext(x[1], x[0], ""))}
            </div>
            {b.id === "end" || b.id === "beyond" ? (
              <>
                <p style={{ marginTop: "24px", color: "#c4c6c8" }}>
                  {t(
                    "Explore the other edition of this story:",
                    "استكشف النسخة الأخرى من الحكاية:",
                  )}{" "}
                  {bookLink(
                    books[b.id === "end" ? 3 : 0],
                    title(books[b.id === "end" ? 3 : 0]),
                    "btn secondary",
                  )}
                </p>
              </>
            ) : (
              ""
            )}
            <div className="reader-link">
              {t("Already read this novel?", "هل قرأت هذه الرواية؟")}{" "}
              {ext(
                originalBook(b),
                t(
                  "Rate it or leave a review on the official website.",
                  "قيّمها أو اترك تعليقاً على الموقع الرسمي.",
                ),
                "",
              )}
            </div>
          </div>
        </section>
        <div className="world-next wrap">
          <button data-world={prev.id}>
            {t("Another world", "عالم آخر")}
            <strong>{title(prev)}</strong>
          </button>
          <button data-world={next.id}>
            {t("Continue the journey", "واصل الرحلة")}
            <strong>{title(next)}</strong>
          </button>
        </div>
      </div>
    </>
  );
}
