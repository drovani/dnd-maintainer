-- D&D Campaign Manager - Seed Data
-- Generated from the local database with:
--   npx supabase db dump --local --data-only --schema public -f supabase/seed.sql
-- then the \restrict / \unrestrict psql meta-commands removed.
-- session_replication_role = replica disables triggers, so slugs are inserted as-is.

SET session_replication_role = replica;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: campaigns; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."campaigns" ("id", "slug", "previous_slugs", "name", "description", "setting", "status", "image_url", "dm_notes", "theme", "archived_at", "created_at", "updated_at", "allowed_source_books") VALUES
	('aaaaaaaa-0000-4000-8000-000000000001', 'demo-campaign-aaaaaaaa', '{}', 'Demo Campaign', 'A demonstration campaign showcasing all character archetypes.', NULL, 'active', NULL, NULL, NULL, NULL, '2026-12-09 20:33:38.84101+00', '2026-12-09 20:33:38.84101+00', '{phb-2024}'),
	('4423284e-1e0e-4c4a-8c03-6b8d48a3aba6', 'pallid-reach-4423284e', '{}', 'The Pallid Reach', 'A rogue-like D&D 2024 campaign for levels 1 to 15+. You wake in Reach, a small town where the light is always a flat gray twilight and no one can say how long they''ve been there. Beside it waits a dungeon that calls to everyone who arrives. It tests every adventurer who enters, from the greenest novice to the most seasoned veteran, and few who go in come back unchanged.', 'The Pallid Reach, a sunless realm beyond the edge of the known world', 'planning', NULL, NULL, NULL, NULL, '2026-12-10 21:09:00.910989+00', '2026-12-10 21:09:00.910989+00', '{phb-2024}');


--
-- Data for Name: characters; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."characters" ("id", "slug", "previous_slugs", "campaign_id", "name", "character_type", "player_name", "species", "class", "subclass", "level", "background", "alignment", "gender", "size", "age", "height", "weight", "eye_color", "hair_color", "skin_color", "hit_points_max", "armor_class", "speed", "proficiency_bonus", "notes", "personality_traits", "ideals", "bonds", "flaws", "appearance", "backstory", "portrait_url", "is_active", "status", "created_at", "updated_at", "weapon_masteries", "heroic_inspiration", "exhaustion_level", "conditions", "hit_dice_used", "spell_slots_used") VALUES
	('8ec7d246-0610-4667-992d-36952e721c0c', 'aeryn-lore-8ec7d246', '{}', '4423284e-1e0e-4c4a-8c03-6b8d48a3aba6', 'Aeryn Lore', 'pc', 'David', 'halfling', 'paladin', NULL, 1, 'merchant', 'lg', 'female', 'small', NULL, '3''1"', '41 lbs', NULL, NULL, NULL, 13, 11, 30, 2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, true, 'draft', '2026-12-10 21:28:36.260026+00', '2026-12-10 21:31:01.678624+00', '[{"weaponId": "shortbow", "masteryId": "vex"}, {"weaponId": "longsword", "masteryId": "sap"}]', false, 0, '{}', '{}', '{}'),
	('fdf7c538-271b-4b1e-b310-ded9f11f196f', 'bumblethorne-fdf7c538', '{}', '4423284e-1e0e-4c4a-8c03-6b8d48a3aba6', 'Bumblethorne', 'npc', '', 'human', 'wizard', 'abjurer', 3, 'sage', 'cg', 'male', 'medium', NULL, '5''8"', '182 lbs', NULL, NULL, NULL, 17, 11, 30, 2, NULL, 'Talks fast, interrupts himself, and name-drops Master Aldric constantly. Over-explains simple things to cover his insecurity, and says "I meant to do that!" when a mistake turns out useful.', 'Vindication. He wants to prove that his research matters, and that he matters. The barriers protect everyone, even the people who won''t listen to him.', 'The PCs are "my heroes," said possessively. He won''t admit how much he needs them to succeed. He also badly wants Master Aldric''s recognition.', 'He overestimates his abilities by exactly the amount needed to get himself into trouble. He''s allergic to Theorem, the cat living in his workroom, and has never told anyone.', 'Early 20s. Apprentice robes, slightly singed. Ink-stained fingers. Eyes a little red and nose a little sniffly whenever Theorem is near.', 'Aldenmere Academy turned him away after an incident with a self-igniting manuscript, and the Vellantine Institute said he lacked "the temperament for applied spellwork." The Crossings College took him for his unusual theoretical instincts. It is the city''s quiet expert on barrier magic, which is how he became an Abjurer. Four years later, he lives on Caliber Lane, technically just outside the Collegium District. In the archives of Master Aldric''s library he found texts describing the unfinished Concordance ritual. When Aldric dismissed his warnings and forbade him from continuing, he tried a summoning far outside his own school to find heroes who could finish it, and pulled three kids from another world instead.', NULL, true, 'ready', '2026-12-10 22:02:59.714518+00', '2026-12-11 23:36:56.920403+00', '[]', false, 0, '{}', '{}', '{}');


