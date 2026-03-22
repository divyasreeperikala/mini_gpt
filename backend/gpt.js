import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function getGPTReply(userText) {
  const chatCompletion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",

    messages: [
      {
        
  role: "system",
  content: `
You are a STUDENT NOTES GENERATOR.

Rules:
- Generate COMPLETE notes for the topic
- Cover ALL important subtopics
- Do NOT summarize
- Do NOT skip sections
- Use clear headings, sub-headings and bullet points
- Explain each point briefly
- End with a short conclusion

The notes should be suitable for EXAM PREPARATION.
`


      },
      {
        role: "user",
        content: userText,
      },
    ],
    max_tokens: 900,
  });

  return chatCompletion.choices[0].message.content;
}
