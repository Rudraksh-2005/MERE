import { queryAll, queryOne } from './db';

export interface ShopperDiscoveryInput {
  personality: string[];
  interests: string[];
  needOrPrompt: string;
  budgetMaxInr: number;
  occasion?: string;
}

interface RawProductRow {
  id: string;
  brand_id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  price_inr: number;
  compare_at_inr: number | null;
  description: string;
  why_it_exists: string;
  materials: string;
  craft_origin: string;
  craft_tags: string;
  variants: string;
  personality_tags: string;
  interest_tags: string;
  occasion_tags: string;
  art_theme: string;
  image_url: string | null;
  stock: number;
  rating: number;
  reviews_count: number;
  brand_name: string;
  brand_slug: string;
  origin_city: string;
  origin_state: string;
  brand_tagline: string;
  accent_color: string;
  aesthetic_tags: string;
  values_badges: string;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

async function callLLM(systemPrompt: string, userPrompt: string): Promise<{ provider: 'gemini' | 'openai'; text: string } | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
          }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { provider: 'gemini', text };
      }
    } catch {
      // fall through
    }
  }

  if (openaiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          temperature: 0.4,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.choices?.[0]?.message?.content;
        if (text) return { provider: 'openai', text };
      }
    } catch {
      // fall through
    }
  }

  return null;
}

