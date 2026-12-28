import starter from '../python/starters/what_q_day_opens.py?raw';
import solution from '../python/solutions/what_q_day_opens.py?raw';
import { mountScenarioPanel } from './challenge/panel';
import { createWhatQDayOpensGame } from './challenge/what-q-day-opens';

export function mountHarvestVaultChallenge(panel: HTMLElement): void {
  mountScenarioPanel(panel, {
    lab: 'harvest-vault',
    level: 'Intermediate',
    goal: 'Predict which recorded sessions an attacker reads on Q-Day, when each site got its new key exchange in a different year.',
    intro:
      'In the Prove it exhibit above, one upgrade protected every later message and no earlier one. A real organization does not upgrade everywhere on one day. Here four sites change at different times, and an attacker has recorded sessions between them. You write the rule that says which recordings can be read later. Then the lab sends every session with its own toy encryption, gives the attacker only the recorded bytes, and runs Q-Day.',
    rules:
      'Every game has new dates and 6 new sessions. The attacker reads at least 2 of them, and at least 2 stay closed. There are 50 possible lists of answers and all are equally likely, so guessing wins about 1 game in 50. You win a game when all 6 predictions are right. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.',
    exercise: {
      id: 'what-q-day-opens',
      label: 'Find the sessions that Q-Day opens',
      description:
        'Every session was recorded in the year in which it was sent. The attacker keeps the recordings and waits. On Q-Day it can solve the classical key exchange. Your program must decide for each session whether the attacker can then read it.',
      inputHint:
        'Return a list of 6 answers, in the order of the sessions: True if the attacker reads the session on Q-Day, False if not.',
      apiHint:
        'def predict(scenario) -> list[bool]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "q_day", the year of Q-Day, with "sites" and with "sessions". Each site has "name", "key_exchange_upgrade" and "signature_upgrade", which are years. Each session has "name", "year", "from" and "to". An upgrade counts from the start of its year.',
      explanation:
        'The success rate is the percentage of fresh scenes for which all your predictions were right. The result is about the small key exchange of this lab, in which the attacker can always solve the classical part and has recorded every session. It does not say when Q-Day comes, how likely a recording is, or how secure a real hybrid key exchange is.',
      card: {
        construction:
          'The classical key exchange is the small Diffie-Hellman exchange from the exhibit above. The hybrid key exchange adds a second secret from the toy lattice KEM. Two sites use the hybrid key exchange only when both of them have it. If one of them does not, they use the classical one. The new signatures show who is speaking. They do not change the key exchange.',
        game: 'The attacker records six sessions. On Q-Day it solves the Diffie-Hellman part of every recording and builds the best key that it can. AES-GCM then accepts or refuses this key.',
        budget: 'Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.',
        predict:
          'Every site is upgraded before Q-Day in every game. Before you run anything, decide whether this protects all recordings, some of them, or none.',
        notes: [
          'An upgrade counts for sessions in its own year and later.',
          'A recording never changes. It keeps the protection that the session had when it was sent.',
        ],
        links: [
          { href: 'https://doi.org/10.48550/arxiv.2603.01091', label: 'How practical is it to record now and decrypt later?' },
          { href: 'https://doi.org/10.1137/s0097539795293172', label: 'Shor: quantum algorithms for factoring and discrete logarithms' },
        ],
      },
      starter,
      solution,
      solutionTitle: 'Look at the day of the recording.',
      prediction: 'Every fresh game is won: 100% success.',
      solutionExplanation:
        'The program asks one question for each session: did both ends have the hybrid key exchange in the year in which it was sent? For that it takes the later of the two upgrade years. If the session is older, it used the classical key exchange, and the attacker reads it on Q-Day. The year of Q-Day does not matter, because the recording was made long before and no later upgrade can change it. The year of the new signatures does not matter either, because signatures do not hide the session key. A program that is content with one upgraded end is wrong in every game: it calls sessions safe that still used the old key exchange.',
      createGame: () => createWhatQDayOpensGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 6 answers, for example <code>return [True, False, False, True, False, False]</code>.',
    classroom: {
      steps: [
        'Run the starter without changing it. Draw the four sites and write the year of the new key exchange next to each.',
        'For one game, write next to each session which key exchange it used. Decide your six answers before you change the program.',
        'Finish the program and compare your measured success with your prediction.',
        'Change the solution so that one upgraded end is enough. Find a session that it gets wrong and say which site was late.',
        'The organization can move one site’s upgrade two years earlier. Choose the site and explain which recorded sessions would then have been protected.',
      ],
      handIn: 'Hand in your program, the exported results and your answers to the last two steps.',
    },
  });
}
