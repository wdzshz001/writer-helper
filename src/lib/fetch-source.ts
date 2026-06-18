import * as cheerio from 'cheerio';

export interface FetchedSource {
  text: string;
  source: 'url' | 'manual' | 'model-knowledge';
}

async function fetchOneUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CreatorHelper/1.0)' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const html = await response.text();
    const $ = cheerio.load(html);
    $('script, style, nav, footer, header, .sidebar, .nav, .menu, .advertisement').remove();
    const text = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 8000);
    return text.length >= 50 ? text : null;
  } catch {
    return null;
  }
}

export async function fetchSource(
  url?: string,
  manualText?: string
): Promise<FetchedSource> {
  // Priority 1: User-provided text
  if (manualText?.trim()) {
    return { text: manualText.slice(0, 8000), source: 'manual' };
  }

  // Priority 2: Fetch from URL(s) — combine all successful fetches
  if (url?.trim()) {
    const urls = url.split('|').map((u) => u.trim()).filter(Boolean);
    const texts: string[] = [];
    for (const u of urls) {
      const text = await fetchOneUrl(u);
      if (text) texts.push(text);
    }
    if (texts.length > 0) {
      const combined = texts.join('\n\n---\n\n');
      return { text: combined.slice(0, 12000), source: 'url' };
    }
    // All URLs failed, fall through
  }

  // Priority 3: Rely on model's training data
  return { text: '', source: 'model-knowledge' };
}
