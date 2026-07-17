import { EnvironmentVariable } from '@/types/api';

// Regex to match {{variable_name}} patterns
const VARIABLE_REGEX = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;

export interface VariableMatch {
  fullMatch: string;
  name: string;
  startIndex: number;
  endIndex: number;
}

/**
 * Find all variable matches in a string
 */
export function findVariableMatches(text: string): VariableMatch[] {
  const matches: VariableMatch[] = [];
  let match;
  const regex = new RegExp(VARIABLE_REGEX);

  while ((match = regex.exec(text)) !== null) {
    matches.push({
      fullMatch: match[0],
      name: match[1],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
    });
  }

  return matches;
}

/**
 * Check if a variable exists in the environment
 */
export function variableExists(
  varName: string,
  variables: EnvironmentVariable[]
): boolean {
  return variables.some((v) => v.name === varName);
}

/**
 * Get a variable's current value
 */
export function getVariableValue(
  varName: string,
  variables: EnvironmentVariable[]
): string | undefined {
  return variables.find((v) => v.name === varName)?.currentValue;
}

/**
 * Resolve all variables in a string using provided environment variables
 */
export function resolveVariables(
  text: string,
  variables: EnvironmentVariable[]
): string {
  let result = text;
  const matches = findVariableMatches(text);

  // Sort matches in reverse order to maintain indices
  for (let i = matches.length - 1; i >= 0; i--) {
    const match = matches[i];
    const value = getVariableValue(match.name, variables);

    if (value !== undefined) {
      result =
        result.substring(0, match.startIndex) +
        value +
        result.substring(match.endIndex);
    }
  }

  return result;
}

/**
 * Classify a variable match as defined, undefined, or invalid
 */
export function classifyVariable(
  varName: string,
  variables: EnvironmentVariable[]
): 'defined' | 'undefined' {
  return variableExists(varName, variables) ? 'defined' : 'undefined';
}

/**
 * Get all undefined variables in a string
 */
export function getUndefinedVariables(
  text: string,
  variables: EnvironmentVariable[]
): string[] {
  const matches = findVariableMatches(text);
  return matches
    .filter((m) => !variableExists(m.name, variables))
    .map((m) => m.name);
}
