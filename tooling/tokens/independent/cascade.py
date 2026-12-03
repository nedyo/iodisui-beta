"""A small, strict CSS reader and cascade evaluator for the generated token artifacts (Phase 2D).

Independent of the compiler: it reads the emitted text and evaluates it the way a browser would for the subset the token
artifacts use, and fails loudly on anything outside that subset. Supported:
  - top-level style rules and @media rules containing style rules (one level), comments;
  - selector lists of compound selectors built from :root, [attr], [attr="value"], :is(<list>), :not(<list>);
    no combinators, because every token rule targets one element;
  - media queries (prefers-color-scheme: light|dark) and width ranges in em: (width < a), (width >= a), (a <= width < b);
  - the cascade by specificity, then source order; custom-property inheritance; var() substitution on the element where
    the property is declared; `initial` on a custom property gives the guaranteed-invalid value (None).
"""
import re


class CSSError(Exception):
    pass


# --- Parsing ----------------------------------------------------------------------------------------------------
def strip_comments(text):
    out = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    if "/*" in out or "*/" in out:
        raise CSSError("unterminated comment")
    return out


def blocks(text):
    """Split text into (prelude, body) pairs at brace depth 0. Text outside a block must be empty."""
    out, i, n = [], 0, len(text)
    while i < n:
        j = text.find("{", i)
        if j < 0:
            if text[i:].strip():
                raise CSSError(f"stray text {text[i:].strip()[:40]!r}")
            break
        depth, k = 1, j + 1
        while depth:
            if k >= n:
                raise CSSError("unbalanced braces")
            depth += {"{": 1, "}": -1}.get(text[k], 0)
            k += 1
        out.append((text[i:j].strip(), text[j + 1:k - 1]))
        i = k
    return out


def declarations(body):
    if "{" in body or "}" in body:
        raise CSSError("nested block inside a style rule")
    decls = []
    for part in body.split(";"):
        if not part.strip():
            continue
        if ":" not in part:
            raise CSSError(f"bad declaration {part.strip()[:40]!r}")
        prop, value = part.split(":", 1)
        decls.append((prop.strip(), " ".join(value.split())))
    names = [p for p, _ in decls]
    if len(names) != len(set(names)):
        raise CSSError(f"property declared twice in one rule: {sorted({p for p in names if names.count(p) > 1})}")
    return decls


def parse_stylesheet(text):
    """List of rules: {selector, media (str|None), decls [(prop, value)], index}."""
    rules = []
    for prelude, body in blocks(strip_comments(text)):
        if prelude.startswith("@media"):
            media = prelude[len("@media"):].strip()
            parse_media(media)  # validate
            inner = blocks(body)
            if not inner:
                raise CSSError(f"empty @media {media}")
            for sel, decl_body in inner:
                if sel.startswith("@"):
                    raise CSSError(f"nested at-rule {sel}")
                rules.append({"selector": sel, "media": media, "decls": declarations(decl_body)})
        elif prelude.startswith("@"):
            raise CSSError(f"unsupported at-rule {prelude[:40]}")
        else:
            rules.append({"selector": prelude, "media": None, "decls": declarations(body)})
    for i, r in enumerate(rules):
        r["index"] = i
        r["compiled"] = parse_selector_list(r["selector"])
    return rules


# --- Selectors --------------------------------------------------------------------------------------------------
def split_top(text, sep=","):
    parts, depth, cur = [], 0, ""
    for ch in text:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == sep and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    if depth:
        raise CSSError(f"unbalanced selector {text!r}")
    parts.append(cur)
    return [p.strip() for p in parts]


ATTR = re.compile(r'\[([a-z-]+)(?:="([^"]*)")?\]')


def parse_compound(text):
    """A compound selector as a list of simple parts: ('root',), ('attr', name, value|None), ('is'|'not', list)."""
    parts, i = [], 0
    if not text:
        raise CSSError("empty selector")
    while i < len(text):
        if text.startswith(":root", i):
            parts.append(("root",))
            i += 5
        elif text[i] == "[":
            m = ATTR.match(text, i)
            if not m:
                raise CSSError(f"unsupported attribute selector in {text!r}")
            parts.append(("attr", m.group(1), m.group(2)))
            i = m.end()
        elif text.startswith(":is(", i) or text.startswith(":not(", i):
            kind = "is" if text.startswith(":is(", i) else "not"
            start = i + len(kind) + 2
            depth, k = 1, start
            while depth:
                if k >= len(text):
                    raise CSSError(f"unbalanced :{kind}( in {text!r}")
                depth += {"(": 1, ")": -1}.get(text[k], 0)
                k += 1
            parts.append((kind, parse_selector_list(text[start:k - 1])))
            i = k
        else:
            raise CSSError(f"unsupported selector syntax at {text[i:]!r} (combinators are not expected)")
    return parts


