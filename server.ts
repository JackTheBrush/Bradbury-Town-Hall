import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DailyHeadline,
  HeadlineCategory,
  HeadlineSource,
  HeadlinesResponse,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.join(__dirname, 'data');
const HEADLINES_CACHE_FILE = path.join(DATA_DIR, 'headlines-cache.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadHeadlinesCache(): Record<string, HeadlinesResponse> {
  ensureDataDir();
  if (!fs.existsSync(HEADLINES_CACHE_FILE)) {
    return {};
  }
  try {
    const raw = fs.readFileSync(HEADLINES_CACHE_FILE, 'utf-8');
    return JSON.parse(raw) as Record<string, HeadlinesResponse>;
  } catch {
    return {};
  }
}

function saveHeadlinesCache(cache: Record<string, HeadlinesResponse>): void {
  ensureDataDir();
  fs.writeFileSync(HEADLINES_CACHE_FILE, JSON.stringify(cache, null, 2));
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function decodeXmlText(raw: string): string {
  return raw
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, '')
    .trim();
}

interface ParsedRssItem {
  title: string;
  description: string;
  link: string;
  pubDate: string;
}

function parseRssItems(xml: string, limit = 2): ParsedRssItem[] {
  const items: ParsedRssItem[] = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
  for (const block of itemMatches) {
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const title = decodeXmlText(titleMatch?.[1] ?? '');
    const description = decodeXmlText(descMatch?.[1] ?? '');
    const link = decodeXmlText(linkMatch?.[1] ?? '');
    const pubDate = decodeXmlText(dateMatch?.[1] ?? '');

    if (title && link) {
      items.push({ title, description, link, pubDate });
    }
    if (items.length >= limit) break;
  }
  return items;
}

async function fetchLiveDailyHeadlines(today: string): Promise<HeadlinesResponse> {
  const feeds: Array<{ category: HeadlineCategory; url: string; fallbackNote: string }> = [
    {
      category: 'UK Politics',
      url: 'https://feeds.bbci.co.uk/news/politics/rss.xml',
      fallbackNote: 'Key Westminster development shaping Conservative opposition strategy and UK policy.',
    },
    {
      category: 'Markets & Economy',
      url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
      fallbackNote: 'Major economic and corporate indicator tracked for free-market and business impact.',
    },
    {
      category: 'International',
      url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
      fallbackNote: 'Global political story relevant to British sovereignty, alliances, and Western commentary.',
    },
  ];

  const collected: DailyHeadline[] = [];
  const groundingSources: HeadlineSource[] = [];

  const responses = await Promise.all(
    feeds.map(async (feed) => {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'BradburyTownHall/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) {
        throw new Error(`Feed request failed (${res.status}) for ${feed.category}`);
      }
      const xml = await res.text();
      return { feed, items: parseRssItems(xml, 2) };
    })
  );

  let idx = 1;
  for (const { feed, items } of responses) {
    for (const item of items) {
      const pubIso = item.pubDate ? new Date(item.pubDate).toISOString().slice(0, 10) : today;
      const source: HeadlineSource = { title: 'BBC News', uri: item.link };
      groundingSources.push({ title: item.title, uri: item.link });
      collected.push({
        id: `${today}-${idx++}`,
        category: feed.category,
        title: item.title,
        summary: item.description || item.title,
        outlet: 'BBC News',
        publishedDate: pubIso,
        relevanceNote: feed.fallbackNote,
        sources: [source],
      });
    }
  }

  if (collected.length === 0) {
    throw new Error('No live news items returned from RSS feeds.');
  }

  // Optional Gemini commentary enrichment if API key has available quota
  const ai = getGeminiClient();
  if (ai) {
    try {
      const prompt = `For these 6 real news headlines today (${today}), write a 1-sentence conservative & free-market Town Hall angle for each id.
Headlines: ${JSON.stringify(collected.map((h) => ({ id: h.id, title: h.title, category: h.category })))}`;
      const gemRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          abortSignal: AbortSignal.timeout(4500),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              notes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    relevanceNote: { type: Type.STRING },
                  },
                  required: ['id', 'relevanceNote'],
                },
              },
            },
            required: ['notes'],
          },
        },
      });
      const parsed = JSON.parse((gemRes.text ?? '{}').trim()) as {
        notes?: Array<{ id: string; relevanceNote: string }>;
      };
      for (const note of parsed.notes ?? []) {
        const target = collected.find((h) => h.id === note.id);
        if (target && note.relevanceNote) {
          target.relevanceNote = note.relevanceNote;
        }
      }
    } catch {
      // Keep real RSS headlines with their default category relevanceNote if Gemini quota is exhausted
    }
  }

  return {
    date: today,
    generatedAt: new Date().toISOString(),
    headlines: collected,
    groundingSources,
  };
}

async function createServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, date: getTodayDateString() });
  });

  app.get('/api/headlines', async (req, res) => {
    const today = getTodayDateString();
    const forceRefresh = req.query.refresh === '1';
    const cache = loadHeadlinesCache();

    if (!forceRefresh && cache[today] && cache[today].headlines.length > 0) {
      res.json(cache[today]);
      return;
    }

    try {
      const fresh = await fetchLiveDailyHeadlines(today);
      cache[today] = fresh;
      saveHeadlinesCache(cache);
      res.json(fresh);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch daily news headlines.';
      res.status(502).json({ error: message, date: today });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bradbury Town Hall server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
