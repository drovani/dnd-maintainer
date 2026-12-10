-- Choices a character re-makes on a Short or Long Rest, keyed by feature id.
-- e.g. {"fiendpatron-fiendish-resilience": "fire"} for the Fiend Warlock's Fiendish Resilience.
ALTER TABLE characters ADD COLUMN rest_choices jsonb NOT NULL DEFAULT '{}';
