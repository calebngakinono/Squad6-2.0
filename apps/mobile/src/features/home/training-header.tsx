import { SEP } from "@squad-six/shared";
import type { ReactNode } from "react";
import { router } from "expo-router";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { Skeleton } from "@/components/loading";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { SeasonArt } from "@/components/season-art";
import { previewPlan, startStrength } from "@/features/strength/actions";
import { estimateMinutes, setCount } from "@/features/strength/plan";
import { WEEKDAY_LABEL } from "@/features/strength/schedule";
import type { GymToday } from "@/features/strength/today";
import { activityInfo } from "@/features/workout/machine";
import type { WorkoutSnapshot } from "@/features/workout/store";
import { openTab } from "@/lib/tab-link";
import type { SeasonPrint } from "@/theme/seasons";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, radius, size, space, state } from "@/theme/tokens";
import { resultLabel, type TrainingState } from "./presentation";

type Props = {
  brandAction?: ReactNode;
  gym: GymToday | null;
  snapshot: WorkoutSnapshot;
  mode: TrainingState;
  print: SeasonPrint;
  name: string | null;
  photo?: string | null;
  inset: number;
  today: string;
};

const program = () => router.push("/strength");
const workout = () => router.push("/workout");

function session({ gym, snapshot, mode }: Props) {
  const { workout: current, score, pending } = snapshot;
  const plan = gym?.plan;
  if (current && (mode === "active" || mode === "paused" || mode === "finished")) {
    const activity = current.variant === "calisthenics" ? "Calisthenics" : activityInfo(current.activity).label;
    const title = current.plan?.title || activity;
    if (mode === "finished") {
      const result = pending ? "Waiting to sync" : score ? resultLabel(score) : "View summary for details";
      return { title: "Workout complete", detail: `${title}${SEP}${result}`, label: "View workout summary", onPress: workout };
    }
    const status = mode === "paused" ? "Paused" : "In progress";
    const logged = current.sets.filter((set) => !set.deleted).length;
    const detail = logged ? `${status}${SEP}${logged} ${logged === 1 ? "set" : "sets"} logged` : status;
    return { title, detail, label: "Resume workout", onPress: workout, play: true };
  }
  if (!gym) {
    return { title: "Your training plan", detail: "Choose full gym or bodyweight and set your schedule.", label: "Start your journey", onPress: program };
  }
  if (mode === "done" || mode === "rest") {
    const next = gym.day.nextWeekday;
    const detail = plan ? `Next${next == null ? "" : " on " + WEEKDAY_LABEL[next]}${SEP}${plan.title}` : "Review your training schedule.";
    return { title: mode === "done" ? "Workout complete" : "Rest day", detail, label: "View training program", onPress: program };
  }
  if (!plan?.items.length) {
    return { title: "Your program", detail: "Review your exercises and equipment.", label: "Open program", onPress: program };
  }
  const sets = setCount(plan);
  const count = plan.items.length;
  return {
    title: plan.title,
    note: mode === "missed" ? "Pick up where you left off" : mode === "returning" ? "Back after a break" : mode === "first" ? "First session" : null,
    detail: `${count} ${count === 1 ? "exercise" : "exercises"}${SEP}${sets} ${sets === 1 ? "set" : "sets"}`,
    label: "Start workout",
    play: true,
    minutes: estimateMinutes(plan),
    method: gym.method === "bodyweight" ? "Bodyweight" : "Full gym",
    onPress: () => startStrength(plan, gym.planDay),
    view: () => previewPlan({ plan, routineId: null, planDay: gym.planDay }),
  };
}

