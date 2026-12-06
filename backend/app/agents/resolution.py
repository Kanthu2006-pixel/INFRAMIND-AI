def recommend(category: str, diagnostic: dict) -> dict:
    return {"requiresApproval": category == "software", "requiresPhysicalInspection": category == "hardware", "steps": diagnostic.get("suggestedSteps", []), "advisoryOnly": True}
