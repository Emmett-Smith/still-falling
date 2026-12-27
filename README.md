# Still falling

On 10 February 2009 two satellites, Iridium 33 and Cosmos 2251, hit each other at 11.6 km a second. The pieces have been falling ever since. This replays the crash, follows all 2,352 pieces with public orbits for 17 years, and tests whether you could have said in 2011 when each one would fall.

**[Open it](https://emmett-smith.github.io/still-falling/web/)**, or download and open [web/index.html](web/index.html).

![The crash, then the wreckage spreading](screenshots/clip.gif)

![Twelve metres from impact](screenshots/crash.jpg)

![June 2023: the forecast against what happened, and every piece's height as a thread](screenshots/years.jpg)

![Today: 30,102 tracked objects and the closest passes in the next hour](screenshots/today.jpg)

## Could you have forecast it?

I used only what was public on 1 February 2011, wrote the rules down, and scored 1,699 pieces once against real fall dates through 26 December 2026.

| | Called right, down or up | Typical miss | Down by now |
| --- | ---: | ---: | ---: |
| **Mine, with NOAA's December 2010 Sun forecast** | **90.4%** | **6 months** | **980** |
| Same, but an average Sun | 96.2% | 8 months | 1,086 |
| Same drag for every piece | 75.9% | 2.4 years | 1,085 |
| Straight line | 39.5% | over 20 years | 109 |
| *Not a forecast: the Sun as it really turned out* | 97.1% | 3 months | 1,138 |
| What happened | | | 1,137 |

- **Each piece's own drag matters most.** Giving every piece the same drag makes the typical miss four to five times longer.
- **The Sun is most of what's left.** It heats the upper air, which swells and pulls pieces down. NOAA's forecast ended in 2019, so I repeated that weak cycle. The real one was stronger.
- **The average Sun beat NOAA's forecast** on how many pieces were called right, and lost on the typical miss.

"Typical miss" is the middle one, among pieces that really fell.

## What falls next

Made 26 December 2026. Check it.

| Piece | From | Height then | Should fall around |
| --- | --- | ---: | --- |
| 34036 | Cosmos 2251 | 380 km | 2 January 2027 |
| 35073 | Cosmos 2251 | 414 km | 25 January 2027 |
| 34006 | Cosmos 2251 | 428 km | 29 January 2027 |
| 35484 | Iridium 33 | 445 km | 23 February 2027 |
| 36529 | Cosmos 2251 | 541 km | 27 February 2027 |
| 33821 | Cosmos 2251 | 410 km | 1 March 2027 |

Of 656 pieces still tracked, I expect 23 down by the end of 2027 and 227 by the end of 2035. The full list is in [outlook.json](outlook.json).

## How it works

1. **Where things are** (`src/sgp4.c`). The standard orbit model for public tracking data, including the part for high orbits, written from its published equations. All 666 usable positions in the official test set match to within 4.1 mm.
2. **Tracking history** (`history.py`). Old orbit files saved by the Internet Archive, plus today's.
3. **How hard each piece is dragged** (`falling.py`). Two years of a piece's shrinking orbit reveal how light it is for its size. The fit is typically good to about 30 m.
4. **How thick the air is** (`src/decay.c`). The 1971 Jacchia model: sunlight sets the temperature, and each gas settles under its own weight. Averaged over day, night and seasons.
5. **Falling** (`src/decay.c`). Drag is added up around each lap, then the orbit is stepped down until it is below about 130 km.
6. **Close calls** (`src/screen.c`). Every object each minute, filled in every 10 seconds, sorted into 90 km boxes. Only neighbours are checked closely. An hour of the whole catalogue takes about 3 seconds in a browser.

The same C runs in the page, compiled to 47 KB of WebAssembly. Move the Sun slider and it works out all 1,699 falls again.

## Checks

- **The crash.** The last public orbits put the two satellites 698 m apart at 16:55:59.80 UTC. A [2013 paper](https://nssa.com.au/12assc/12assc-proceedings-web.pdf) got 698.72 m with the same model.
- **Close calls.** CelesTrak published a fresh list the same evening, from the same orbit files. Over one day it has 21,049 passes faster than 0.2 km/s between objects I also had. All 21,049 were found, typically within 0.2 m and 0.3 milliseconds. Of 326 slower ones, 98.8% were found.
- **Extra passes.** I also find 11,412 passes that aren't on that list. All but 14 are between satellites of the same fleet, mostly Starlink. The list seems to leave many of those out. I haven't explained the 14.
- **Brute force.** A slow check of 1,500 objects found nothing the search missed.
- **The browser** repeats the scored run exactly. Run `node tests/test.js`.

## What to be careful about

- **The practice wreck.** The air model's answer to the Sun (left at the textbook value) and one drag correction (10%) were chosen on a different wreck, from China's 2007 missile test. I used its falls through 2026, so the method has seen how thick the air was in those years. It had not seen these pieces.
- **One fix after scoring.** The real-Sun row first filled the months after December 2026 with a placeholder. Using NOAA's current forecast moved it from 1,137 to 1,138. No other row changed.
- **Public orbits are good to about a kilometre.** A close call here is not a collision warning. For the replay I moved one satellite 698 m so they meet.
- **The burst is an estimate.** Each piece's speed comes from its first public orbit, traced back to the crash.
- **Fast playback bends the truth.** Pieces are slowed along their orbits so you can see them, and each cloud's shared turning is taken out.
- **There is a gap.** The archived files stop in January 2022. Between then and today, or a piece's fall, the path is drawn in.
- **What falls next** uses a 20% drag correction, set on the practice wreck. Started from January 2022 with the real Sun, that recipe was right on 98% of this wreck's pieces, with a typical miss of about a month. A real forecast won't know the Sun, so expect worse.
- Only pieces big enough to track are here, about 10 cm and up.

## Run it

Page: open `web/index.html`. Tests: `node tests/test.js`.

From scratch, on a Mac with Python (numpy, scipy):

```
clang -O3 -march=native -ffp-contract=off -shared -o build/orbit.dylib src/sgp4.c src/lib.c
clang -O3 -march=native -ffp-contract=off -shared -o build/screen.dylib src/sgp4.c src/lib.c src/screen.c
clang -O3 -march=native -shared -o build/decay.dylib src/decay.c
python fetch_wayback.py <list of saved copies> iridium-33-debris 6   # and the other two wrecks
python history.py && python dev3.py 1.0 1,1.1,1.2 && python final.py # practice, then the scored run
python outlook.py && python catalog.py && python pack.py             # what falls next, and the page's data
sh build_wasm.sh                                                     # needs zig
```

[PROTOCOL.md](PROTOCOL.md) was written before scoring.

## Credits

Orbits and catalogue: [CelesTrak](https://celestrak.org), with older copies from the [Internet Archive](https://web.archive.org). Sunlight: CelesTrak and [NOAA](https://www.swpc.noaa.gov). The crash: [Kelso, 2009](https://celestrak.org/publications/AMOS/2009/AMOS-2009.pdf). Orbit model and test set: Hoots and Roehrich 1980; Vallado, Crawford, Hujsak and Kelso 2006. Air: Jacchia 1971. Earth pictures: NASA, through [three.js](https://threejs.org), which also draws the scene. Font: Atkinson Hyperlegible Next. Built with AI assistance.
