// import express from "express";
// import multer from "multer";
// import fs from "fs/promises";
// import axios from "axios";
// import { GoogleAuth } from "google-auth-library";
// import dotenv from "dotenv";

// dotenv.config();

// const app = express();
// const upload = multer({
//   storage: multer.memoryStorage(),
//   limits: { fileSize: 50 * 1024 * 1024 } // 50MB
// });

// // CONFIG
// const LOCATION = process.env.VERTEX_LOCATION || "us-central1";
// const PROJECT_ID = process.env.GCP_PROJECT_ID;
// const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-1.5-pro";

// // Correct Vertex AI endpoint
// const ENDPOINT = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL_NAME}:generateContent`;

// /**
//  * Build a prompt that instructs Gemini what to do
//  */
// function buildPromptForRenaming(originalFileName) {
//   return `You are a document understanding assistant for mortgage broker files.
// Given the provided document (image or PDF), do the following:
// 1) Extract the most likely full name of the client (First and Last). If you find multiple, return the most probable.
// 2) Extract the document DATE (best-effort) in ISO format (YYYY-MM-DD). If no date, return null.
// 3) Detect the DOCUMENT_TYPE (choose from: "ID", "Passport", "PaySlip", "BankStatement", "MortgageForm", "Other").
// 4) If you can detect bank or institution name, return it (e.g. "Barclays"). Else null.
// 5) Return a SUGGESTED_FILENAME using this template (use underscores, no spaces):
//    Lastname_Firstname_DocumentType_YYYYMMDD_Bank.pdf
//    - Omit parts that are unknown (but preserve underscores where helpful).
// 6) Return results as exact JSON (no extra commentary), schema:
// {
//   "fullname": "<First Last> or null",
//   "first_name": "<First or null>",
//   "last_name": "<Last or null>",
//   "document_type": "<one of ID,Passport,PaySlip,BankStatement,MortgageForm,Other>",
//   "date_iso": "YYYY-MM-DD or null",
//   "bank": "<bank name or null>",
//   "suggested_filename": "<string>"
// }
// Original filename: "${originalFileName}"
// Return ONLY the JSON object.`;
// }

// /**
//  * Get Google access token from service account
//  */
// async function getAccessToken() {
//   const auth = new GoogleAuth({
//     scopes: ["https://www.googleapis.com/auth/cloud-platform"],
//   });
//   const client = await auth.getClient();
//   const tokenResponse = await client.getAccessToken();
//   return tokenResponse.token;
// }

// /**
//  * /rename endpoint
//  */
// app.post("/rename", upload.single("file"), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ error: "No file uploaded. Use form field 'file'." });

//     const originalName = req.file.originalname || "uploaded_doc";
//     const mimeType = req.file.mimetype || "application/pdf";
//     const b64 = req.file.buffer.toString("base64");

//     // ✅ Properly formatted Gemini request body
//     const requestBody = {
//       contents: [
//         {
//           role: "user",
//           parts: [
//             { text: buildPromptForRenaming(originalName) },
//             {
//               inline_data: {
//                 mime_type: mimeType,
//                 data: b64,
//               },
//             },
//           ],
//         },
//       ],
//     };

//     const token = await getAccessToken();

//     const response = await axios.post(ENDPOINT, requestBody, {
//       headers: {
//         Authorization: `Bearer ${token}`,
//         "Content-Type": "application/json",
//       },
//       timeout: 120000,
//     });

//     // Try to extract meaningful output text
//     let rawText = "";
//     const candidates = response.data?.candidates;
//     if (candidates && candidates[0]?.content?.parts?.[0]?.text) {
//       rawText = candidates[0].content.parts[0].text;
//     } else {
//       rawText = JSON.stringify(response.data);
//     }

//     // Try parsing Gemini output as JSON
//     let parsed;
//     try {
//       const start = rawText.indexOf("{");
//       const end = rawText.lastIndexOf("}");
//       if (start !== -1 && end !== -1) {
//         parsed = JSON.parse(rawText.slice(start, end + 1));
//       } else {
//         parsed = { rawText };
//       }
//     } catch {
//       parsed = { rawText };
//     }

//     res.json({
//       success: true,
//       parsed,
//       modelResponse: rawText,
//     });
//   } catch (err) {
//     console.error("Error /rename:", err.response?.data || err.message || err);
//     res.status(500).json({
//       error: "Internal error",
//       details: err.response?.data || err.message,
//     });
//   }
// });

// const PORT = process.env.PORT || 3000;
// app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));

// server.js
import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const PORT = process.env.PORT || 3000;

// Gemini Free endpoint
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// Build prompt
function buildPrompt(originalFileName) {
    return `You are a document understanding assistant for mortgage broker files.
Given the provided document (image or PDF), do the following:
1) Extract the most likely full name of the client (First and Last).
2) Extract the document DATE (ISO format if possible).
3) Detect the DOCUMENT_TYPE (choose one: ID, Passport, PaySlip, BankStatement, MortgageForm, Other).
4) If visible, extract the bank or institution name.
5) Suggest a filename using format:
   Lastname_Firstname_DocumentType_YYYYMMDD_Bank.pdf
Return only JSON in this schema:
{
  "fullname": "<First Last> or null",
  "first_name": "<First or null>",
  "last_name": "<Last or null>",
  "document_type": "<ID|Passport|PaySlip|BankStatement|MortgageForm|Other>",
  "date_iso": "<YYYY-MM-DD or null>",
  "bank": "<bank name or null>",
  "suggested_filename": "<string>"
}
Original filename: "${originalFileName}"
Return ONLY the JSON object, no extra commentary.`;
}

// API endpoint
app.post("/rename", upload.single("file"), async (req, res) => {
    try {
        if (!req.file)
            return res.status(400).json({ error: "No file uploaded. Use form field 'file'." });

        const originalName = req.file.originalname;
        const mimeType = req.file.mimetype;
        const base64 = req.file.buffer.toString("base64");

        const prompt = buildPrompt(originalName);

        // Gemini request body (AI Studio format)
        const body = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": "Describe this document in JSON format"
                        }
                    ]
                }
            ]
        }


        const response = await axios.post(GEMINI_ENDPOINT, body, {
            headers: {
                "Content-Type": "application/json"
            }
            ,
            timeout: 120000,
        });

        const modelText =
            response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

        let parsed;
        try {
            const start = modelText.indexOf("{");
            const end = modelText.lastIndexOf("}");
            parsed = JSON.parse(modelText.slice(start, end + 1));
        } catch (err) {
            return res.status(200).json({
                success: false,
                message: "Could not parse JSON. Raw output attached.",
                rawModelOutput: modelText,
            });
        }

        res.status(200).json({ success: true, parsed });
    } catch (err) {
        console.error("Error /rename:", err.response?.data || err.message);
        res.status(500).json({
            error: "Internal error",
            details: err.response?.data || err.message,
        });
    }
});

app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