def parse_selector_list(text):
    return [parse_compound(s) for s in split_top(text)]


def match_compound(parts, el):
    """Return the specificity (a, b, c) if the compound matches element `el`, else None."""
    spec = [0, 0, 0]
    for part in parts:
        if part[0] == "root":
            if not el["root"]:
                return None
            spec[1] += 1
        elif part[0] == "attr":
            have = el["attrs"].get(part[1])
            if have is None or (part[2] is not None and have != part[2]):
                return None
            spec[1] += 1
        else:
            hits = [match_compound(c, el) for c in part[1]]
            args = [specificity(c) for c in part[1]]
            ok = any(h is not None for h in hits)
            if ok != (part[0] == "is"):
                return None
            best = max(args)  # :is() and :not() take the most specific argument (Selectors 4)
            spec = [a + b for a, b in zip(spec, best)]
    return tuple(spec)


def specificity(parts):
    spec = [0, 0, 0]
    for part in parts:
        if part[0] in ("root", "attr"):
            spec[1] += 1
        else:
            best = max(specificity(c) for c in part[1])
            spec = [a + b for a, b in zip(spec, best)]
    return tuple(spec)


def match_list(compiled, el):
    hits = [s for s in (match_compound(c, el) for c in compiled) if s is not None]
    return max(hits) if hits else None


# --- Media --------------------------------------------------------------------------------------------------------
NUM = r"(\d+(?:\.\d+)?)em"
MEDIA_FORMS = (
    (re.compile(r"^\(prefers-color-scheme: (light|dark)\)$"), "scheme"),
    (re.compile(rf"^\(width < {NUM}\)$"), "lt"),
    (re.compile(rf"^\(width >= {NUM}\)$"), "ge"),
    (re.compile(rf"^\({NUM} <= width < {NUM}\)$"), "range"),
)


def parse_media(text):
    for rx, kind in MEDIA_FORMS:
        m = rx.match(text)
        if m:
            return kind, m.groups()
    raise CSSError(f"unsupported media query {text!r}")


def media_matches(text, env):
    if text is None:
        return True
    kind, g = parse_media(text)
    em = env["width"] / env["font"]
    if kind == "scheme":
        return env["system"] == g[0]
    if kind == "lt":
        return em < float(g[0])
    if kind == "ge":
        return em >= float(g[0])
    return float(g[0]) <= em < float(g[1])


# --- Cascade ----------------------------------------------------------------------------------------------------
VAR = re.compile(r"^var\((--[a-z0-9-]+)\)$")


def matching(rules, el, env):
    return [(r, s) for r in rules if media_matches(r["media"], env) for s in [match_list(r["compiled"], el)] if s is not None]


def cascade(rules, el, env, parent=None):
    """Computed custom properties (and color-scheme) of `el`. `parent` is the parent's computed map (inheritance)."""
    winners = {}
    for position, (rule, spec) in enumerate(matching(rules, el, env)):
        for prop, value in rule["decls"]:
            key = (spec, position)
            if prop not in winners or key >= winners[prop][0]:
                winners[prop] = (key, value)
    declared = {p: v for p, (_, v) in winners.items()}
    computed = dict(parent or {})
    computed.update(declared)

    def resolve(prop, stack=()):
        value = computed.get(prop)
        if prop not in declared or value is None:
            return value  # inherited values are already computed on the parent
        if prop in stack:
            return None  # a var() cycle is invalid at computed-value time
        if value == "initial":
            return None
        m = VAR.match(value)
        if m:
            return resolve(m.group(1), stack + (prop,))
        if "var(" in value:
            raise CSSError(f"{prop}: unsupported var() use {value!r}")
        return value

    return {p: resolve(p) for p in computed}
