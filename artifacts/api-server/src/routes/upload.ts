import { Router, type IRouter, type Request, type Response } from "express";
import multer from "multer";
import path from "path";

const router: IRouter = Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
      "text/markdown",
      "text/csv",
      "application/json",
      "text/html",
    ];
    const allowedExt = [".pdf", ".docx", ".doc", ".txt", ".md", ".csv", ".json", ".html"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(file.mimetype) || allowedExt.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
});

router.post("/upload/parse", upload.single("file"), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: "No file provided" });
    return;
  }

  const { originalname, mimetype, buffer } = req.file;
  const ext = path.extname(originalname).toLowerCase();

  try {
    let extractedText = "";

    if (mimetype === "application/pdf" || ext === ".pdf") {
      const pdfParse = (await import("pdf-parse")).default;
      const data = await pdfParse(buffer);
      extractedText = data.text;
    } else if (
      mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      ext === ".docx"
    ) {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else {
      extractedText = buffer.toString("utf-8");
    }

    if (!extractedText || extractedText.trim().length === 0) {
      res.status(422).json({ error: "Could not extract text from this file. It may be empty or image-based." });
      return;
    }

    res.json({
      fileName: originalname,
      fileType: mimetype,
      extractedText: extractedText.substring(0, 50000),
      charCount: extractedText.length,
    });
  } catch (err: any) {
    res.status(500).json({ error: `Failed to parse file: ${err.message}` });
  }
});

export default router;
