import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getSafeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. AI Book Syllabus & Table of Contents Architect
  app.post('/api/ai/outline-book', async (req: Request, res: Response) => {
    try {
      const title = getSafeString(req.body?.title, 200);
      const subject = getSafeString(req.body?.subject, 300);
      const audienceLevel = getSafeString(req.body?.audienceLevel, 100) || 'Undergraduate';
      const approach = getSafeString(req.body?.approach, 200) || 'Concept-first with worked examples';
      const existingDescription = getSafeString(req.body?.existingDescription, 1500);
      const rawCount = Number(req.body?.chapterCount);
      const chapterCount = Number.isFinite(rawCount) ? Math.min(Math.max(Math.round(rawCount), 3), 16) : 8;

      if (!subject && !title) {
        res.status(400).json({ error: 'Please provide a book title or subject area.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Design a complete, rigorous textbook syllabus for:`,
        `Book Title: ${title || subject}`,
        `Subject / Scope: ${subject || title}`,
        `Target Audience: ${audienceLevel}`,
        `Pedagogical Approach: ${approach}`,
        `Requested Body Chapters: ${chapterCount}`,
        existingDescription ? `Author Notes / Existing Synopsis: ${existingDescription}` : '',
        `Ensure progressive scaffolding from foundational definitions to advanced synthesis, with concrete Bloom's-taxonomy learning objectives, core concepts, and real-world case studies for each chapter.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior university press acquisitions editor and instructional designer. Produce structured, publication-grade textbook syllabi.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              synopsis: {
                type: Type.STRING,
                description: 'Concise 2-3 sentence catalog description of the textbook.',
              },
              chapters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    learningObjectives: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    keyConcepts: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    suggestedCaseStudy: { type: Type.STRING },
                    targetWords: { type: Type.INTEGER },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate textbook syllabus.';
      console.error('Error in /api/ai/outline-book:', message);
      res.status(500).json({ error: message });
    }
  });

  // 2. AI Chapter Outliner
  app.post('/api/ai/outline-chapter', async (req: Request, res: Response) => {
    try {
      const bookTitle = getSafeString(req.body?.bookTitle, 200);
      const discipline = getSafeString(req.body?.discipline, 100);
      const audienceLevel = getSafeString(req.body?.audienceLevel, 100) || 'Undergraduate';
      const chapterTitle = getSafeString(req.body?.chapterTitle, 200);
      const chapterTopic = getSafeString(req.body?.chapterTopic, 1000);
      const depth = getSafeString(req.body?.depth, 60) || 'Standard Academic';
      const includeExamples = Boolean(req.body?.includeExamples ?? true);
      const includeExercises = Boolean(req.body?.includeExercises ?? true);

      if (!chapterTitle && !chapterTopic) {
        res.status(400).json({ error: 'Provide a chapter title or topic focus to generate an outline.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = [
        `Create a detailed, teachable chapter outline for a textbook.`,
        `Book: ${bookTitle || 'Academic Textbook'} (${discipline || 'General'}, ${audienceLevel})`,
        `Chapter Title: ${chapterTitle}`,
        chapterTopic ? `Chapter Focus & Prerequisites: ${chapterTopic}` : '',
        `Depth: ${depth}`,
        `Include worked examples: ${includeExamples ? 'Yes' : 'No'}`,
        `Include end-of-chapter review questions: ${includeExercises ? 'Yes' : 'No'}`,
        `Produce 4 to 6 structured sections with clear subpoints, pedagogical block recommendations (definition, example, case-study, theorem, warning, equation, or none), suggested figures/diagrams, and review questions.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an experienced textbook author and instructional architect. Output structured chapter outlines ready to convert into textbook prose.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subtitle: { type: Type.STRING },
              learningObjectives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    pedagogicalBlock: { type: Type.STRING },
                    keyPoints: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                },
              },
              suggestedFigures: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              reviewQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate chapter outline.';
      console.error('Error in /api/ai/outline-chapter:', message);
      res.status(500).json({ error: message });
    }
  });

  // 3. AI Pedagogical Material Generator (Worked Examples, Quizzes, Case Studies, Section Drafts, Glossary)
  app.post('/api/ai/generate-material', async (req: Request, res: Response) => {
    try {
      const materialType = getSafeString(req.body?.materialType, 60) || 'expand-section';
      const bookTitle = getSafeString(req.body?.bookTitle, 200);
      const discipline = getSafeString(req.body?.discipline, 100);
      const audienceLevel = getSafeString(req.body?.audienceLevel, 100) || 'Undergraduate';
      const chapterTitle = getSafeString(req.body?.chapterTitle, 200);
      const contextText = getSafeString(req.body?.contextText, 6000);
      const promptHint = getSafeString(req.body?.promptHint, 1000);

      const ai = getGeminiClient();

      const directiveInstructions = `Use these exact Markdown callout fence blocks when writing textbook materials so the studio preview formats them cleanly:
:::objectives[Learning Objectives]
- ...
:::

:::definition[Key Concept: Term]
Clear formal definition...
:::

:::example[Worked Example: Title]
**Problem:** ...
**Solution:** Step-by-step derivation...
:::

:::case-study[Case Study: Title]
Real-world context and analysis...
:::

:::warning[Common Pitfall]
Misconception and correction...
:::

:::theorem[Theorem / Principle]
Formal statement and brief proof sketch...
:::

:::quiz[Check Your Understanding]
1. Question...
   - A) ...
   - B) ...
   **Answer Key:** ...
:::`;

      const typePromptMap: Record<string, string> = {
        'worked-example': `Write a thorough, step-by-step :::example[...] block relevant to this chapter, showing Problem, Given/Setup, Step-by-Step Solution, and Key Takeaway.`,
        'quiz-bank': `Write a rich :::quiz[Chapter Review & Self-Check] block with 3 conceptual multiple-choice questions and 2 short-answer synthesis questions, complete with an Answer Key and brief explanations.`,
        'case-study': `Write a realistic, grounded :::case-study[...] vignette connecting the chapter's core ideas to practical application, ending with 2 discussion prompts.`,
        'expand-section': `Draft 2-4 clear, authoritative textbook paragraphs with a section heading (## ...), integrating at least one helpful pedagogical callout block (such as :::definition or :::warning).`,
        'summary': `Write a concise End-of-Chapter Summary (## Chapter Summary) synthesizing the chapter's main arguments and takeaways as a numbered recap.`,
        'glossary-terms': `Extract or propose 5 essential key terms from this chapter topic with crisp, textbook-ready glossary definitions.`,
      };

      const taskInstruction = typePromptMap[materialType] || typePromptMap['expand-section'];

      if (materialType === 'glossary-terms') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            `Book: ${bookTitle} (${discipline}, ${audienceLevel})`,
            `Chapter: ${chapterTitle}`,
            promptHint ? `Focus: ${promptHint}` : '',
            contextText ? `Chapter Excerpt:\n${contextText}` : '',
            taskInstruction,
          ]
            .filter(Boolean)
            .join('\n\n'),
          config: {
            systemInstruction: 'You are an academic lexicographer creating precise textbook glossary entries.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                terms: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json({ glossarySuggestions: parsed.terms ?? [], markdown: '' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Book: ${bookTitle || 'Textbook'} (${discipline || 'Academic'}, ${audienceLevel})`,
          `Chapter: ${chapterTitle || 'Current Chapter'}`,
          promptHint ? `Author Request: ${promptHint}` : '',
          contextText ? `Current Chapter Draft Excerpt:\n${contextText}` : '',
          taskInstruction,
          directiveInstructions,
        ]
          .filter(Boolean)
          .join('\n\n'),
        config: {
          systemInstruction:
            'You are a distinguished textbook author writing crisp, rigorous, engaging educational prose. Output clean Markdown using the provided :::block[...] directives when appropriate. Do not wrap the entire output in a markdown code fence.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ markdown: (response.text ?? '').trim() });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate textbook material.';
      console.error('Error in /api/ai/generate-material:', message);
      res.status(500).json({ error: message });
    }
  });

  // 4. AI Smart Citation Parser
  app.post('/api/ai/parse-citation', async (req: Request, res: Response) => {
    try {
      const rawText = getSafeString(req.body?.rawText, 2500);
      if (!rawText) {
        res.status(400).json({ error: 'Paste a bibliographic reference, BibTeX snippet, or URL metadata to parse.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Parse the following raw reference or citation text into structured bibliographic fields. Generate a clean lowercase citeKey like "authorYearKeyword" (alphanumeric, underscores, or hyphens only).\n\nInput:\n${rawText}`,
        config: {
          systemInstruction: 'You are a meticulous academic research librarian parsing citations accurately without inventing missing details.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              citeKey: { type: Type.STRING },
              sourceType: { type: Type.STRING },
              authors: { type: Type.STRING },
              year: { type: Type.STRING },
              title: { type: Type.STRING },
              publication: { type: Type.STRING },
              volume: { type: Type.STRING },
              issue: { type: Type.STRING },
              pages: { type: Type.STRING },
              publisher: { type: Type.STRING },
              doiOrUrl: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse citation.';
      console.error('Error in /api/ai/parse-citation:', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FolioPress server listening on http://localhost:${PORT}`);
  });
}

startServer();
