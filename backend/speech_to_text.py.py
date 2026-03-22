import whisper

model = whisper.load_model("small")

result = model.transcribe("uploads/voice.mp4")

print("Recognized text:", result["text"])
