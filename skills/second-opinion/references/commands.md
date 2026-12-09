# Commands

Run the first model below whose family isn't yours. The models are in the user's order of
preference, one section each, with the model's family, its command and the rules for running it.
Move down the list only when a model fails, as [Who to ask](../SKILL.md#who-to-ask) says.

For every model:

- Write the prompt to a file in your scratch folder. The command writes the reply to a file beside
  it.
- Redirect stdin from `/dev/null`. With stdin open, the command waits for input forever.
- Keep the model read-only, so it can't change your working tree. A test that writes files can't run
  in read-only mode. Ask the model for the test command, and run the test yourself.
- Run the command in the background if your tool allows it. It's done when the job exits and the
  reply file isn't empty. Count the run as a failure when it exits with an error or an empty reply,
  or runs past the time limit in [Who to ask](../SKILL.md#who-to-ask), and go on as that section
  says.

## Codex

Family: OpenAI. In the user's runs, Codex answered a question in 40 seconds to 2 minutes, and a
review in 3 to 9 minutes.

```bash
model="$(jq -r --arg family sol '[.models[] | select(.visibility == "list" and (.slug | test("^gpt-[0-9.]+-" + $family + "$"))) | {slug, version: (.slug | capture("^gpt-(?<v>[0-9.]+)-").v | split(".") | map(tonumber))}] | sort_by(.version) | last | .slug // empty' ~/.codex/models_cache.json)"
codex exec -s read-only -c model="$model" -c model_reasoning_effort=medium \
  -o <reply.md> "$(cat <prompt.md>)" < /dev/null
```

`<prompt.md>` is the prompt file, and `-o` writes Codex's last message to `<reply.md>`. The `jq`
line picks the newest sol model from the model cache of the `codex` CLI.

- **Use `codex exec` for a review too.** `codex review` refuses a prompt alongside `--uncommitted`
  or `--base`. Name the diff command in the prompt instead.
- **`git diff HEAD` skips untracked files.** Run `git add -N <file>` on each new file first, so the
  diff shows it. The entry stays in the index until you commit or `git reset <file>`.
- **Outside a git repo,** add `--skip-git-repo-check`.
- **Pass the model with `-c model=`.** Without it, Codex uses the model in its config file, which
  can differ from the one the user picked. When the user names another Codex model without a
  version, such as astra, luna or terra, put that name in place of `sol` in the `jq` line. When the
  user names a model ID, such as `gpt-6.2-sol`, set `model` to that ID and skip the `jq` line. When
  `model` comes back empty, the cache has no model by that name: count the Codex run as a failure,
  and go on to the next section.
- **Run the `codex` CLI itself.** A plugin that wraps Codex inside another agent can default to
  write mode in your working tree.

## Claude

Family: Anthropic.

```bash
claude -p --model claude-opus-5-5 --effort medium --permission-mode plan "$(cat <prompt.md>)" \
  < /dev/null > <reply.md>
```

- **Plan mode keeps Claude read-only.** It reads files and runs commands that only read, and refuses
  to change a file.
- **Pass the full model ID.** The alias `opus` moves to each new Opus model when it ships. When the
  user names another model, put its ID in place of `claude-opus-5-5`.

## Add a model

Ask the user where the new model goes in the order, and add its section there. Give:

- its family;
- one command that takes the prompt file and writes the reply to a file, with stdin from
  `/dev/null`;
- how the command keeps the model read-only;
- how to set its model and its effort;
- the rules for running it, and how long it takes to answer, once you've measured it.

When the model can't run read-only, run it with its tools turned off, as its CLI help says. Put the
diff and the files in the prompt, and ask for the command that would prove each finding.
