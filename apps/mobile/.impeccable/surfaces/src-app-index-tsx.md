---
version: 1
slug: "src-app-index-tsx"
primary_target: "src/app/index.tsx"
related_targets: ["src/app/onboarding.tsx"]
---

# Surface brief: Squad Six mobile app (all screens)

Scope: the whole iPhone app's visual world (replaces "Trail Blaze", 2026-11-19). Mode: Operate. Audience: adults restarting the habit, with their squad of up to six. Task: see where I and my squad stand this week, start a workout in one tap. Constraints: Caleb pinned the Nike design system from getdesign.md (2026-11-29), app only, website untouched; no Nike logo, name, fonts or photography; light and dark both supported (dark is the inverse); native iOS controls; the weekly mark becomes plain bar segments.

## Direction contract

THESIS: Billboard numbers above a quiet interface. Your week and your squad's are read like a scoreboard, in huge condensed numerals on a solid ink block; everything else steps back to black, white and one grey. Refuses the category default of rings, gradients and a bright accent colour.

OWN-WORLD: White ground, soft-cloud (#F5F5F5) square cards, ink (#111111) text and the one primary pill; dark mode inverts (ink ground, white pill). Bebas Neue (condensed caps) for the timer, hero numbers, stat numbers and the squad name; Inter for everything else. Two shapes only: square containers, pill controls. Flat: no shadows, colour only for status.

STORY: Open the app, read your week and your five teammates' weeks in one glance on the ink board, start today's workout with one tap.

FIRST VIEWPORT: Home. The squad name as a Bebas billboard headline. The week board: a solid ink block, the goal line in Bebas ("1 OF 5 DAYS THIS WEEK"), then six columns of flat bar segments on one baseline (solid = day trained, dark grey = day left, yours white and brightest, open seats dashed). Below: soft-cloud cards. Footer: "Run again" (ink pill) beside "Other workout" (grey pill).

FORM: pinned whole by the user (Nike system from getdesign.md, adapted). seed: none (pinned). Signature move: the ink week board with bar segments, repeated on the finished-workout screen where today's segment fills in.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict and DESIGN.md.
