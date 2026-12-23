/*
 * ArticleBlock.tsx — visual blocks inside blog posts: tables, step timelines, checklists,
 * bar charts, callouts and captioned photos.
 *
 * In a post's content, a block is one paragraph (no blank lines) whose first line is
 * ":::type Optional title". Cells are separated by " | ".
 *
 *   :::table Title        first row is the header
 *   :::steps Title        "Heading | text" per line
 *   :::checklist Title    one item per line
 *   :::bars Title         "Label | number" per line
 *   :::note Title         callout text
 *   :::photo /path.jpeg | alt text | optional caption | optional 4:3
 *                         (photos are cropped to 16:9 unless the last cell says 4:3)
 */
import { Check } from "lucide-react";

const BLOCK = /^:::(table|steps|checklist|bars|note|photo)(?: +(.*))?$/;

export function isArticleBlock(para: string) {
  return BLOCK.test(para.split("\n")[0].trim());
}

/** Photo URLs used by a post's :::photo blocks, for the page's schema. */
export function articlePhotos(content: string) {
  return Array.from(content.matchAll(/^:::photo +(\S+)/gm), (m) => m[1]);
}

const cells = (line: string) => line.split(" | ").map((c) => c.trim());

export default function ArticleBlock({ para, formatLine }: { para: string; formatLine: (line: string) => string }) {
  const [first, ...rest] = para.split("\n").map((l) => l.trim());
  const match = first.match(BLOCK);
  if (!match) return null;
  const [, type, title = ""] = match;
  const html = (s: string) => ({ dangerouslySetInnerHTML: { __html: formatLine(s) } });

  if (type === "photo") {
    const [src, alt = "", caption, shape] = cells(title);
    return (
      <figure className="my-8">
        <img src={src} alt={alt} loading="lazy" className={`w-full ${shape === "4:3" ? "aspect-[4/3]" : "aspect-[16/9]"} object-cover rounded-2xl`} />
        {caption && <figcaption className="mt-2.5 text-sm text-[#5B6270] font-body" {...html(caption)} />}
      </figure>
    );
  }

  if (type === "note") {
    return (
      <aside className="my-7 rounded-2xl bg-[#FBF6E9] px-6 py-5">
        {title && <p className="font-bold text-[#0D2137] font-body text-base mb-1">{title}</p>}
        <p className="text-[#3A4049] font-body text-base leading-relaxed" {...html(rest.join(" "))} />
      </aside>
    );
  }

  const heading = title && <p className="font-bold text-[#0D2137] font-body text-base mb-4">{title}</p>;

  if (type === "table") {
    const [head, ...rows] = rest.map(cells);
    return (
      <div className="my-7">
        {heading}
        <div className="overflow-hidden rounded-2xl border border-gray-200">
          <table className="w-full text-left font-body text-sm sm:text-base">
            <thead className="hidden sm:table-header-group bg-[#0D2137] text-white">
              <tr>
                {head.map((h, i) => (
                  <th key={i} scope="col" className="px-5 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="block sm:table-row px-5 py-4 sm:p-0 border-t first:border-t-0 border-gray-200 even:bg-[#F4F6F8]">
                  {row.map((c, j) =>
                    j === 0 ? (
                      <th key={j} scope="row" className="block sm:table-cell sm:px-5 sm:py-3.5 align-top font-bold text-[#0D2137]" {...html(c)} />
                    ) : (
                      <td key={j} className="block sm:table-cell sm:px-5 sm:py-3.5 mt-1 sm:mt-0 align-top text-[#3A4049]">
                        {/* Phones stack the row, so each cell carries its column name */}
                        <span className="sm:hidden text-[#5B6270]">{head[j]}: </span>
                        <span {...html(c)} />
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (type === "steps") {
    return (
      <div className="my-7">
        {heading}
        <ol className="font-body text-base">
          {rest.map((line, i) => {
            const [name, ...text] = cells(line);
            return (
              <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
                {i < rest.length - 1 && <span aria-hidden="true" className="absolute left-[17px] top-9 bottom-0 w-0.5 bg-[#C9A84C]/50" />}
                <span aria-hidden="true" className="shrink-0 w-9 h-9 rounded-full bg-[#0D2137] text-white font-bold text-sm flex items-center justify-center">{i + 1}</span>
                <div className="pt-1">
                  <p className="font-bold text-[#0D2137] leading-snug" {...html(name)} />
                  {text.length > 0 && <p className="mt-1 text-[#3A4049] leading-relaxed" {...html(text.join(" | "))} />}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  if (type === "checklist") {
    return (
      <div className="my-7 rounded-2xl bg-[#F4F6F8] p-6">
        {heading}
        <ul className="space-y-3 font-body text-base">
          {rest.map((line, i) => (
            <li key={i} className="flex gap-3 text-[#3A4049] leading-relaxed">
              <Check aria-hidden="true" strokeWidth={3} className="w-5 h-5 mt-1 shrink-0 text-[#8A6D1F]" />
              <span {...html(line)} />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // bars
  const bars = rest.map(cells).map(([label, value]) => ({ label, value: Number(value) }));
  const max = Math.max(...bars.map((b) => b.value));
  return (
    <figure className="my-7 rounded-2xl border border-gray-200 p-5 sm:p-6 font-body">
      <figcaption className="font-bold text-[#0D2137] text-base mb-4">{title}</figcaption>
      <ul className="space-y-2">
        {bars.map((b) => (
          <li key={b.label} className="flex items-center gap-3 text-sm text-[#3A4049]">
            <span className="w-16 shrink-0">{b.label}</span>
            <span className="flex-1 flex items-center gap-2">
              <span aria-hidden="true" className="h-4 rounded-r bg-[#1D5C9E]" style={{ width: `${(b.value / max) * 88}%` }} />
              <span className="font-semibold text-[#0D2137] tabular-nums">{b.value}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
