-- Onboarding flow v7 (v2 workstream 15, 2026-12-19). The roadmap called it "onboarding v6"; v6 was used for the
-- free-to-compete copy (20261217010000), so this is version 7. Changes from v6:
-- - "Where do you mostly train?" (gym, home, outdoors, a mix), saved to profile_private.training_environment by
--   complete_onboarding (the answer is not a profile "field", so installed app builds still read the flow).
-- - "What you're signing up for": the athlete's commitments, after the privacy screen.
-- - The watch question covers any watch or tracker; other trackers get a screen on syncing through Apple Health.
-- - A short, optional Squad Six Nutrition intro before the free-to-compete screen.
-- Only step types and layouts installed builds already know, so no app update is needed to show it.
-- Resuming on another phone (save_onboarding_progress) is app code; see apps/mobile/src/features/onboarding/local.ts.

update public.onboarding_flows set active = false where active;
-- ONBOARDING_V7_START
insert into public.onboarding_flows (version, active, definition) values (7, true, $json$
{
  "version": 7,
  "steps": [
    {
      "id": "welcome",
      "type": "info",
      "layout": "welcome",
      "title": "Five people are counting on you.",
      "body": "Train with a squad of up to six. Every workout earns points for the season.",
      "cta": "Get started"
    },
    {
      "id": "reason",
      "type": "single_choice",
      "title": "What brings you to Squad Six?",
      "options": [
        {
          "value": "routine",
          "label": "Get back into a routine"
        },
        {
          "value": "consistency",
          "label": "Stay consistent with what I already do"
        },
        {
          "value": "friends",
          "label": "Train with my friends"
        },
        {
          "value": "compete",
          "label": "Compete in the standings"
        },
        {
          "value": "habits",
          "label": "Build better habits, training and food"
        }
      ]
    },
    {
      "id": "days_now",
      "type": "number",
      "title": "How many days a week do you work out right now?",
      "body": "Be honest. Nobody sees this but you.",
      "min": 0,
      "max": 7,
      "presets": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    {
      "id": "weekly_commitment",
      "type": "number",
      "title": "How many days a week do you want to work out?",
      "body": "This becomes your weekly goal. Your squad sees whether you hit it.",
      "field": "weekly_commitment",
      "min": 1,
      "max": 7,
      "presets": [
        1,
        2,
        3,
        4,
        5,
        6,
        7
      ]
    },
    {
      "id": "gap",
      "type": "info",
      "layout": "gap",
      "title": "Here's the gap",
      "body": "You want {goal} workouts a week and do {current} today. That's how many you're leaving on the table.",
      "params": {
        "current": "days_now",
        "goal": "weekly_commitment"
      },
      "copy": {
        "unit": "workouts a year",
        "none_title": "You're already there.",
        "none_body": "The hard part is staying there. That's what a squad is for."
      }
    },
    {
      "id": "obstacles",
      "type": "multi_choice",
      "title": "What usually gets in the way?",
      "body": "Pick any that apply.",
      "options": [
        {
          "value": "busy",
          "label": "A busy schedule"
        },
        {
          "value": "motivation",
          "label": "I lose motivation after a few weeks"
        },
        {
          "value": "nobody_notices",
          "label": "Nobody notices when I skip"
        },
        {
          "value": "bored",
          "label": "I get bored of the same routine"
        },
        {
          "value": "energy",
          "label": "Low energy or injuries"
        },
        {
          "value": "unsure",
          "label": "I'm not sure where to start"
        }
      ]
    },
    {
      "id": "tried",
      "type": "multi_choice",
      "title": "What have you tried before?",
      "body": "Pick any that apply.",
      "options": [
        {
          "value": "gym",
          "label": "A gym membership"
        },
        {
          "value": "apps",
          "label": "Fitness apps or trackers"
        },
        {
          "value": "trainer",
          "label": "A personal trainer"
        },
        {
          "value": "friend",
          "label": "Working out with a friend"
        },
        {
          "value": "willpower",
          "label": "Willpower alone"
        },
        {
          "value": "nothing",
          "label": "Nothing yet"
        }
      ],
      "branches": [
        {
          "when": {
            "step": "obstacles",
            "includes": "nobody_notices"
          },
          "goto": "reframe_noticed"
        }
      ],
      "next": "reframe"
    },
    {
      "id": "reframe_noticed",
      "type": "info",
      "title": "It's not your willpower.",
      "body": "You said it yourself: nobody notices when you skip. Most plans are built for one person, so skipping gets easy. Squad Six puts your workouts in front of a squad chasing the same goal, every week.",
      "cta": "Show me how",
      "next": "how_it_works"
    },
    {
      "id": "reframe",
      "type": "info",
      "title": "It's not your willpower.",
      "body": "Most plans are built for one person. When nobody notices you skipped, skipping gets easy. Squad Six puts your workouts in front of a squad chasing the same goal, every week.",
      "cta": "Show me how"
    },
    {
      "id": "how_it_works",
      "type": "info",
      "layout": "how_it_works",
      "title": "How Squad Six works",
      "items": [
        {
          "title": "Start a live workout",
          "body": "Run, walk, ride, lift, swim, yoga, HIIT or a guided plan. Your phone is enough for most workouts. No watch needed."
        },
        {
          "title": "Earn points you can trust",
          "body": "Points are worked out on our side and checked against evidence: GPS, phone motion, your set log, Apple Health and heart rate."
        },
        {
          "title": "Train as a squad",
          "body": "Up to six athletes, with squad chat, a weekly squad goal and weekly challenges."
        },
        {
          "title": "Climb the standings",
          "body": "Squads and athletes ranked in your city, your country and the world. Each season runs January to December."
        },
        {
          "title": "Fuel your training",
          "body": "Squad Six Nutrition, our optional food tracker, lives in the Nutrition tab. It never affects points."
        }
      ]
    },
    {
      "id": "privacy",
      "type": "info",
      "title": "You choose what's shared.",
      "body": "Your squad sees your workouts and points. Teammates see your city, never your exact location. Meals, calories and weight stay private to you. Nothing goes on the Social feed unless you post it.",
      "cta": "Sounds good"
    },
    {
      "id": "commitments",
      "type": "info",
      "layout": "how_it_works",
      "title": "What you're signing up for",
      "body": "Squad Six works when everyone keeps a few simple promises.",
      "items": [
        {
          "title": "Hit your weekly goal",
          "body": "Your squad sees whether you made it. Missing a week is fine; telling them is better."
        },
        {
          "title": "Start workouts when you start",
          "body": "Points come from live workouts and real evidence, never typed-in numbers."
        },
        {
          "title": "Show up for your squad",
          "body": "Cheer their workouts, join the weekly challenge, and say so when you need a break."
        }
      ],
      "cta": "I'm in"
    },
    {
      "id": "squad",
      "type": "single_choice",
      "title": "Who are you training with?",
      "body": "You'll set this up right after. Solo athletes still get weekly challenges.",
      "options": [
        {
          "value": "code",
          "label": "I have an invite code"
        },
        {
          "value": "start",
          "label": "I'll start a squad and invite friends"
        },
        {
          "value": "none",
          "label": "I don't have a squad yet"
        }
      ]
    },
    {
      "id": "display_name",
      "type": "text",
      "title": "What should your squad call you?",
      "body": "Your first name or a nickname. You can change it later.",
      "field": "display_name",
      "maxLength": 80
    },
    {
      "id": "city",
      "type": "city",
      "title": "Where do you train?",
      "body": "Your squad and the standings show your city, never your exact location.",
      "field": "city"
    },
    {
      "id": "training_environment",
      "type": "single_choice",
      "title": "Where do you mostly train?",
      "body": "Only you see this. You can save your gym or home gym later in Settings.",
      "options": [
        {
          "value": "gym",
          "label": "At a gym"
        },
        {
          "value": "home",
          "label": "At home"
        },
        {
          "value": "outdoors",
          "label": "Outdoors"
        },
        {
          "value": "mixed",
          "label": "A mix"
        }
      ]
    },
    {
      "id": "plan",
      "type": "info",
      "layout": "plan",
      "title": "Your plan is ready, {name}",
      "params": {
        "goal": "weekly_commitment",
        "squad": "squad",
        "name": "display_name",
        "city": "city"
      },
      "copy": {
        "goal": "{goal} workouts a week",
        "squad_code": "Join with your invite code",
        "squad_start": "Start your own squad",
        "squad_none": "Train solo and find a squad anytime",
        "season": "{weeks} weeks left in the {year} season"
      },
      "cta": "Save my plan"
    },
    {
      "id": "signup",
      "type": "signup",
      "title": "Save your plan",
      "body": "Create your account so your points, your squad and your logs are kept safe."
    },
    {
      "id": "watch",
      "type": "single_choice",
      "title": "Do you wear a watch or fitness tracker?",
      "body": "Workouts it saves to Apple Health, in its own app or apps like Ladder, can count here too.",
      "options": [
        {
          "value": "apple_watch",
          "label": "Apple Watch"
        },
        {
          "value": "other",
          "label": "Another watch or tracker"
        },
        {
          "value": "no",
          "label": "No"
        }
      ],
      "branches": [
        {
          "when": {
            "step": "watch",
            "equals": "other"
          },
          "goto": "other_tracker"
        },
        {
          "when": {
            "step": "watch",
            "equals": "no"
          },
          "goto": "nutrition"
        }
      ]
    },
    {
      "id": "watch_setup",
      "type": "info",
      "layout": "how_it_works",
      "title": "Let your watch back up your workouts",
      "body": "Points from your watch need its heart rate. Apple asks once which data Squad Six can read.",
      "items": [
        {
          "title": "Tap Turn On All",
          "body": "On Apple's screen, turn on everything, Heart Rate included. Without heart rate, watch workouts count for your goal but earn no points."
        },
        {
          "title": "Changed your mind later?",
          "body": "Settings → Privacy & Security → Health → Squad Six turns each one on or off."
        }
      ],
      "cta": "Continue",
      "next": "nutrition"
    },
    {
      "id": "other_tracker",
      "type": "info",
      "title": "If it syncs to Apple Health, it counts",
      "body": "Garmin, Oura, WHOOP and others can save workouts to Apple Health. Turn that on in their app, then allow Squad Six to read workouts and heart rate. Without heart rate, those workouts count for your goal but earn no points.",
      "cta": "Continue"
    },
    {
      "id": "nutrition",
      "type": "info",
      "layout": "how_it_works",
      "title": "Squad Six Nutrition, if you want it",
      "body": "An optional food tracker in the Nutrition tab. Skip it and nothing changes.",
      "items": [
        {
          "title": "Log meals in seconds",
          "body": "Snap a photo and AI suggests what's on the plate; you check it and save."
        },
        {
          "title": "Private to you",
          "body": "Meals, calories and weight are never shared with your squad."
        },
        {
          "title": "Never affects points",
          "body": "Nutrition is separate from competing. Paying for it never changes points, rankings or awards."
        }
      ],
      "cta": "Continue"
    },
    {
      "id": "paywall",
      "type": "paywall",
      "title": "Free to compete. Always.",
      "body": "Squad Six was built to make fitness accountability accessible to everyone.",
      "items": [
        {
          "title": "Everything competitive is free",
          "body": "Create your squad, track workouts, compete in seasons and earn achievements, completely free."
        },
        {
          "title": "Nutrition is optional",
          "body": "Our optional Nutrition subscription helps cover the cost of AI-powered food recognition and keeps Squad Six running."
        },
        {
          "title": "Everyone competes on equal terms",
          "body": "Paying never changes points, rankings or awards."
        }
      ],
      "cta": "Continue for free"
    }
  ]
}
$json$::jsonb);
-- ONBOARDING_V7_END

-- complete_onboarding also keeps the training environment answer (same signature, so installed apps call it as before).
create or replace function public.complete_onboarding(
  flow_version int,
  answers jsonb,
  display_name text,
  city_id bigint,
  home_timezone text,
  weekly_commitment int
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  environment text;
begin
  if uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if not exists (select 1 from public.onboarding_flows where version = flow_version) then
    raise exception 'unknown_flow' using errcode = 'P0001';
  end if;
  if jsonb_typeof(answers) <> 'object' or pg_column_size(answers) > 16384 then
    raise exception 'invalid_answers' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(display_name, ''))) not between 1 and 80 then
    raise exception 'invalid_display_name' using errcode = 'P0001';
  end if;
  if city_id is not null and not exists (select 1 from public.cities c where c.id = complete_onboarding.city_id) then
    raise exception 'invalid_city' using errcode = 'P0001';
  end if;
  if weekly_commitment is not null and weekly_commitment not between 1 and 14 then
    raise exception 'invalid_weekly_commitment' using errcode = 'P0001';
  end if;
  if home_timezone is null then
    raise exception 'timezone_required' using errcode = 'P0001';
  end if;

  -- Only a known value; anything else is ignored rather than failing onboarding.
  environment := answers ->> 'training_environment';
  if environment not in ('gym', 'home', 'outdoors', 'mixed') then
    environment := null;
  end if;

  -- Same rules as changing it later (valid name; at most one change per 7 days).
  perform public.set_home_timezone(home_timezone);

  update public.profiles
  set display_name = btrim(complete_onboarding.display_name),
      city_id = coalesce(complete_onboarding.city_id, profiles.city_id)
  where id = uid;

  update public.profile_private
  set weekly_commitment = coalesce(complete_onboarding.weekly_commitment, profile_private.weekly_commitment),
      training_environment = coalesce(environment, profile_private.training_environment),
      onboarding_flow_version = flow_version,
      onboarding_answers = answers,
      onboarding_step = null,
      onboarding_completed_at = coalesce(onboarding_completed_at, now())
  where user_id = uid;
end;
$$;

revoke all on function public.complete_onboarding(int, jsonb, text, bigint, text, int) from public, anon;
grant execute on function public.complete_onboarding(int, jsonb, text, bigint, text, int) to authenticated;
