import { useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { Choice, ChoiceGroup } from "@/components/choice";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { T } from "@/components/screen-text";
import { TextLink } from "@/components/text-link";
import { Statement, StepHeading } from "@/features/onboarding/layouts";
import { arriving } from "@/features/onboarding/stage";
import { layout, space } from "@/theme/tokens";
import { Beside } from "./athlete/beside";
import { AREA_POINTS, JOINT_POINTS, nearest, workedByPlan, working } from "./athlete/worked";
import { BODYWEIGHT_EQUIPMENT, EQUIPMENT_LABEL, kitFor } from "./library";
import { buildProgram, PRIORITY_MUSCLES } from "./program";
import { comingSessions } from "./schedule";
import {
  answerRows,
  chosenMethod,
  EQUIPMENT_ADDS,
  GOALS,
  goalLabel,
  LEVEL_CHOICES,
  LIMITATION_CHOICES,
  MAX_PRIORITIES,
  METHOD_CHOICES,
  MINUTE_OPTIONS,
  otherSplit,
  PRIORITY_CHOICES,
  sameSessions,
  setupFrom,
  WEEK,
  weekLine,
  type Answers,
  type StepId,
} from "./setup";
import { useStrength } from "./store";
import { FOCUS_GROUPS, FOCUSES } from "./templates";
import { useGymToday, useProgramContext } from "./today";
import { WeekLanes } from "./week-lanes";

type Props = {
  id: StepId;
  userId: string;
  answers: Answers;
  /** Being asked for the first time, not changed later. */
  first: boolean;
  from: "forward" | "back";
  answer: (patch: Partial<Answers>) => void;
  /** Open one of the answers from the review. */
  onChange: (id: StepId) => void;
};

/** The questions the athlete stands next to, staying there from one to the next. */
export const STANDS_WITH_ATHLETE: ReadonlySet<StepId> = new Set(["priorities", "limitations", "review"]);

const toggle = <V,>(list: readonly V[], v: V) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** One question of the training setup, or the review at the end of it. */
export function SetupStep(props: Props) {
  const { id, answers: a, first, answer } = props;
  switch (id) {
    case "method": {
      const chosen = chosenMethod(a);
      const choices = (
        <ChoiceGroup>
          {METHOD_CHOICES.map((o) => (
            <Choice key={o.label} radio label={o.label} detail={o.detail} selected={chosen === o} onPress={() => answer({ method: o.method, access: o.access ?? a.access })} />
          ))}
        </ChoiceGroup>
      );
      if (!first) {
        return (
          <>
            <StepHeading title="What do you train with?" body="Your history stays when you switch." />
            {choices}
          </>
        );
      }
      return (
        <>
          <Statement title="Start your journey" body="A few questions, then a program built around your week." />
          <View style={styles.question}>
            <T variant="heading" accessibilityRole="header">
              What do you train with?
            </T>
            {choices}
          </View>
        </>
      );
    }
    case "equipment": {
      const have = a.equipment ?? [];
      return (
        <>
          <StepHeading title="What do you have?" body="Pick everything you can use. Without any, the floor and a sturdy table are enough." />
          <ChoiceGroup>
            {BODYWEIGHT_EQUIPMENT.map((q) => (
              <Choice key={q} label={EQUIPMENT_LABEL[q]} detail={EQUIPMENT_ADDS[q]} selected={have.includes(q)} onPress={() => answer({ equipment: toggle(have, q) })} />
            ))}
          </ChoiceGroup>
        </>
      );
    }
    case "level":
      return (
        <>
          <StepHeading title="How experienced are you?" body="This sets how many exercises and sets each session has." />
          <ChoiceGroup>
            {LEVEL_CHOICES.map((o) => (
              <Choice key={o.value} radio label={o.label} detail={o.detail} selected={a.level === o.value} onPress={() => answer({ level: o.value })} />
            ))}
          </ChoiceGroup>
        </>
      );
    case "goal":
      return (
        <>
          <StepHeading title="What's your main goal?" />
          <ChoiceGroup>
            {GOALS.map((g) => (
              <Choice key={g.value} radio label={g.label} detail={g.detail} selected={a.goal === g.value} onPress={() => answer({ goal: g.value })} />
            ))}
          </ChoiceGroup>
        </>
      );
    case "week": {
      const days = a.weekdays ?? [];
      return (
        <>
          <StepHeading title="When can you train?" body={weekLine(a)} />
          <ChoiceGroup across>
            {WEEK.map((d) => (
              <Choice key={d.day} label={d.label} short={d.short} selected={days.includes(d.day)} onPress={() => answer({ weekdays: toggle(days, d.day).sort((x, y) => x - y) })} />
            ))}
          </ChoiceGroup>
          <View style={styles.question}>
            <View>
              <T variant="heading" accessibilityRole="header">
                Minutes for each session
              </T>
              <T variant="small" tone="textMuted">
                With a 5-minute warm-up. More time means more exercises.
              </T>
            </View>
            <ChoiceGroup across>
              {MINUTE_OPTIONS.map((m) => (
                <Choice key={m} radio label={`${m} minutes`} short={`${m}`} selected={a.minutes === m} onPress={() => answer({ minutes: m })} />
              ))}
            </ChoiceGroup>
          </View>
        </>
      );
    }
    case "priorities":
    case "limitations":
    case "review":
      return <WithAthlete {...props} id={id} />;
    case "focus":
      return <TodayFocus userId={props.userId} a={a} answer={answer} />;
  }
}

/** A step next to the athlete. Between two of them only the words change; the athlete stays and lights up differently. */
function WithAthlete({ id, userId, answers: a, first, from, answer, onChange }: Props & { id: "priorities" | "limitations" | "review" }) {
  const [open, setOpen] = useState(0);
  const review = useReview(userId, a);
  const words = (key: string, children: ReactNode, grow = false) => (
    <Animated.View key={`${id}:${key}`} entering={arriving(from)} style={grow ? styles.fill : styles.words}>
      {children}
    </Animated.View>
  );

  if (id === "priorities") {
    const have = a.priorities ?? [];
    const full = have.length >= MAX_PRIORITIES;
    const pick = (p: (typeof have)[number]) => (have.includes(p) || !full) && answer({ priorities: toggle(have, p) });
    return (
      <LayoutAnimationConfig skipEntering>
        {words("title", <StepHeading title="Anything to focus on?" body={`Up to ${MAX_PRIORITIES}. They get an extra exercise and an extra set on the days that train them.`} />)}
        <Beside
          key="athlete"
          grounded
          worked={working(have.flatMap((p) => PRIORITY_MUSCLES[p]))}
          onTap={(at) => {
            const area = nearest(AREA_POINTS, at);
            if (area) pick(area);
          }}
        >
          {words(
            "list",
            <ChoiceGroup>
              {PRIORITY_CHOICES.map((o) => (
                <Choice key={o.value} label={o.label} selected={have.includes(o.value)} disabled={full && !have.includes(o.value)} onPress={() => pick(o.value)} />
              ))}
            </ChoiceGroup>,
            true,
          )}
        </Beside>
      </LayoutAnimationConfig>
    );
  }

  if (id === "limitations") {
    const have = a.limitations ?? [];
    const pick = (l: (typeof have)[number]) => answer({ limitations: toggle(have, l) });
    return (
      <LayoutAnimationConfig skipEntering>
        {words("title", <StepHeading title="Anything to go easy on?" body="We leave out exercises that load it heavily. For pain, see a physio or doctor first." />)}
        <Beside
          key="athlete"
          grounded
          worked={{}}
          joints={LIMITATION_CHOICES.map((o) => ({ at: JOINT_POINTS[o.value], picked: have.includes(o.value) }))}
          onTap={(at) => {
            const joint = nearest(JOINT_POINTS, at);
            if (joint) pick(joint);
          }}
        >
          {words(
            "list",
            <ChoiceGroup>
              {LIMITATION_CHOICES.map((o) => (
                <Choice key={o.value} label={o.label} selected={have.includes(o.value)} onPress={() => pick(o.value)} />
              ))}
            </ChoiceGroup>,
            true,
          )}
        </Beside>
      </LayoutAnimationConfig>
    );
  }

  if (!review) return null;
  const { program, coming } = review;
  const shown = Math.min(open, coming.length - 1);
  const other = otherSplit(a);
  // The minutes stand with each session: what it really takes, not what was asked for.
  const summary = `${program.splitLabel}, ${coming.length} days a week.`;
  const week = (
    <Beside key="athlete" worked={workedByPlan(coming[shown].session.plan)}>
      {words(
        "list",
        <>
          <WeekLanes sessions={coming} open={shown} onOpen={setOpen} />
          {other ? (
            <TextLink
              label={other.recommended ? `Go back to ${other.label.toLowerCase()}` : `Try ${other.label.toLowerCase()} instead`}
              onPress={() => {
                setOpen(0);
                answer({ split: other.value });
              }}
            />
          ) : null}
        </>,
        true,
      )}
    </Beside>
  );
  const notes = program.notes.length
    ? words(
        "notes",
        program.notes.map((n) => (
          <T key={n} variant="small" tone="textMuted">
            {n}
          </T>
        )),
      )
    : null;
  const rows = words(
    "answers",
    <View style={styles.answers}>
      {first ? (
        <T variant="heading" accessibilityRole="header">
          Your answers
        </T>
      ) : null}
      <ListGroup>
        {answerRows(a).map((row) => (
          <ListRow key={row.step} title={row.label} value={row.value} accessibilityHint="Changes this answer" onPress={() => onChange(row.step)} />
        ))}
      </ListGroup>
    </View>,
  );
  return (
    <LayoutAnimationConfig skipEntering>
      {words("title", first ? <Statement title={goalLabel(a.goal!)} body={other && !other.recommended ? `${summary} That's the split we recommend.` : summary} /> : <StepHeading title="Change your program" body={summary} />)}
      {first ? null : rows}
      {week}
      {notes}
      {first ? rows : null}
    </LayoutAnimationConfig>
  );
}

/** The program these answers make: its sessions in the order they come up, with their days. Null while something is missing. */
function useReview(userId: string, a: Answers) {
  const ctx = useProgramContext(userId);
  const { finishes } = useStrength(userId);
  const now = useGymToday(userId);
  const setup = setupFrom(a);
  const key = JSON.stringify([setup, a.method, a.access, a.equipment, a.level]);
  const program = useMemo(() => {
    if (!setup || !a.method || !a.level) return null;
    const kit = kitFor({ method: a.method, access: a.access ?? "gym", equipment: a.equipment ?? [] });
    return buildProgram(
      { method: a.method, kit, level: a.level, goal: setup.goal, days: setup.days, minutes: setup.minutes, split: setup.split, priorities: setup.priorities, limitations: setup.limitations },
      { ...ctx, level: a.level },
    );
    // `key` stands for every answer the program depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ctx]);
  if (!program || !setup || !a.method) return null;
  // Saving keeps the place in the week when the sessions stay the same, so the list starts there too.
  const next = now && sameSessions(now, { method: a.method, setup }) ? now.nextIndex : 0;
  return { program, coming: comingSessions({ sessions: program.sessions, next, weekdays: setup.weekdays, finishes, now: new Date() }) };
}

/** "Train something else": what to train today only. */
function TodayFocus({ userId, a, answer }: { userId: string; a: Answers; answer: (patch: Partial<Answers>) => void }) {
  const gym = useGymToday(userId, a.focus);
  return (
    <>
      <StepHeading title="What do you want to train today?" body="Just for today. Your program keeps its place." />
      <Beside worked={gym?.focus && gym.plan ? workedByPlan(gym.plan) : {}}>
        <View style={styles.words}>
          {FOCUS_GROUPS.map((g) => (
            <ChoiceGroup key={g.id} label={g.title}>
              {FOCUSES.filter((f) => f.group === g.id).map((f) => (
                <Choice key={f.id} radio label={f.label} selected={a.focus === f.id} onPress={() => answer({ focus: f.id })} />
              ))}
            </ChoiceGroup>
          ))}
        </View>
      </Beside>
    </>
  );
}

const styles = StyleSheet.create({
  question: { gap: layout.headingGap },
  words: { gap: space.md },
  fill: { flex: 1, gap: space.sm },
  answers: { gap: layout.headingGap },
});
