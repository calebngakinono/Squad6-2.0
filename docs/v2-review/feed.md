# Phase 10 · The feed, and a post with its comments

The fourth part of Phase 10, after [the season recap](season-recap.md) and [a season as a post](share-season.md). The feed is where a squad sees each other's training between workouts. It showed every gym workout with the same landscape, a reached level as a small card, and the comments as a table at the end of a page.

## Before and after

![A shared workout, a reached level and a post with its comments, each before and now](feed/before-after.jpg)

Simulator captures of the real app on a local backend. The people, their photos, posts and workouts are test data.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Reading any post | The words stood above a workout and below a photo, sometimes under the likes | One order for all: who, the picture from edge to edge, the words, then likes and comments |
| A shared gym workout | The season's landscape, the same for everybody | Mountains of its own: one for every exercise, as high as it had sets |
| A reached challenge level | A card with a medal | Its mountain, in its metal, at night |
| A few words without a picture | As small as a caption | A little louder |
| "Squad only" | A pill that pushed the menu | Said next to the time |
| Following somebody from Trending or Your city | Open their page first | One tap at their name |
| Tapping on the comments | The page opened at the top of the post | It opens at the comments, or at the field when nobody has said anything yet |
| Writing a comment | The keyboard could cover the comments | The last one stays right above the field, and mine comes into sight once it is sent |
| Coming back to the feed later | It stood still until it was pulled down | Near its top it is read again after five minutes |

## The posts

![A video, words for the squad and a photo, a title, a season, and somebody new in Trending](feed/posts.jpg)

- A workout that isn't from the gym stands in its season's landscape, as before. So does a gym workout that was shared before this version.
- The pictures stand still. The feed itself moves enough.
- A heart, a speech bubble and the share sign stay the phone's own, because people know them.
- "More" only stands under words that are long enough to be worth the tap.

## A post and its comments

![At its comments, while writing, once it is sent, and a post nobody has answered](feed/comments.jpg)

Rows without lines, the oldest first, like a conversation. My own name is in teal, and whoever wrote the post is marked as its author. The field is in reach of the thumb and grows with the words.

## Faults found on the way

- A like on the post's own page went to the server, but the heart stayed empty, and the next tap took the like away again.
- After a post was deleted or somebody was blocked, "Trending" slipped to another post.
- When the next page of the feed didn't load, the message stood at the top, out of sight. It is now where the posts end, and the feed doesn't try again by itself for ever.
- One failed request hid the posts that were there already.
- Words the community rules refuse were reported as a connection problem.
- "No comments yet" was also said when they had only failed to load.
- A slow double tap opened a photo twice, one over the other.
- The number of unread messages was cut off at large text sizes.

## What a shared workout says now

The card the server writes for a post or for the squad's chat has one thing more: how many sets each exercise had, in the order they were done, like 4, 4, 3. That draws the mountains. **Which exercises they were, the weights and the repetitions stay with the athlete.** The picture people send to other apps has shown the same mountains before. Cards that are out already stay as they are.

## How it works

- One small migration, `20261227030000_shared_workout_sets.sql`: the two functions that share a workout write the sets into its card. No table, no points and no scoring rule change. An installed version that doesn't know the sets leaves them out.
- `features/social/posted-range.tsx` draws the mountains with the workout's own picture, `features/workout/sunrise.tsx`.
- `components/message-field.tsx` is the field for a message. The squad's chat and private messages will take it over.
- `components/in-sight.ts` keeps in sight what matters on a page. The page can change its height under a scroll that is under way, because of its header, its footer or the keyboard, and the scroll then stops early. So it looks again once the scroll is over.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · A workout shared from its page and posted, posts opened from the feed, a like and its end, a comment written, sent and deleted, following and unfollowing somebody, long words, a slow double tap, and my own post deleted. A quick double tap, which likes a photo, went through the app's own handler, because the tool can't tap that fast.
- Opening a post at its comments, 20 times in a row and at ten different delays of the server. Typing right after the tap, 14 times.
- With the server's answers replaced inside the app · Offline, trouble on the server, a next page that fails, a refused comment, nothing to show, and names of forty letters.
- The other pages that share `components/in-sight.ts` · An exercise opened near the lower edge of a plan, a number typed into its last row, and the search for a city.
- In light, and at a very large text size.

![In light, and at a very large text size](feed/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](feed/sizes.jpg)

- Database · 5 new tests: the sets on both cards without the deleted ones, none without logged sets, no exercise by name, and nobody can ask for the sets of a workout directly.

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices.

## Next

The composer. Then the squad's chat with reactions of our own, and private messages.
