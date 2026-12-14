import { Option } from "effect";

export const skippedBetween = (previouslyPresented: Option.Option<number>, presented: number) =>
  Option.match(previouslyPresented, {
    onNone: () => 0,
    onSome: (previous) => Math.max(0, presented - previous - 1),
  });
