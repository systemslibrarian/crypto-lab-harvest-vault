"""The Harvest Vault game: recorded sessions, upgrades on different dates, and a later Q-Day.

Your job is to predict which recorded sessions the attacker reads on Q-Day.

This file is a separate Python version of the game on the page. Every session here is a real, tiny
handshake: Diffie-Hellman in a 24-bit group, and after the upgrade also a small Ring-LWE key
encapsulation (KEM). The attacker gets only the recorded bytes and really solves the
Diffie-Hellman part. Python's standard library has no AES, so messages are sealed with HMAC-SHA-256.

All of this is far too small or too simple for real use. It is made to be attacked.
"""

import hashlib
import hmac
import secrets

from labkit.scenario import Game, Outcome, Round, draw_answers, shuffled, yes_or_no

EXERCISES = ("what-q-day-opens",)
SESSIONS = ["S1", "S2", "S3", "S4", "S5", "S6"]
SITES = ["Main", "North", "South", "West"]
LEAST = 2  # at least this many sessions are read, and at least this many are not
FIRST_YEAR, LAST_YEAR = 2026, 2036  # sessions and upgrades fall in these years, Q-Day comes later

RULES = yes_or_no("session", "True if the attacker reads the session on Q-Day, False if not.",
                  "that the attacker reads it", "that the attacker cannot read it")


# ---------- Diffie-Hellman in a 24-bit group ----------

P = 16776899  # a safe prime: (P - 1) / 2 is prime too
G = 4
ORDER = (P - 1) // 2


def dh_key():
    private = 2 + secrets.randbelow(ORDER - 2)
    return private, pow(G, private, P)


STEP = 2897  # a little more than the square root of ORDER
BABY_STEPS = {pow(G, small, P): small for small in range(STEP)}
GIANT_STEP = pow(G, -STEP, P)


def solve_discrete_log(public):
    """Find the private exponent behind a recorded public value (baby steps and giant steps)."""
    for giant in range(STEP):
        if public in BABY_STEPS:
            return giant * STEP + BABY_STEPS[public]
        public = public * GIANT_STEP % P
    return None


# ---------- A small Ring-LWE KEM: polynomials with 256 coefficients modulo 3329 and x^256 = -1 ----------

N, Q = 256, 3329


def add(a, b, sign=1):
    return [(x + sign * y) % Q for x, y in zip(a, b)]


def multiply(a, b):
    """Multiply through one big whole number. Every coefficient has 4 bytes, so nothing runs over."""
    big = [int.from_bytes(b"".join((x % Q).to_bytes(4, "little") for x in poly), "little") for poly in (a, b)]
    raw = (big[0] * big[1]).to_bytes(8 * N, "little")
    whole = [int.from_bytes(raw[4 * i:4 * i + 4], "little") for i in range(2 * N)]
    return add(whole[:N], whole[N:], -1)


def small_poly():
    """Coefficients from -2 to 2: two random bits minus two random bits."""
    return [(r & 1) + (r >> 1 & 1) - (r >> 2 & 1) - (r >> 3 & 1) for r in secrets.token_bytes(N)]


def kem_keys():
    a, secret = [secrets.randbelow(Q) for _ in range(N)], small_poly()
    return (a, add(multiply(a, secret), small_poly())), secret


