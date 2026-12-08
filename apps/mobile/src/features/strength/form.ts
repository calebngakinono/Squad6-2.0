import type { Exercise, Pattern } from "./library";

// How to do each exercise: a few short steps and the mistakes people most often make. Written for the
// app as general coaching guidance (no claims about the person, nothing measured). Most guidance is
// shared by every exercise of a movement pattern; an exercise with its own set-up or a different
// movement has its own entry. Every library exercise has a guide (form.test.ts checks).

export type FormGuide = { steps: readonly string[]; mistakes: readonly string[] };

const PATTERN: Record<Pattern, FormGuide> = {
  squat: {
    steps: ["Feet about shoulder-width, toes turned out a little.", "Brace your stomach, then sit down and back between your hips.", "Go as low as you can with a flat back, then drive up through the whole foot."],
    mistakes: ["Knees caving in: push them out over your toes.", "Heels lifting: keep your weight over the middle of the foot.", "Rounding the lower back at the bottom."],
  },
  hinge: {
    steps: ["Stand tall, weight close to your legs, soft knees.", "Push your hips back and let your chest come forward with a flat back.", "Feel the stretch in your hamstrings, then squeeze your glutes to stand up."],
    mistakes: ["Rounding the back to reach lower.", "Turning it into a squat: the hips go back, the knees barely bend.", "Letting the weight drift away from your legs."],
  },
  lunge: {
    steps: ["Take a long enough stride that your front shin stays fairly upright.", "Lower straight down until the back knee is just above the floor.", "Push through the front heel to come back up."],
    mistakes: ["Front knee collapsing inwards.", "Steps too short, so the heel lifts.", "Leaning far forward instead of going down."],
  },
  glute_bridge: {
    steps: ["Feet flat, hip-width, heels close enough that shins are vertical at the top.", "Tuck your chin and ribs down, then drive your hips up.", "Squeeze your glutes hard at the top, then lower with control."],
    mistakes: ["Arching the lower back instead of extending the hips.", "Pushing through the toes: drive through the heels."],
  },
  knee_flexion: {
    steps: ["Line your knees up with the machine's pivot (or keep hips down on the floor).", "Curl your heels towards your glutes.", "Lower slowly all the way."],
    mistakes: ["Hips lifting to swing the weight.", "Dropping the weight on the way down."],
  },
  knee_extension: {
    steps: ["Knees in line with the pivot, pad on the front of the ankles.", "Straighten your legs fully and pause.", "Lower slowly."],
    mistakes: ["Kicking the weight up with momentum.", "Only doing half the range."],
  },
  calf: {
    steps: ["Balls of the feet on the edge, heels free.", "Lower the heels for a full stretch.", "Rise as high as you can and pause at the top."],
    mistakes: ["Bouncing quickly through short reps.", "Bending the knees to help."],
  },
  horizontal_push: {
    steps: ["Shoulder blades squeezed back and down, feet planted.", "Lower to the middle of the chest with elbows about 45° from your body.", "Press back up in a slight arc over your shoulders."],
    mistakes: ["Elbows flared straight out to the sides.", "Bouncing off the chest.", "Hips lifting off the bench."],
  },
  incline_push: {
    steps: ["Bench at 30–45°, shoulder blades back and down.", "Lower to the upper chest with elbows tucked a little.", "Press up over your shoulders."],
    mistakes: ["Bench too steep, turning it into a shoulder press.", "Arching off the bench to push."],
  },
  chest_fly: {
    steps: ["Slight bend in the elbows, kept the same throughout.", "Open the arms wide until you feel a chest stretch.", "Bring the hands together as if hugging a tree."],
    mistakes: ["Bending and straightening the elbows (that's a press).", "Going too heavy and losing the stretch."],
  },
  vertical_push: {
    steps: ["Brace your stomach and squeeze your glutes.", "Press straight up, moving your head back slightly so the weight passes close.", "Finish with arms straight overhead, then lower to the shoulders."],
    mistakes: ["Leaning back and arching the lower back.", "Pressing forward instead of straight up."],
  },
  lateral_raise: {
    steps: ["Slight bend in the elbows, slight lean forward.", "Raise the arms out to the sides to shoulder height.", "Lower slowly."],
    mistakes: ["Swinging the body to lift the weight.", "Shrugging the shoulders up to the ears."],
  },
  rear_delt: {
    steps: ["Arms long, shoulders down.", "Pull the arms out and back, squeezing between the shoulder blades.", "Pause, then return slowly."],
    mistakes: ["Using the lower back to heave the weight.", "Shrugging instead of pulling back."],
  },
  horizontal_pull: {
    steps: ["Flat back, shoulders down away from the ears.", "Pull towards your lower ribs, leading with the elbows.", "Squeeze the shoulder blades together, then let the arms straighten fully."],
    mistakes: ["Jerking the weight with the lower back.", "Shrugging up instead of pulling back.", "Cutting the stretch short."],
  },
  vertical_pull: {
    steps: ["Grip a little wider than your shoulders, chest up.", "Pull your elbows down towards your ribs.", "Bring the bar to your upper chest, then straighten the arms fully."],
    mistakes: ["Leaning far back and rowing the weight.", "Pulling behind the neck.", "Stopping before the arms are straight."],
  },
  back_extension: {
    steps: ["Hips on the pad (or lying face down), arms crossed or by your sides.", "Lower with a flat back.", "Lift until your body is in a straight line, squeezing the glutes."],
    mistakes: ["Swinging up past straight and over-arching.", "Rushing the reps."],
  },
  biceps: {
    steps: ["Elbows pinned at your sides.", "Curl the weight up without moving the elbows forward.", "Lower all the way, slowly."],
    mistakes: ["Swinging the body to start the rep.", "Elbows drifting forward.", "Half reps at the bottom."],
  },
  triceps: {
    steps: ["Upper arms still, elbows pointing the same way throughout.", "Straighten the arms fully.", "Bend back slowly to a full stretch."],
    mistakes: ["Elbows flaring out.", "Moving the shoulders to help the weight."],
  },
  core_flexion: {
    steps: ["Breathe out as you curl.", "Bring ribs towards hips (or legs towards ribs) slowly.", "Lower with control without fully relaxing."],
    mistakes: ["Pulling on the neck.", "Swinging with momentum."],
  },
  core_brace: {
    steps: ["Squeeze your glutes and stomach as if bracing for a poke.", "Keep a straight line, lower back neither sagging nor arched.", "Breathe steadily."],
    mistakes: ["Hips sagging or piking up.", "Holding your breath."],
  },
  core_rotation: {
    steps: ["Brace first, then move slowly.", "Rotate (or resist rotation) from the trunk, not the arms.", "Keep the hips still."],
    mistakes: ["Twisting from the arms only.", "Rushing the reps."],
  },
  carry: {
    steps: ["Pick the weights up with a flat back.", "Stand tall, shoulders down, and walk with short, steady steps.", "Set them down with control."],
    mistakes: ["Leaning to one side.", "Shoulders shrugging up."],
  },
};

