import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { sitesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import JSZip from "jszip";
import {
  AnalyzeFileBody,
  CreateSiteBody,
  UpdateSiteBody,
  RegenerateSiteSectionBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/sites", async (_req: Request, res: Response) => {
  const sites = await db.select().from(sitesTable).orderBy(sitesTable.createdAt);
  res.json(sites.map(s => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  })));
});

router.post("/sites", async (req: Request, res: Response) => {
  const body = CreateSiteBody.parse(req.body);
  const [site] = await db.insert(sitesTable).values({
    name: body.name,
    description: body.description,
    sourceFileName: body.sourceFileName,
    sourceFileType: body.sourceFileType,
    sections: body.sections as any,
    controls: body.controls as any,
  }).returning();
  res.status(201).json({
    ...site,
    createdAt: site.createdAt.toISOString(),
    updatedAt: site.updatedAt.toISOString(),
  });
});

router.get("/sites/analyze", (_req: Request, res: Response) => {
  res.status(405).json({ error: "Use POST" });
});

router.post("/sites/analyze", async (req: Request, res: Response) => {
  const body = AnalyzeFileBody.parse(req.body);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const isImage = body.fileType.startsWith("image/");
  const fileDescription = isImage
    ? `An image file named "${body.fileName}"`
    : `A ${body.fileType} file named "${body.fileName}" with content:\n\n${body.fileContent.substring(0, 8000)}`;

  const messages: any[] = [
    {
      role: "system",
      content: `You are an expert web designer and content strategist. When given a file, you analyze its content and generate a structured website plan as JSON. You must respond ONLY with valid JSON, no markdown, no explanation.`,
    },
    {
      role: "user",
      content: isImage
        ? [
            {
              type: "text",
              text: `Analyze this image file and generate a website structure for it. Return a JSON object with this exact structure (no markdown):
{
  "name": "Website name based on the content",
  "description": "Brief description of the website",
  "controls": {
    "primaryColor": "#6366f1",
    "fontFamily": "Inter",
    "layout": "modern",
    "darkMode": false
  },
  "sections": [
    {
      "id": "section-1",
      "type": "hero",
      "title": "Section Title",
      "content": "Section content text...",
      "visible": true,
      "order": 1
    }
  ]
}

Include 4-7 relevant sections. Types available: hero, about, features, contact, gallery, testimonials, faq, footer, custom.`,
            },
            {
              type: "image_url",
              image_url: { url: body.fileContent },
            },
          ]
        : `Analyze this file and generate a website structure for it. Return a JSON object with this exact structure (no markdown):
{
  "name": "Website name based on the content",
  "description": "Brief description of the website",
  "controls": {
    "primaryColor": "#6366f1",
    "fontFamily": "Inter",
    "layout": "modern",
    "darkMode": false
  },
  "sections": [
    {
      "id": "section-1",
      "type": "hero",
      "title": "Section Title",
      "content": "Section content text...",
      "visible": true,
      "order": 1
    }
  ]
}

File content: ${fileDescription}

Include 4-7 relevant sections. Types available: hero, about, features, contact, gallery, testimonials, faq, footer, custom. Make the content rich and specific to the uploaded file.`,
    },
  ];

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages,
      stream: true,
    });

    let fullResponse = "";

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, fullResponse })}\n\n`);
    res.end();
  } catch (error: any) {
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

router.get("/sites/:id", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, id));
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  res.json({
    ...site,
    createdAt: site.createdAt.toISOString(),
    updatedAt: site.updatedAt.toISOString(),
  });
});

router.put("/sites/:id", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const body = UpdateSiteBody.parse(req.body);

  const updateData: any = { updatedAt: new Date() };
  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.sections !== undefined) updateData.sections = body.sections;
  if (body.controls !== undefined) updateData.controls = body.controls;

  const [site] = await db.update(sitesTable).set(updateData).where(eq(sitesTable.id, id)).returning();
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  res.json({
    ...site,
    createdAt: site.createdAt.toISOString(),
    updatedAt: site.updatedAt.toISOString(),
  });
});

router.delete("/sites/:id", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await db.delete(sitesTable).where(eq(sitesTable.id, id)).returning();
  if (result.length === 0) {
    res.status(404).json({ error: "Site not found" });
    return;
  }
  res.status(204).end();
});

router.get("/sites/:id/export", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, id));
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }

  const sections = (site.sections as any[]).filter((s: any) => s.visible !== false);
  const controls = site.controls as any;

  const primaryColor = controls.primaryColor || "#6366f1";
  const fontFamily = controls.fontFamily || "Inter";
  const isDark = controls.darkMode || false;
  const layout = controls.layout || "modern";

  const bgColor = isDark ? "#0f172a" : "#ffffff";
  const textColor = isDark ? "#f1f5f9" : "#1e293b";
  const mutedColor = isDark ? "#94a3b8" : "#64748b";
  const cardBg = isDark ? "#1e293b" : "#f8fafc";
  const borderColor = isDark ? "#334155" : "#e2e8f0";

  const layoutClass = layout === "bold" ? "font-weight:900" : layout === "minimal" ? "letter-spacing:0.05em" : "";

  const googleFont = fontFamily === "Playfair Display" ? "Playfair+Display" : fontFamily === "Montserrat" ? "Montserrat" : fontFamily === "Roboto" ? "Roboto" : "Inter";

  const sectionToHtml = (section: any, idx: number): string => {
    const isHero = section.type === "hero";
    const isFeatures = section.type === "features";
    const isFooter = section.type === "footer";

    if (isHero) {
      return `<section style="background:linear-gradient(135deg,${primaryColor}22,${primaryColor}44);padding:100px 40px;text-align:center;">
  <h1 style="font-size:3rem;font-weight:800;color:${textColor};margin-bottom:1rem;">${section.title}</h1>
  <p style="font-size:1.2rem;color:${mutedColor};max-width:600px;margin:0 auto 2rem;">${(section.content || "").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>")}</p>
  <a href="#about" style="display:inline-block;background:${primaryColor};color:#fff;padding:14px 36px;border-radius:8px;text-decoration:none;font-weight:600;">Learn More</a>
</section>`;
    }
    if (isFeatures) {
      const items = (section.content || "").split("\n").filter(Boolean);
      const cards = items.slice(0, 6).map((item: string, i: number) => `<div style="background:${cardBg};border:1px solid ${borderColor};border-radius:12px;padding:24px;flex:1;min-width:240px;max-width:340px;"><h3 style="color:${primaryColor};margin:0 0 8px;">${i + 1}. ${item.substring(0, 60)}</h3></div>`).join("");
      return `<section style="padding:80px 40px;background:${bgColor};">
  <h2 style="text-align:center;font-size:2rem;font-weight:700;color:${textColor};margin-bottom:3rem;">${section.title}</h2>
  <div style="display:flex;flex-wrap:wrap;gap:24px;justify-content:center;">${cards || `<p style="color:${mutedColor};">${(section.content || "").substring(0, 400)}</p>`}</div>
</section>`;
    }
    if (isFooter) {
      return `<footer style="background:${isDark ? "#0f172a" : "#1e293b"};color:#94a3b8;text-align:center;padding:40px;">
  <p>${section.title}</p>
  <p style="font-size:0.85rem;margin-top:8px;">${(section.content || "").substring(0, 200)}</p>
</footer>`;
    }
    const altBg = idx % 2 === 0 ? bgColor : cardBg;
    return `<section id="${section.id}" style="padding:80px 40px;background:${altBg};">
  <div style="max-width:800px;margin:0 auto;">
    <h2 style="font-size:2rem;font-weight:700;color:${textColor};margin-bottom:1.5rem;">${section.title}</h2>
    <p style="font-size:1rem;line-height:1.8;color:${mutedColor};">${(section.content || "").replace(/\n/g, "<br/>")}</p>
  </div>
</section>`;
  };

  const navLinks = sections
    .filter((s: any) => s.type !== "footer")
    .slice(0, 5)
    .map((s: any) => `<a href="#${s.id}" style="color:${mutedColor};text-decoration:none;font-size:0.9rem;font-weight:500;">${s.title}</a>`)
    .join("");

  const sectionsHtml = sections.map(sectionToHtml).join("\n\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="${site.description}" />
  <title>${site.name}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=${googleFont}:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'${fontFamily}',sans-serif;background:${bgColor};color:${textColor};${layoutClass}}
    nav{position:sticky;top:0;z-index:100;background:${bgColor}cc;backdrop-filter:blur(12px);border-bottom:1px solid ${borderColor};padding:16px 40px;display:flex;align-items:center;justify-content:space-between;}
    nav strong{color:${primaryColor};font-size:1.1rem}
    nav .links{display:flex;gap:24px}
    @media(max-width:640px){nav .links{display:none}.hero h1{font-size:2rem!important}section{padding:60px 20px!important}}
    a:hover{opacity:0.8}
  </style>
</head>
<body>
  <nav>
    <strong>${site.name}</strong>
    <div class="links">${navLinks}</div>
  </nav>
  ${sectionsHtml}
</body>
</html>`;

  const zip = new JSZip();
  zip.file("index.html", html);
  zip.file("README.txt", `${site.name}\n${site.description}\n\nGenerated by AI Website Generator\n\nOpen index.html in your browser to view the website.`);

  const zipBuffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  const safeName = site.name.replace(/[^a-z0-9]/gi, "-").toLowerCase();

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName}.zip"`);
  res.send(zipBuffer);
});

router.post("/sites/:id/regenerate", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id);
  const body = RegenerateSiteSectionBody.parse(req.body);

  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, id));
  if (!site) {
    res.status(404).json({ error: "Site not found" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const section = (site.sections as any[]).find((s: any) => s.id === body.sectionId);

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content: "You are a website copywriter. Generate compelling section content based on instructions. Return only the content text, no JSON, no formatting markers.",
        },
        {
          role: "user",
          content: `Website: "${site.name}" - ${site.description}
Section type: ${section?.type || "custom"}
Section title: ${section?.title || body.sectionId}
Current content: ${section?.content || ""}
Context: ${body.context || ""}

Instruction: ${body.instruction}

Generate new content for this section. Be specific, engaging, and professional.`,
        },
      ],
      stream: true,
    });

    let fullResponse = "";

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, fullResponse })}\n\n`);
    res.end();
  } catch (error: any) {
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;
