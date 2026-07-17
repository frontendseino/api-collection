'use client';

import { useMemo } from 'react';

export function OpenApiMarkdown({ content }: { content: string }) {
  const blocks = useMemo(() => {
    return content
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean);
  }, [content]);

  const renderInline = (text: string) => {
    const parts = text.split(/(`[^`]+`)/g);
    return parts.map((part, index) =>
      part.startsWith('`') && part.endsWith('`') ? (
        <code key={`${part}-${index}`} className="rounded bg-zinc-800 px-1 py-0.5 text-amber-300">
          {part.slice(1, -1)}
        </code>
      ) : (
        <span key={`${part}-${index}`}>{part}</span>
      )
    );
  };

  return (
    <div className="space-y-4 text-sm text-zinc-300 leading-7">
      {blocks.map((block, index) => {
        if (block.startsWith('### ')) {
          return <h3 key={index} className="text-lg font-semibold text-zinc-100">{block.slice(4)}</h3>;
        }
        if (block.startsWith('## ')) {
          return <h2 key={index} className="text-xl font-semibold text-zinc-100">{block.slice(3)}</h2>;
        }
        if (block.startsWith('# ')) {
          return <h1 key={index} className="text-2xl font-semibold text-zinc-50">{block.slice(2)}</h1>;
        }
        if (block.startsWith('- ')) {
          return (
            <ul key={index} className="space-y-1 pl-5 list-disc marker:text-api-orange">
              {block.split('\n').map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item.replace(/^- /, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap break-words">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
