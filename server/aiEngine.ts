import { db } from './db';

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
  variants: string;
  personality_tags: string;
  interest_tags: string;
  occasion_tags: string;
  art_theme: string;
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

export function discoverForShopper(input: ShopperDiscoveryInput) {
  const rows = db
    .prepare(
      `SELECT p.*, b.name as brand_name, b.slug as brand_slug, b.origin_city, b.origin_state,
              b.tagline as brand_tagline, b.accent_color, b.aesthetic_tags, b.values_badges
       FROM products p
       JOIN brands b ON p.brand_id = b.id
       WHERE p.stock > 0`
    )
    .all() as unknown as RawProductRow[];

  const promptTokens = tokenize(input.needOrPrompt || '');
  const personalityLower = input.personality.map((s) => s.toLowerCase());
  const interestsLower = input.interests.map((s) => s.toLowerCase());
  const occasionLower = (input.occasion || '').toLowerCase();

  const scored = rows.map((row) => {
    const pTags: string[] = JSON.parse(row.personality_tags || '[]');
    const iTags: string[] = JSON.parse(row.interest_tags || '[]');
    const oTags: string[] = JSON.parse(row.occasion_tags || '[]');
    const aestheticTags: string[] = JSON.parse(row.aesthetic_tags || '[]');
    const valuesBadges: string[] = JSON.parse(row.values_badges || '[]');

    let score = 42; // baseline discovery affinity
    const reasons: string[] = [];

    // 1. Personality match
    const pMatches = pTags.filter((t) => personalityLower.includes(t.toLowerCase()));
    if (pMatches.length > 0) {
      score += pMatches.length * 14;
      reasons.push(`resonates with your ${pMatches.slice(0, 2).join(' & ')} sensibility`);
    }

    // 2. Interest match
    const iMatches = iTags.filter((t) =>
      interestsLower.some((ui) => t.toLowerCase().includes(ui) || ui.includes(t.toLowerCase()))
    );
    if (iMatches.length > 0) {
      score += iMatches.length * 13;
      reasons.push(`crafted for ${iMatches.slice(0, 2).join(' and ')} enthusiasts`);
    }

    // 3. Occasion match
    if (occasionLower && oTags.some((o) => o.toLowerCase().includes(occasionLower))) {
      score += 10;
      reasons.push(`tailored for ${input.occasion}`);
    }

    // 4. Semantic text overlap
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
      ...aestheticTags,
      ...pTags,
      ...iTags,
    ]
      .join(' ')
      .toLowerCase();

    const matchedKeywords = promptTokens.filter((tok) => searchable.includes(tok));
    if (matchedKeywords.length > 0) {
      score += Math.min(24, matchedKeywords.length * 7);
      reasons.push(`directly answers your search for "${matchedKeywords.slice(0, 3).join(', ')}"`);
    }

    // 5. Budget fit in INR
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
      reasons.length > 0
        ? `Selected from ${row.origin_city} because it ${reasons.join(', ')}. ${
            withinBudget
              ? `Comfortably fits your ₹${input.budgetMaxInr.toLocaleString('en-IN')} budget.`
              : `Slightly above ₹${input.budgetMaxInr.toLocaleString('en-IN')} — use launch code MERE10 for 10% off.`
          }`
        : `Handpicked from ${row.brand_name} in ${row.origin_city} for its small-batch provenance and tactile craftsmanship.`;

    return {
      product: {
        ...row,
        variants: JSON.parse(row.variants),
        personality_tags: pTags,
        interest_tags: iTags,
        occasion_tags: oTags,
        art_theme: JSON.parse(row.art_theme),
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

  // Deduplicate top brands
  const brandMap = new Map<string, { id: string; slug: string; name: string; origin_city: string; tagline: string; accent_color: string; topScore: number }>();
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

  const personaSummary =
    input.personality.length > 0
      ? `Your Meré Muse Profile blends ${input.personality.join(' + ')} energy`
      : 'Your Meré Muse Discovery Profile';

  const editorialNote = `${personaSummary} with a focus on ${
    input.interests.length > 0 ? input.interests.join(', ') : 'independent Indian craft'
  } under ₹${input.budgetMaxInr.toLocaleString('en-IN')}. We prioritized small-batch makers with transparent provenance over mass-market alternatives.`;

  return {
    editorialNote,
    capsuleName:
      input.personality[0] && input.interests[0]
        ? `The ${input.personality[0]} ${input.interests[0]} Edit`
        : 'The Independent India Capsule',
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

export function generateSellerInsights(input: SellerAssistInput) {
  const { mode, brandName, originCity, category, productName, rawNotes, priceInr = 2200, brandId } = input;

  if (mode === 'description') {
    const item = productName || 'Signature Craft Edition';
    const notes = rawNotes || 'handcrafted in small batches with natural local materials';
    return {
      mode,
      headline: `Editorial Copy for ${item}`,
      subtitle: `Small-batch ${category.toLowerCase()} shaped in ${originCity} — built for tactile daily rituals.`,
      description: `${item} by ${brandName} reimagines ${category.toLowerCase()} through an unapologetically local lens. Created in ${originCity}, each piece is ${notes}. Designed to age with character rather than end up in a landfill, it brings studio-grade provenance into modern Indian homes.`,
      whyItExists: `Mass-produced ${category.toLowerCase()} strips away the maker's hand. ${brandName} exists to keep ${originCity}'s craft lineage alive while meeting contemporary minimalist standards.`,
      suggestedTags: ['Small-Batch', originCity, 'Zero-Plastic', 'Story-Led', category],
      pricingGuidance:
        priceInr < 1500
          ? `At ₹${priceInr.toLocaleString('en-IN')}, this sits in India's high-velocity gifting & impulse discovery sweet spot. Consider a 2-pack bundle at ₹${Math.round(priceInr * 1.8).toLocaleString('en-IN')}.`
          : `At ₹${priceInr.toLocaleString('en-IN')}, emphasize material provenance and repairability to justify premium indie positioning.`,
    };
  }

  if (mode === 'positioning') {
    return {
      mode,
      headline: `Brand Positioning Blueprint — ${brandName}`,
      positioningStatement: `For design-conscious Indian discoverers tired of soulless marketplace clones, ${brandName} is the ${originCity}-born ${category.toLowerCase()} studio that pairs transparent regional craft with contemporary utility.`,
      antiCommodityAngle: `Never compete on "lowest price" with Amazon or Meesho. Lead with founder voice, batch numbers, and ${originCity} material origin.`,
      targetPersonas: [
        'Urban Cultural Explorers (24–38, Bengaluru / Mumbai / Delhi / Pune) who value provenance over logos.',
        'Conscious Gifters seeking meaningful ₹1,000–₹5,000 Indian indie gifts with a story card inside.',
      ],
      visualDirection: [
        'Show raw materials & studio hands alongside the finished object.',
        'Include a printed Batch & Maker card in every parcel to drive organic Instagram Stories.',
      ],
    };
  }

  if (mode === 'launch_strategy') {
    return {
      mode,
      headline: `14-Day Zero-Ad-Spend Launch Playbook`,
      phases: [
        {
          phase: 'Days 1–4 · Origin Story & Waitlist',
          action: `Publish 2 Founder Story chapters on your Meré storefront highlighting why ${brandName} started in ${originCity}.`,
          kpi: 'Target 150+ Brand Followers before drop day.',
        },
        {
          phase: 'Days 5–9 · Founders Batch Drop',
          action: `Activate a limited-time Launch Campaign (10% off with a custom code like ${brandName.replace(/[^A-Za-z]/g, '').slice(0, 5).toUpperCase()}10) to trigger Meré Rising Feed placement.`,
          kpi: 'Convert early discoverers within 72 hours.',
        },
        {
          phase: 'Days 10–14 · Micro-Community Seeding',
          action: 'Send 5 numbered Batch 001 units to niche Indian design, coffee, or craft creators for honest unboxing notes.',
          kpi: 'Generate 5+ verified photo reviews on your Meré product page.',
        },
      ],
    };
  }

  // growth_insights (uses real DB metrics if brandId provided)
  let orderCount = 0;
  let revenue = 0;
  let views = 1400;
  if (brandId) {
    const stats = db
      .prepare(
        `SELECT COUNT(DISTINCT order_id) as orders, COALESCE(SUM(quantity * unit_price_inr), 0) as rev
         FROM order_items WHERE brand_id = ?`
      )
      .get(brandId) as { orders: number; rev: number };
    const brandRow = db.prepare('SELECT discovery_views FROM brands WHERE id = ?').get(brandId) as
      | { discovery_views: number }
      | undefined;
    orderCount = stats?.orders || 0;
    revenue = stats?.rev || 0;
    views = brandRow?.discovery_views || 1400;
  }

  return {
    mode: 'growth_insights',
    headline: `Live Market & Growth Intelligence for ${brandName}`,
    metricsSnapshot: {
      discoveryViews: views,
      ordersCompleted: orderCount,
      revenueInr: revenue,
      estimatedConversion: `${((Math.max(orderCount, 1) / Math.max(views / 100, 1)) * 1.8).toFixed(1)}%`,
    },
    recommendations: [
      {
        title: 'Unlock Discovery Bundles',
        impact: '+24% Average Order Value',
        detail: `Shoppers discovering ${category} on Meré frequently pair a hero item with a sub-₹1,200 add-on. Add an entry-priced studio object to capture first-time buyers.`,
      },
      {
        title: 'Activate PIN-Code Same-Week Dispatch Badge',
        impact: '+18% Checkout Completion',
        detail: `Metro buyers in Mumbai, Bengaluru, and NCR convert faster when dispatch from ${originCity} is clearly marked as 48-hour dispatch.`,
      },
      {
        title: 'Refresh AI Personality Tags',
        impact: '+31% Meré Muse Impressions',
        detail: 'Tagging products with specific occasions ("Housewarming", "Morning Ritual", "Desk Upgrade") boosts appearances in AI-curated capsules.',
      },
    ],
  };
}
