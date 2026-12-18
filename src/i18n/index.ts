import en from './en.json';
import type { Localized } from '../data/schema.ts';

export type MessageKey = keyof typeof en;

const messages: Record<string, string> = en;
const lang = 'en';

/** UI string lookup with `{name}` placeholders. */
export function msg(key: MessageKey, params?: Record<string, string>): string {
  const template = messages[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) => params[name] ?? m);
}

/** Content string in the active language, falling back to English. */
export function loc(value: Localized): string {
  return value[lang] ?? value.en;
}
