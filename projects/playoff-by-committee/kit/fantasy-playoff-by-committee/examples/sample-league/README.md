# Sample league

A made-up eight-team league (random scores, round-robin schedule) run through the whole kit:

- `league.json`: the season, as `fetch_espn.py` would write it, with six made-up past seasons in
  `history` for the blue-blood factor.
- `resume.json`, `resume.md`: what `resume.py` made from it.
- `show.json`: after `new_show.py --order 4,2,8,7,6,3,1,5 --you 6`, with every TODO written. The
  closest call is the last spot: Turtles have the better résumé, Sack Lunch have three titles,
  and legacy decides it.
- `poster.jpg`: a smaller copy of what `build_poster.py show.json` makes.

To try the builders without a league of your own:

```bash
cd examples/sample-league
python3 ../../scripts/build_poster.py show.json
python3 ../../scripts/build_video.py show.json --render
```
