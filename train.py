from backend.services.quality_scorer import train_model
import matplotlib.pyplot as plt

print("Starting LectroNotes ANN Training...")
history, accuracy = train_model()

# plot training curves
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4))

ax1.plot(history.history["accuracy"],     label="Train Accuracy")
ax1.plot(history.history["val_accuracy"], label="Val Accuracy")
ax1.set_title("Model Accuracy")
ax1.set_xlabel("Epoch")
ax1.set_ylabel("Accuracy")
ax1.legend()

ax2.plot(history.history["loss"],     label="Train Loss")
ax2.plot(history.history["val_loss"], label="Val Loss")
ax2.set_title("Model Loss")
ax2.set_xlabel("Epoch")
ax2.set_ylabel("Loss")
ax2.legend()

plt.tight_layout()
plt.savefig("backend/models/training_curves.png")
plt.show()
print(f"\nFinal Accuracy: {accuracy*100:.2f}%")
print("Training curves saved!")