import { useMemo, useState } from "react";
import {
  ICON_CATEGORIES,
  TECH_ICONS,
  getTechIcon,
  searchTechIcons,
  tintedSvg,
  type TechIconDef,
} from "../icons/techIcons";
import { getItemLocalStorage, setItemLocalStorage } from "../utils/localStorage";

const RECENTS_KEY = "flowdraw.recentIcons";
const RECENT_LIMIT = 8;
export const ICON_DRAG_MIME = "application/x-flowdraw-icon";

export function recordRecentIcon(id: string): string[] {
  const prev = getItemLocalStorage(RECENTS_KEY);
  const list: string[] = Array.isArray(prev) ? prev.filter((x) => typeof x === "string") : [];
  const next = [id, ...list.filter((x) => x !== id)].slice(0, RECENT_LIMIT);
  setItemLocalStorage(RECENTS_KEY, next);
  return next;
}

export function readRecentIcons(): string[] {
  const prev = getItemLocalStorage(RECENTS_KEY);
  if (!Array.isArray(prev)) return [];
  return prev.filter((x) => typeof x === "string" && getTechIcon(x));
}

function IconButton({ def, onPlace }: { def: TechIconDef; onPlace: (id: string) => void }) {
  return (
    <button
      type="button"
      title={`${def.name} — click to place, or drag onto the canvas`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(ICON_DRAG_MIME, def.id);
        e.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => onPlace(def.id)}
      className="flex flex-col items-center gap-1 rounded-md border border-transparent px-1 py-2 hover:border-slate-200 hover:bg-slate-50 active:bg-slate-100"
    >
      <span
        className="block h-7 w-7 text-slate-700 [&>svg]:h-full [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: tintedSvg(def, "#334155") }}
      />
      <span className="max-w-full truncate text-[11px] leading-tight text-slate-600">
        {def.name}
      </span>
    </button>
  );
}

/**
 * Placement contract: click or drop dispatches `flowdraw:place-icon` with
 * `{ iconId, world? }`. The Canvas owns creation (it has pan/scale/viewport),
 * so the sidebar never touches element state directly.
 */
export function dispatchPlaceIcon(iconId: string, world?: { x: number; y: number }): void {
  window.dispatchEvent(
    new CustomEvent("flowdraw:place-icon", { detail: { iconId, world } })
  );
}

export default function ComponentLibrary() {
  const [query, setQuery] = useState("");
  const [recents, setRecents] = useState<string[]>(() => readRecentIcons());

  const results = useMemo(() => searchTechIcons(query), [query]);
  const grouped = useMemo(() => {
    const map = new Map<string, TechIconDef[]>();
    for (const def of results) {
      const list = map.get(def.category) ?? [];
      list.push(def);
      map.set(def.category, list);
    }
    return ICON_CATEGORIES.flatMap((c) =>
      map.has(c.id) ? [{ category: c, icons: map.get(c.id)! }] : []
    );
  }, [results]);

  const place = (id: string) => {
    setRecents(recordRecentIcon(id));
    dispatchPlaceIcon(id);
  };

  return (
    <div className="flex h-full w-60 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-3 pb-2 pt-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Components
        </h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search technologies…"
          aria-label="Search components"
          className="mt-2 w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {query.trim() === "" && recents.length > 0 && (
          <section className="mb-3">
            <h3 className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Recent
            </h3>
            <div className="grid grid-cols-4 gap-0.5">
              {recents.map((id) => {
                const def = getTechIcon(id);
                return def ? <IconButton key={id} def={def} onPlace={place} /> : null;
              })}
            </div>
          </section>
        )}

        {grouped.length === 0 && (
          <p className="px-2 py-6 text-center text-xs text-slate-400">
            No components match “{query}”.
          </p>
        )}

        {grouped.map(({ category, icons }) => (
          <section key={category.id} className="mb-3">
            <h3 className="px-1 pb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {category.label}
            </h3>
            <div className="grid grid-cols-4 gap-0.5">
              {icons.map((def) => (
                <IconButton key={def.id} def={def} onPlace={place} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="border-t border-slate-100 px-3 py-1.5 text-[11px] text-slate-400">
        {TECH_ICONS.length} components · drag or click to place
      </div>
    </div>
  );
}
