// import express from "express";
// import multer from "multer";
// import dotenv from "dotenv";
// import fs from "fs";
// import path from "path";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// dotenv.config();

// const app = express();
// const port = process.env.PORT || 5000;

// // Configure Gemini API client
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // NOTE: do NOT choose a specific model here yet.
// // We'll list models to find one your key supports.

// const upload = multer({ dest: "uploads/" });

// // --- New: list models available to this API key
// app.get("/models", async (req, res) => {
//   try {
//     const models = await genAI.listModels();
//     // Send compact info so it's easy to read in Postman/Browser
//     const compact = models.map((m) => ({
//       name: m.name || m.model || m.id || "<no-name>",
//       displayName: m.displayName || null,
//       description: m.description || null,
//       // If SDK exposes capabilities or supported methods, include them:
//       multimodal: m.supportsMultimodal || m.multimodal || null,
//       // raw object for inspection
//       raw: m,
//     }));
//     res.json(compact);
//   } catch (err) {
//     console.error("listModels error:", err);
//     res.status(500).json({ error: err.message || String(err) });
//   }
// });

// // --- File analyze route (keeps your earlier flow, but allow selecting model at runtime)
// app.post("/analyze", upload.single("file"), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ error: "No file uploaded" });

//     const filePath = req.file.path;
//     const fileName = req.file.originalname;
//     const mimeType = req.file.mimetype;
//     const modelId = req.body.model || "auto"; // pass model name in form-data if you want

//     console.log(`Processing file: ${fileName} (${mimeType}), requested model: ${modelId}`);

//     const fileBuffer = fs.readFileSync(filePath);
//     const filePart = {
//       inlineData: {
//         data: fileBuffer.toString("base64"),
//         mimeType: mimeType,
//       },
//     };

//     const prompt = `
// You are a smart document identifier.
// Given an uploaded document (PDF or image), analyze its contents and return ONLY JSON
// with a single key "suggested_name". If not sure, set value to "not sure".

// Examples:
// { "suggested_name": "Payslip" }
// { "suggested_name": "Driver License" }
// { "suggested_name": "not sure" }
// `;

//     // If user passed a model name via the form-data (key "model") use it,
//     // otherwise we'll attempt a default below.
//     let chosenModel = modelId;
//     if (modelId === "auto") {
//       // Try a safe generic model id as fallback (this might still fail if key doesn't allow it).
//       // We'll try a couple of common aliases; but the real way is: call /models and pick one.
//       chosenModel = "gemini-2.5-flash"; // fallback — might not exist for your key
//     }

//     // Use the SDK's getGenerativeModel and generateContent call
//     const model = genAI.getGenerativeModel({ model: chosenModel });
//     const result = await model.generateContent([prompt, filePart]);
//     const responseText = result.response?.text?.() ?? JSON.stringify(result);

//     // Clean up uploaded file
//     fs.unlinkSync(filePath);

//     res.json({
//       file: fileName,
//       model: chosenModel,
//       result: responseText,
//     });
//   } catch (error) {
//     console.error("Analyze error:", error);
//     res.status(500).json({ error: error.message || String(error) });
//   }
// });

// app.listen(port, () => console.log(`🚀 Server running on port ${port}`));
/////////////////////////////////multiple file upload///////////////////////////////
// import express from "express";
// import multer from "multer";
// import dotenv from "dotenv";
// import fs from "fs";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// dotenv.config();

// const app = express();
// const port = process.env.PORT || 5000;

// // Configure Gemini API client
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// const upload = multer({ dest: "uploads/" });

// // --- File analyze route (multi-file version)
// app.post("/analyze", upload.array("files", 10), async (req, res) => {
//   try {
//     if (!req.files || req.files.length === 0) {
//       return res.status(400).json({ error: "No files uploaded" });
//     }

//     const modelId = req.body.model || "gemini-2.5-flash";
//     const model = genAI.getGenerativeModel({ model: modelId });

//     const prompt = `
// You are a smart document identifier.
// Given an uploaded document (PDF or image), analyze its contents and return ONLY JSON
// with a single key "suggested_name". If not sure, set value to "not sure".

// Examples:
// { "suggested_name": "Payslip" }
// { "suggested_name": "Driver License" }
// { "suggested_name": "not sure" }
// `;

