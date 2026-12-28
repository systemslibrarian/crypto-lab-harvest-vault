def predict(scenario) -> list[bool]:
    info = scenario.info()
    # Only the new key exchange protects the key of a session. New signatures do not.
    upgrade = {site["name"]: site["key_exchange_upgrade"] for site in info["sites"]}

    answers = []
    for session in info["sessions"]:
        # Both ends must know the hybrid key exchange, so the later of the two upgrades counts.
        hybrid_since = max(upgrade[session["from"]], upgrade[session["to"]])
        # The recording keeps the protection that the session had on the day it was sent.
        # It does not matter that every upgrade is finished before Q-Day.
        answers.append(session["year"] < hybrid_since)
    return answers
