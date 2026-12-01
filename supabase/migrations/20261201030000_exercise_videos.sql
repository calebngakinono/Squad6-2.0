-- Exercise videos (2026-12-01): our own copies of the wger.de how-to clips (CC BY-SA 4.0, credited in the
-- app), re-encoded small for phones, so the app doesn't lean on a volunteer project's bandwidth.
--
-- A public bucket: anyone can watch (the clips are public on wger.de already). Nobody can upload, change or
-- delete through the API: there is deliberately no insert/update/delete policy, so only the secret key used
-- by scripts/exercise-videos/sync.mjs can write. The app falls back to wger.de when a clip isn't here yet.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-videos', 'exercise-videos', true, 10485760, array['video/mp4'])
on conflict (id) do nothing;