export function TrainingHeader(props: Props) {
  const { print, inset, photo, name, today, mode } = props;
  const { color } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const compact = width < 350 || fontScale > layout.largeText;
  const artHeight = Math.round(Math.max(size.artwork.minHeight, Math.min(height * 0.27, size.artwork.maxHeight)));
  const item = session(props);
  const date = new Date(today + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const period = print.period;
  const short = `${print.season} ’${String(period.year).slice(-2)}`;
  const profile = () => router.push("/profile");
  return (
    <View style={{ paddingTop: inset + layout.safeGap }}>
      <View style={[styles.landscape, { height: artHeight + Math.min(inset, space.lg), top: Math.max(0, inset - space.lg) }]}>
        <SeasonArt print={print} />
      </View>
      <View style={styles.brand}>
        <Image accessible={false} accessibilityIgnoresInvertColors source={require("@/assets/images/icon.png")} style={styles.mark} />
        <T variant="brand" style={styles.wordmark}>Squad Six</T>
        {props.brandAction}
        <IconButton label="Your profile, history and settings" onPress={profile}>
          <Avatar name={name} path={photo} letters={name ? undefined : "S6"} size={size.avatar.small} tone="accent" ringColor={color.textSecondary} ringWidth={1} />
        </IconButton>
      </View>
      <PressScale
        onPress={() => openTab("/standings")}
        accessibilityRole="button"
        accessibilityLabel={`${period.name} standings, ${date}`}
        style={({ pressed }) => [styles.season, fontScale > layout.largeText && styles.stacked, { marginTop: artHeight - 160, opacity: pressed ? state.pressedOpacity : 1 }]}
      >
        <View style={styles.inline}>
          <Icon name={print.icon} size={size.icon.detail} color={print.accent} />
          <T variant="eyebrow" style={{ color: print.accent }}>{short}</T>
        </View>
        <T variant="eyebrow" tone="textSecondary">{date}</T>
      </PressScale>
      {mode === "loading" ? <Skeleton label="Checking for a workout" /> : (
        <>
          {item.note ? <T variant="label" tone="accent">{item.note}</T> : null}
          <T variant={item.title.length > 17 || compact ? "workoutCompact" : "workoutTitle"} accessibilityRole="header" style={styles.title}>
            {item.title}
          </T>
          <View style={styles.facts}>
            {item.method ? (
              <PressScale accessibilityRole="button" accessibilityLabel={`${item.method} program options`} onPress={program}
                style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                <T variant="meta" tone="textSecondary">{item.method}</T>
                <Icon name="chevron.down" color={color.textSecondary} size={11} />
              </PressScale>
            ) : null}
            <T variant={item.method ? "meta" : "label"} tone="textSecondary" style={styles.detail}>{item.detail}</T>
            {item.view ? (
              <PressScale accessibilityRole="button" accessibilityLabel="View and edit today’s plan" onPress={item.view}
                style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                <T variant="label">View plan</T>
                <Icon name="chevron.right" color={color.text} size={14} />
              </PressScale>
            ) : null}
          </View>
          <Button label={item.label} icon={item.play ? "play.fill" : undefined}
            accessibilityHint={item.minutes ? `Starts the timer. About ${item.minutes} minutes.` : undefined}
            detail={item.minutes ? { icon: "stopwatch", text: `~${item.minutes} min` } : undefined}
            onPress={item.onPress} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  landscape: { position: "absolute", left: -layout.gutter, right: -layout.gutter },
  brand: { flexDirection: "row", alignItems: "center", gap: space.sm },
  mark: { width: size.avatar.small, height: size.avatar.small, borderRadius: radius.pill },
  wordmark: { flex: 1 },
  inline: { flexDirection: "row", alignItems: "center", gap: space.sm },
  season: { flexDirection: "row", alignItems: "center", gap: space.inset, flexWrap: "wrap", minHeight: minTouch, alignSelf: "flex-start" },
  stacked: { flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: space.xs },
  title: { paddingRight: space.xs, marginTop: -space.xs },
  facts: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: space.sm, marginBottom: space.xs, minHeight: minTouch },
  detail: { flexGrow: 1, maxWidth: "100%", paddingVertical: space.sm },
  link: { minHeight: minTouch, flexDirection: "row", alignItems: "center", gap: space.xs },
  pressed: { opacity: state.pressedOpacity },
});
