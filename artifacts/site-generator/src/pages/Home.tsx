import React, { useCallback, useState } from 'react';
import { useLocation } from 'wouter';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, Sparkles, FileText, FileImage, FileCode2, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useCreateSite } from '@workspace/api-client-react';

const STAGES = [
  { id: 1, label: "Reading file", detail: "Extracting content from your document..." },
  { id: 2, label: "Analyzing content", detail: "AI is understanding your document structure..." },
  { id: 3, label: "Designing sections", detail: "Creating pages, headings and layout..." },
  { id: 4, label: "Generating website", detail: "Building your full website structure..." },
  { id: 5, label: "Finalizing", detail: "Polishing and saving your site..." },
];

function fileIcon(type: string) {
  if (type.startsWith("image/")) return <FileImage className="w-6 h-6" />;
  if (type.includes("pdf")) return <FileText className="w-6 h-6 text-red-500" />;
  if (type.includes("word") || type.includes("docx")) return <FileText className="w-6 h-6 text-blue-500" />;
  if (type.includes("csv") || type.includes("spreadsheet")) return <FileSpreadsheet className="w-6 h-6 text-green-500" />;
  return <FileCode2 className="w-6 h-6" />;
}

function isBinaryFile(file: File) {
  const binaryTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ];
  const binaryExts = [".pdf", ".docx", ".doc"];
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  return binaryTypes.includes(file.type) || binaryExts.includes(ext);
}

