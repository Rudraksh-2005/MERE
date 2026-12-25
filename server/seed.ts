import bcrypt from 'bcryptjs';
import { queryOne, execute } from './db';

export async function seedDatabase() {
  const existingUsers = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users');
  if (existingUsers && Number(existingUsers.count) > 0) return;

  const now = new Date().toISOString();
  const shopperHash = bcrypt.hashSync('shopper123', 12);
  const sellerHash = bcrypt.hashSync('seller123', 12);
  const adminHash = bcrypt.hashSync('admin123', 12);

  const insertUser = async (
    id: string, name: string, email: string, hash: string, role: string, city: string, interests: string[]
  ) => {
    await execute(
      `INSERT INTO users (id, name, email, password_hash, role, city, interests, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, email, hash, role, city, JSON.stringify(interests), now]
    );
  };

  await insertUser('usr_admin_1', 'Anika Sharma', 'admin@mere.in', adminHash, 'admin', 'Bengaluru', ['Platform Curation']);
  await insertUser('usr_shopper_1', 'Aarav Mehta', 'aarav@mere.in', shopperHash, 'shopper', 'Mumbai', ['Slow Craft', 'Minimalist Home', 'Specialty Coffee']);
  await insertUser('usr_seller_1', 'Meera Rathore', 'meera@koraandclay.in', sellerHash, 'seller', 'Jaipur', ['Ceramics', 'Natural Dye', 'Architecture']);
  await insertUser('usr_seller_2', 'Kabir Nongrum', 'kabir@mistloom.in', sellerHash, 'seller', 'Shillong', ['Wild Silk', 'Sound', 'Slow Fashion']);
  await insertUser('usr_seller_3', 'Dr. Ananya Nair', 'ananya@malabarbotanica.in', sellerHash, 'seller', 'Kochi', ['Ayurveda', 'Zero-Waste', 'Botanicals']);
  await insertUser('usr_seller_4', 'Rohan Kulkarni', 'rohan@aksharalabs.in', sellerHash, 'seller', 'Bengaluru', ['Craft Tech', 'Analog', 'Typography']);
  await insertUser('usr_seller_5', 'Zoya Mirza', 'zoya@khaspantry.in', sellerHash, 'seller', 'Dehradun', ['Foraged Honey', 'Heirloom Spice', 'Culinary']);
  await insertUser('usr_seller_6', 'Devansh Patel', 'devansh@studiokhadi.in', sellerHash, 'seller', 'Ahmedabad', ['Brutalist Textile', 'Indigo', 'Workwear']);

  const brands = [
    {
      id: 'brd_kora',
      slug: 'kora-and-clay',
      owner_id: 'usr_seller_1',
      name: 'Kora & Clay',
      tagline: 'Architectural stoneware fired with desert ash & monsoon rainwater.',
      origin_city: 'Jaipur',
      origin_state: 'Rajasthan',
      region: 'North-West India',
      craft_tradition: 'Wood-Ash Stoneware Pottery',
      founded_year: 2024,
      founder_name: 'Meera Rathore',
      founder_quote: 'We stopped chasing glossy perfection and let the Thar desert mineral dust glaze our vessels.',
      story_chapters: [
        {
          title: '01 / The Kiln in Sanganer',
          body: 'Meera left a corporate architecture practice in Delhi to apprentice with third-generation potters on the outskirts of Jaipur. Every vessel is thrown by hand using local terracotta blended with feldspar.',
          highlight: '420+ hours of wood-ash kiln testing before launching batch 001.'
        },
        {
          title: '02 / Zero Synthetic Glaze',
          body: 'Instead of imported chemical glazes, Kora & Clay collects wood ash from community bakeries and blends it with crushed river quartz—producing unrepeatable speckled patinas.',
          highlight: '100% lead-free, food-safe, and dishwasher-resilient stoneware.'
        }
      ],
      aesthetic_tags: ['Slow Craft', 'Monsoon Minimal', 'Wabi-Sabi'],
      values_badges: ['Women-Led', 'Small-Batch', 'Zero-Synthetic'],
      accent_color: '#C84B31',
      hero_art: 'terracotta-arch',
      verification_status: 'verified',
      followers_count: 1480,
      discovery_views: 18420,
      is_rising: 1,
      is_hidden_gem: 0,
      is_new_noticed: 1,
    },
    {
      id: 'brd_mistloom',
      slug: 'mistloom-shillong',
      owner_id: 'usr_seller_2',
      name: 'Mistloom',
      tagline: 'Ahimsa Eri silk outerwear woven in the clouds of Meghalaya.',
      origin_city: 'Shillong',
      origin_state: 'Meghalaya',
      region: 'North-East India',
      craft_tradition: 'Khasi Handloom & Lac Dyeing',
      founded_year: 2023,
      founder_name: 'Kabir Nongrum',
      founder_quote: 'Eri silk breathes like cotton, insulates like wool, and harms no silkworm in its making.',
      story_chapters: [
        {
          title: '01 / Peace Silk from Ri-Bhoi',
          body: 'Partnering directly with 18 Khasi weaving families, Mistloom spins wild Eri cocoons after the moth has naturally emerged—preserving biodiversity and paying 3x fair-trade loom wages.',
          highlight: 'Every jacket carries a hand-stamped weaver provenance tag.'
        },
        {
          title: '02 / Dyed with Lac & Indigo',
          body: 'Our monsoon-weight overshirts are vat-dyed using forest lac, wild turmeric, and fermented Meghalaya indigo.',
          highlight: 'Zero-effluent botanical dye baths.'
        }
      ],
      aesthetic_tags: ['Slow Craft', 'Urban Brutalism', 'Wild Textile'],
      values_badges: ['Cruelty-Free Silk', 'Artisan Co-Op', 'Plastic-Free'],
      accent_color: '#3D5A80',
      hero_art: 'indigo-weave',
      verification_status: 'verified',
      followers_count: 2150,
      discovery_views: 24910,
      is_rising: 1,
      is_hidden_gem: 1,
      is_new_noticed: 0,
    },
    {
      id: 'brd_malabar',
      slug: 'malabar-botanica',
      owner_id: 'usr_seller_3',
      name: 'Malabar Botanica',
      tagline: 'Cold-pressed circadian skincare rooted in Kerala spice gardens.',
      origin_city: 'Kochi',
      origin_state: 'Kerala',
      region: 'South India',
      craft_tradition: 'Phyto-Ayurvedic Cold Extraction',
      founded_year: 2024,
      founder_name: 'Dr. Ananya Nair',
      founder_quote: 'Indian botanicals deserve clinical precision—not watered-down nostalgia.',
      story_chapters: [
        {
          title: '01 / Single-Estate Extraction',
          body: 'Formulated by pharmacognosy researcher Dr. Ananya Nair, each serum uses CO2-extracted Wayanad vetiver, wild kokum butter, and fermented rice water.',
          highlight: 'Cold-processed below 38°C to preserve active phytonutrients.'
        },
        {
          title: '02 / Refillable Brass & Glass',
          body: 'Packaged in UV-shielded amber apothecary glass with reusable solid brass droppers.',
          highlight: 'Zero single-use plastic across our entire supply chain.'
        }
      ],
      aesthetic_tags: ['Ayurvedic Future', 'Zero-Waste', 'Monsoon Minimal'],
      values_badges: ['Clinically Tested', 'Plastic-Free', 'Single-Estate'],
      accent_color: '#4E6E58',
      hero_art: 'botanical-drop',
      verification_status: 'verified',
      followers_count: 1930,
      discovery_views: 21300,
      is_rising: 1,
      is_hidden_gem: 0,
      is_new_noticed: 1,
    },
    {
      id: 'brd_akshara',
      slug: 'akshara-labs',
      owner_id: 'usr_seller_4',
      name: 'Akshara Labs',
      tagline: 'Tactile desk instruments & modular analog hardware designed in Bengaluru.',
      origin_city: 'Bengaluru',
      origin_state: 'Karnataka',
      region: 'South India',
      craft_tradition: 'Precision CNC Brass & E-Ink Craft',
      founded_year: 2025,
      founder_name: 'Rohan Kulkarni',
      founder_quote: 'We build objects that respect your attention—machined brass, e-ink, and zero notifications.',
      story_chapters: [
        {
          title: '01 / Anti-Distraction Hardware',
          body: 'Born in a two-room Indiranagar workshop, Akshara Labs designs CNC-milled focus timers, mechanical macro pads with Devanagari legends, and warm-amber desk lamps.',
          highlight: 'Designed, PCB-assembled, and anodized in Karnataka.'
        },
        {
          title: '02 / Repairable for Decades',
          body: 'Every device ships with standard Torx screws, open schematics, and replaceable batteries.',
          highlight: '5-year modular repair guarantee.'
        }
      ],
      aesthetic_tags: ['Tech-Artisan', 'Urban Brutalism', 'Monsoon Minimal'],
      values_badges: ['Right-to-Repair', 'Made in India', 'Small-Batch'],
      accent_color: '#D97706',
      hero_art: 'brass-instrument',
      verification_status: 'verified',
      followers_count: 3120,
      discovery_views: 34200,
      is_rising: 1,
      is_hidden_gem: 0,
      is_new_noticed: 1,
    },
    {
      id: 'brd_khas',
      slug: 'khas-pantry',
      owner_id: 'usr_seller_5',
      name: 'Khas Pantry',
      tagline: 'Single-origin Himalayan ferments, wildflower honeys & heirloom masalas.',
      origin_city: 'Dehradun',
      origin_state: 'Uttarakhand',
      region: 'Himalayan North',
      craft_tradition: 'High-Altitude Apiary & Foraging',
      founded_year: 2024,
      founder_name: 'Zoya Mirza',
      founder_quote: 'Real Indian flavour is hyper-local—harvested in micro-seasons before it ever hits a warehouse.',
      story_chapters: [
        {
          title: '01 / Micro-Season Foraging',
          body: 'Khas Pantry works with 34 mountain women-collectives in Garhwal and Kinnaur to bottle raw rhododendron honey, smoked black cardamom, and stone-ground Pahadi jakhiya.',
          highlight: 'Harvested & jarred within 72 hours.'
        }
      ],
      aesthetic_tags: ['Slow Craft', 'Zero-Waste', 'Ayurvedic Future'],
      values_badges: ['Women-Led', 'Direct-to-Farmer', 'No Preservatives'],
      accent_color: '#B45309',
      hero_art: 'saffron-jar',
      verification_status: 'verified',
      followers_count: 1120,
      discovery_views: 12900,
      is_rising: 1,
      is_hidden_gem: 1,
      is_new_noticed: 0,
    },
    {
      id: 'brd_khadi',
      slug: 'studio-khadi-09',
      owner_id: 'usr_seller_6',
      name: 'Studio Khadi 09',
      tagline: 'Architectural workwear cut from hand-spun, 120-count organic kala cotton.',
      origin_city: 'Ahmedabad',
      origin_state: 'Gujarat',
      region: 'West India',
      craft_tradition: 'Bhujodi Rain-Fed Kala Cotton Handloom',
      founded_year: 2023,
      founder_name: 'Devansh Patel',
      founder_quote: 'Kutch kala cotton grows on rainwater alone. We cut it into silhouettes built for Indian summers.',
      story_chapters: [
        {
          title: '01 / Rain-Fed Kutch Cotton',
          body: 'Sourced from rain-fed farms in Bhujodi, our heavyweight khadi is spun without electric looms and tailored in Ahmedabad into structured chore coats and pleated trousers.',
          highlight: '0% irrigation water used in cotton cultivation.'
        }
      ],
      aesthetic_tags: ['Urban Brutalism', 'Slow Craft', 'Monsoon Minimal'],
      values_badges: ['Rain-Fed Cotton', 'Handloom', 'Plastic-Free'],
      accent_color: '#1F2937',
      hero_art: 'khadi-silhouette',
      verification_status: 'verified',
      followers_count: 1690,
      discovery_views: 19400,
      is_rising: 0,
      is_hidden_gem: 1,
      is_new_noticed: 0,
    }
  ];

  for (const b of brands) {
    await execute(
      `INSERT INTO brands (
        id, slug, owner_id, name, tagline, origin_city, origin_state, region, craft_tradition,
        founded_year, founder_name, founder_quote, story_chapters, aesthetic_tags, values_badges,
        accent_color, hero_art, verification_status, followers_count, discovery_views,
        is_rising, is_hidden_gem, is_new_noticed, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.id, b.slug, b.owner_id, b.name, b.tagline, b.origin_city, b.origin_state, b.region, b.craft_tradition,
        b.founded_year, b.founder_name, b.founder_quote, JSON.stringify(b.story_chapters),
        JSON.stringify(b.aesthetic_tags), JSON.stringify(b.values_badges), b.accent_color,
        b.hero_art, b.verification_status, b.followers_count, b.discovery_views,
        b.is_rising, b.is_hidden_gem, b.is_new_noticed, now
      ]
    );
  }

  const products = [
    {
      id: 'prd_1', brand_id: 'brd_kora', slug: 'thar-ash-pour-over-carafe', name: 'Thar Ash Pour-Over Carafe',
      subtitle: 'Hand-thrown stoneware dripper & server with raw terracotta collar', category: 'Home & Living',
      price_inr: 2450, compare_at_inr: 2900,
      description: 'Engineered for slow morning filter coffee rituals. The ribbed interior channels water evenly through Chikmagalur medium roasts while retaining thermal mass.',
      why_it_exists: 'Most ceramic drippers in India are mass-cast imports. We wanted a tactile vessel shaped from Rajasthan clay that makes your morning brew feel ceremonial.',
      materials: 'Sanganer stoneware clay, desert wood-ash glaze, unglazed terracotta heat-collar',
      craft_origin: 'Sanganer, Jaipur • Batch 014', craft_tags: ['Wheel-Thrown', 'Wood-Ash Glaze'],
      variants: [{ name: 'Glaze Finish', options: ['Desert Ash', 'Monsoon Slate', 'Raw Terracotta'] }],
      personality_tags: ['Minimalist', 'Grounded', 'Creative', 'Mindful'],
      interest_tags: ['Specialty Coffee', 'Ceramics', 'Slow Living', 'Architecture'],
      occasion_tags: ['Morning Ritual', 'Housewarming', 'Self-Care'],
      art_theme: { palette: ['#C84B31', '#E7D8C9', '#2D2A26'], motif: 'carafe', badge: 'BATCH 014' },
      stock: 18, is_featured: 1, is_launch_drop: 1, is_weekly_drop: 1, rating: 4.9, reviews_count: 2
    },
    {
      id: 'prd_2', brand_id: 'brd_kora', slug: 'jaipur-fluted-incense-monolith', name: 'Fluted Incense & Dhoop Monolith',
      subtitle: 'Architectural ash-catcher carved from dark basaltic clay', category: 'Objects & Accessories',
      price_inr: 1150, compare_at_inr: null,
      description: 'A heavy, sculptural holder designed for both bamboo incense sticks and hand-rolled temple dhoop cones. Catches 100% of falling ash cleanly.',
      why_it_exists: 'Incense holders are either flimsy brass plates or cluttered tourist trinkets. This sits on a bookshelf like a miniature stepwell.',
      materials: 'Black-fired stoneware, hand-carved flutes',
      craft_origin: 'Jaipur, Rajasthan', craft_tags: ['Hand-Carved', 'Black-Fired Clay'],
      variants: [{ name: 'Edition', options: ['Basalt Black', 'Sandstone Buff'] }],
      personality_tags: ['Minimalist', 'Reflective', 'Design-Led'],
      interest_tags: ['Architecture', 'Meditation', 'Home Decor'],
      occasion_tags: ['Gifting', 'Desk Upgrade', 'Evening Unwind'],
      art_theme: { palette: ['#292524', '#C84B31', '#F5EFE6'], motif: 'monolith', badge: 'HAND-CARVED' },
      stock: 32, is_featured: 0, is_launch_drop: 0, is_weekly_drop: 0, rating: 4.8, reviews_count: 0
    },
    {
      id: 'prd_3', brand_id: 'brd_mistloom', slug: 'eri-silk-cloud-overshirt', name: 'Ri-Bhoi Eri Silk Overshirt',
      subtitle: 'Unbleached peace silk with horn buttons & indigo selvedge', category: 'Apparel & Textile',
      price_inr: 5800, compare_at_inr: 6500,
      description: 'A structured, breathable outer layer woven on throw-shuttle looms in Meghalaya. Naturally thermoregulating for unpredictable Indian monsoons and AC studios.',
      why_it_exists: 'To prove handloom can be sharp, architectural, and worn over a tee in Mumbai or Bengaluru without looking costume-y.',
      materials: '100% Ahimsa Eri Silk, ethically sourced buffalo horn buttons',
      craft_origin: 'Ri-Bhoi & Shillong, Meghalaya', craft_tags: ['Ahimsa Silk', 'Throw-Shuttle Loom'],
      variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }, { name: 'Dye', options: ['Raw Cloud', 'Deep Indigo'] }],
      personality_tags: ['Creative', 'Conscious', 'Effortless', 'Independent'],
      interest_tags: ['Slow Fashion', 'Textiles', 'Travel', 'Design'],
      occasion_tags: ['Workwear', 'Travel', 'Evening Out'],
      art_theme: { palette: ['#3D5A80', '#EAE6DF', '#1D2D44'], motif: 'overshirt', badge: 'AHIMSA SILK' },
      stock: 14, is_featured: 1, is_launch_drop: 1, is_weekly_drop: 1, rating: 5.0, reviews_count: 1
    },
    {
      id: 'prd_4', brand_id: 'brd_mistloom', slug: 'khasi-lac-dyed-muffler', name: 'Lac-Dyed Handspun Stole',
      subtitle: 'Featherlight Eri silk dyed with forest lac & wild madder', category: 'Apparel & Textile',
      price_inr: 2200, compare_at_inr: null,
      description: 'Soft, nubby texture that drapes effortlessly. Dyed in small copper vats using sustainably harvested Meghalaya lac resin.',
      why_it_exists: 'A wearable piece of Khasi forest colour—every batch shifts subtly with the season.',
      materials: '100% Handspun Eri Silk, natural lac dye',
      craft_origin: 'Shillong, Meghalaya', craft_tags: ['Natural Forest Dye', 'Handspun'],
      variants: [{ name: 'Shade', options: ['Terracotta Lac', 'Smoked Bark'] }],
      personality_tags: ['Grounded', 'Warm', 'Artistic'],
      interest_tags: ['Slow Fashion', 'Natural Dye', 'Culture'],
      occasion_tags: ['Gifting', 'Winter Layering', 'Travel'],
      art_theme: { palette: ['#8C3B2B', '#E5D3C5', '#3B2820'], motif: 'stole', badge: 'FOREST DYE' },
      stock: 22, is_featured: 0, is_launch_drop: 0, is_weekly_drop: 0, rating: 4.9, reviews_count: 0
    },
    {
      id: 'prd_5', brand_id: 'brd_malabar', slug: 'wayanad-vetiver-barrier-serum', name: 'Wayanad Vetiver & Ceramide Drops',
      subtitle: 'Humid-climate barrier serum with fermented rice & kokum', category: 'Botanical Skincare',
      price_inr: 1650, compare_at_inr: 1950,
      description: 'Weightless hydration engineered specifically for Indian humidity and urban pollution. Calms redness, strengthens skin barrier, and absorbs in 8 seconds.',
      why_it_exists: 'Western winter serums feel heavy in Indian weather. We built a breathable botanical emulsion from Kerala estates.',
      materials: 'Wayanad Vetiver CO2 extract, Plant Ceramides, Kokum, Niacinamide 4%',
      craft_origin: 'Kochi, Kerala • Cold-Pressed', craft_tags: ['CO2 Extraction', 'Refillable Brass'],
      variants: [{ name: 'Volume', options: ['30ml Brass Dropper', '50ml Refill'] }],
      personality_tags: ['Mindful', 'Conscious', 'Modern', 'Minimalist'],
      interest_tags: ['Skincare', 'Ayurveda', 'Zero-Waste', 'Wellness'],
      occasion_tags: ['Daily Ritual', 'Self-Care', 'Travel'],
      art_theme: { palette: ['#4E6E58', '#F2EFE9', '#B8860B'], motif: 'serum', badge: 'COLD-PRESSED' },
      stock: 40, is_featured: 1, is_launch_drop: 1, is_weekly_drop: 1, rating: 4.9, reviews_count: 1
    },
    {
      id: 'prd_6', brand_id: 'brd_malabar', slug: 'kokum-spiced-lip-balm-duo', name: 'Wild Kokum & Cardamom Lip Salve',
      subtitle: 'Plastic-free solid brass tin with raw Idukki beeswax', category: 'Botanical Skincare',
      price_inr: 690, compare_at_inr: null,
      description: 'Deeply restorative lip salve housed in a heirloom-weight spun brass tin you can refill endlessly.',
      why_it_exists: 'Eliminates millions of plastic lip tubes with a pocket object you actually want to keep.',
      materials: 'Unrefined Kokum Butter, Idukki Cardamom Oil, Cold-Pressed Almond',
      craft_origin: 'Kochi, Kerala', craft_tags: ['Spun Brass', 'Zero-Plastic'],
      variants: [{ name: 'Tint', options: ['Clear Botanical', 'Hibiscus Sheer'] }],
      personality_tags: ['Conscious', 'Practical', 'Minimalist'],
      interest_tags: ['Zero-Waste', 'Wellness', 'Skincare'],
      occasion_tags: ['Everyday Carry', 'Gifting', 'Stocking Stuffer'],
      art_theme: { palette: ['#B8860B', '#4E6E58', '#FAF6EE'], motif: 'tin', badge: 'PLASTIC-FREE' },
      stock: 55, is_featured: 0, is_launch_drop: 0, is_weekly_drop: 0, rating: 4.7, reviews_count: 0
    },
    {
      id: 'prd_7', brand_id: 'brd_akshara', slug: 'kala-01-cnc-focus-timer', name: 'Kāla-01 CNC Focus Dial',
      subtitle: 'Machined brass & e-ink Pomodoro instrument with zero Wi-Fi', category: 'Craft Tech',
      price_inr: 4990, compare_at_inr: 5600,
      description: 'Twist the knurled solid-brass ring to set 15, 25, or 50 minutes of deep work. High-contrast e-ink display with warm amber backlight and tactile haptic click.',
      why_it_exists: 'Your phone timer is a trap that pulls you into Slack and Reels. Kāla-01 sits on your desk like a Leica lens for focus.',
      materials: 'CNC-milled 6061 Aluminum, Solid Brass dial, 2.13" E-Ink, USB-C',
      craft_origin: 'Indiranagar, Bengaluru • Batch 003', craft_tags: ['CNC Brass', 'E-Ink Hardware'],
      variants: [{ name: 'Finish', options: ['Obsidian + Brass', 'Raw Silver + Copper'] }],
      personality_tags: ['Analytical', 'Creative', 'Tech-Forward', 'Minimalist'],
      interest_tags: ['Desk Setup', 'Productivity', 'Industrial Design', 'Tech'],
      occasion_tags: ['Desk Upgrade', 'Founder Gift', 'Deep Work'],
      art_theme: { palette: ['#18181B', '#D97706', '#F4F4F5'], motif: 'dial', badge: 'BATCH 003' },
      stock: 11, is_featured: 1, is_launch_drop: 1, is_weekly_drop: 1, rating: 5.0, reviews_count: 1
    },
    {
      id: 'prd_8', brand_id: 'brd_akshara', slug: 'devanagari-tactile-macropad', name: 'Varnamala 6-Key Brass Macropad',
      subtitle: 'Hot-swappable QMK/VIA pad with custom Devanagari PBT keycaps', category: 'Craft Tech',
      price_inr: 3450, compare_at_inr: null,
      description: 'A weighted aluminum & brass shortcut pad for designers, developers, and editors. Pre-flashed with Figma, VS Code, and media layers.',
      why_it_exists: 'Celebrating Indian typography on precision mechanical hardware.',
      materials: 'Anodized Aluminum chassis, Dye-sub PBT Devanagari caps, Gateron Tactile switches',
      craft_origin: 'Bengaluru, Karnataka', craft_tags: ['Devanagari Keycaps', 'QMK/VIA'],
      variants: [{ name: 'Switch', options: ['Silent Tactile', 'Crisp Clicky'] }],
      personality_tags: ['Tech-Forward', 'Creative', 'Bold'],
      interest_tags: ['Mechanical Keyboards', 'Coding', 'Design', 'Typography'],
      occasion_tags: ['Desk Upgrade', 'Gifting'],
      art_theme: { palette: ['#27272A', '#E29D3E', '#E5E7EB'], motif: 'macropad', badge: 'QMK / VIA' },
      stock: 16, is_featured: 0, is_launch_drop: 0, is_weekly_drop: 0, rating: 4.9, reviews_count: 0
    },
    {
      id: 'prd_9', brand_id: 'brd_khas', slug: 'garhwali-rhododendron-raw-honey', name: 'High-Altitude Buransh Raw Honey',
      subtitle: 'Unheated single-harvest spring honey from 7,500 ft in Garhwal', category: 'Artisanal Pantry',
      price_inr: 890, compare_at_inr: null,
      description: 'Bright, floral, and slightly tart—harvested by forest-edge apiaries during the brief March rhododendron bloom.',
      why_it_exists: 'Supermarket honey is ultra-filtered and blended. This jar tastes like a specific mountain valley in spring.',
      materials: '100% Raw Unfiltered Rhododendron Honey, reusable glass jar',
      craft_origin: 'Tehri Garhwal, Uttarakhand', craft_tags: ['Raw Wildflower', '7,500 ft Harvest'],
      variants: [{ name: 'Weight', options: ['300g Jar', '500g Collector Jar'] }],
      personality_tags: ['Grounded', 'Curious', 'Mindful'],
      interest_tags: ['Culinary', 'Specialty Coffee', 'Wellness', 'Travel'],
      occasion_tags: ['Morning Ritual', 'Gifting', 'Housewarming'],
      art_theme: { palette: ['#B45309', '#FEF3C7', '#451A03'], motif: 'honey', badge: '7,500 FT' },
      stock: 28, is_featured: 1, is_launch_drop: 0, is_weekly_drop: 0, rating: 4.9, reviews_count: 1
    },
    {
      id: 'prd_10', brand_id: 'brd_khadi', slug: 'bhujodi-kala-cotton-chore-coat', name: 'Bhujodi Kala Cotton Chore Coat',
      subtitle: 'Boxy 4-pocket studio jacket in rain-fed Kutch handloom', category: 'Apparel & Textile',
      price_inr: 4400, compare_at_inr: 4950,
      description: 'Cut with generous architectural sleeves and deep utility pockets for sketchbooks, film cameras, or daily essentials. Softens beautifully with every wash.',
      why_it_exists: 'Workwear designed for India’s climate using indigenous rain-fed cotton.',
      materials: '100% Organic Kutch Kala Cotton (260 GSM), corozo nut buttons',
      craft_origin: 'Bhujodi & Ahmedabad, Gujarat', craft_tags: ['Kala Cotton', '260 GSM Handloom'],
      variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }, { name: 'Color', options: ['Charcoal Vat', 'Undyed Ecru'] }],
      personality_tags: ['Bold', 'Creative', 'Minimalist', 'Independent'],
      interest_tags: ['Architecture', 'Slow Fashion', 'Photography', 'Design'],
      occasion_tags: ['Workwear', 'Studio', 'Everyday Carry'],
      art_theme: { palette: ['#1F2937', '#E5E0D8', '#C84B31'], motif: 'coat', badge: 'RAIN-FED' },
      stock: 19, is_featured: 1, is_launch_drop: 1, is_weekly_drop: 0, rating: 4.8, reviews_count: 1
    }
  ];

  for (const p of products) {
    await execute(
      `INSERT INTO products (
        id, brand_id, slug, name, subtitle, category, price_inr, compare_at_inr,
        description, why_it_exists, materials, craft_origin, craft_tags, variants,
        personality_tags, interest_tags, occasion_tags, art_theme,
        stock, is_featured, is_launch_drop, is_weekly_drop, rating, reviews_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id, p.brand_id, p.slug, p.name, p.subtitle, p.category, p.price_inr, p.compare_at_inr,
        p.description, p.why_it_exists, p.materials, p.craft_origin, JSON.stringify(p.craft_tags),
        JSON.stringify(p.variants), JSON.stringify(p.personality_tags), JSON.stringify(p.interest_tags),
        JSON.stringify(p.occasion_tags), JSON.stringify(p.art_theme),
        p.stock, p.is_featured, p.is_launch_drop, p.is_weekly_drop, p.rating, p.reviews_count, now
      ]
    );
  }

  // Verified reviews linked to orders
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

  await execute(
    `INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address, payment_method, payment_status, promo_code, discount_inr,
      shipping_inr, total_inr, status, refund_status, refund_amount_inr, tracking_partner, tracking_id, return_reason, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'ord_1', 'MERE-2026-8412', 'usr_shopper_1', 'Aarav Mehta', 'aarav@mere.in', '+91 98201 44120',
      JSON.stringify({ line1: '402 Seaface Residency, Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' }),
      'Razorpay UPI', 'Paid', 'MERE10', 245, 0, 2205, 'Shipped', 'none', 0, 'Shiprocket Air', 'SRK9928174IN', null, twoDaysAgo
    ]
  );
  await execute(
    `INSERT INTO order_items (id, order_id, product_id, brand_id, product_name, brand_name, variant, quantity, unit_price_inr, item_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['oi_1', 'ord_1', 'prd_1', 'brd_kora', 'Thar Ash Pour-Over Carafe', 'Kora & Clay', 'Desert Ash', 1, 2450, 'Shipped']
  );

  await execute(
    `INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address, payment_method, payment_status, promo_code, discount_inr,
      shipping_inr, total_inr, status, refund_status, refund_amount_inr, tracking_partner, tracking_id, return_reason, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'ord_2', 'MERE-2026-7904', 'usr_shopper_1', 'Aarav Mehta', 'aarav@mere.in', '+91 98201 44120',
      JSON.stringify({ line1: '402 Seaface Residency, Bandra West', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' }),
      'Razorpay Card', 'Paid', null, 0, 0, 4990, 'Delivered', 'none', 0, 'Delhivery Surface', 'DLV4401928IN', null, fiveDaysAgo
    ]
  );
  await execute(
    `INSERT INTO order_items (id, order_id, product_id, brand_id, product_name, brand_name, variant, quantity, unit_price_inr, item_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['oi_2', 'ord_2', 'prd_7', 'brd_akshara', 'Kāla-01 CNC Focus Dial', 'Akshara Labs', 'Obsidian + Brass', 1, 4990, 'Delivered']
  );

  // Seed verified reviews
  await execute(
    `INSERT INTO reviews (id, product_id, user_id, author_name, author_city, rating, title, body, verified_purchase, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['rev_1', 'prd_1', 'usr_shopper_1', 'Aarav Mehta', 'Mumbai', 5, 'Makes my morning Chikmagalur brew ritual sacred', 'The wood-ash speckle on the Desert Ash glaze is unlike anything I have seen. Holds heat remarkably well.', 1, now]
  );
  await execute(
    `INSERT INTO reviews (id, product_id, user_id, author_name, author_city, rating, title, body, verified_purchase, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['rev_5', 'prd_7', 'usr_shopper_1', 'Aarav Mehta', 'Mumbai', 5, 'Best object on my desk', 'The brass ring resistance feels like a vintage camera lens. Doubled my deep-work blocks.', 1, now]
  );

  // Launch Campaigns
  const nextMonth = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  await execute(
    `INSERT INTO campaigns (id, brand_id, title, subtitle, promo_code, discount_percent, ends_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    ['cmp_1', 'brd_kora', 'Batch 014 Monsoon Kiln Drop', '10% early-discoverer privilege on all desert-ash stoneware.', 'MERE10', 10, nextMonth, now]
  );
  await execute(
    `INSERT INTO campaigns (id, brand_id, title, subtitle, promo_code, discount_percent, ends_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    ['cmp_2', 'brd_akshara', 'Founders Batch 003 Pre-Release', '12% off Kāla-01 Focus Instruments for Meré members.', 'FOUNDER12', 12, nextMonth, now]
  );
  await execute(
    `INSERT INTO campaigns (id, brand_id, title, subtitle, promo_code, discount_percent, ends_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    ['cmp_3', 'brd_mistloom', 'First Loom Collective Showcase', '10% off Ri-Bhoi Eri Silk Outerwear.', 'LOOM10', 10, nextMonth, now]
  );

  // Seed real brand_events over last 7 days for data-driven analytics
  for (let d = 0; d < 7; d++) {
    const dt = new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();
    const count = 3 + ((d * 2) % 5);
    for (let k = 0; k < count; k++) {
      await execute(
        `INSERT INTO brand_events (id, brand_id, event_type, created_at) VALUES (?, ?, 'view', ?)`,
        [`evt_${d}_${k}`, 'brd_kora', dt]
      );
    }
  }

  // Community Collections
  await execute(
    `INSERT INTO collections (id, slug, title, curator_name, curator_city, description, mood_tag, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['col_1', 'monsoon-desk-rituals', 'Monsoon Desk & Morning Rituals', 'Tara Deshmukh', 'Pune', 'Tactile ceramic, brass, and mountain honey objects for rainy-day deep work.', 'Monsoon Minimal', now]
  );
  await execute(
    `INSERT INTO collection_items (collection_id, product_id) VALUES (?, ?)`,
    ['col_1', 'prd_1']
  );
  await execute(
    `INSERT INTO collection_items (collection_id, product_id) VALUES (?, ?)`,
    ['col_1', 'prd_7']
  );
  await execute(
    `INSERT INTO collection_items (collection_id, product_id) VALUES (?, ?)`,
    ['col_1', 'prd_9']
  );

  await execute(
    `INSERT INTO collections (id, slug, title, curator_name, curator_city, description, mood_tag, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ['col_2', 'indigenous-indian-textiles', 'Living Looms: North-East to Kutch', 'Siddharth Rao', 'Hyderabad', 'Rain-fed cotton and cruelty-free Eri silk tailored for modern Indian wardrobes.', 'Slow Craft', now]
  );
  await execute(
    `INSERT INTO collection_items (collection_id, product_id) VALUES (?, ?)`,
    ['col_2', 'prd_3']
  );
  await execute(
    `INSERT INTO collection_items (collection_id, product_id) VALUES (?, ?)`,
    ['col_2', 'prd_10']
  );
}