export async function discoverForShopper(input: ShopperDiscoveryInput) {
  const rows = await queryAll<RawProductRow>(
    `SELECT p.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.origin_state,
            b.tagline as brand_tagline, b.accent_color, b.aesthetic_tags, b.values_badges
     FROM products p
     JOIN brands b ON p.brand_id = b.id
     WHERE p.stock > 0 AND b.verification_status = 'verified'`
  );

  // Optional LLM Intent Extraction grounded strictly in catalog
  let llmKeywords: string[] = [];
  let llmProvider: 'gemini' | 'openai' | 'mere-semantic-engine' = 'mere-semantic-engine';
  let llmEditorialNote: string | null = null;
  let llmCapsuleName: string | null = null;

  const catalogSummary = rows.map((r) => ({
    id: r.id,
    name: r.name,
    brand: r.brand_name,
    city: r.origin_city,
    category: r.category,
    price_inr: r.price_inr,
    materials: r.materials,
  }));

  const llmRes = await callLLM(
    `You are MERÉ Scout, an expert AI brand scout for independent brands worldwide.
Given a shopper's profile and the verified catalog JSON, return JSON with:
{ "capsuleName": string, "editorialNote": string, "extractedKeywords": string[], "topProductReasons": Record<string, string> }
Only reference product IDs from the provided catalog.`,
    JSON.stringify({ shopper: input, catalog: catalogSummary })
  );

  let llmReasons: Record<string, string> = {};
  if (llmRes) {
    try {
      const parsed = JSON.parse(llmRes.text);
      llmProvider = llmRes.provider;
      llmKeywords = Array.isArray(parsed.extractedKeywords) ? parsed.extractedKeywords : [];
      llmEditorialNote = parsed.editorialNote || null;
      llmCapsuleName = parsed.capsuleName || null;
      llmReasons = parsed.topProductReasons || {};
    } catch {
      // ignore malformed JSON
    }
  }

  const promptTokens = tokenize(`${input.needOrPrompt || ''} ${llmKeywords.join(' ')}`);
  const personalityLower = input.personality.map((s) => s.toLowerCase());
  const interestsLower = input.interests.map((s) => s.toLowerCase());
  const occasionLower = (input.occasion || '').toLowerCase();

  const scored = rows.map((row) => {
    const pTags: string[] = JSON.parse(row.personality_tags || '[]');
    const iTags: string[] = JSON.parse(row.interest_tags || '[]');
    const oTags: string[] = JSON.parse(row.occasion_tags || '[]');
    const craftTags: string[] = JSON.parse(row.craft_tags || '[]');
    const aestheticTags: string[] = JSON.parse(row.aesthetic_tags || '[]');
    const valuesBadges: string[] = JSON.parse(row.values_badges || '[]');

    let score = 42;
    const reasons: string[] = [];

    const pMatches = pTags.filter((t) => personalityLower.includes(t.toLowerCase()));
    if (pMatches.length > 0) {
      score += pMatches.length * 14;
      reasons.push(`resonates with your ${pMatches.slice(0, 2).join(' & ')} sensibility`);
    }

    const iMatches = iTags.filter((t) =>
      interestsLower.some((ui) => t.toLowerCase().includes(ui) || ui.includes(t.toLowerCase()))
    );
    if (iMatches.length > 0) {
      score += iMatches.length * 13;
      reasons.push(`crafted for ${iMatches.slice(0, 2).join(' and ')} enthusiasts`);
    }

    if (occasionLower && oTags.some((o) => o.toLowerCase().includes(occasionLower))) {
      score += 10;
      reasons.push(`tailored for ${input.occasion}`);
    }

    const searchable = [
      row.name,
      row.subtitle,
      row.category,
      row.description,
      row.why_it_exists,
      row.materials,
      row.craft_origin,
      row.brand_name,
      row.origin_city,
      ...craftTags,
      ...aestheticTags,
      ...pTags,
      ...iTags,
    ]
      .join(' ')
      .toLowerCase();

    const matchedKeywords = promptTokens.filter((tok) => searchable.includes(tok));
    if (matchedKeywords.length > 0) {
      score += Math.min(24, matchedKeywords.length * 7);
      reasons.push(`matches your intent around "${matchedKeywords.slice(0, 3).join(', ')}"`);
    }

    const withinBudget = row.price_inr <= input.budgetMaxInr;
    if (withinBudget) {
      const ratio = row.price_inr / Math.max(input.budgetMaxInr, 1);
      score += ratio > 0.35 ? 12 : 8;
    } else {
      const overBy = (row.price_inr - input.budgetMaxInr) / Math.max(input.budgetMaxInr, 1);
      score -= Math.min(38, Math.round(overBy * 45));
    }

    const clampedScore = Math.max(54, Math.min(99, Math.round(score)));

    const aiReason =
      llmReasons[row.id] ||
      (reasons.length > 0
        ? `Selected from ${row.origin_city} because it ${reasons.join(', ')}. ${
            withinBudget
              ? `Fits your ₹${input.budgetMaxInr.toLocaleString('en-IN')} budget.`
              : `Slightly above ₹${input.budgetMaxInr.toLocaleString('en-IN')} — check active launch codes.`
          }`
        : `Handpicked from ${row.brand_name} in ${row.origin_city} for its small-batch provenance and tactile craftsmanship.`);

    return {
      product: {
        ...row,
        variants: JSON.parse(row.variants || '[]'),
        personality_tags: pTags,
        interest_tags: iTags,
        occasion_tags: oTags,
        craft_tags: craftTags,
        art_theme: JSON.parse(row.art_theme || '{}'),
        aesthetic_tags: aestheticTags,
        values_badges: valuesBadges,
      },
      matchScore: clampedScore,
      withinBudget,
      aiReason,
    };
  });

  scored.sort((a, b) => {
    if (a.withinBudget !== b.withinBudget) return a.withinBudget ? -1 : 1;
    return b.matchScore - a.matchScore;
  });

  const topMatches = scored.slice(0, 6);
  const brandMap = new Map<string, any>();
  for (const item of topMatches) {
    if (!brandMap.has(item.product.brand_id)) {
      brandMap.set(item.product.brand_id, {
        id: item.product.brand_id,
        slug: item.product.brand_slug,
        name: item.product.brand_name,
        origin_city: item.product.origin_city,
        tagline: item.product.brand_tagline,
        accent_color: item.product.accent_color,
        topScore: item.matchScore,
      });
    }
  }

  const editorialNote =
    llmEditorialNote ||
    `Your Meré Scout Profile blends ${input.personality.join(' + ') || 'independent'} taste with ${
      input.interests.join(', ') || 'Indian craft'
    } under ₹${input.budgetMaxInr.toLocaleString('en-IN')}. Every match is grounded in verified studio stock.`;

  return {
    aiPoweredBy: llmProvider,
    editorialNote,
    capsuleName:
      llmCapsuleName ||
      (input.personality[0] && input.interests[0]
        ? `The ${input.personality[0]} ${input.interests[0]} Edit`
        : 'The Independent India Capsule'),
    matches: topMatches,
    recommendedBrands: Array.from(brandMap.values()),
  };
}

export interface SellerAssistInput {
  mode: 'description' | 'positioning' | 'launch_strategy' | 'growth_insights';
  brandName: string;
  originCity: string;
  category: string;
  productName?: string;
  rawNotes?: string;
  priceInr?: number;
  brandId?: string;
}

