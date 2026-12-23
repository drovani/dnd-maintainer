-- Character builder's buy-with-gold state (mode, gold total, purchases), so a resumed
-- draft keeps it. Null means the default (take the starting equipment). Only the
-- builder reads it; finalize turns purchases into character_items rows.
ALTER TABLE characters ADD COLUMN builder_equipment jsonb;
