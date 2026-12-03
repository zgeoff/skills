import { readdirSync } from 'node:fs';
import shared from '@zgeoff/commitlint-config';

// A skill's folder name, `skills` for a change to several skills, or `deps` for a dependency update.
const skillFolders = readdirSync(new URL('skills', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const scopes = [...skillFolders, 'skills', 'deps'];

// A past-tense or gerund verb, or a third-person form such as "adds", is not imperative.
const notImperative = /^[a-z]+(?:ed|ing)$|^[a-z]*[^s]s$/u;
const attribution = /^co-authored-by:|generated with|claude\.ai\/code\/session/imu;

const plugin = {
  rules: {
    'subject-imperative': ({ subject }) => {
      const verb = (subject ?? '').split(' ')[0] ?? '';

      return [
        !notImperative.test(verb),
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
