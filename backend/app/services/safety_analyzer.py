"""Combines ML predictions and rule findings into a conservative risk level.

The result is never "safe": at best the risk is "low".
"""


def assess(prediction: dict, rule_based: dict) -> dict:
    probs = [m["probability"] for m in prediction.values()]
    top, avg = max(probs), sum(probs) / len(probs)
    score = rule_based["score"]
    votes = sum(m["label"] == "phishing" for m in prediction.values())

    if votes == len(prediction) or avg >= 0.8 or (votes >= 1 and score >= 3):
        level = "high"
    elif votes >= 1 or top >= 0.4 or score >= 3:
        level = "medium"
    else:
        level = "low"

    warnings = list(rule_based["warnings"])
    if votes and votes < len(prediction):
        warnings.append("The models disagree; treat the result with caution")
    elif votes == len(prediction):
        warnings.append("Both models classify this URL as phishing")
    if level == "low":
        warnings.append("No strong indicators found, but this does not guarantee the URL is safe")
    return {"risk_level": level, "warnings": warnings}
