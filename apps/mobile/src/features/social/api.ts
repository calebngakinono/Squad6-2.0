import {
  SEASON_LINES,
  SEASON_NUMBERS,
  socialCommentSchema,
  socialFollowRowSchema,
  socialPostSchema,
  socialProfileSchema,
  socialSquadSchema,
  type FeedCursor,
  type SocialComment,
  type SocialFollowRow,
  type SocialPost,
  type SocialProfile,
  type SocialSeasonCard,
  type SocialSquad,
} from "@squad-six/shared";
import * as Crypto from "expo-crypto";
import { photoUrl, preparePhoto, upload } from "@/features/photos/api";
import { causeMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";
import { prepareVideo, type MediaChoice } from "./media";

// Social data: every read and write goes through the database functions in the social migration, and
// every row is checked with the shared schemas before the app uses it.

export const PAGE = 20;
const BUCKET = "social-media";

type Rpc = (fn: string, args?: object) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;

async function call<T>(fn: string, args?: object): Promise<T> {
  // Called on the client each time (rpc needs its `this`); the generated types don't cover plain objects.
  const { data, error } = await (supabase as unknown as { rpc: Rpc }).rpc(fn, args);
  if (error) throw error;
  return data as T;
}

const posts = (rows: unknown): SocialPost[] => socialPostSchema.array().parse(rows ?? []);

export type FeedScope = { kind: "foryou" } | { kind: "city" } | { kind: "author"; id: string } | { kind: "squad"; id: string };

/** One page of a feed from `cursor`. For you asks for following first, then trending. */
export async function loadFeedPage(scope: FeedScope, cursor: FeedCursor): Promise<SocialPost[]> {
  const sql = scope.kind === "foryou" ? cursor.phase : scope.kind;
  return posts(
    await call("social_list", {
      scope: sql,
      target: scope.kind === "author" || scope.kind === "squad" ? scope.id : undefined,
      before_at: cursor.beforeAt ?? undefined,
      before_id: cursor.beforeId ?? undefined,
      max_rows: PAGE,
      page_offset: cursor.offset,
    }),
  );
}

/** Null for one that is gone, or that I can't see. */
export async function loadPost(id: string): Promise<SocialPost | null> {
  return posts(await call("social_list", { scope: "post", target: id }))[0] ?? null;
}

/** None for a post that is gone. */
export async function loadComments(postId: string): Promise<SocialComment[]> {
  try {
    return socialCommentSchema.array().parse((await call("social_comments_for", { target: postId })) ?? []);
  } catch (e) {
    if ((e as Error).message === "post_not_found") return [];
    throw e;
  }
}

export async function loadProfile(id: string): Promise<SocialProfile> {
  const [row] = socialProfileSchema.array().parse(await call("social_profile", { target: id }));
  if (!row) throw new Error("profile_not_found");
  return row;
}

export async function loadSquadPage(id: string): Promise<SocialSquad> {
  const [row] = socialSquadSchema.array().parse(await call("social_squad", { target: id }));
  if (!row) throw new Error("squad_not_found");
  return row;
}

export async function loadFollowList(id: string, which: "followers" | "following"): Promise<SocialFollowRow[]> {
  return socialFollowRowSchema.array().parse((await call("social_follow_list", { target: id, which })) ?? []);
}

export type Visibility = "everyone" | "squad";
export type Draft = { body: string; visibility: Visibility; media: MediaChoice | null };

/**
 * Publishes a post. Photos are resized, re-encoded and stripped of metadata; videos are stripped,
 * checked and given a poster. If the server refuses the post, or it is stopped on the way, the uploaded files are deleted.
 */
export async function publish(userId: string, draft: Draft, signal?: AbortSignal): Promise<string> {
  const body = draft.body.trim() || undefined;
  const uploaded: string[] = [];
  const goOn = () => {
    if (signal?.aborted) throw new Error("stopped");
  };
  try {
    if (!draft.media) return await call<string>("create_social_post", { kind: "text", body, visibility: draft.visibility });
    if (draft.media.kind === "photo") {
      const photo = await preparePhoto(draft.media.uri, BUCKET);
      const path = await upload(BUCKET, userId, photo);
      uploaded.push(path);
      goOn();
      return await call<string>("create_social_post", {
        kind: "photo", body, visibility: draft.visibility, media_path: path, media_width: photo.width, media_height: photo.height,
      });
    }
    const video = await prepareVideo(draft.media);
    try {
      const poster = await upload(BUCKET, userId, video.poster);
      uploaded.push(poster);
      goOn();
      const path = `${userId}/${Crypto.randomUUID()}.mp4`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, await video.file.arrayBuffer(), { contentType: "video/mp4", upsert: false });
      if (error) throw error;
      uploaded.push(path);
      goOn();
      return await call<string>("create_social_post", {
        kind: "video", body, visibility: draft.visibility, media_path: path, media_width: video.width, media_height: video.height,
        media_seconds: Math.round(video.seconds * 10) / 10, poster_path: poster,
      });
    } finally {
      video.file.delete();
    }
  } catch (e) {
    if (uploaded.length) void supabase.storage.from(BUCKET).remove(uploaded);
    throw e;
  }
}

