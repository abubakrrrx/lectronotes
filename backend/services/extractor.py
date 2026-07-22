from sentence_transformers import SentenceTransformer
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
import numpy as np

model = None

def load_model():
    global model
    if model is None:
        print("Loading Sentence-BERT...")
        model = SentenceTransformer("all-MiniLM-L6-v2")
    return model

def extract_key_concepts(text: str, n_concepts: int = 10) -> list:
    m = load_model()
    sentences = [s.strip() for s in text.split(".") if len(s.strip()) > 20]

    if len(sentences) < 2:
        return sentences

    embeddings = m.encode(sentences)
    mean_vec = np.mean(embeddings, axis=0)
    scores = [np.dot(e, mean_vec) /
              (np.linalg.norm(e) * np.linalg.norm(mean_vec))
              for e in embeddings]

    ranked = sorted(zip(scores, sentences), reverse=True)
    return [s for _, s in ranked[:n_concepts]]

def cluster_into_sections(text: str, n_sections: int = 5) -> dict:
    m = load_model()
    sentences = [s.strip() for s in text.split(".") if len(s.strip()) > 20]

    if len(sentences) < n_sections:
        return {"Section 1": sentences}

    embeddings = m.encode(sentences)
    kmeans = KMeans(n_clusters=n_sections, random_state=42, n_init=10)
    labels = kmeans.fit_predict(embeddings)

    sections = {}
    for i in range(n_sections):
        section_sentences = [sentences[j]
                           for j, l in enumerate(labels) if l == i]
        if section_sentences:
            sections[f"Topic {i+1}"] = section_sentences

    return sections

def get_pca_data(text: str) -> dict:
    m = load_model()
    sentences = [s.strip() for s in text.split(".") if len(s.strip()) > 20][:30]
    embeddings = m.encode(sentences)

    pca = PCA(n_components=2)
    reduced = pca.fit_transform(embeddings)

    return {
        "x": reduced[:, 0].tolist(),
        "y": reduced[:, 1].tolist(),
        "labels": [s[:40] + "..." for s in sentences]
    }