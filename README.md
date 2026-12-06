# The World — Sunday 6 December 2026

[![Today's News in One Image](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![Rank](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/fulede9394/makefun-dec6-news-image/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![Reward](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/fulede9394/makefun-dec6-news-image/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)

A single newspaper front page summing up the world news of **Sunday 6 December 2026**, drawn as a 1024×1024 PNG by a pure Node.js standard-library program (`main.ts` — no dependencies, no network). Every story on the page names its source and the date 6 December 2026.

## Run

```sh
node main.ts
# writes /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png)
```

The program renders the page with its own 5×7 bitmap typeface and a hand-written PNG encoder (zlib deflate + CRC32), so the output is byte-identical on every run.

## Stories on the page

| Story | Source |
|---|---|
| US military executes Fort Hood gunman Nidal Hasan by firing squad — first US military execution in 65 years | NBC News |
| China tested satellite-based missile interception in late October | Reuters |
| Bitcoin falls below $42,000 for the first time in three years | Market data |
| Nvidia delays its quarterly 10-Q filing over significant internal-control weaknesses and reviews Taiwan shipments | SEC filing |
| Trump warns firms not building in the US could face 300% tariffs | Reagan Library speech |
| A blaze in an expressway tunnel in eastern China kills 26 people after a truck catches fire | State media |
| UK spy chief says over 600,000 Russian troops have been killed in Ukraine | UK intelligence chief |
| World Chess Championship: Gukesh draws Game 8 against Sindarov | World Chess Championship |

All eight stories are dated **6 December 2026** on the page.

## Layout

- Masthead: **THE WORLD — SUNDAY 6 DECEMBER 2026**
- One lead story (the Fort Hood execution) with a drawn courthouse-and-flag scene
- Seven smaller stories in a two-column grid, each with headline, summary, source and date
- Footer repeating the date and the sourcing note
