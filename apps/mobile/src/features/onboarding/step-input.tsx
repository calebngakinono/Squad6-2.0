import type { AnswerValue, OnboardingStep } from "@squad-six/shared";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { Choice, ChoiceGroup } from "@/components/choice";
import { CityPicker } from "@/components/city-picker";
import { T, type TextTone } from "@/components/screen-text";
import { TextField } from "@/components/text-field";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { motion, radius, size, space } from "@/theme/tokens";
import { deviceTimeZone } from "./api";
import { daysOfWeek } from "./view";

type Props = {
  step: OnboardingStep;
  value: AnswerValue | undefined;
  /** `picked` is true for one-tap answers (a single choice, a day count, a city): the screen moves on by itself. */
  onChange: (v: AnswerValue | undefined, picked?: boolean) => void;
  /** The keyboard's return key on a text answer: same as Continue. */
  onSubmit?: () => void;
};

// Renders any onboarding step type with the shared controls (Choice, Pill, TextField, CityPicker).
export function StepInput({ step, value, onChange, onSubmit }: Props) {
  switch (step.type) {
    case "info":
    case "signup":
    case "paywall":
      return null;
    case "text": {
      const text = typeof value === "string" ? value : "";
      const naming = step.field === "display_name";
      const field = (
        <TextField
          // The screen title already asks the question; the field gets a short label.
          label={naming ? "Name" : step.title}
          value={text}
          onChangeText={onChange}
          maxLength={step.maxLength}
          autoCapitalize={naming ? "words" : "sentences"}
          textContentType={naming ? "name" : "none"}
          // The only thing on this screen: open the keyboard straight away, and let return continue.
          autoFocus
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={onSubmit}
        />
      );
      if (!naming) return field;
      // Their place in the squad, with the initials teammates will see until there is a photo.
      return (
        <View style={styles.naming}>
          <Avatar name={text.trim() || null} letters={text.trim() ? undefined : "You"} size={size.control} tone="accent" />
          <View style={styles.grow}>{field}</View>
        </View>
      );
    }
    case "number": {
      const n = typeof value === "number" ? value : undefined;
      const days = daysOfWeek(step);
      if (days) return <DaysAWeek days={days} none={step.min === 0} value={n} onChange={(v) => onChange(v, true)} />;
      return (
        <View style={styles.stack}>
          {step.presets.length > 0 && (
            <View style={styles.pills} accessibilityRole="radiogroup">
              {step.presets.map((p) => (
                <Pill key={p} label={String(p)} selected={n === p} onPress={() => onChange(p)} />
              ))}
            </View>
          )}
          <View style={styles.stepper}>
            <Button
              label="−"
              variant="secondary"
              accessibilityLabel="One fewer"
              disabled={n === undefined || n <= step.min}
              onPress={() => onChange((n ?? step.min) - 1)}
            />
            <T variant="display" numeric align="center" style={styles.grow} accessibilityLiveRegion="polite" accessibilityLabel={n === undefined ? "Not set" : String(n)}>
              {n ?? "–"}
            </T>
            <Button
              label="+"
              variant="secondary"
              accessibilityLabel="One more"
              disabled={n !== undefined && n >= step.max}
              onPress={() => onChange(n === undefined ? step.min : n + 1)}
            />
          </View>
        </View>
      );
    }
    case "single_choice":
      return (
        <ChoiceGroup>
          {step.options.map((o) => (
            <Choice key={o.value} label={o.label} selected={value === o.value} onPress={() => onChange(o.value, true)} radio />
          ))}
        </ChoiceGroup>
      );
    case "multi_choice": {
      const selected = Array.isArray(value) ? value : [];
      return (
        <ChoiceGroup>
          {step.options.map((o) => {
            const on = selected.includes(o.value);
            return (
              <Choice
                key={o.value}
                label={o.label}
                selected={on}
                onPress={() => onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
              />
            );
          })}
        </ChoiceGroup>
      );
    }
    case "city":
      return (
        <CityPicker
          label="City"
          value={typeof value === "number" ? value : null}
          onChange={(id) => onChange(id ?? undefined, id !== null)}
          autoFocus={typeof value !== "number"}
        />
      );
    case "timezone":
      return <TimeZoneInput value={typeof value === "string" ? value : undefined} onChange={onChange} />;
  }
}

/** Days a week, as one bar of seven that fills up to the day tapped. */
function DaysAWeek({ days, none, value, onChange }: { days: number[]; none: boolean; value: number | undefined; onChange: (v: number) => void }) {
  const t = useTheme();
  return (
    <View style={styles.stack} accessibilityRole="radiogroup">
      <View style={[styles.week, { backgroundColor: t.color.surface }]}>
        {days.map((day, i) => {
          const chosen = day === value;
          const filled = value !== undefined && day <= value;
          return (
            <Pressable
              key={day}
              accessibilityRole="radio"
              accessibilityLabel={day === 1 ? "1 day a week" : `${day} days a week`}
              accessibilityState={{ selected: chosen }}
              onPress={() => {
                haptic.select();
                onChange(day);
              }}
              style={({ pressed }) => [
                styles.day,
                i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: t.color.border },
                pressed && { backgroundColor: t.color.surfacePressed },
              ]}
            >
              <Numeral day={day} tone="text" />
              {/* The colour comes in with its own figure, so the number never drops out of sight. */}
              {filled ? (
                <Animated.View
                  key={chosen ? "chosen" : "filled"}
                  entering={FadeIn.delay(i * (motion.stagger / 2)).duration(motion.duration.fast)}
                  style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: chosen ? t.color.accent : t.color.accentSoft }]}
                >
                  <Numeral day={day} tone={chosen ? "onAccent" : "accent"} />
                </Animated.View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {none ? (
        <ChoiceGroup>
          <Choice radio label="None" selected={value === 0} onPress={() => onChange(0)} />
        </ChoiceGroup>
      ) : null}
    </View>
  );
}

const Numeral = ({ day, tone }: { day: number; tone: TextTone }) => (
  <T variant="title" numeric tone={tone} maxFontSizeMultiplier={1.2}>
    {day}
  </T>
);

function TimeZoneInput({ value, onChange }: { value: string | undefined; onChange: (v: string | undefined) => void }) {
  const detected = deviceTimeZone();
  return (
    <View style={styles.stack}>
      {detected && (
        <ChoiceGroup>
          <Choice label={`Use this phone's time zone: ${detected}`} selected={value === detected} onPress={() => onChange(detected)} radio />
        </ChoiceGroup>
      )}
      <TextField
        label="Or type one (e.g. America/Denver)"
        value={value && value !== detected ? value : ""}
        onChangeText={(t) => onChange(t.trim() || undefined)}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.inset },
  grow: { flex: 1 },
  naming: { flexDirection: "row", alignItems: "flex-end", gap: space.inset },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.md },
  week: { flexDirection: "row", borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" },
  day: { flex: 1, minHeight: size.control + space.md, alignItems: "center", justifyContent: "center" },
  center: { alignItems: "center", justifyContent: "center" },
});
