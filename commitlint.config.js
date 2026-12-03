import { readdirSync } from 'node:fs';
import shared from '@zgeoff/commitlint-config';

// A skill's folder name, `skills` for a change to several skills, or `deps` for a dependency update.
const skillFolders = readdirSync(new URL('skills', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const scopes = [...skillFolders, 'skills', 'deps'];

// A regular past-tense or gerund verb, or a third-person form such as "adds", is not imperative.
const notImperative = /^[a-z]+(?:ed|ing)$|^[a-z]*[^s]s$/u;
// An irregular past-tense verb, such as "wrote", which no suffix gives away.
const irregularPast = new Set(
  `began bound bought brought built came caught chose dug did drew drove fed fell felt fled flew
  forgot found gave got went grew had heard held hid hung kept knew laid led left lit lost made met
  paid ran rang rode rose said saw sent shook sang sank slid sold spent spoke stole stood struck
  swept swore swam taught thought threw told took tore understood woke wore won wrote`.split(
    /\s+/u,
  ),
);
const attribution = /^co-authored-by:|generated with|claude\.ai\/code\/session/imu;

const plugin = {
  rules: {
    'subject-imperative': ({ subject }) => {
      const verb = (subject ?? '').split(' ')[0] ?? '';

      return [
        !notImperative.test(verb) && !irregularPast.has(verb),
        `the subject must start with an imperative verb, not "${verb}"`,
      ];
    },
    'no-attribution': ({ raw }) => [
      !attribution.test(raw ?? ''),
      'the message must not hold an attribution line, such as Co-authored-by',
    ],
  },
};

export default {
  ...shared,
  plugins: [plugin],
  rules: {
    ...shared.rules,
    'scope-enum': [2, 'always', scopes],
    'subject-imperative': [2, 'always'],
    'no-attribution': [2, 'always'],
  },
};
