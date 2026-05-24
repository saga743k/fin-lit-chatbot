import express from "express";
import 'dotenv/config';
import multer from "multer";
import { askGemini } from "./services/geminiService.js";

const app = express();
const upload = multer();

/* Middleware */
app.use(express.json());
app.use(express.static("public"));

/* Health check */
app.get("/", (req, res) => {
  res.send("SAP Chatbot Server is Running 🚀");
});

/* CHAT ROUTE */
app.post("/chat", upload.single("image"), async (req, res) => {

  try {

    // ✅ Read FormData correctly
    const message = req.body.message;

    const history =
    typeof req.body.history === "string"
    ? JSON.parse(req.body.history)
    : (req.body.history || []);

    const sources = req.body.sources
      ? JSON.parse(req.body.sources)
      : [];

    const blacklist = req.body.blacklist
      ? JSON.parse(req.body.blacklist)
      : [];

    // ✅ Optional image support
    const imageBase64 = req.file
      ? req.file.buffer.toString("base64")
      : null;

    // ✅ Validation
    if (!message && !imageBase64) {
      return res.status(400).json({
        error: "Message or image is required"
      });
    }

    // 🚀 Call Gemini
    const result = await askGemini(
      message,
      history,
      sources,
      blacklist,
      imageBase64 // (safe even if your service ignores it)
    );

    res.json({
      answer: result.answer,
      sources: result.sources || []
    });

  } catch (error) {

    console.error("SERVER ERROR:", error);

    res.status(500).json({
      error: "Internal Server Error",
      details: error.message
    });

  }

});

/* Port */
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {

  console.log("===================================");
  console.log("SAP AI Assistant Server Started");
  console.log("KEY LOADED:", process.env.GEMINI_API_KEY ? "YES" : "NO");
  console.log(`Running on http://localhost:${PORT}`);
  console.log("===================================");

});