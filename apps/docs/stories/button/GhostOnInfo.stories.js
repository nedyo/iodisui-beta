import { stateStories } from "./shared.js";

export default { title: "Components/Button/Ghost on info" };

const stories = stateStories("ghost", "info");

export const Hover = stories.Hover;
export const Pressed = stories.Pressed;
export const KeyboardFocus = stories.KeyboardFocus;
