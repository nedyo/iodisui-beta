// Task 009B.4 Chunk 2: minimal native React measuring fixture on the production React build. A native <button> (SP1's
// attributes) and a status sibling that mounts empty and shows its label DELAY ms after the commit that mounts it.
// This is a measuring device for commit and mutation logging under the emulated clock, not the L2 contract, a Button
// component or a candidate adapter.
//
// window.__react exposes the instrumentation:
// - Commit log. Every fixture component calls useCommitMark(), a layout effect with no dependency list, so it runs in
//   every commit in which the component rendered. React runs every layout effect of a commit after its whole mutation
//   phase, so the first mark of a commit takes exactly that commit's mutations with MutationObserver.takeRecords(),
//   synchronously, at the commit's emulated time. A microtask closes the commit.
// - Outside log. Records the observer callback still receives were made outside any commit's mutation phase.
// - Pending work. Every update the fixture schedules (root.render or a state update) gets a sequence number; it is
//   pending until a commit mark of its component reports that number. Passive effects are pending while the layout
//   marks outnumber the passive marks (useEffect with no dependency list).
// Variants by query string, for the negative controls: ?delay=N changes the timer; ?outside=1 writes the label into
// the DOM directly instead of through a state update.
import { useEffect, useLayoutEffect, useRef, useState, version as reactVersion } from "react";
import { version as domVersion } from "react-dom";
import { createRoot } from "react-dom/client";

const params = new URLSearchParams(location.search);
const VARIANT = { delay: Number(params.get("delay") ?? 100), outside: params.get("outside") === "1" };

let base = null, perfBase = null, mo = null, root = null, open = null, seq = 0, layoutMarks = 0, passiveMarks = 0;
const now = () => (base === null ? null : Date.now() - base);
const commits = [], outside = [], scheduled = [], committedSeq = {};

const idOf = (n) => (n && (n.id || (n.parentNode && n.parentNode.id && `${n.parentNode.id}/${n.nodeName}`) || n.nodeName)) || null;
// An inserted element is described with every descendant element that has an id, so a node inserted inside another
// (the region inside the form, at the first mount) is visible in the record that inserts its ancestor.
const elementInfo = (n) => ({ id: idOf(n), role: n.getAttribute("role"), ariaLive: n.getAttribute("aria-live"), text: n.textContent });
const nodeInfo = (n) => (n.nodeType === 1
  ? { ...elementInfo(n), contains: [...n.querySelectorAll("[id]")].map(elementInfo) }
  : { id: idOf(n), text: n.textContent });
const describe = (r) => ({ type: r.type, target: idOf(r.target), attributeName: r.attributeName ?? null, oldValue: r.oldValue ?? null,
  added: [...r.addedNodes].map(nodeInfo), removed: [...r.removedNodes].map(idOf) });

function mark(component, info) {
  layoutMarks++;
  if (!open) {
    const c = { n: commits.length + 1, at: now(), records: mo ? mo.takeRecords().map(describe) : [], marks: [] };
    commits.push(c);
    open = c;
    queueMicrotask(() => { if (open === c) open = null; });
  }
  // Two marks of one component in one open commit would mean two commits merged in one task: recorded, never hidden.
  if (open.marks.some((m) => m.component === component)) open.merged = true;
  open.marks.push({ component, ...info });
  if (info.seq !== undefined) committedSeq[component] = Math.max(committedSeq[component] ?? -1, info.seq);
}
function useCommitMark(component, info) {
  useLayoutEffect(() => mark(component, info));
  useEffect(() => { passiveMarks++; });
}
// Each scheduled update records, deterministically, whether it was committed within the task that scheduled it and
// within that task's microtasks (React's DefaultLane work is not: it runs in a later scheduler task).
function schedule(component, apply) {
  seq++;
  const entry = { component, seq, at: now(), commitsBefore: commits.length };
  scheduled.push(entry);
  apply(seq);
  const done = () => (committedSeq[component] ?? -1) >= entry.seq;
  entry.committedInTask = done();
  queueMicrotask(() => queueMicrotask(() => { entry.committedByMicrotasks = done(); }));
}

function StatusRegion({ loading, label }) {
  const [state, setState] = useState({ text: "", seq: 0 });
  const ref = useRef(null);
  useCommitMark("StatusRegion", { seq: state.seq, text: state.text });
  useEffect(() => {
    if (!loading) return undefined;
    const t = setTimeout(() => {
      if (VARIANT.outside) { ref.current.textContent = label; return; }
      schedule("StatusRegion", (s) => setState({ text: label, seq: s }));
    }, VARIANT.delay);
    return () => clearTimeout(t);
  }, [loading, label]);
  return <div ref={ref} id="region" role="status" className="visually-hidden">{state.text}</div>;
}

function App({ seq: appSeq, loading, loadingLabel }) {
  useCommitMark("App", { seq: appSeq });
  return (
    <form id="F" onSubmit={(e) => e.preventDefault()}>
      <button id="sp1" type="submit" name="intent" value="save" data-loading={loading ? "" : undefined}>Save changes</button>
      {loadingLabel !== undefined && <StatusRegion loading={loading} label={loadingLabel} />}
    </form>
  );
}

const isNative = (f) => typeof f === "function" && Function.prototype.toString.call(f).includes("[native code]");
let held = null;

window.__react = {
  versions: { react: reactVersion, reactDom: domVersion },
  variant: VARIANT,
  // Which timing functions are the browser's own in this context (the installed clock replaces some of them).
  natives: () => ({ setTimeout: isNative(window.setTimeout), requestAnimationFrame: isNative(window.requestAnimationFrame),
    performanceNow: isNative(performance.now), dateNow: isNative(Date.now), MessageChannel: isNative(window.MessageChannel),
    queueMicrotask: isNative(window.queueMicrotask) }),
  // Emulated (or real) 0 is the moment start() is called; the observer and the root are created here.
  start() {
    base = Date.now(); perfBase = performance.now();
    const container = document.getElementById("root");
    mo = new MutationObserver((list) => { const at = now(); for (const r of list) outside.push({ ...describe(r), at }); });
    mo.observe(container, { subtree: true, childList: true, attributes: true, characterData: true, attributeOldValue: true, characterDataOldValue: true });
    root = createRoot(container);
    return { base };
  },
  update(props) { schedule("App", (s) => root.render(<App {...props} seq={s} />)); },
  pending: () => ({
    updates: scheduled.filter((u) => (committedSeq[u.component] ?? -1) < u.seq).map((u) => u.seq),
    passive: layoutMarks - passiveMarks,
    open: open !== null,
    commits: commits.length,
  }),
  hold() { held = document.getElementById("sp1"); return !!held; },
  sameButton: () => !!held && held.isConnected && held === document.getElementById("sp1"),
  checkpoint(label) {
    const region = document.getElementById("region");
    return { label, at: now(), perfAt: performance.now() - perfBase, region: region ? region.textContent : null, commits: commits.length, outside: outside.length };
  },
  log: () => JSON.parse(JSON.stringify({ commits, outside, scheduled })),
};
