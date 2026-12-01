// Exercise videos from wger.de (an open-source exercise database), shown unmodified inside the app.
// Every clip here is by "Goulart", licensed CC BY-SA 4.0, which allows showing it with credit: the video
// screen names the author, the source and the license. Matched to our library by hand (same exercise,
// the smallest clear clip). Exercises without a good match fall back to a video search.

export type ExerciseVideo = { url: string; author: string; wgerName: string; wgerExercise: number; seconds: number; mb: number };

export const VIDEO_LICENSE = { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" };

const VIDEOS: Record<string, ExerciseVideo> = {
  back_squat: { url: "https://wger.de/media/exercise-video/615/4a49b327-60a9-4e14-838f-42146a0f8c47.mp4", author: "Goulart", wgerName: "Squats", wgerExercise: 615, seconds: 14, mb: 12.2 },
  front_squat: { url: "https://wger.de/media/exercise-video/257/2a94a916-5508-41d7-8a6f-d98baf3f085e.mp4", author: "Goulart", wgerName: "Front Squats", wgerExercise: 257, seconds: 8, mb: 6.1 },
  leg_press: { url: "https://wger.de/media/exercise-video/371/ead7ed04-41e9-46f2-86c4-72694229ba72.mp4", author: "Goulart", wgerName: "Leg Press", wgerExercise: 371, seconds: 18, mb: 8.2 },
  hack_squat: { url: "https://wger.de/media/exercise-video/1414/c2928ee4-f89a-458c-aa44-eadc36049a17.mp4", author: "Goulart", wgerName: "Hack Squats", wgerExercise: 1414, seconds: 23, mb: 19.8 },
  romanian_deadlift: { url: "https://wger.de/media/exercise-video/507/b683ff23-5eb7-4631-bd82-12ca7cd61165.mp4", author: "Goulart", wgerName: "Romanian Deadlift", wgerExercise: 507, seconds: 13, mb: 8.1 },
  deadlift: { url: "https://wger.de/media/exercise-video/184/264851ae-0fa3-4ff8-9f55-4208c7fe1f2d.mp4", author: "Goulart", wgerName: "Deadlifts", wgerExercise: 184, seconds: 20, mb: 12.8 },
  walking_lunge: { url: "https://wger.de/media/exercise-video/206/bbf28534-6771-4bb3-934a-e8a7cb7961b8.mp4", author: "Goulart", wgerName: "Dumbbell Lunges Walking", wgerExercise: 206, seconds: 14, mb: 7.0 },
  bulgarian_split_squat: { url: "https://wger.de/media/exercise-video/1706/b49070e3-e460-4ad5-be17-fbcaa13ba6e9.mp4", author: "Goulart", wgerName: "Bulgarian Squat with Dumbbells", wgerExercise: 1706, seconds: 19, mb: 11.8 },
  hip_thrust: { url: "https://wger.de/media/exercise-video/294/c6cf78b8-25b8-4afe-854b-6d29af10fcc9.mp4", author: "Goulart", wgerName: "Hip Thrust", wgerExercise: 294, seconds: 26, mb: 15.9 },
  leg_curl: { url: "https://wger.de/media/exercise-video/365/61c8c988-2a61-4254-b992-52f68b822eff.mp4", author: "Goulart", wgerName: "Leg Curls (laying)", wgerExercise: 365, seconds: 15, mb: 9.7 },
  standing_calf_raise: { url: "https://wger.de/media/exercise-video/622/53776e4d-a2f3-4042-b3c1-b0f2be2d99af.mp4", author: "Goulart", wgerName: "Standing Calf Raises", wgerExercise: 622, seconds: 17, mb: 6.8 },
  bench_press: { url: "https://wger.de/media/exercise-video/73/332ccc3a-dd4d-4f75-b8b3-ef9dac393f66.mp4", author: "Goulart", wgerName: "Bench Press", wgerExercise: 73, seconds: 16, mb: 0.8 },
  db_bench_press: { url: "https://wger.de/media/exercise-video/75/9b11376f-ba10-4e74-b43d-fd22a077e960.mp4", author: "Goulart", wgerName: "Benchpress Dumbbells", wgerExercise: 75, seconds: 14, mb: 4.3 },
  chest_press: { url: "https://wger.de/media/exercise-video/1694/f6e35627-9e39-4feb-92be-21e7837afe0c.MP4", author: "Goulart", wgerName: "Flat Machine Press", wgerExercise: 1694, seconds: 25, mb: 9.4 },
  dip: { url: "https://wger.de/media/exercise-video/194/7bd969ea-a602-420b-ab92-607388f2f91b.mp4", author: "Goulart", wgerName: "Dips", wgerExercise: 194, seconds: 10, mb: 4.3 },
  incline_bench_press: { url: "https://wger.de/media/exercise-video/538/1add5513-4c51-49d1-affe-e8ccfc6a4526.mp4", author: "Goulart", wgerName: "Incline Bench Press - Barbell", wgerExercise: 538, seconds: 20, mb: 5.9 },
  incline_db_press: { url: "https://wger.de/media/exercise-video/537/e8987644-a057-43e4-a404-b9794dfe23ad.mp4", author: "Goulart", wgerName: "Incline Bench Press - Dumbbell", wgerExercise: 537, seconds: 27, mb: 10.2 },
  cable_fly: { url: "https://wger.de/media/exercise-video/1691/d6f679ac-5ab1-489b-97e5-2425d4606698.MP4", author: "Goulart", wgerName: "Cable Fly Lower Chest", wgerExercise: 1691, seconds: 10, mb: 4.7 },
  db_fly: { url: "https://wger.de/media/exercise-video/238/8b5935a2-0cfb-4579-9e8f-40b6218d1d25.MP4", author: "Goulart", wgerName: "Fly With Dumbbells", wgerExercise: 238, seconds: 46, mb: 16.9 },
  overhead_press: { url: "https://wger.de/media/exercise-video/687/5f488060-d579-42f3-b9db-a74f533a92e4.mp4", author: "Goulart", wgerName: "Overhead Press", wgerExercise: 687, seconds: 8, mb: 7.2 },
  db_shoulder_press: { url: "https://wger.de/media/exercise-video/567/f8d771f9-492f-4743-a45d-747a3ef735ae.mp4", author: "Goulart", wgerName: "Shoulder Press, Dumbbells", wgerExercise: 567, seconds: 6, mb: 4.1 },
  shoulder_press_machine: { url: "https://wger.de/media/exercise-video/543/73d2d156-0e3d-4a2b-8849-a3365863e83a.mp4", author: "Goulart", wgerName: "Shoulder Press, on Machine", wgerExercise: 543, seconds: 12, mb: 10.0 },
  lateral_raise: { url: "https://wger.de/media/exercise-video/348/db747ec0-6f38-4735-a0e4-5e5048a7536c.mp4", author: "Goulart", wgerName: "Lateral Raises", wgerExercise: 348, seconds: 18, mb: 14.3 },
  face_pull: { url: "https://wger.de/media/exercise-video/222/8cce1853-e034-4953-8c41-0ba52b4442e7.mp4", author: "Goulart", wgerName: "Facepull", wgerExercise: 222, seconds: 9, mb: 5.1 },
  reverse_db_fly: { url: "https://wger.de/media/exercise-video/82/9f73d70f-3a98-4217-8721-1497b033e224.mp4", author: "Goulart", wgerName: "Bent-over Lateral Raises", wgerExercise: 82, seconds: 6, mb: 4.0 },
  triceps_pushdown: { url: "https://wger.de/media/exercise-video/1900/f7a3e1ae-0cc7-4988-a82e-58e7a5a8e215.MP4", author: "Goulart", wgerName: "Tricep Rope Pushdowns", wgerExercise: 1900, seconds: 9, mb: 3.4 },
  overhead_triceps_extension: { url: "https://wger.de/media/exercise-video/211/12fa59a1-5578-4b5c-bb23-f71bc98afa09.MP4", author: "Goulart", wgerName: "Dumbbell Triceps Extension", wgerExercise: 211, seconds: 17, mb: 7.4 },
  skull_crusher: { url: "https://wger.de/media/exercise-video/246/0f5dd0d2-6c1e-4482-bdd5-6d4532e2e64d.mp4", author: "Goulart", wgerName: "Skullcrusher SZ-bar", wgerExercise: 246, seconds: 11, mb: 3.0 },
  lat_pulldown: { url: "https://wger.de/media/exercise-video/355/f4e760e3-bc34-4aa1-a1b4-650a07338377.mp4", author: "Goulart", wgerName: "Lat Pull Down (Straight Back)", wgerExercise: 355, seconds: 19, mb: 15.7 },
  pull_up: { url: "https://wger.de/media/exercise-video/475/11ab2a25-ca6b-481f-9161-1043c17e2534.mp4", author: "Goulart", wgerName: "Pull-ups", wgerExercise: 475, seconds: 19, mb: 14.2 },
  db_pullover: { url: "https://wger.de/media/exercise-video/161/3d9b72f6-22da-49f1-93eb-3d09ba7070e4.mp4", author: "Goulart", wgerName: "Cross-Bench Dumbbell Pullovers", wgerExercise: 161, seconds: 13, mb: 9.0 },
  barbell_row: { url: "https://wger.de/media/exercise-video/83/087194df-3359-4137-a902-9f8d20a79d1f.mp4", author: "Goulart", wgerName: "Bent Over Rowing", wgerExercise: 83, seconds: 6, mb: 5.1 },
  seated_cable_row: { url: "https://wger.de/media/exercise-video/1117/164a6d0d-dacf-44f3-81f1-8e74a35b0300.mp4", author: "Goulart", wgerName: "Seated Cable Row", wgerExercise: 1117, seconds: 12, mb: 11.7 },
  db_row: { url: "https://wger.de/media/exercise-video/81/e77555c7-8165-44c9-904d-2007471d8232.mp4", author: "Goulart", wgerName: "Bent Over Dumbbell Rows (Single Arm)", wgerExercise: 81, seconds: 23, mb: 16.9 },
  chest_supported_row: { url: "https://wger.de/media/exercise-video/1725/c0b21805-f0f8-4d42-8e09-595b6232c3e7.mp4", author: "Goulart", wgerName: "Seated Row (Machine)", wgerExercise: 1725, seconds: 6, mb: 4.9 },
  barbell_curl: { url: "https://wger.de/media/exercise-video/91/116bd377-03f1-4cbb-b766-0e7b71fedc77.mp4", author: "Goulart", wgerName: "Biceps Curls With Barbell", wgerExercise: 91, seconds: 11, mb: 7.7 },
  db_curl: { url: "https://wger.de/media/exercise-video/92/4b2bd6aa-6104-48c1-a7db-4a333dc2aff0.mp4", author: "Goulart", wgerName: "Biceps Curls With Dumbbell", wgerExercise: 92, seconds: 11, mb: 5.9 },
  hammer_curl: { url: "https://wger.de/media/exercise-video/272/90caa959-13da-4620-94cb-d99212158bb8.mp4", author: "Goulart", wgerName: "Hammer Curls", wgerExercise: 272, seconds: 10, mb: 5.6 },
  cable_curl: { url: "https://wger.de/media/exercise-video/95/8294680f-3e56-4947-af14-9d66645dd8e2.MP4", author: "Goulart", wgerName: "Biceps Curl With Cable", wgerExercise: 95, seconds: 11, mb: 3.4 },
};

export const videoFor = (exerciseId: string | null | undefined): ExerciseVideo | undefined => (exerciseId ? VIDEOS[exerciseId] : undefined);

/** The exercise's page on wger.de, linked from the credit line. */
export const wgerPage = (v: ExerciseVideo) => `https://wger.de/en/exercise/${v.wgerExercise}/view/`;

export const videoExerciseIds = () => Object.keys(VIDEOS);
