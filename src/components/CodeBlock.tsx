import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight, oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useTheme } from "@/hooks/useTheme";

type Props = {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  className?: string;
};

export function CodeBlock({ code, language, showLineNumbers = true, className }: Props) {
  const { theme } = useTheme();
  const style = theme === "dark" ? oneDark : oneLight;
  return (
    <div className={`rounded-lg border bg-[hsl(var(--code-bg))] overflow-hidden ${className ?? ""}`}>
      <SyntaxHighlighter
        language={language || "text"}
        style={style}
        showLineNumbers={showLineNumbers}
        customStyle={{
          margin: 0,
          padding: "1rem",
          background: "transparent",
          fontSize: "0.825rem",
          lineHeight: 1.6,
        }}
        codeTagProps={{ style: { fontFamily: "JetBrains Mono, ui-monospace, monospace" } }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