--
-- Data for Name: character_build_levels; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."character_build_levels" ("id", "character_id", "sequence", "base_abilities", "ability_method", "class_id", "class_level", "subclass_id", "asi_allocation", "feat_id", "hp_roll", "choices", "deleted_at", "created_at") VALUES
	('b11e5b92-d137-44ba-b963-4bce0d9df08f', 'fdf7c538-271b-4b1e-b310-ded9f11f196f', 0, '{"cha": 15, "con": 12, "dex": 13, "int": 15, "str": 8, "wis": 8}', 'point-buy', NULL, NULL, NULL, NULL, NULL, NULL, '{"asi:background:sage:0": {"type": "asi", "allocation": {"con": 1, "int": 1, "wis": 1}}, "feat-choice:species:human:0": {"type": "feat-choice", "featId": "lucky"}, "skill-choice:species:human:0": {"type": "skill-choice", "skills": ["perception"]}, "spell-choice:background:sage:0": {"type": "spell-choice", "spellIds": ["light", "minor-illusion"]}, "spell-choice:background:sage:1": {"type": "spell-choice", "spellIds": ["alarm"]}, "language-choice:species:human:0": {"type": "language-choice", "languages": ["elvish", "draconic"]}, "language-choice:background:sage:0": {"type": "language-choice", "languages": ["dwarvish"]}}', NULL, '2026-12-10 22:02:59.771924+00'),
	('fccbffca-171b-436f-9eca-9fadd8e2c901', 'fdf7c538-271b-4b1e-b310-ded9f11f196f', 1, NULL, NULL, 'wizard', 1, NULL, NULL, NULL, NULL, '{"skill-choice:class:wizard:0": {"type": "skill-choice", "skills": ["investigation", "insight"]}}', NULL, '2026-12-10 22:02:59.771924+00'),
	('df6a81a7-0bd2-46eb-ba2a-b6509989c821', 'fdf7c538-271b-4b1e-b310-ded9f11f196f', 2, NULL, NULL, 'wizard', 2, NULL, NULL, NULL, 4, '{}', NULL, '2026-12-10 22:13:30.179117+00'),
	('742862bc-7057-4c4c-8613-44a8b3b2383c', 'fdf7c538-271b-4b1e-b310-ded9f11f196f', 3, NULL, NULL, 'wizard', 3, 'abjurer', NULL, NULL, 4, '{}', NULL, '2026-12-10 22:14:04.376719+00'),
	('6bce0e02-4aa3-49e4-a8d7-3b23dc16ab8d', '8ec7d246-0610-4667-992d-36952e721c0c', 0, '{"cha": 15, "con": 14, "dex": 13, "int": 10, "str": 8, "wis": 12}', 'standard-array', NULL, NULL, NULL, NULL, NULL, NULL, '{"asi:background:merchant:0": {"type": "asi", "allocation": {"cha": 1, "con": 2}}, "language-choice:species:halfling:0": {"type": "language-choice", "languages": ["undercommon", "halfling"]}, "language-choice:background:merchant:0": {"type": "language-choice", "languages": ["dwarvish"]}}', NULL, '2026-12-10 21:28:36.350995+00'),
	('538d9a25-de02-478e-af39-148ee64173f0', '8ec7d246-0610-4667-992d-36952e721c0c', 1, NULL, NULL, 'paladin', 1, NULL, NULL, NULL, NULL, '{"skill-choice:class:paladin:0": {"type": "skill-choice", "skills": ["athletics", "insight"]}, "weapon-mastery-choice:class:paladin:0": {"type": "weapon-mastery-choice", "weaponIds": ["shortbow", "longsword"]}}', NULL, '2026-12-10 21:28:36.350995+00');


--
-- Data for Name: character_items; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: encounters; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: notes; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- PostgreSQL database dump complete
--


RESET ALL;
