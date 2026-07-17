import React from 'react';
import { EnvironmentVariable } from '@/types/api';
import { findVariableMatches, classifyVariable } from '@/lib/variables';

interface VariableHighlighterProps {
  text: string;
  variables: EnvironmentVariable[];
}

export function VariableHighlighter({
  text,
  variables,
}: VariableHighlighterProps) {
  if (!text) return null;

  const matches = findVariableMatches(text);

  if (matches.length === 0) {
    return <span>{text}</span>;
  }

  const segments: React.ReactNode[] = [];
  let lastIndex = 0;

  matches.forEach((match, idx) => {
    // Add text before the match
    if (match.startIndex > lastIndex) {
      segments.push(
        <span key={`text-${idx}`}>
          {text.substring(lastIndex, match.startIndex)}
        </span>
      );
    }

    // Add the variable with appropriate styling
    const classification = classifyVariable(match.name, variables);
    const isDefined = classification === 'defined';

    segments.push(
      <span
        key={`var-${idx}`}
        className={isDefined
          ? 'bg-green-900/40 text-green-300 px-1 rounded'
          : 'bg-red-900/30 text-red-300 px-1 rounded underline decoration-red-500 decoration-dotted'
        }
        title={isDefined ? `${match.name}` : `Undefined variable: ${match.name}`}
      >
        {match.fullMatch}
      </span>
    );

    lastIndex = match.endIndex;
  });

  // Add any remaining text
  if (lastIndex < text.length) {
    segments.push(
      <span key="text-final">{text.substring(lastIndex)}</span>
    );
  }

  return <div className="font-mono text-sm break-all">{segments}</div>;
}