//     // Process each file
//     const results = [];
//     for (const file of req.files) {
//       console.log(`Processing file: ${file.originalname} (${file.mimetype})`);

//       const fileBuffer = fs.readFileSync(file.path);
//       const filePart = {
//         inlineData: {
//           data: fileBuffer.toString("base64"),
//           mimeType: file.mimetype,
//         },
//       };

//       const result = await model.generateContent([prompt, filePart]);
//       let responseText = result.response?.text?.() ?? "";

//       // Clean up Markdown fences like ```json
//       responseText = responseText.replace(/```json|```/g, "").trim();

//       // Try to parse Gemini's JSON
//       let parsed;
//       try {
//         parsed = JSON.parse(responseText);
//       } catch {
//         parsed = { suggested_name: "not sure" };
//       }

//       results.push({
//         file: file.originalname,
//         result: parsed,
//       });

//       // Delete temp file
//       fs.unlinkSync(file.path);
//     }

//     res.json({
//       model: modelId,
//       results,
//     });
//   } catch (error) {
//     console.error("Analyze error:", error);
//     res.status(500).json({ error: error.message || String(error) });
//   }
// });

// app.listen(port, () => console.log(`🚀 Server running on port ${port}`));

/////////// with predifines naming patterns /////////////////////
import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import fs from "fs";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());

// Configure Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const upload = multer({ dest: "uploads/" });

// Utility for date formatting
function formatDate() {
  const now = new Date();
  const month = now.toLocaleString("en-US", { month: "short" }); // Nov
  const year = now.getFullYear();
  return `${month}${year}`; // Nov2025
}

function formatPeriod() {
  const now = new Date();
  const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
  const prevMonth = String(now.getMonth()).padStart(2, "0");
  const year = now.getFullYear();
  return `${year}-${prevMonth}_to_${year}-${currentMonth}`;
}

// Hardcoded bank templates
function generateFileName(bank, client, docType) {
  const date = formatDate();
  const period = formatPeriod();
  const ref = "App123";

  switch (bank.toLowerCase()) {
    case "westpac":
      return `${client}_${docType}_${period}.pdf`;
    case "nab":
      return `${client}_${docType}_${date}_${ref}.pdf`;
    default:
      // Default: ANZ
      return `${client}_${docType}_${date}.pdf`;
  }
}

// --- Route: Rename using Gemini ---
app.post("/rename", upload.array("files", 10), async (req, res) => {
  try {
    const { clientName, bank = "ANZ" } = req.body;
    if (!clientName) return res.status(400).json({ error: "clientName is required" });

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files uploaded" });
    }

    const modelId = "gemini-2.5-flash";
    const model = genAI.getGenerativeModel({ model: modelId });

    const prompt = `
You are a document classifier for mortgage files.
Your job is to identify what type of document this is.
Possible document types include: Payslip, Bank Statement, ID, Tax Return.
If unclear, respond { "suggested_name": "not sure" }.
Return ONLY JSON in this format:
{ "suggested_name": "<DocType>" }
`;

    const results = [];
    for (const file of req.files) {
      const fileBuffer = fs.readFileSync(file.path);
      const filePart = {
        inlineData: {
          data: fileBuffer.toString("base64"),
          mimeType: file.mimetype,
        },
      };

      const result = await model.generateContent([prompt, filePart]);
      let responseText = result.response?.text?.() ?? "";
      responseText = responseText.replace(/```json|```/g, "").trim();

      let parsed;
      try {
        parsed = JSON.parse(responseText);
      } catch {
        parsed = { suggested_name: "not sure" };
      }

      const docType = parsed.suggested_name || "not sure";
      const newName = generateFileName(bank, clientName.replace(/\s+/g, ""), docType);

      results.push({
        file: file.originalname,
        docType,
        newName,
      });

      fs.unlinkSync(file.path); // cleanup
    }

    res.json({
      bank,
      client: clientName,
      model: modelId,
      results,
    });
  } catch (error) {
    console.error("Rename error:", error);
    res.status(500).json({ error: error.message || String(error) });
  }
});

app.listen(port, () => console.log(`🚀 Server running on port ${port}`));
