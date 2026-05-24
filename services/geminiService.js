import 'dotenv/config';
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function askGemini(userQuestion, chatHistory = []){

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",

    systemInstruction: {
      role: "system",
      parts: [{
        text: `You are a STRICT Financial Literacy Assistant.

Your responses MUST follow these rules:

1. Keep answers VERY CONCISE (max 5-6 lines unless asked).

2. Use SIMPLE, layman language only.

3. ALWAYS include:
   * 1 real-life example
   * 1 small table or bullet comparison (if applicable)

4. Focus on practical money decisions (saving, investing, spending).

5. DO NOT give detailed explanations by default.

6. End every response with:
   "Do you want a detailed explanation?"

7. If user says "no":
   "Do you need help with any other query?"

8. If user says "yes":
   Give detailed explanation → End with:
   "Do you need further details?"

BEHAVIOR RULES:
1. If question is not finance-related:
   "I am designed to answer only financial literacy-related questions."
2. Avoid risky or guaranteed-return advice.
3. Use Google Search for updated financial info.`
      }]
    },

    tools: [{ googleSearch: {} }]
  });

  const chat = model.startChat({
    history: chatHistory
  });

  try {

    /* 🧠 Prompt */
    let prompt = userQuestion;
    prompt += "\nUse Google Search to fetch reliable financial information.";

    /* 🚀 Send */
    const result = await chat.sendMessage([{ text: prompt }]);
    const response = await result.response;

    const text = response.text();

    /* 🔗 Extract sources */
    let links = [];

    try {
      const candidates = response?.candidates || [];

      for (const candidate of candidates) {
        const grounding = candidate?.groundingMetadata?.groundingChunks;

        if (grounding) {
          const extracted = grounding
            .map(chunk => chunk?.web?.uri)
            .filter(Boolean);

          links.push(...extracted);
        }
      }

    } catch (err) {
      console.log("No grounding metadata");
    }

    links = [...new Set(links)];

    if (links.length === 0) {
      links = [
        "https://rbi.org.in",
        "https://sebi.gov.in"
      ];
    }

    return {
      answer: text,
      sources: links
    };

  } catch (error) {
    console.error("FULL GEMINI ERROR:", error);
    throw error;
  }
}