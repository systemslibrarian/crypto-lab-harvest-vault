# Harvest Vault Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-harvest-vault/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/what_q_day_opens.py` and read it. It prints the upgrades and the recorded sessions.
2. Run it. It says that the attacker reads everything, so it wins no games yet.

   ```sh
   python3 run_game.py starters/what_q_day_opens.py
   ```

3. Decide for each session which key exchange protected it when it was recorded.

On Windows, type `py` instead of `python3`.

## The exercise

Four sites of an organization send each other encrypted messages. An attacker records six sessions
and keeps them. On Q-Day the attacker can solve the classical key exchange. Which of the recorded
sessions can it read then?

`scenario.info()` returns a dictionary:

| Name | Value |
| --- | --- |
| `q_day` | the year in which the attacker can solve the classical key exchange |
| `sites` | a list of four sites, each with `name`, `key_exchange_upgrade` and `signature_upgrade` |
| `sessions` | a list of six recorded sessions, each with `name`, `year`, `from` and `to` |

- `key_exchange_upgrade` is the year in which the site gets the hybrid key exchange: classical
  Diffie-Hellman and a lattice KEM together. It works from the start of that year.
- `signature_upgrade` is the year in which the site gets new signatures. Signatures show who is
  speaking. They do not hide the key of a session.
- A session uses the hybrid key exchange only if both sites have it in that year. If not, the two
  sites use classical Diffie-Hellman alone.
- Every upgrade in the game is finished before Q-Day.

`predict(scenario)` must return a list of six answers, in the same order as `sessions`: `True` if the
attacker reads the session on Q-Day, `False` if not.

You win a game when all six answers are right. The attacker reads at least two sessions, and at least
two stay closed. Guessing wins about 1 game in 50. You may call `scenario.info()` up to 8 times per
game.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The sessions are sent, recorded and attacked only after your answers are in. Your program may use 4
seconds for each game. An error, a broken rule or more time than that ends the whole run, and the
stopped game is not a win and not a loss.

## Differences from the page

- The page seals messages with AES-256-GCM. Python has no AES of its own, so this kit seals them with
  HMAC-SHA-256: one part makes a keystream and another part makes a tag. A message still opens only
  with the right key.
- The page tries the Diffie-Hellman exponents one after the other. This kit uses a faster classical
  method (baby steps and giant steps), because Python is slower. Both find the same exponent.

The right answers are the same. A real quantum computer would use Shor's algorithm, which does not
search.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the sites, the key exchanges and the attacker.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

This is a teaching program and nobody has audited it. The key exchange is far too small, and the
lattice KEM is a classroom construction and not ML-KEM. Do not use any of it to protect real
messages. Real systems should use a maintained and reviewed library.
