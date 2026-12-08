import { stateStories } from "./shared.js";

export default { title: "Components/Button/Primary" };

const stories = stateStories("primary");

export const Hover = stories.Hover;
export const Pressed = stories.Pressed;
export const KeyboardFocus = stories.KeyboardFocus;
