import { stateStories } from "./shared.js";

export default { title: "Components/Button/Primary on info" };

const stories = stateStories("primary", "info");

export const Hover = stories.Hover;
export const Pressed = stories.Pressed;
export const KeyboardFocus = stories.KeyboardFocus;
