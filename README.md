# Learn Hokkien

A web app for learning to speak Hokkien, from first greetings to proverbs. Every recording is a native speaker.

- **Learn**: 18 units over four levels, with listening, recall and sentence-building exercises
- **Talk**: 10 conversations. Take a part, say your lines, and compare yourself with the recording
- **Tones**: the seven tones, how they change in company, and an ear-training quiz
- **Review**: spaced repetition for everything you've practised
- **Words**: search in English, romanisation (tone marks optional) or characters

Lessons teach Taiwanese Hokkien in Tâi-lô romanisation, with notes on how Singapore and Malaysia differ. Progress is kept in the browser. There is no account and no server, and voice recordings never leave the device.

## Run it

```sh
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```

It's a static Vite + React + TypeScript site. Pushing to `main` deploys it on Vercel.

## Change the lessons

Lessons live in `content/curriculum.json`. Words are `[characters, romanisation, English]` and sentences are `[dictionary key, English]`. The build script looks each one up in the dictionary, takes the spelling and recording from there, and stops if anything doesn't match. Add `"local"` to a word that has no recording.

```sh
curl -LO https://sutian.moe.edu.tw/media/senn/ods/kautian.ods
python3 scripts/build_content.py kautian.ods
```

If you add characters the app hasn't used before, rebuild the fonts too: see `scripts/build_fonts.py`.

## Credits and licences

Recordings, spellings and example sentences come from the Ministry of Education (Taiwan)'s [Dictionary of Frequently-Used Taiwanese Taigi](https://sutian.moe.edu.tw/) (教育部《臺灣台語常用詞辭典》), used unaltered under [CC BY-ND 3.0 TW](https://creativecommons.org/licenses/by-nd/3.0/tw/). English meanings and lesson notes were written for this app and are not endorsed by the Ministry.

Fonts: Huninn, Andika and Gabarito, under the SIL Open Font License. Licence texts are in `public/fonts`.
