import { options, optionSelector } from './options';

const platforms: Record<string, string[]> = {
  desktop: ['windows', 'linux', 'mac'],
  mobile: ['android', 'ios', 'harmony'],
};
const states: Record<string, string[]> = {
  merged: ['toolbar-hide'],
  fullscreen: ['fullscreen'],
  touch: ['touch-input'],
};

const rootPrefix = new RegExp('^opt:((?:(?:' + Object.keys(options).join('|') + '):[a-z0-9+-]+:)+)');
const bodyPrefix = /^(platform|body):(not-)?([a-z][a-z0-9-]*):/;

// html 上的属性条件必须拼在同一个 :root 上，平台和窗口状态同属一个 body。
export function dimensionVariant(matcher: string) {
  const root = matcher.match(rootPrefix);
  let prefix = '';
  if (root) {
    prefix = ':root';
    const seen = new Set<string>();
    for (const [, name, value] of root[1].matchAll(/([a-z0-9-]+):([a-z0-9+-]+):/g)) {
      if (seen.has(name)) throw new Error('重复的选项 ' + name);
      seen.add(name);
      prefix += optionSelector(name, value);
    }
    matcher = matcher.slice(root[0].length);
  }
  let body = '';
  for (let match = matcher.match(bodyPrefix); match; match = matcher.match(bodyPrefix)) {
    const [, kind, negated, value] = match;
    const groups = kind === 'platform' ? platforms : states;
    if (!Object.hasOwn(groups, value)) throw new Error(`未知条件 ${kind}:${value}`);
    const classes = groups[value].map((name) => '.body--' + name);
    body += negated
      ? classes.map((cls) => `:not(${cls})`).join('')
      : classes.length === 1
        ? classes[0]
        : `:is(${classes.join(',')})`;
    matcher = matcher.slice(match[0].length);
  }
  if (body) prefix += (prefix ? ' ' : '') + 'body' + body;
  if (!prefix) return matcher;
  return { matcher, selector: (target: string) => prefix + ' ' + target };
}