export default function Home() {
  const [, setLocation] = useLocation();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStage, setCurrentStage] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const createSite = useCreateSite();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploadedFile(file);
    setIsAnalyzing(true);
    setCurrentStage(1);

    try {
      let fileContent: string;
      let fileType = file.type;

      if (file.type.startsWith("image/")) {
        // Read images as base64 data URL
        fileContent = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      } else if (isBinaryFile(file)) {
        // DOCX / PDF: upload to server for text extraction
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await fetch("/api/upload/parse", {
          method: "POST",
          body: formData,
        });
        if (!uploadRes.ok) {
          const err = await uploadRes.json();
          throw new Error(err.error || "Failed to parse file on server");
        }
        const parsed = await uploadRes.json();
        fileContent = parsed.extractedText;
        fileType = parsed.fileType || file.type;
      } else {
        // Plain text, CSV, JSON, Markdown, HTML — read client-side
        fileContent = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsText(file);
        });
      }

      setCurrentStage(2);

      const response = await fetch("/api/sites/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          fileType,
          fileContent,
        }),
      });

      if (!response.body) throw new Error("No response body");

      setCurrentStage(3);

      const streamReader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedJson = "";
      let chunkCount = 0;

      while (true) {
        const { value, done } = await streamReader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (dataStr === "[DONE]") continue;
            try {
              const data = JSON.parse(dataStr);
              if (data.content) {
                accumulatedJson += data.content;
                chunkCount++;
                if (chunkCount === 5) setCurrentStage(4);
              }
            } catch (_) {}
          }
        }
      }

      setCurrentStage(5);

      let parsedStructure: any;
      try {
        // Strip any leading/trailing noise
        const jsonMatch = accumulatedJson.match(/\{[\s\S]*\}/);
        parsedStructure = JSON.parse(jsonMatch ? jsonMatch[0] : accumulatedJson);
      } catch (_) {
        parsedStructure = {
          name: file.name.split(".")[0],
          description: "A website generated from " + file.name,
          sections: [
            { id: "s1", type: "hero", title: "Welcome", content: "This site was generated from " + file.name, visible: true, order: 0 },
            { id: "s2", type: "about", title: "About", content: "Learn more about what's inside this document.", visible: true, order: 1 },
          ],
          controls: { primaryColor: "#4f46e5", fontFamily: "Inter", layout: "modern", darkMode: false },
        };
      }

      const newSite = await createSite.mutateAsync({
        data: {
          name: parsedStructure.name || file.name.split(".")[0],
          description: parsedStructure.description || "Generated via AI",
          sourceFileName: file.name,
          sourceFileType: fileType,
          sections: parsedStructure.sections || [],
          controls: parsedStructure.controls || { primaryColor: "#4f46e5", fontFamily: "Inter", layout: "modern", darkMode: false },
        },
      });

      setLocation(`/sites/${newSite.id}`);
    } catch (e: any) {
      console.error(e);
      alert("Failed to generate site: " + (e.message || "Unknown error"));
      setIsAnalyzing(false);
      setCurrentStage(0);
    }
  }, [createSite, setLocation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 15 * 1024 * 1024,
    multiple: false,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/msword": [".doc"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "text/csv": [".csv"],
      "application/json": [".json"],
      "text/html": [".html"],
      "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp"],
    },
  });

  return (
    <AppLayout>
      <div className="h-full flex flex-col items-center justify-center p-8 relative overflow-hidden hero-gradient">
        {/* Decorative gradient blobs */}
        <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-primary/10 blur-3xl pointer-events-none -z-0" />
        <div className="absolute -bottom-24 -left-24 w-[400px] h-[400px] rounded-full bg-violet-500/10 blur-3xl pointer-events-none -z-0" />
        <div className="absolute top-1/2 left-1/3 w-[300px] h-[300px] rounded-full bg-indigo-400/8 blur-2xl pointer-events-none -z-0" />

        <AnimatePresence mode="wait">
          {!isAnalyzing ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, filter: "blur(4px)" }}
              className="w-full max-w-3xl flex flex-col items-center relative z-10"
            >
              <div className="text-center mb-10 space-y-4">
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold border border-primary/20 shadow-sm shadow-primary/10"
                >
                  <Sparkles className="w-4 h-4 animate-pulse" /> AI Website Generator
                </motion.div>
                <h1 className="text-5xl md:text-6xl font-black text-foreground leading-[1.08] tracking-tight">
                  Turn any file into a{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-violet-500 to-indigo-500">
                    beautiful website
                  </span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
                  Upload a PDF, Word doc, CSV, text file, or image. AI analyzes the content and generates a fully structured, customizable website in seconds.
                </p>

                {/* Social proof row */}
                <div className="flex items-center justify-center gap-6 pt-2">
                  {[{ icon: "⚡", label: "Instant generation" }, { icon: "🎨", label: "Live customization" }, { icon: "📦", label: "Export ready" }].map(item => (
                    <div key={item.label} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dropzone */}
              <div
                {...getRootProps()}
                className={`
                  w-full border-2 border-dashed rounded-3xl cursor-pointer transition-all duration-300
                  flex flex-col items-center justify-center text-center
                  ${isDragActive
                    ? "border-primary bg-primary/8 scale-[1.02] shadow-2xl shadow-primary/20 p-14"
                    : "border-border/70 bg-card/70 backdrop-blur-md hover:border-primary/40 hover:bg-card/90 shadow-xl p-12"
                  }
                `}
              >
                <input {...getInputProps()} />
                <motion.div
                  animate={{ rotate: isDragActive ? 12 : 0, scale: isDragActive ? 1.1 : 1 }}
                  className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-5 shadow-lg transition-colors ${isDragActive ? "bg-primary text-primary-foreground shadow-primary/30" : "bg-gradient-to-br from-primary/15 to-violet-500/15 text-primary"}`}
                >
                  <UploadCloud className="w-10 h-10" />
                </motion.div>
                <h3 className="text-2xl font-bold mb-1.5">
                  {isDragActive ? "✨ Drop it here!" : "Drop your file here"}
                </h3>
                <p className="text-sm text-muted-foreground mb-5">or click to browse from your computer</p>
                <div className="flex flex-wrap justify-center gap-2 mb-6">
                  {[
                    { ext: "PDF", color: "text-red-500 bg-red-50 border-red-200" },
                    { ext: "DOCX", color: "text-blue-500 bg-blue-50 border-blue-200" },
                    { ext: "TXT", color: "text-gray-500 bg-gray-50 border-gray-200" },
                    { ext: "MD", color: "text-purple-500 bg-purple-50 border-purple-200" },
                    { ext: "CSV", color: "text-green-500 bg-green-50 border-green-200" },
                    { ext: "JSON", color: "text-amber-500 bg-amber-50 border-amber-200" },
                    { ext: "JPG", color: "text-pink-500 bg-pink-50 border-pink-200" },
                    { ext: "PNG", color: "text-indigo-500 bg-indigo-50 border-indigo-200" },
                  ].map(({ ext, color }) => (
                    <span key={ext} className={`px-3 py-1 rounded-full text-xs font-bold border ${color}`}>
                      .{ext.toLowerCase()}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="px-10 py-3.5 bg-gradient-to-r from-primary to-violet-600 text-white font-bold rounded-2xl shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 hover:-translate-y-0.5 transition-all text-sm"
                >
                  Browse Files
                </button>
                <p className="text-xs text-muted-foreground/70 mt-4">Max 15MB · Your file is processed securely 🔒</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center w-full max-w-md relative z-10"
            >
              {/* File badge */}
              {uploadedFile && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 px-5 py-3 bg-card border border-border rounded-2xl mb-6 shadow-md"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    {fileIcon(uploadedFile.type)}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-foreground truncate max-w-[220px]">{uploadedFile.name}</p>
                    <p className="text-xs text-muted-foreground">{(uploadedFile.size / 1024).toFixed(1)} KB · Ready to analyze</p>
                  </div>
                  <div className="ml-auto w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                </motion.div>
              )}

              <div className="w-full bg-card/90 backdrop-blur-md border border-border/80 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
                {/* Background glow */}
                <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-primary/8 blur-3xl -z-0 pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center shadow-lg shadow-primary/30">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="font-black text-foreground text-base">Building your website</h2>
                      <p className="text-xs text-muted-foreground">AI is analyzing and generating — 10–30 sec</p>
                    </div>
                    <div className="ml-auto text-2xl font-black text-primary/30">
                      {Math.round((currentStage / STAGES.length) * 100)}%
                    </div>
                  </div>

                  {/* Progress bar with glow */}
                  <div className="w-full bg-muted rounded-full h-2.5 mb-7 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-primary via-violet-500 to-indigo-500"
                      style={{ boxShadow: '0 0 12px rgba(99,102,241,0.7)' }}
                      initial={{ width: "0%" }}
                      animate={{ width: `${(currentStage / STAGES.length) * 100}%` }}
                      transition={{ duration: 0.6, ease: "easeInOut" }}
                    />
                  </div>

                  {/* Stage list */}
                  <div className="space-y-2.5">
                    {STAGES.map((stage) => {
                      const isDone = currentStage > stage.id;
                      const isActive = currentStage === stage.id;
                      return (
                        <motion.div
                          key={stage.id}
                          initial={{ opacity: 0.3 }}
                          animate={{ opacity: isActive || isDone ? 1 : 0.3 }}
                          className={`flex items-center gap-3 rounded-xl px-3 py-2 transition-colors ${isActive ? 'bg-primary/8 border border-primary/15' : ''}`}
                        >
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                            isDone ? "bg-emerald-500 text-white shadow-sm shadow-emerald-300"
                            : isActive ? "bg-primary text-primary-foreground shadow-md shadow-primary/40"
                            : "bg-muted text-muted-foreground/40"
                          }`}>
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : isActive ? (
                              <motion.div
                                className="w-2.5 h-2.5 rounded-full bg-white"
                                animate={{ scale: [1, 1.4, 1] }}
                                transition={{ repeat: Infinity, duration: 0.8 }}
                              />
                            ) : (
                              <span className="text-xs font-bold">{stage.id}</span>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className={`text-sm font-semibold ${isActive ? "text-foreground" : isDone ? "text-muted-foreground/60 line-through" : "text-muted-foreground/40"}`}>
                              {stage.label}
                            </p>
                            {isActive && (
                              <p className="text-xs text-primary/70 mt-0.5">{stage.detail}</p>
                            )}
                          </div>
                          {isDone && <span className="text-emerald-500 text-xs font-semibold">Done ✓</span>}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
