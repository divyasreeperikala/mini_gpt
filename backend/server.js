import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { exec } from "child_process";
import fs from "fs";
import { getGPTReply } from "./gpt.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// 📁 Upload setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

/* =====================================================
   🎤 AUDIO UPLOAD → FFMPEG → WHISPER (ONCE, CLEAN)
   ===================================================== */
app.post("/upload-audio", upload.single("audio"), (req, res) => {
  const inputPath = req.file.path;
  const wavPath = inputPath.replace(path.extname(inputPath), ".wav");

  // 1️⃣ Convert audio to clean WAV (16kHz, mono)
  exec(
    `ffmpeg -y -i "${inputPath}" -ar 16000 -ac 1 "${wavPath}"`,
    (ffmpegErr) => {
      if (ffmpegErr) {
        console.error("FFmpeg error:", ffmpegErr);
        return res.json({ text: "" });
      }

      // 2️⃣ Run Whisper ONLY ONCE on final WAV
      exec(
        `python speech_to_text.py "${wavPath}"`,
        (whisperErr, stdout) => {
          if (whisperErr) {
            console.error("Whisper error:", whisperErr);
            return res.json({ text: "" });
          }

          const transcription = stdout.trim();
          console.log("Transcription:", transcription);

          // 🛑 Guard: ignore garbage / partial text
          if (!transcription || transcription.length < 3) {
            return res.json({ text: "" });
          }

          res.json({ text: transcription });

          // 🧹 Optional cleanup
          fs.unlink(inputPath, () => {});
          fs.unlink(wavPath, () => {});
        }
      );
    }
  );
});

/* =====================================================
   🤖 GPT ROUTE (UNCHANGED)
   ===================================================== */
app.post("/ask-gpt", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length < 3) {
      return res.json({
        reply: "I could not clearly hear the lecture. Please try again.",
      });
    }

    const reply = await getGPTReply(text);
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "GPT failed" });
  }
});

app.listen(5000, () => {
  console.log("Backend running on http://localhost:5000");
});
