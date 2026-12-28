-- Onboarding flow v9 (2026-12-25): wording only, on the Apple Health screen. It said "Tap Turn On All", a button
-- iOS 27 no longer has, and iOS 27 then asks how much to share. The new words name the two switches instead, so they
-- fit older versions too. The app looks back 7 days, so sharing the past 30 is enough.
-- Same steps, branches and answers as v8, so installed builds show it as they are. As with every new version, someone
-- in the middle of onboarding starts again.

update public.onboarding_flows set active = false where active;
-- ONBOARDING_V9_START
insert into public.onboarding_flows (version, active, definition) values (9, true, $json$
{
  "version": 9,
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
          "title": "Log it live, or bring it in",
          "body": "Log gym and calisthenics workouts live, set by set. Runs, rides, swims and other sports come in from Apple Health, recorded by your watch or another app."
        },
        {
          "title": "Earn points you can trust",
          "body": "Points are worked out on our side from real evidence: the sets you log live, and workouts and heart rate from Apple Health. Nobody types in points."
        },
        {
          "title": "Train as a squad",
          "body": "Up to six athletes, with squad chat, a weekly squad goal and weekly challenges."
        },
        {
          "title": "Climb the standings",
          "body": "Squads and athletes ranked in your city and your country, every month and every season. Four seasons a year: Winter, Spring, Summer and Fall."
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
          "title": "Turn on Workouts and Heart Rate",
          "body": "Without heart rate, watch workouts count for your goal but earn no points."
        },
        {
          "title": "How much to share",
          "body": "If Apple asks, the past 30 days is enough."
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
-- ONBOARDING_V9_END
