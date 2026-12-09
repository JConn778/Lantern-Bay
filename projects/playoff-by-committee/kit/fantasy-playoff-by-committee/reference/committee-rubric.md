# The committee rubric

The real CFP committee doesn't seed by record and a computer tiebreaker. It reads résumés: who you
beat, who beat you, how hard your schedule was, and what it looks like. This is that, for a fantasy league.

## What counts, in order of weight

1. **Record.** The starting point. A two-game gap in the standings is hard to overcome; one game can be.
2. **Quality wins** (wins over teams at .500 or better) and **quality losses**. `vs_winning` in
   resume.json. This is the committee's favourite tool: 9-4 with five quality wins beats 9-4 with one.
3. **Head-to-head.** If two teams are close, the one that won the games between them goes ahead. A
   sweep is decisive; a split is a wash (then look at points in those games, `h2h.diff`).
4. **Common opponents.** For two close teams, how each did against the same opponents (`common`).
   Useful when head-to-head is split or they never met twice.
5. **Strength of schedule.** `sos`, opponents' win percentage. In a small league everyone plays
   everyone, so SOS barely moves; say so in a footnote and weight it lightly. It matters more when the
   schedule is uneven.
6. **Eye test.** Scoring margin (`margin`), streaks, blowout losses (`big_losses`), how a team is
   playing lately. A tiebreaker of last resort, and it should be named when it decides something.
7. **Legacy, the blue-blood factor** (only if league.json has `history`). The real committee is
   accused of seeding Alabama and Texas on their name. This is that, on purpose: a team's titles,
   finals and playoff trips in past seasons (`legacy` in resume.json; tiers Blue blood, Contender,
   Upstart). It is a thumb on the scale, not a criterion of its own:
   - It only decides a **close call**: same record (or within a game), quality wins within one,
     and head-to-head split or never played. Then the bigger brand gets the benefit of the doubt.
   - It never beats a head-to-head sweep, a two-game gap, or a clearly better résumé.
   - When it decides a call, **say so**, everywhere: the team's reason, its lower third, the
     narration, and usually the quote. "Same 7-6, a slightly worse résumé, and three titles" is the
     story people will argue about. Never hide it inside another reason.
   - The user may turn it off ("pure performance"), or turn it up for laughs. Ask if it's unclear.

## What doesn't count

- **Points for.** ESPN's usual tiebreaker. Points matter only through margin and the eye test.
- **ESPN's seed.** It's shown so people can compare, never used as a reason.
- **This season's record dressed up as legacy.** Legacy is past seasons only. A first-year manager
  is an Upstart, whatever they did this year.
- **Bad losses** (to teams under .500) aren't ignored: they're the other half of quality wins.
  A loss to a 4-9 team is a real knock, and goes in the lower third.

## How to do it

1. Sort by record. Group teams within one game of each other.
2. Inside each group, compare résumés pair by pair: quality wins first, then head-to-head, common
   opponents, SOS, eye test. Write down which one decided each pair.
3. Check across groups: should a team with a better résumé jump a team one game ahead? Only if the
   résumé gap is large and the head-to-head agrees. Say why when it happens: that's the story.
4. The **playoff line** (between the last seed in and the first out) is where people will argue. Make
   that call carefully, with the clearest reason you have. It usually goes in the quote.
5. If there's league history, look at every close call again, especially the playoff line: does a
   blue blood sit just below an upstart with a near-identical résumé? That's where legacy may flip it.
6. Compare with ESPN's seeds. Every difference needs a reason that isn't "points for".

## Writing the reasons

- One sentence per team, from the numbers: "Same 7-6 as Sack Lunch, better résumé: wins over Blues,
  Phantoms and Sack Lunch."
- Name the deciding criterion. If it's close, say it's close.
- No invented narratives. "Hot streak" needs a streak in resume.json.
