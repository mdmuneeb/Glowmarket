-- ============================================================
-- Glowmarket Skincare — Seed Data (4 Categories, 6 Flagship Products)
-- Run AFTER schema.sql in Supabase Dashboard -> SQL Editor
-- Every product has its own unique studio photograph in /public/images/
-- Safe to run multiple times (idempotent upsert)
-- ============================================================

insert into public.categories (name, slug, description, sort_order)
values
  ('Cleansers', 'cleansers', 'Gentle pH-balanced formulas that purify without stripping your barrier.', 1),
  ('Serums', 'serums', 'Concentrated botanical and clinical actives for targeted radiance.', 2),
  ('Moisturizers', 'moisturizers', 'Velvety creams and barrier balms that lock in lasting hydration.', 3),
  ('SPF & Treatments', 'spf-treatments', 'Daily UV shields and overnight renewal treatments.', 4)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    sort_order = excluded.sort_order;

insert into public.products (
  category_id, name, slug, subtitle, description,
  price_cents, stock, volume_ml, skin_type, key_ingredients,
  how_to_use, image_url, is_featured, is_active, rating, review_count
)
values
  (
    (select id from public.categories where slug = 'cleansers'),
    'Dewdrop Cloud Cleanser',
    'dewdrop-cloud-cleanser',
    'pH-balanced oat & chamomile gel wash',
    'A silky, low-foam gel cleanser formulated to lift away daily sunscreen, impurities, and excess oil while keeping your moisture barrier calm and supple. Enriched with colloidal oat, chamomile hydrosol, and plant glycerin for a soft, never-tight finish.',
    2800, 42, '150 ml', 'Sensitive',
    array['Colloidal Oat', 'Chamomile Extract', 'Glycerin', 'Panthenol'],
    'Massage 1–2 pumps onto damp skin for 60 seconds morning and evening. Rinse with lukewarm water and pat dry.',
    '/images/products/cleanser-gel.jpg', true, true, 4.9, 184
  ),
  (
    (select id from public.categories where slug = 'serums'),
    'Glass Skin Niacinamide Drops',
    'glass-skin-niacinamide-drops',
    'Pore-refining 10% niacinamide & zinc treatment',
    'A weightless water-gel serum designed to balance excess sebum, minimize the look of pores, and visibly calm post-blemish redness. Blended with snow mushroom and centella asiatica for a smooth, dewy glass-skin sheen.',
    4200, 50, '30 ml', 'Oily',
    array['10% Niacinamide', 'Zinc PCA', 'Snow Mushroom', 'Centella Asiatica'],
    'Pat 2–3 drops over clean skin morning and night before moisturizing.',
    '/images/products/niacinamide-serum.jpg', true, true, 4.8, 241
  ),
  (
    (select id from public.categories where slug = 'serums'),
    'Hydra-Plump Peptide Essence',
    'hydra-plump-peptide-essence',
    'Multi-weight hyaluronic acid & copper peptides',
    'Drench dehydrated skin in multi-layer hydration. Three molecular weights of hyaluronic acid work alongside signal peptides to visibly plump fine lines and restore bouncy elasticity from the very first application.',
    5400, 27, '50 ml', 'Dry',
    array['Multi-Weight Hyaluronic Acid', 'Copper Tripeptide-1', 'Beta-Glucan', 'Allantoin'],
    'Apply onto slightly damp skin after cleansing, then seal immediately with moisturizer.',
    '/images/products/peptide-serum.jpg', true, true, 4.9, 159
  ),
  (
    (select id from public.categories where slug = 'moisturizers'),
    'Cloud Barrier Ceramide Cream',
    'cloud-barrier-ceramide-cream',
    'Rich 5-ceramide & squalane daily moisturizer',
    'A whipped, cushiony moisturizer crafted with a skin-identical lipid ratio of five ceramides, plant squalane, and shea esters. Instantly soothes dryness, reinforces weakened barriers, and leaves a luminous satin glow under makeup.',
    4800, 38, '50 ml', 'All Skin Types',
    array['5-Ceramide Complex', 'Plant Squalane', 'Ectoin', 'Shea Esters'],
    'Smooth a pearl-sized amount over face and neck morning and night as your final moisturizing step.',
    '/images/products/ceramide-cream.jpg', true, true, 4.9, 276
  ),
  (
    (select id from public.categories where slug = 'spf-treatments'),
    'Invisible Silk SPF 50 Fluid',
    'invisible-silk-spf-50',
    'Broad-spectrum weightless daily UV shield',
    'Daily sun protection that feels like your favorite serum. This sheer, zero-white-cast broad-spectrum SPF 50 defends against UVA/UVB rays while red algae and vitamin E shield against environmental oxidative stress.',
    3800, 60, '50 ml', 'All Skin Types',
    array['UV Filter Complex', 'Red Algae', 'Vitamin E', 'Bisabolol'],
    'Apply two finger-lengths evenly over face and neck 15 minutes before sun exposure. Reapply every 2 hours.',
    '/images/products/spf-fluid.jpg', true, true, 4.9, 402
  ),
  (
    (select id from public.categories where slug = 'spf-treatments'),
    'Midnight Renewal Retinal Balm',
    'midnight-renewal-retinal-balm',
    'Gentle 0.06% encapsulated retinaldehyde night cream',
    'Wake up to smoother texture and refined luminosity. Encapsulated retinaldehyde works faster than traditional retinol with far less irritation, cushioned in bakuchiol, ceramides, and blue tansy oil.',
    6800, 18, '30 ml', 'Combination',
    array['0.06% Retinaldehyde', 'Bakuchiol', 'Blue Tansy Oil', 'Ceramide NP'],
    'Use 2–3 nights per week at first on dry skin. Follow with moisturizer and always wear SPF the next morning.',
    '/images/products/night-balm.jpg', true, true, 4.8, 134
  )
on conflict (slug) do update
set category_id = excluded.category_id,
    name = excluded.name,
    subtitle = excluded.subtitle,
    description = excluded.description,
    price_cents = excluded.price_cents,
    stock = excluded.stock,
    volume_ml = excluded.volume_ml,
    skin_type = excluded.skin_type,
    key_ingredients = excluded.key_ingredients,
    how_to_use = excluded.how_to_use,
    image_url = excluded.image_url,
    is_featured = excluded.is_featured,
    is_active = excluded.is_active,
    rating = excluded.rating,
    review_count = excluded.review_count;

-- Promote the store owner account to admin if already signed up
update public.profiles
set role = 'admin'
where lower(email) = 'zafarmuhammadmuneeb63@gmail.com';
