-- Onboarding flow v5 (Caleb, 2026-12-13): v4 plus an Apple Watch question after the account step.
--
-- Imported watch workouts earn points only with heart rate, and iOS shows its Apple Health permission
-- sheet once. Someone who turns heart rate off there gets 0 points with no sign why (it happened to Caleb).
-- So a watch wearer is asked, right after creating the account, to allow everything on that sheet.
--
-- "watch_setup" uses the existing how_it_works layout so app builds that predate it still show it (as a
-- plain screen); newer builds add the button that opens Apple's sheet. No new answer feeds the profile.
-- 18 screens with a watch (17 without): sign-up 15th, Pro offer last.

update public.onboarding_flows set active = false where active;
-- ONBOARDING_V5_START
insert into public.onboarding_flows (version, active, definition) values (5, true, $json$
{
  "version": 5,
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
          "body": "Log food by barcode, label photo or search, and set daily targets in the Nutrition tab."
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
      "title": "Do you wear an Apple Watch?",
      "body": "Workouts it records, in its own app or apps like Ladder, can count here too.",
      "options": [
        {
          "value": "yes",
          "label": "Yes"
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
            "equals": "no"
          },
          "goto": "paywall"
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
      "cta": "Continue"
    },
    {
      "id": "paywall",
      "type": "paywall",
      "title": "Go further with Pro",
      "body": "Squad Six is free to use. Pro is coming soon and will add:",
      "items": [
        {
          "title": "Progress analytics",
          "body": "See your trends across the season."
        },
        {
          "title": "Captain tools",
          "body": "More ways to lead and grow your squad."
        },
        {
          "title": "Achievement history",
          "body": "Every streak and challenge you've earned, kept."
        }
      ],
      "cta": "Continue free"
    }
  ]
}
$json$::jsonb);
-- ONBOARDING_V5_END
