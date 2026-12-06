def evaluate(outcome: str, evidence: str) -> dict:
    if not evidence.strip():
        return {"outcome": "inconclusive", "summary": "No verification evidence was supplied."}
    if outcome == "verified":
        return {"outcome": "verified", "summary": "Simulated follow-up evidence was recorded; no real endpoint action occurred."}
    return {"outcome": outcome, "summary": "Issue remains open for follow-up based on recorded simulated evidence."}