const OWN: Record<string, FormGuide> = {
  leg_press: {
    steps: ["Feet shoulder-width in the middle of the platform.", "Lower until your knees are around 90°, lower back flat on the pad.", "Press through the whole foot without locking the knees hard."],
    mistakes: ["Lowering so far your hips curl off the pad.", "Knees caving in.", "Locking the knees out sharply."],
  },
  goblet_squat: {
    steps: ["Hold one dumbbell upright against your chest, elbows under it.", "Sit down between your hips, chest up.", "Drive up through the whole foot."],
    mistakes: ["Letting the weight pull you forward.", "Heels lifting."],
  },
  kettlebell_swing: {
    steps: ["Hike the bell back between your legs, hips back, flat back.", "Snap the hips forward hard: the arms just guide it to chest height.", "Let it fall back and hinge again."],
    mistakes: ["Squatting the bell instead of hinging.", "Lifting with the arms.", "Leaning back at the top."],
  },
  deadlift: {
    steps: ["Bar over the middle of the foot, shins close.", "Grip just outside the legs, chest up, flat back, take the slack out of the bar.", "Push the floor away and stand tall; lower the same way."],
    mistakes: ["Rounding the back off the floor.", "Bar drifting away from the legs.", "Jerking the bar instead of pulling it smoothly."],
  },
  push_up: {
    steps: ["Hands just wider than shoulders, body in one straight line.", "Lower your chest to just above the floor, elbows about 45° out.", "Push back up as one piece."],
    mistakes: ["Hips sagging.", "Elbows flared wide.", "Head dropping first."],
  },
  dip: {
    steps: ["Arms straight, shoulders down.", "Lower until the upper arms are about level with the floor, leaning slightly forward.", "Press back up."],
    mistakes: ["Going so deep it hurts the front of the shoulder.", "Shrugging the shoulders up."],
  },
  pull_up: {
    steps: ["Hang with arms straight, shoulders pulled down.", "Pull your chest towards the bar, elbows to your ribs.", "Lower all the way, under control."],
    mistakes: ["Kipping or swinging.", "Half reps that stop short of straight arms."],
  },
  chin_up: {
    steps: ["Palms facing you, about shoulder-width.", "Pull until your chin is over the bar.", "Lower all the way."],
    mistakes: ["Kicking the legs.", "Not straightening the arms at the bottom."],
  },
  hip_thrust: {
    steps: ["Upper back on the bench edge, bar padded over the hips.", "Tuck the chin and drive the hips up until the body is flat.", "Squeeze, then lower."],
    mistakes: ["Arching the lower back at the top.", "Feet too far away, so the hamstrings take over."],
  },
  plank: {
    steps: ["Forearms under shoulders, body straight from head to heels.", "Squeeze glutes and stomach.", "Breathe and hold."],
    mistakes: ["Hips sagging.", "Hips too high."],
  },
  side_plank: {
    steps: ["Elbow under shoulder, feet stacked.", "Lift the hips into a straight line.", "Hold, then switch sides."],
    mistakes: ["Hips drooping.", "Rolling forward."],
  },
  dead_bug: {
    steps: ["On your back, arms up, knees over hips.", "Press the lower back into the floor.", "Lower the opposite arm and leg slowly, then switch."],
    mistakes: ["Lower back lifting off the floor.", "Moving fast."],
  },
  face_pull: {
    steps: ["Rope at face height, thumbs pointing back.", "Pull towards your forehead, elbows high.", "Finish with the hands beside your ears."],
    mistakes: ["Pulling to the chest.", "Leaning back."],
  },
  farmers_carry: {
    steps: ["Pick up heavy dumbbells with a flat back.", "Stand tall and walk with short, even steps.", "Set them down under control."],
    mistakes: ["Leaning or twisting.", "Letting the shoulders round forward."],
  },
  pallof_press: {
    steps: ["Stand side-on to the cable, handle at the chest.", "Press straight out and resist the pull.", "Bring it back slowly."],
    mistakes: ["Letting the cable twist you.", "Standing too close to feel any pull."],
  },
};

export function formGuide(e: Pick<Exercise, "id" | "pattern">): FormGuide {
  return OWN[e.id] ?? PATTERN[e.pattern];
}
