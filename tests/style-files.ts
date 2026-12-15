import { globSync } from 'node:fs';
import { join } from 'node:path';

export const repoRoot = join(import.meta.dirname, '..');
export const collectScss = (dir: string) => globSync('**/*.scss', { cwd: dir }).map((file) => join(dir, file));
export const mixins = collectScss(join(repoRoot, 'src', 'mixins'));
export const styles = ['components', 'patterns'].flatMap((dir) => collectScss(join(repoRoot, 'src', dir)));
