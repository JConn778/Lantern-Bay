# Writing the show

Everything here goes in show.json. Facts come from resume.json only.

## Names

- **Team name** (`name`): in full, on the wall and once in each team's narration line.
- **Short name** (`short`): the bracket, the "What changes vs ESPN" notes, and the poster copy. One
  or two words people would actually say ("Blues", "Long Johns").
- **Manager** (`manager`): first name or nickname, as the league uses it. The narration refers to a
  team by its manager after the first mention ("Morgan's nine and four...").

## Poster

- **`why`** (one per team, 1–3 sentences): the case for this seed. Lead with the deciding fact. Records
  as `7-6`. Example: *"Best record and the most quality wins in the league: 5-2 against teams at .500
  or better. Swept Long Johns and beat every other playoff team. The only blemish is two losses to 5-8
  Wizards."*
- **`espn_changes`**: one line per team that moved versus ESPN, in the form `<b>Turtles move up, 5 to
  4,</b> and into the field.` plus the reason. Empty list if nothing moved.
- **`footnotes`**: three short paragraphs. The definitions (already written for you), how much SOS
  mattered and which call was closest, and the data source with the weeks covered.
- **Legacy** (only with league history): the `legacy` line and the Blue blood badge are drawn for
  you. Write about it in `why` only when it decided something or is the obvious question: *"Same 7-6
  as Turtles and a slightly thinner résumé, but three titles in six years. The committee gave the
  blue blood the benefit of the doubt."* Say it straight and a little wry; the bias is the joke.
  An upstart that got squeezed out deserves a line saying so.
- **`quote`**: the committee's one line on the closest call (`text`), and a short label (`plate`)
  like "On the Turtles–Sack Lunch call". It appears in the poster's sign-off and the video's last card.

## Video

- **`lower_third`** (one per team): ALL CAPS, one line, two or three facts split by `  |  `. The record,
  SOS and margin are already on the line above it, so use this for wins and losses:
  `KEY WINS: LONG JOHNS ×2, PHANTOMS, TURTLES  |  SWEPT BY 5-8 WIZARDS`. Keep it under ~70 characters.
- **`narration.lines`**: one line per beat, keys `open`, then every seed from last to first (`"8"` ...
  `"1"`), `bracket`, one `prev<a><b>` per semifinal preview (e.g. `prev14`), and `outro`.

### How the narration should sound

A studio host: measured, confident, a little dry. Short sentences.

- **open**: the season, the count, the method. *"Thirteen weeks are in the books. Eight teams, four
  spots. This committee seeds by résumé, not record alone: quality wins, head-to-head, schedule, and
  the eye test."*
- **each seed**: "Number N: Team Name." Then the manager, the record, and the reason. The first seed in
  the field starts "Now the field." The first one out says so ("Number five, first team out").
  #1 starts "And number one".
- **bracket**: *"Your semifinals: Morgan against Avery, one versus four. And Jordan against Drew, two
  versus three."*
- **outro**: *"Coming up: the committee on the call everyone will argue about."* plus the two teams.
- About 20–35 words per seed line. The whole show lands around two minutes.

### Write for the voice

- Write numbers as words: "seven and six", "plus sixteen a game", "one forty-two seven".
- Records are spoken "nine and four", not "9-4".
- If the voice gets a team name wrong, set that team's `say` to a respelling (a team called "Tua Lagoon" might
  need `"Too-ah Lagoon"`). It's
  swapped in for the voice only, never shown on screen. `narration.say` does the same for any other
  word: `{"Nacua": "Nah-coo-ah"}`.
- Voices (`narration.voice`): `am_michael` (default), `am_adam`, `af_heart`, `af_nova`, `af_sky`,
  `bm_george`, `bf_emma`, `bf_isabella`. `narration.speed` 1.0 is normal; 1.05–1.1 tightens the show.
