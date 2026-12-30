# MISFIT GRID – Betriebsanleitung

Englischer Puzzle-Kanal für GIAHN ("one of these is different"). Instagram Reels + YouTube Shorts. Alles entsteht per Code: Bild, Ton, Lösung, Text. Mit GIAHN Deutsch sprechen, Kanalinhalte auf Englisch.

## Dateien
- `misfit.py` Generator (11 Puzzle-Arten, 3 Level, 6 Farbwelten). `make.py new N` plant + rendert, `make.py slots N` nennt freie Termine, `make.py sheet` Kontaktbogen.
- `verify_video.py` misst an den fertigen MP4s: Bild gegen Ton, Loop-Naht, genau eine abweichende Zelle. Exit 0 = alles gut.
- `plan.json` Folgen: status `rendered` → `scheduled` (mit `date`) → `published`. `weights.json` Häufigkeit der Arten. `log.md` Zahlen und Entscheidungen.
- Einrichten: `pip install --break-system-packages skia-python numpy` (ffmpeg, montage nötig).

## Regeln
- Marke: eigener Look. Nie Name, Farben, Layout oder Titel anderer Puzzle-Kanäle übernehmen (Auslöser war @oddspotspoon, nur als Formatidee).
- Lösung nie im Video, nie im Titelbild. Sie steht im Text der nächsten Folge, deshalb Folgen immer in Nummern-Reihenfolge posten.
- Keine erfundenen Behauptungen ("only 1% can…").
- Nur Töne aus `synth()`, keine fremde Musik.
- Beim Bauen neuer Arten: `build()` + `oddity()` + Zeichenfunktion `o_*`, danach `verify_video.py`.

## Einplanen (Metricool, Marke 7942950, Europe/Berlin)
- Die Marke gehört auch zu Tales in Ink (TikTok @talesinink_). Misfit Grid geht NUR an `instagram` und `youtube`, NIE an `tiktok`.
- Nur einplanen, wenn das verbundene Instagram- bzw. YouTube-Konto "misfit" im Namen trägt. Ist etwas anderes verbunden: nichts posten, GIAHN fragen. Ist nur eines von beiden da: nur dorthin.
- Gratis-Tarif: höchstens 20 veröffentlichte Posts pro Kalendermonat, für die ganze Marke. Posts von Tales in Ink mitzählen.
- Termine aus `make.py slots`, vorher mit getScheduledPosts abgleichen.
- Video-URL: `https://raw.githubusercontent.com/GiahnStudio/Facts-Germany/misfit-grid/out/NNN.mp4` (erst pushen, dann mit `curl -sIL` auf 200 prüfen).
- info: text = `caption`; providers instagram/youtube; instagramData {type:REEL, showReelOnFeed:true}; youtubeData {title: `title`, type:short, privacy:public, madeForKids:false, category:GAMING, tags:[puzzle, brain teaser, odd one out]}; autoPublish true.
- Nach dem Einplanen `status` und `date` in plan.json setzen, committen ("[skip ci]"), pushen.
- MP4s, die seit über 30 Tagen veröffentlicht sind, aus `out/` löschen.

## Auswertung
Hypothese: Takt-Puzzles laufen am besten (beim Vorbild 4,8 Mio. Aufrufe für das eine Takt-Video, 2.500 bis 23.000 für die anderen drei, Stand 30.12.2026; ein einzelner Ausreißer, kein Beweis). Ab 10 veröffentlichten Folgen Aufrufe nach Art vergleichen und `weights.json` vorsichtig anpassen (Faktor höchstens 1,5 pro Woche, keine Art auf 0). Zahl und Entscheidung in `log.md`.