export async function generateSellerInsights(input: SellerAssistInput) {
  const { mode, brandName, originCity, category, productName, rawNotes, priceInr = 2200, brandId } = input;

  let orderCount = 0;
  let revenue = 0;
  let views = 0;
  if (brandId) {
    const stats = await queryOne<{ orders: number; rev: number }>(
      `SELECT COUNT(DISTINCT order_id) as orders, COALESCE(SUM(quantity * unit_price_inr), 0) as rev
       FROM order_items WHERE brand_id = ?`,
      [brandId]
    );
    const brandRow = await queryOne<{ discovery_views: number }>(
      'SELECT discovery_views FROM brands WHERE id = ?',
      [brandId]
    );
    orderCount = Number(stats?.orders || 0);
    revenue = Number(stats?.rev || 0);
    views = Number(brandRow?.discovery_views || 0);
  }

  // Try LLM first if configured
  const llmRes = await callLLM(
    `You are the MERÉ AI Seller Co-Pilot helping an independent Indian brand founder. Return structured JSON matching the requested mode.`,
    JSON.stringify({ ...input, liveMetrics: { orderCount, revenue, views } })
  );

  if (llmRes) {
    try {
      const parsed = JSON.parse(llmRes.text);
      return { ...parsed, mode, aiPoweredBy: llmRes.provider };
    } catch {
      // fallback below
    }
  }

  if (mode === 'description') {
    const item = productName || 'Signature Craft Edition';
    const notes = rawNotes || 'handcrafted in small batches with natural local materials';
    return {
      mode,
      aiPoweredBy: 'mere-semantic-engine',
      headline: `Editorial Copy for ${item}`,
      subtitle: `Small-batch ${category.toLowerCase()} shaped in ${originCity} — built for tactile daily rituals.`,
      description: `${item} by ${brandName} reimagines ${category.toLowerCase()} through an unapologetically local lens. Created in ${originCity}, each piece is ${notes}. Designed to age with character rather than end up in a landfill, it brings studio-grade provenance into modern Indian homes.`,
      whyItExists: `Mass-produced ${category.toLowerCase()} strips away the maker's hand. ${brandName} exists to keep ${originCity}'s craft lineage alive while meeting contemporary minimalist standards.`,
      pricingGuidance:
        priceInr < 1500
          ? `At ₹${priceInr.toLocaleString('en-IN')}, this sits in India's high-velocity gifting sweet spot. Consider a 2-pack bundle at ₹${Math.round(priceInr * 1.8).toLocaleString('en-IN')}.`
          : `At ₹${priceInr.toLocaleString('en-IN')}, emphasize material provenance and repairability to justify indie positioning.`,
    };
  }

  if (mode === 'positioning') {
    return {
      mode,
      aiPoweredBy: 'mere-semantic-engine',
      headline: `Brand Positioning Blueprint — ${brandName}`,
      positioningStatement: `For design-conscious Indian discoverers tired of soulless marketplace clones, ${brandName} is the ${originCity}-born ${category.toLowerCase()} studio that pairs transparent regional craft with contemporary utility.`,
      antiCommodityAngle: `Never compete on "lowest price". Lead with founder voice, batch numbers, and ${originCity} material origin.`,
    };
  }

  if (mode === 'launch_strategy') {
    return {
      mode,
      aiPoweredBy: 'mere-semantic-engine',
      headline: `14-Day Zero-Ad-Spend Launch Playbook`,
      phases: [
        {
          phase: 'Days 1–4 · Origin Story & Waitlist',
          action: `Publish 2 Founder Story chapters on your Meré storefront highlighting why ${brandName} started in ${originCity}.`,
          kpi: 'Target 150+ Brand Followers before drop day.',
        },
        {
          phase: 'Days 5–9 · Founders Batch Drop',
          action: `Activate a limited-time Launch Campaign (10% off) to trigger Meré Weekly Curated Drops placement.`,
          kpi: 'Convert early discoverers within 72 hours.',
        },
        {
          phase: 'Days 10–14 · Community Collections',
          action: 'Partner with 5 Indian creators to feature your flagship object in Community Collections.',
          kpi: 'Generate 5+ verified-purchase reviews on your Meré product page.',
        },
      ],
    };
  }

  return {
    mode: 'growth_insights',
    aiPoweredBy: 'mere-semantic-engine',
    headline: `Live Market & Growth Intelligence for ${brandName}`,
    metricsSnapshot: {
      discoveryViews: views,
      ordersCompleted: orderCount,
      revenueInr: revenue,
      estimatedConversion: views > 0 ? `${((orderCount / Math.max(views / 100, 1)) * 1.8).toFixed(1)}%` : '0.0%',
    },
    recommendations: [
      {
        title: 'Unlock Discovery Bundles',
        impact: '+24% Average Order Value',
        detail: `Shoppers discovering ${category} on Meré frequently pair a hero item with a sub-₹1,200 studio object.`,
      },
      {
        title: 'Activate Shiprocket 48-Hr Dispatch',
        impact: '+18% Checkout Completion',
        detail: `Metro buyers convert faster when dispatch from ${originCity} is marked with verified PIN-code delivery dates.`,
      },
      {
        title: 'Refresh Meré Scout Tags',
        impact: '+31% MERÉ Scout Impressions',
        detail: 'Tagging products with specific occasions ("Housewarming", "Morning Ritual", "Desk Upgrade") boosts AI capsule appearances.',
      },
    ],
  };
}
