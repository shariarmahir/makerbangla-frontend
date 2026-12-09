import { Fragment } from "react";
import { CopyCode } from "@/components/product/copy-code";
import { projectBlocks } from "@/lib/maker-projects/types";
import { cn } from "@/lib/utils";

const url = /(https?:\/\/[^\s)<>"]+[^\s)<>".,;:!?'])/g;

/** Plain text with bare https links made clickable (external, nofollow). */
function Linked({ text }: { text: string }) {
  const parts = text.split(url);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <a key={index} href={part} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold break-all text-brand-strong underline underline-offset-2 hover:text-brand">{part}</a>
        ) : <Fragment key={index}>{part}</Fragment>,
      )}
    </>
  );
}

/** Renders project text (see `projectBlocks`): headings, paragraphs, lists and code. Never renders HTML. */
export function ProjectBody({ text, className }: { text: string; className?: string }) {
  const blocks = projectBlocks(text);
  if (!blocks.length) return null;
  return (
    <div className={cn("space-y-4 text-[15.5px] leading-relaxed text-ink-2", className)}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "h":
            return <h3 key={index} className="pt-2 text-lg font-black tracking-tight text-ink">{block.text}</h3>;
          case "ul":
          case "ol": {
            const List = block.kind;
            return (
              <List key={index} className={cn("space-y-1.5 pl-5 marker:font-bold marker:text-brand-strong", block.kind === "ul" ? "list-disc" : "list-decimal")}>
                {block.items.map((item, i) => <li key={i} className="pl-1"><Linked text={item} /></li>)}
              </List>
            );
          }
          case "code":
            return (
              <div key={index} className="overflow-hidden rounded-2xl bg-tile-midnight">
                <div className="flex items-center justify-end border-b border-white/10 px-3 py-1.5">
                  <CopyCode source={block.text} label="Copy code" />
                </div>
                <pre data-lenis-prevent className="max-h-[28rem] overflow-auto p-4 text-[12.5px] leading-relaxed text-white/90"><code>{block.text}</code></pre>
              </div>
            );
          default:
            return <p key={index} className="break-words"><Linked text={block.text} /></p>;
        }
      })}
    </div>
  );
}
