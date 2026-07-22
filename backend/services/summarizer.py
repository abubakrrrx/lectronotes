from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

tokenizer = None
model = None

def load_summarizer():
    global tokenizer, model
    if model is None:
        print("Loading BART summarizer...")
        tokenizer = AutoTokenizer.from_pretrained("facebook/bart-large-cnn")
        model = AutoModelForSeq2SeqLM.from_pretrained("facebook/bart-large-cnn")
    return tokenizer, model

def summarize_text(text: str) -> str:
    tok, mod = load_summarizer()

    max_chunk = 800
    words = text.split()
    chunks = [" ".join(words[i:i+max_chunk])
              for i in range(0, len(words), max_chunk)]

    summaries = []
    for chunk in chunks:
        if len(chunk.split()) > 30:
            inputs = tok(chunk, return_tensors="pt",
                        max_length=1024, truncation=True)
            output = mod.generate(
                inputs["input_ids"],
                max_length=150,
                min_length=30,
                length_penalty=2.0,
                num_beams=4
            )
            summary = tok.decode(output[0], skip_special_tokens=True)
            summaries.append(summary)

    return " ".join(summaries) if summaries else text[:500]
