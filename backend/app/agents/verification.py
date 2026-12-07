def evaluate(outcome: str, evidence: str) -> dict:
    if not evidence.strip():
        return {"outcome": "inconclusive", "summary": "No verification evidence was supplied."}
    if outcome == "verified":
        return {"outcome": "verified", "summary": "Simulated follow-up evidence was recorded; no real endpoint action occurred."}
    if outcome == "failed":
        return {"outcome": outcome, "summary": f"Simulated verification failed: {evidence.strip()}"}
    return {"outcome": outcome, "summary": f"Verification was inconclusive: {evidence.strip()}"}
