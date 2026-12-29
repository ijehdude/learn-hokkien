# Learn Hokkien

A web app for learning to speak Singapore Hokkien, from first greetings to proverbs.

- **Learn**: 18 units over four levels, with listening, recall and sentence-building exercises
- **Talk**: 11 conversations. Take a part, say your lines, and compare yourself with the recording
- **Tones**: the seven tones, how they change in company, and an ear-training quiz
- **Review**: spaced repetition for everything you've practised
- **Words**: search in English, romanisation (tone marks optional) or characters

Lessons teach the words, sounds and tone changes used in Singapore, written in Tâi-lô romanisation. The recordings are from Taiwan, because that's the only openly licensed set we found. They're used only where the wording is the same in Singapore. Some of those words have Taiwan's tones, and the app warns you on each one. Anything without a recording says so.

Progress is kept in the browser. There is no account and no server, and voice recordings never leave the device.

## Run it

```sh
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```

It's a static Vite + React + TypeScript site. Pushing to `main` deploys it on Vercel.

## Change the lessons

Lessons live in `content/curriculum.json`. The formats are described at the top of `scripts/build_content.py`, which looks up every recorded word and sentence in the dictionary and stops if anything doesn't match.

```sh
curl -LO https://sutian.moe.edu.tw/media/senn/ods/kautian.ods
python3 scripts/build_content.py kautian.ods
```

If you add characters the app hasn't used before, rebuild the fonts too: see `scripts/build_fonts.py`.

## Add Singapore recordings

`content/to-record.csv` lists everything that still needs a Singapore speaker. Items marked `none` are silent in the app, so record those first.

1. Save each clip as an `.mp3` or `.m4a` with the name in the first column, for example `x-lui.m4a`.
2. Put the clips in `public/audio/sg/`.
3. Run the build script above, then commit. New clips replace the Taiwanese ones, and the build never deletes them.

## Where the Singapore forms come from

Vocabulary, pronunciation and tone changes follow the [Singaporean Hokkien](https://en.wikipedia.org/wiki/Singaporean_Hokkien) article on Wikipedia, cross-checked word by word against the Singapore readings on [Wiktionary](https://en.wiktionary.org/) where it has them. A few everyday words come from general knowledge instead: `bān-bān-kiânn`, `ko-pi-oo`, `tá-pau`, `uī-sím-mih`, `buē-sái` and `gín-ná`. Unrecorded sentences were written for this app and haven't been checked by a native speaker yet.

## Credits and licences

Recordings, and the sentences that have one, come from the Ministry of Education (Taiwan)'s [Dictionary of Frequently-Used Taiwanese Taigi](https://sutian.moe.edu.tw/) (教育部《臺灣台語常用詞辭典》), used unaltered under [CC BY-ND 3.0 TW](https://creativecommons.org/licenses/by-nd/3.0/tw/). English meanings and lesson notes were written for this app and are not endorsed by the Ministry.

Fonts: Huninn, Andika and Gabarito, under the SIL Open Font License. Licence texts are in `public/fonts`.
