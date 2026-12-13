ALTER TABLE gifts ADD COLUMN recipient VARCHAR(100);

-- The existing gifts get their recipient.
UPDATE gifts
SET recipient = known.recipient
FROM (VALUES
  ('unlock junior', 'niece 1'),
  ('tshirt mérinos', 'frere'),
  ('bom buster', 'maman'),
  ('frugies', 'papa'),
  ('journal doudou Bretagne', 'niece 2'),
  ('bougie en graine ?', 'belle soeur'),
  ('kit fabrication piment', 'beau frere'),
  ('dessin a l''eau', 'niece 3'),
  ('peluche pieuvre ?', 'niece 4')
) AS known (label, recipient)
WHERE lower(trim(gifts.label)) = lower(known.label);
