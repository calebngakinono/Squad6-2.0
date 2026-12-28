-- Titles are given however many competitors there are (Caleb, 2026-12-19): monthly awards and season
-- championships no longer need a minimum number of ranked competitors in a city or country. A city with one
-- athlete has an Athlete of the Month and a City Champion. Physical prizes are a separate matter: they start
-- only once there are many users, with a sponsor (workstream 10).
--
-- Only the definitions change (criteria_version + 1, so earlier awards keep the version they were given
-- under). The finalize functions still honour criteria.min_competitors if a later migration sets one again.
update public.achievement_definitions
set criteria = criteria - 'min_competitors', criteria_version = criteria_version + 1
where kind in ('monthly_award', 'championship') and criteria ? 'min_competitors';
