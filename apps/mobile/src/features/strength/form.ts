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
  assisted_squat: {
    steps: ["Hold a door frame or chair back lightly, feet shoulder-width.", "Sit down between your hips as low as is comfortable, chest up.", "Stand up, using your hands only as much as you need."],
    mistakes: ["Pulling hard with the arms instead of using the legs.", "Knees caving in."],
  },
  bw_bulgarian_split_squat: {
    steps: ["Back foot laces-down on a chair, front foot a long stride ahead.", "Lower straight down until the back knee nearly touches the floor.", "Drive up through the front heel; finish all reps, then switch legs."],
    mistakes: ["Front foot too close, so the heel lifts.", "Pushing off the back foot."],
  },
  shrimp_squat: {
    steps: ["Stand on one leg, hold the other foot behind you.", "Lower until the back knee touches the floor, chest forward for balance.", "Stand up on the working leg without letting go."],
    mistakes: ["Dropping into the bottom.", "Front knee caving in."],
  },
  pistol_squat: {
    steps: ["Stand on one leg, the other straight out in front, arms forward.", "Sit all the way down on the standing leg, heel flat.", "Stand up without the free foot touching the floor."],
    mistakes: ["Heel lifting off the floor.", "Rounding over to get down: use a box until the range is there."],
  },
  incline_push_up: {
    steps: ["Hands on a bench, table or wall, just wider than your shoulders.", "Body in one straight line, lower your chest to the edge.", "Push back up as one piece."],
    mistakes: ["Hips sagging or piking.", "Elbows flared straight out."],
  },
  knee_push_up: {
    steps: ["Knees on the floor, hands just wider than your shoulders.", "Straight line from knees to head; lower your chest to just above the floor.", "Push back up."],
    mistakes: ["Hips bent so the bottom sticks up.", "Only lowering halfway."],
  },
  ring_push_up: {
    steps: ["Rings low, hands on them, body straight.", "Lower until your chest is level with the rings, keeping them close to your sides.", "Press up and turn the rings out a little at the top."],
    mistakes: ["Letting the rings drift wide.", "Hips sagging."],
  },
  archer_push_up: {
    steps: ["Hands very wide, fingers turned out.", "Bend one arm and lower towards that hand, keeping the other arm straight.", "Push back to the middle; alternate sides or do one side, then the other."],
    mistakes: ["Bending both arms (that is a wide push-up).", "Twisting the hips."],
  },
  pseudo_planche_push_up: {
    steps: ["Hands beside your waist, fingers turned out, shoulders ahead of your hands.", "Keep that lean and lower your chest towards the floor.", "Press up while keeping the shoulders forward."],
    mistakes: ["Losing the forward lean as you push.", "Hips sagging."],
  },
  negative_dip: {
    steps: ["Jump or step to the top with arms straight, shoulders down.", "Lower slowly over 3–5 seconds until the upper arms are about level with the floor.", "Step back to the top and repeat."],
    mistakes: ["Dropping quickly through the bottom.", "Going so deep it hurts the front of the shoulder."],
  },
  ring_dip: {
    steps: ["Support on the rings, arms straight, rings by your hips and turned out.", "Lower until the upper arms are about level with the floor, rings close to the body.", "Press back up and turn the rings out at the top."],
    mistakes: ["Rings drifting away from the body.", "Shrugging the shoulders up."],
  },
  weighted_dip: {
    steps: ["Vest on, support on the bars with arms straight.", "Lower until the upper arms are about level with the floor, leaning slightly forward.", "Press back up."],
    mistakes: ["Adding weight before 3 sets of 10 clean dips.", "Going too deep."],
  },
  wall_handstand_hold: {
    steps: ["Hands a hand-length from the wall, walk your feet up it until your chest faces the wall.", "Arms straight, push the floor away, body in a straight line.", "Hold, then walk back down with control."],
    mistakes: ["Arching the lower back.", "Bending the arms."],
  },
  wall_handstand_push_up: {
    steps: ["Handstand with your back to the wall, hands just wider than the shoulders.", "Lower your head to the floor in a triangle with your hands.", "Press back up to straight arms."],
    mistakes: ["Elbows flaring straight out.", "Dropping onto the head: lower under control."],
  },
  band_pull_apart: {
    steps: ["Hold a band at shoulder height, arms straight, hands shoulder-width.", "Pull the band apart until it touches your chest, squeezing the shoulder blades.", "Return slowly."],
    mistakes: ["Shrugging the shoulders up.", "Bending the elbows to cheat the range."],
  },
  scapular_pull_up: {
    steps: ["Hang with straight arms.", "Pull your shoulders down and back so your body rises a few centimetres, arms still straight.", "Lower back to a full hang."],
    mistakes: ["Bending the arms.", "Swinging."],
  },
  negative_pull_up: {
    steps: ["Jump or step up until your chin is over the bar.", "Lower slowly over 3–5 seconds to straight arms.", "Step back up and repeat."],
    mistakes: ["Dropping the last part of the way.", "Kicking to get to the top."],
  },
  band_assisted_pull_up: {
    steps: ["Loop the band over the bar and put a knee or foot in it.", "Pull your chest towards the bar, elbows to your ribs.", "Lower all the way to straight arms."],
    mistakes: ["Bouncing out of the bottom on the band.", "Half reps."],
  },
  archer_pull_up: {
    steps: ["Wide grip, pull towards one hand while the other arm straightens along the bar.", "Chin over the working hand.", "Lower under control, then switch sides."],
    mistakes: ["Both arms bending equally.", "Kipping."],
  },
  weighted_pull_up: {
    steps: ["Vest on, hang with arms straight and shoulders down.", "Pull your chest towards the bar.", "Lower all the way."],
    mistakes: ["Adding weight before 3 sets of 8 clean pull-ups.", "Shortening the range as it gets heavy."],
  },
  ring_row: {
    steps: ["Rings at waist height, lean back holding them, body straight.", "Pull your chest to the rings, elbows close.", "Lower to straight arms. Walk your feet forward to make it harder."],
    mistakes: ["Hips sagging.", "Shrugging up."],
  },
  inverted_row: {
    steps: ["Lie under a sturdy table or low bar, grip just wider than shoulders.", "Body straight, pull your chest to the edge.", "Lower to straight arms."],
    mistakes: ["Hips sagging.", "Leading with the chin."],
  },
  feet_elevated_inverted_row: {
    steps: ["Under a sturdy table, heels on a chair so your body is level.", "Pull your chest to the edge, body straight.", "Lower to straight arms."],
    mistakes: ["Hips dropping.", "Half reps."],
  },
  hollow_rock: {
    steps: ["Get into a hollow hold: lower back pressed down, arms and legs long.", "Rock back and forth from shoulders to hips, keeping the shape.", "Keep it slow and small."],
    mistakes: ["Lower back lifting.", "Bending at the hips to rock."],
  },
  hollow_hold: {
    steps: ["On your back, press the lower back into the floor.", "Lift shoulders and legs a little off the floor, arms long by your ears.", "Bend the knees or bring the arms in to make it easier."],
    mistakes: ["Lower back arching off the floor.", "Holding your breath."],
  },
  hanging_knee_raise: {
    steps: ["Hang from the bar, shoulders pulled down.", "Bring your knees up towards your chest, curling the hips.", "Lower slowly without swinging."],
    mistakes: ["Swinging for momentum.", "Only lifting the knees to hip height."],
  },
  hanging_leg_raise: {
    steps: ["Hang from the bar, shoulders pulled down.", "Lift straight legs to hip height or higher, curling the hips.", "Lower slowly without swinging."],
    mistakes: ["Swinging for momentum.", "Bending the knees to finish."],
  },
  toes_to_bar: {
    steps: ["Hang from the bar, shoulders pulled down.", "Lift your legs, curling the hips, until your toes touch the bar.", "Lower with control."],
    mistakes: ["Big swings to get there.", "Missing the bar and calling it a rep."],
  },
  v_up: {
    steps: ["Lie flat, arms overhead, legs long.", "Lift arms and legs together to meet over your hips.", "Lower slowly back to flat."],
    mistakes: ["Throwing the arms to get up.", "Bending the knees a lot."],
  },
  tuck_l_sit: {
    steps: ["Hands on the parallettes, press down until your hips lift.", "Bring the knees to the chest and hold, arms straight.", "Breathe and hold."],
    mistakes: ["Shrugging the shoulders up.", "Bending the arms."],
  },
  l_sit: {
    steps: ["Hands on the parallettes, press down and lift your hips.", "Straighten your legs in front, level with the floor.", "Hold with arms locked."],
    mistakes: ["Legs dropping below level.", "Rounding forward and shrugging."],
  },
  pike_push_up: {
    steps: ["Hips high so your body makes an upside-down V, hands shoulder-width.", "Lower the top of your head towards the floor in front of your hands.", "Press back up."],
    mistakes: ["Turning it into a push-up by dropping the hips.", "Elbows flaring straight out."],
  },
  elevated_pike_push_up: {
    steps: ["Feet on a chair or bench, hands on the floor, hips high.", "Lower your head towards the floor in front of your hands.", "Press back up."],
    mistakes: ["Hips drifting backwards.", "Dropping onto the head."],
  },
  bench_dip: {
    steps: ["Hands on the edge of a sturdy bench or chair, fingers forward.", "Lower until your elbows are about 90°, back close to the bench.", "Press back up."],
    mistakes: ["Going so deep it hurts the front of the shoulder.", "Elbows flaring out."],
  },
};

/** True when the exercise has its own guide rather than its movement pattern's shared one. */
export const hasOwnGuide = (e: Pick<Exercise, "id">) => e.id in OWN;

export function formGuide(e: Pick<Exercise, "id" | "pattern">): FormGuide {
  return OWN[e.id] ?? PATTERN[e.pattern];
}
