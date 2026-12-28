"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import unittest
from collections import Counter

from kit_checks import ROOT, FrameChecks, oracle, run_game

SCENES = json.loads((ROOT / "fixtures" / "scenes.json").read_text(encoding="utf-8"))["scenes"]


class HarvestVaultTests(FrameChecks, unittest.TestCase):
    EXERCISE = "what-q-day-opens"
    SOLUTION = STARTER = "what_q_day_opens.py"
    # This program thinks that one upgraded end is enough for the hybrid key exchange.
    CONTROL = ("hybrid_since = max(", "hybrid_since = min(")
    WRONG_ITEMS = (1, 0, "True", None, [True])

    def test_scenes_worked_out_by_hand_are_reproduced(self):
        for one in SCENES:
            with self.subTest(one["why"]):
                scene = one["scene"]
                self.assertEqual([outcome.answer for outcome in oracle.run(scene)], one["read"])
                self.assertEqual([reading[0] for reading in oracle.readings(scene)], one["read"])
                game = oracle.create_game(self.EXERCISE, scene)
                self.assertEqual(self.program()(run_game.open_oracle(game)[0]), one["read"])

    def test_every_scene_makes_sense_and_all_answers_are_equally_likely(self):
        careless = {
            "one upgraded end is enough": self.program(*self.CONTROL),
            "new signatures protect the session too": self.program('site["key_exchange_upgrade"]', 'min(site["key_exchange_upgrade"], site["signature_upgrade"])'),
            "only the sender counts": self.program(', upgrade[session["to"]]', ", 0"),
            "only the receiver counts": self.program('upgrade[session["from"]], ', "0, "),
            "an upgrade before Q-Day protects everything": self.program('session["year"] <', 'info["q_day"] <'),
        }
        answers = Counter()
        for _ in range(3000):
            scene = oracle.draw_scene()
            names = {site["name"]: site for site in scene["sites"]}
            self.assertEqual(list(names), oracle.SITES)
            for site in scene["sites"]:
                self.assertTrue(2027 <= site["key_exchange_upgrade"] <= 2036 < scene["q_day"] <= 2046)
                self.assertTrue(2027 <= site["signature_upgrade"] <= 2036)
            for session in scene["sessions"]:
                self.assertTrue(session["from"] != session["to"] and 2026 <= session["year"] <= 2036)
            right = tuple(reading[0] for reading in oracle.readings(scene))
            game = oracle.create_game(self.EXERCISE, scene)
            for name, program in careless.items():
                self.assertNotEqual(tuple(program(run_game.open_oracle(game)[0])), right, name)
            answers[right] += 1
        # C(6,2) + C(6,3) + C(6,4) = 50 lists, 60 games each on average. 8 is about one deviation.
        self.assertEqual(len(answers), 50)
        self.assertTrue(all(10 < count < 125 for count in answers.values()))

    def test_the_group_is_a_safe_prime_group_and_the_search_finds_every_exponent(self):
        def is_prime(number):
            return number > 1 and all(number % divisor for divisor in range(2, int(number**0.5) + 1))

        self.assertTrue(is_prime(oracle.P) and is_prime(oracle.ORDER))
        self.assertEqual(pow(oracle.G, oracle.ORDER, oracle.P), 1)
        for exponent in (0, 1, 2, 2896, 2897, 123457, oracle.ORDER - 1):
            self.assertEqual(oracle.solve_discrete_log(pow(oracle.G, exponent, oracle.P)), exponent)

    def test_the_two_ends_agree_on_the_lattice_secret_and_nobody_else_does(self):
        x = [0, 1] + [0] * 254
        self.assertEqual(oracle.multiply([0] * 255 + [1], x), [3328] + [0] * 255)  # x^255 * x = -1
        self.assertEqual(oracle.multiply([3328] * 256, [1] + [0] * 255), [3328] * 256)
        for _ in range(10):
            public, secret = oracle.kem_keys()
            ciphertext, shared = oracle.kem_encapsulate(public)
            self.assertEqual(oracle.kem_decapsulate(secret, ciphertext), shared)
            self.assertNotEqual(oracle.kem_decapsulate(oracle.kem_keys()[1], ciphertext), shared)

    def test_the_attacker_reads_a_classical_session_and_not_a_hybrid_one(self):
        message = "A message that is longer than one block of thirty-two bytes, with an é.".encode()
        for _ in range(5):
            self.assertEqual(oracle.attack(oracle.send(message, "classical")), message)
            self.assertIsNone(oracle.attack(oracle.send(message, "hybrid")))


if __name__ == "__main__":
    unittest.main()
