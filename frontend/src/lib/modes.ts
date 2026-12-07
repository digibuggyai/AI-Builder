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
    href: "/pro",
    step: "Pro",
    title: "Guided build",
    text: "Go part by part, with our pick and the reason at every step.",
    points: ["Intel or AMD", "Budget range", "Our pick and why"],
    time: "About 5 minutes",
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
