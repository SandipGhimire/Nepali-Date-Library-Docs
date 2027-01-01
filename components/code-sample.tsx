import type { SampleLanguage } from "@/lib/code-samples.mjs";

// Order matters: comments and strings first, so words inside them are not coloured.
const TOKENS =
  /(?<comment>\/\/.*|#.*)|(?<string>"[^"\n]*")|(?<keyword><\?php|\b(?:import|from|const|new|use|function|echo)\b)|(?<type>\b(?:NepaliDate|DateTime|Date|datetime)\b)|(?<call>\b[A-Za-z_]\w*(?=\())|(?<number>\b\d+\b)/g;

const COLORS: Record<string, string> = {
  comment: "text-[#8F8C85] italic",
  string: "text-[#55B987]",
  keyword: "text-[#C470D7]",
  type: "text-[#E1804B] font-semibold",
  call: "text-[#6CB6FF]",
  number: "text-[#E8B65B]",
};

/** Renders a sample from lib/code-samples.mjs, so the shown code is always the tested and copied code. */
export function CodeSample({ code, language }: { code: string; language: SampleLanguage }) {
  const parts: React.ReactNode[] = [];
  let end = 0;

  for (const match of code.matchAll(TOKENS)) {
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
    parts.push(code.slice(end, match.index));
    parts.push(
      <span key={match.index} className={kind && COLORS[kind]}>
        {match[0]}
      </span>,
    );
    end = match.index + match[0].length;
  }
  parts.push(code.slice(end));

  return (
    <pre className="m-0 p-0" data-language={language}>
      <code>{parts}</code>
    </pre>
  );
}
