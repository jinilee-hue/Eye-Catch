/* Eye Catch — cards. FPR K Lessons 1-10 (js/words.js `lessons`, built by tools/build_cards.py from phonics-kit lessons.py):
 * Lesson 1 = the 18 m-words, lessons 2-10 = each lesson's sound words. 4–8 pictures on a card (the level's count; 6 by
 * default). The deck is a chain: card i and card i+1 share exactly ONE picture (the round's answer): card i+1 = one
 * picture of card i + per−1 of the pictures card i doesn't have (words ≥ 2 · per − 1). Answers are spread evenly.
 * A lesson with fewer words than that (L6 n: 6) puts c = (words + 1) / 2 of its words on every card and fills the rest
 * with the lesson's review words (earlier lessons' words, js/words.js): card i+1 = the answer + c − 1 lesson words card
 * i doesn't have (words − c ≥ c − 1) + review words card i doesn't have — so the shared picture is ALWAYS a word of the
 * lesson, and still the only one the two cards share.
 * Cards.use(n) loads lesson n's pictures and sounds (js/lessons/art-L<k>.js, voice-L<n>.js: data URLs / base64, so
 * file:// works too) and makes it the lesson the decks are dealt from.
 * The cards themselves are 3D (js/card3d.js).
 */
(function () {
  'use strict';
  const EW = window.EC_WORDS;
  const ALL = EW.words.concat(EW.more || []);
  const byW = Object.fromEntries(ALL.map(w => [w.w, w]));
  const LESSONS = EW.lessons || [{ n: 1, label: 'Mm', letter: 'Mm', sound: 'm', kind: 'consonant', targets: EW.words.map(w => w.w), review: [], art: [] }];
  const PER = 6;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const byUse = used => (a, b) => used[a] - used[b];
  let L = LESSONS[0];                                 // the lesson the decks come from (Cards.use)

  /** n cards of `per` pictures; answers[i] = the picture shared by cards[i] and cards[i+1] (always a word of the lesson) */
  function makeDeck(n, first, per = PER) {
    const all = L.targets.slice(), rev = L.review || [];
    if (first && !all.includes(first)) first = null;              // QA (?answer=): only a word of this lesson
    const used = Object.fromEntries(all.map(w => [w, 0]));
    if (all.length >= 2 * per - 1 || rev.length < 2) {
      // enough words of the lesson: every picture is one of them (Lesson 1 always — the game as it was)
      const cards = [shuffle(all.slice()).slice(0, per)];
      if (first && !cards[0].includes(first)) cards[0][0] = first;
      const answers = [];
      for (let i = 1; i < n; i++) {
        const prev = cards[i - 1];
        const last = answers[answers.length - 1];
        // the least-used picture of the previous card (never the same answer twice in a row)
        const pool = shuffle(prev.filter(w => w !== last)).sort(byUse(used));
        const s = i === 1 && first ? first : pool[0];
        used[s]++;
        const rest = shuffle(all.filter(w => !prev.includes(w))).slice(0, per - 1);
        cards.push(shuffle([s, ...rest]));
        answers.push(s);
      }
      return { cards, answers };
    }
    // too few: c lesson words + per − c review words on every card
    const r = Math.min(per - 1, Math.floor(rev.length / 2), per - Math.min(per, Math.floor((all.length + 1) / 2)));
    const c = per - r;
    const own = shuffle(all.slice()).slice(0, c);
    if (first && !own.includes(first)) own[0] = first;
    const cards = [shuffle([...own, ...shuffle(rev.slice()).slice(0, r)])];
    const answers = [];
    for (let i = 1; i < n; i++) {
      const prev = cards[i - 1];
      const last = answers[answers.length - 1];
      const pool = shuffle(prev.filter(w => w !== last && used[w] != null)).sort(byUse(used));
      const s = i === 1 && first ? first : pool[0];
      used[s]++;
      // the lesson's words this card brings: the least-used first, so every word gets its turns as the answer
      const mine = shuffle(all.filter(w => !prev.includes(w))).sort(byUse(used)).slice(0, c - 1);
      const fill = shuffle(rev.filter(w => !prev.includes(w))).slice(0, r);
      cards.push(shuffle([s, ...mine, ...fill]));
      answers.push(s);
    }
    return { cards, answers };
  }

  // ── lessons 2-10: their pictures and sounds load when first played ────────────────────────────────────
  const loaded = {};
  function script(name) {
    if (!loaded[name]) {
      loaded[name] = new Promise((res, rej) => {
        const s = document.createElement('script'), v = (window.EC_LESSON_V || {})[name];
        s.src = `js/lessons/${name}.js${v ? '?v=' + v : ''}`;
        s.onload = res; s.onerror = () => { delete loaded[name]; s.remove(); rej(new Error('load ' + name)); };
        document.head.appendChild(s);
      });
    }
    return loaded[name];
  }
  /** make lesson n (1-10) the one the decks come from, once its files are in; resolves to the lesson */
  async function use(n) {
    const les = LESSONS.find(x => x.n === n) || LESSONS[0];
    if (les.n > 1) {
      await Promise.all([...les.art.map(k => script('art-L' + k)), script('voice-L' + les.n)]);
      const v = (window.EC_LESSON_VOICE || {})[les.n];
      if (v && window.Sound) Sound.addClips(v.clips, v.data);
      if (window.Card3D) await Card3D.addWords([...les.targets, ...les.review].map(w => byW[w]));
    }
    L = les;
    if (window.Sound) Sound.sound = les.sound;      // the chant: "/a/ /a/ cat"
    return les;
  }

  window.Cards = { makeDeck, byW, use, lessons: LESSONS, get lesson() { return L; }, get words() { return L.targets.slice(); }, shuffle };
})();
