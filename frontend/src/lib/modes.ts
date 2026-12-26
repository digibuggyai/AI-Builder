export const MODES = [
  {
    href: "/beginner",
    step: "Beginner",
    title: "Build it for me",
    text: "Say what you'll use it for and how much you want to spend.",
    points: ["Pick a use case", "Set your budget", "Get a full build"],
    time: "About 1 minute",
  },
  {
    href: "/advanced",
    step: "Advanced",
    title: "Full control",
    text: "Every part and spec in one list. Change anything.",
    points: ["Import a quote or photo", "Edit every part"],
    time: "As long as you like",
  },
] as const;
