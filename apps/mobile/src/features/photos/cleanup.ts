import { supabase } from "@/lib/supabase";

// Kept apart from photos/api (which loads the camera and image modules) so account deletion and its
// tests need nothing native.

/**
 * Deletes every photo and video I uploaded (profile pictures, chat photos, Social media, meal photos), before my account is deleted.
 * Best effort: files that are left behind are unreadable once the account is gone, because nothing
 * points at them any more.
 */
export async function deleteAllMyPhotos(userId: string): Promise<void> {
  const avatars = await supabase.storage.from("avatars").list(userId, { limit: 1000 });
  const avatarPaths = (avatars.data ?? []).map((f) => `${userId}/${f.name}`);
  if (avatarPaths.length) await supabase.storage.from("avatars").remove(avatarPaths);

  const squads = await supabase.storage.from("squad-photos").list(userId, { limit: 1000 });
  for (const folder of squads.data ?? []) {
    const files = await supabase.storage.from("squad-photos").list(`${userId}/${folder.name}`, { limit: 1000 });
    const paths = (files.data ?? []).map((f) => `${userId}/${folder.name}/${f.name}`);
    if (paths.length) await supabase.storage.from("squad-photos").remove(paths);
  }

  // Social photos, videos and their posters.
  const social = await supabase.storage.from("social-media").list(userId, { limit: 1000 });
  const socialPaths = (social.data ?? []).map((f) => `${userId}/${f.name}`);
  if (socialPaths.length) await supabase.storage.from("social-media").remove(socialPaths);

  // Meal photos (private to me).
  const meals = await supabase.storage.from("meal-photos").list(userId, { limit: 1000 });
  const mealPaths = (meals.data ?? []).map((f) => `${userId}/${f.name}`);
  if (mealPaths.length) await supabase.storage.from("meal-photos").remove(mealPaths);
}
