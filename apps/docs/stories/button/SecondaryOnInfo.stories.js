import { stateStories } from "./shared.js";

export default { title: "Components/Button/Secondary on info" };

const stories = stateStories("secondary", "info");

export const Hover = stories.Hover;
export const Pressed = stories.Pressed;
export const KeyboardFocus = stories.KeyboardFocus;
