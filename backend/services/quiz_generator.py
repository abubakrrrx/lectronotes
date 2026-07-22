def generate_quiz(concepts: list) -> list:
    quiz = []
    for i, concept in enumerate(concepts[:5]):
        quiz.append({
            "question": f"What is the main idea of: '{concept[:80]}'?",
            "options": [
                concept[:60],
                "Distractor option A",
                "Distractor option B",
                "Distractor option C"
            ],
            "answer": 0
        })
    return quiz

def generate_flashcards(concepts: list) -> list:
    flashcards = []
    for i, concept in enumerate(concepts[:8]):
        flashcards.append({
            "front": f"Concept {i+1}",
            "back": concept
        })
    return flashcards