export function shareWorkout(sessionId: string, body: string, visibility: Visibility) {
  return call<string>("share_workout_to_social", { target: sessionId, body: body.trim() || undefined, visibility });
}

export function shareAchievement(awardId: string, body: string, visibility: Visibility) {
  return call<string>("share_achievement_to_social", { target: awardId, body: body.trim() || undefined, visibility });
}

/** The server builds the card again from its own record. This one only says which parts of the season are on it. */
export function shareSeason(card: SocialSeasonCard, body: string, visibility: Visibility) {
  return call<string>("share_season_to_social", {
    season: card.season,
    show: [...SEASON_NUMBERS, ...SEASON_LINES].filter((part) => card[part] !== undefined),
    awards: card.titles?.map(({ id }) => id) ?? [],
    of_squad: card.squad !== undefined,
    body: body.trim() || undefined,
    visibility,
  });
}

/** Deletes my post and then its files (nobody can read them from the moment the post is deleted). */
export async function deletePost(id: string): Promise<void> {
  const paths = await call<string[] | null>("delete_social_post", { target: id });
  if (paths?.length) void supabase.storage.from(BUCKET).remove(paths);
}

export const toggleLike = (id: string) => call<boolean>("toggle_social_like", { target: id });
export const addComment = (postId: string, body: string) => call<string>("add_social_comment", { target: postId, body });
export const deleteComment = (id: string) => call<void>("delete_social_comment", { target: id });
export const reportPost = (id: string, reason?: string) => call<void>("report_social", { post: id, reason });
export const reportComment = (id: string, reason?: string) => call<void>("report_social", { comment: id, reason });
export const blockUser = (id: string) => call<void>("block_user", { target: id });
export const unblockUser = (id: string) => call<void>("unblock_user", { target: id });
export const followUser = (id: string) => call<void>("follow_user", { target: id });
export const unfollowUser = (id: string) => call<void>("unfollow_user", { target: id });
export const followSquad = (id: string) => call<void>("follow_squad", { target: id });
export const unfollowSquad = (id: string) => call<void>("unfollow_squad", { target: id });

export type BlockedPerson = { id: string; display_name: string | null; avatar_path: string | null };
export const loadBlocked = () => call<BlockedPerson[]>("my_blocked_users");

/** A short-lived link to a post's photo, poster or video. */
export const mediaUrl = (path: string): Promise<string | null> => photoUrl(BUCKET, path);

const MESSAGES: Record<string, string> = {
  slow_down: "You’re posting faster than we allow. Take a breather and try again in a few minutes.",
  no_squad: "Join a squad to post just for your squad.",
  empty_post: "Write something or add a photo or video.",
  post_too_long: "Keep posts under 2,000 characters.",
  comment_too_long: "Keep comments under 500 characters.",
  empty_comment: "Write a comment first.",
  invalid_media: "That photo or video couldn’t be used. Try another one.",
  already_shared: "You’ve already shared this. Delete that post to share it again.",
  workout_not_finished: "Finish the workout before sharing it.",
  achievement_not_found: "This achievement isn’t yours to share any more.",
  nothing_to_share: "There’s no workout in this season to share yet.",
  post_not_found: "This post isn’t available any more.",
  comment_not_found: "This comment isn’t available any more.",
  profile_not_found: "This profile isn’t available.",
  squad_not_found: "This squad isn’t available.",
  cannot_report_own: "You can’t report your own post. Delete it instead.",
  video_too_long: "Videos can be up to a minute. Trim it and try again.",
  video_too_big: "That video is too big (over 30 MB). Try a shorter one.",
  video_metadata: "That video couldn’t be cleaned of its location details, so it wasn’t posted. Try another one.",
  video_unreadable: "That video couldn’t be read. Try another one.",
  bad_video: "That video couldn’t be read. Try another one.",
  photo_metadata: "That photo couldn’t be cleaned of its location details, so it wasn’t posted. Try another one.",
};

/**
 * What went wrong and what to do about it: a refusal of the server's in plain words, or that it couldn't be reached. `otherwise`
 * stands for anything else, where the server had no part in it.
 */
export function socialErrorMessage(e: unknown, otherwise = causeMessage(e)): string {
  const code = (e as { message?: string } | null)?.message?.trim() ?? "";
  return MESSAGES[code] ?? otherwise;
}
