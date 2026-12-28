def predict(scenario) -> list[bool]:
    info = scenario.info()
    print("Q-Day:", info["q_day"])
    for site in info["sites"]:
        print(site["name"], "| key exchange:", site["key_exchange_upgrade"], "| signatures:", site["signature_upgrade"])

    answers = []
    for session in info["sessions"]:
        print(session["name"], "|", session["year"], "|", session["from"], "to", session["to"])
        # TODO: which key exchange did this session use when it was recorded?
        # For now this says that the attacker reads everything.
        answers.append(True)

    # One answer for each session, in this order: True if the attacker reads it on Q-Day.
    return answers
