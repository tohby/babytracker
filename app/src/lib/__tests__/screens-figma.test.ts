import fs from 'fs';
import path from 'path';

/**
 * Design-first rule (root CLAUDE.md): every screen in src/app names the Figma frame it was built from, as a
 * frame code (`V2-G01`, `M6-01b`), a `Sheet content/…` name, or "Figma" with a node id or page.
 */
const APP_DIR = path.join(__dirname, '../../app');
const FRAME_REFERENCE = /Figma|V2-[A-Z]\d|\bM\d+-\d|Sheet content\//;

/** Routes with no UI of their own. Add a reason with every entry. */
const EXEMPT: Record<string, string> = {
  '(tabs)/quick-log.tsx': 'redirects to the log sheet',
  '+native-intent.tsx': 'link handling, no UI',
  'index.tsx': 'redirect only',
  'onboarding/index.tsx': 'redirect only',
  'dev-onboarding.tsx': 'development preview',
  'dev-splash.tsx': 'development preview',
  'explore.tsx': 'Expo template leftover, to delete',
};

/**
 * Screens built before the rule, with no Figma frame yet. Design them, link the frame in the file, then remove
 * them here. Never add a new screen to this list: design it first.
 */
const AWAITING_DESIGN = [
  'family/join.tsx',
  'family/twins.tsx',
  'invite/[code].tsx',
  'log/pumping-timer.tsx',
  'settings/password.tsx',
  'settings/security.tsx',
];

function screens(dir: string, prefix = ''): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix + entry.name;
    if (entry.isDirectory()) return screens(path.join(dir, entry.name), `${rel}/`);
    // Layouts hold navigation, not screens.
    return entry.name.endsWith('.tsx') && entry.name !== '_layout.tsx' ? [rel] : [];
  });
}

const all = screens(APP_DIR);
const hasReference = (rel: string) => FRAME_REFERENCE.test(fs.readFileSync(path.join(APP_DIR, rel), 'utf8'));

describe('every screen names its Figma frame', () => {
  it.each(all.filter((rel) => !(rel in EXEMPT) && !AWAITING_DESIGN.includes(rel)))('%s', (rel) => {
    expect({ screen: rel, linksFigmaFrame: hasReference(rel) }).toEqual({ screen: rel, linksFigmaFrame: true });
  });

  it('keeps the exempt and awaiting-design lists current', () => {
    const listed = [...Object.keys(EXEMPT), ...AWAITING_DESIGN];
    expect(listed.filter((rel) => !all.includes(rel))).toEqual([]);
    // Once a waiting screen links its frame, take it off the list.
    expect(AWAITING_DESIGN.filter(hasReference)).toEqual([]);
  });
});