def kem_encapsulate(public):
    a, b = public
    shared = secrets.token_bytes(N // 8)
    r = small_poly()
    bits = [(shared[i // 8] >> i % 8 & 1) * (Q // 2) for i in range(N)]
    return (add(multiply(a, r), small_poly()), add(add(multiply(b, r), small_poly()), bits)), shared


def kem_decapsulate(secret, ciphertext):
    u, v = ciphertext
    noisy = add(v, multiply(u, secret), -1)
    bits = sum(1 << i for i, value in enumerate(noisy) if Q / 4 < value < 3 * Q / 4)
    return bits.to_bytes(N // 8, "little")


# ---------- One session ----------

def _keystream(key, size):
    return b"".join(hmac.digest(key, b"stream" + block.to_bytes(4, "big"), "sha256") for block in range(size // 32 + 1))[:size]


def session_key(mode, dh_secret, kem_secret=b""):
    return hmac.digest(b"harvest-vault kit " + mode.encode(), dh_secret.to_bytes(4, "big") + kem_secret, hashlib.sha256)


def send(message, mode):
    """Run one handshake and send one message. Return what the attacker records: public values and sealed bytes."""
    (alice, alice_public), (bob, bob_public) = dh_key(), dh_key()
    recording = {"mode": mode, "alice": alice_public, "bob": bob_public}
    kem_secret = b""
    if mode == "hybrid":
        recording["kem_public"], bob_kem = kem_keys()
        recording["kem_ciphertext"], kem_secret = kem_encapsulate(recording["kem_public"])
        if kem_decapsulate(bob_kem, recording["kem_ciphertext"]) != kem_secret:
            raise RuntimeError("The two sides did not agree on a key. Run again.")
    key = session_key(mode, pow(bob_public, alice, P), kem_secret)
    body = bytes(x ^ y for x, y in zip(message, _keystream(key, len(message))))
    return {**recording, "body": body, "tag": hmac.digest(key, b"tag" + body, "sha256")}


def attack(recording):
    """Q-Day: solve the Diffie-Hellman part from the recorded bytes, build the key, and try to open the message."""
    exponent = solve_discrete_log(recording["alice"])
    dh_secret = pow(recording["bob"], exponent, P)
    # The KEM secret was never sent. The attacker has nothing better than zeros in its place.
    kem_secret = bytes(N // 8) if recording["mode"] == "hybrid" else b""
    key = session_key(recording["mode"], dh_secret, kem_secret)
    if not hmac.compare_digest(recording["tag"], hmac.digest(key, b"tag" + recording["body"], "sha256")):
        return None
    return bytes(x ^ y for x, y in zip(recording["body"], _keystream(key, len(recording["body"]))))


# ---------- Drawing the scenario ----------

def key_exchange(session, sites):
    """The hybrid key exchange is used from the year in which both ends have it."""
    return "hybrid" if session["year"] >= max(sites[session[end]]["key_exchange_upgrade"] for end in ("from", "to")) else "classical"


def readings(scene):
    """For every session: the right answer, and what four careless rules say."""
    sites = {site["name"]: site for site in scene["sites"]}
    result = []
    for session in scene["sessions"]:
        year = session["year"]
        first, second = (sites[session[end]]["key_exchange_upgrade"] for end in ("from", "to"))
        any_upgrade = [min(sites[session[end]]["key_exchange_upgrade"], sites[session[end]]["signature_upgrade"]) for end in ("from", "to")]
        result.append((year < max(first, second), year < min(first, second), year < first, year < second, year < max(any_upgrade)))
    return result


def _random_year(low=FIRST_YEAR):
    return low + secrets.randbelow(LAST_YEAR - low + 1)


def draw_scene():
    """Draw the answers first, then sites and sessions that have them and that catch every careless rule."""
    answers = draw_answers(len(SESSIONS), LEAST)
    while True:
        sites = [{"name": name, "key_exchange_upgrade": _random_year(FIRST_YEAR + 1), "signature_upgrade": _random_year(FIRST_YEAR + 1)}
                 for name in SITES]
        by_name = {site["name"]: site for site in sites}
        possible = [{"year": year, "from": one, "to": other} for year in range(FIRST_YEAR, LAST_YEAR + 1)
                    for one in SITES for other in SITES if one != other]
        choices = {True: [], False: []}
        for session in possible:
            choices[key_exchange(session, by_name) == "classical"].append(session)
        if not choices[False]:
            continue
        sessions = [{"name": name, **secrets.choice(choices[answer])} for name, answer in zip(SESSIONS, answers)]
        scene = {"q_day": LAST_YEAR + 1 + secrets.randbelow(10), "sites": sites, "sessions": sessions}
        columns = list(zip(*readings(scene)))
        if all(column != columns[0] for column in columns[1:]):
            return scene


# ---------- Running it ----------

def run(scene):
    """Send every session, record it, and let the attacker work on the recordings."""
    sites = {site["name"]: site for site in scene["sites"]}
    outcomes = []
    for session in scene["sessions"]:
        mode = key_exchange(session, sites)
        message = f"Fictional message {secrets.token_hex(8)} in session {session['name']}".encode()
        read = attack(send(message, mode)) == message
        ends = f"{session['name']} was sent in {session['year']} from {session['from']} to {session['to']}"
        late = [site for site in (session["from"], session["to"]) if sites[site]["key_exchange_upgrade"] > session["year"]]
        if read:
            why = f"{ends}, before {' and '.join(late)} had the hybrid key exchange. The attacker solved the recorded key exchange and read the message."
        else:
            why = f"{ends}, when both ends had the hybrid key exchange. The attacker solved the classical half, but the key without the lattice half was refused."
        outcomes.append(Outcome(read, why))
    return outcomes


def create_game(exercise, scene=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    scene = scene or draw_scene()
    return Game(RULES, Round(scene, [f"session {session['name']}" for session in scene["sessions"]], lambda: run(scene)))
