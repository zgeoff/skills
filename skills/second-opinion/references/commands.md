# Commands

Run the first model below whose family isn't yours. The models are in the user's order of
preference, one section each, with the model's family, its command and the rules for running it.
Move down the list only when a model fails, as [Who to ask](../SKILL.md#who-to-ask) says.

For every model:

- Write the prompt to a file in your scratch folder. The command writes the reply to a file beside
  it.
- Pass the prompt on stdin, from the file. Linux limits the size of one argument, and a prompt that
  holds a repo's rules or a diff can go past the limit.
- Keep the model read-only, so it can't change your working tree. A test that writes files can't run
  in read-only mode. Ask the model for the test command, and run the test yourself.
- Run the command in the background if your tool allows it. It's done when the job exits and the
  reply file isn't empty. Count the run as a failure when it exits with an error or an empty reply,
  or runs past the time limit in [Who to ask](../SKILL.md#who-to-ask), and go on as that section
  says.

## Codex

Family: OpenAI. In the user's runs, Codex answered a question in 40 seconds to 2 minutes, and a
review in 3 to 9 minutes.

Get the model ID first, unless a calling skill gave you one. Run
[`codex-model.sh`](../scripts/codex-model.sh), where `<skill_dir>` is the folder that holds the
second-opinion SKILL.md. It prints the newest model the `codex` CLI lists under a name, such as sol,
and passes a model ID through unchanged:

```bash
bash <skill_dir>/scripts/codex-model.sh sol
```

Then run Codex, with that ID as `<model>`:

```bash
otel=$(bash <skill_dir>/scripts/codex-otel.sh)
codex exec -s read-only --ignore-user-config --ignore-rules --disable apps \
  -c approval_policy=never -c model=<model> -c model_reasoning_effort=medium \
  ${otel:+-c} ${otel:+"$otel"} \
  -o <reply.md> - < <prompt.md>
```

`<prompt.md>` is the prompt file. `-` makes Codex read it from stdin, and `-o` writes Codex's last
message to `<reply.md>`.

- **Use `codex exec` for a review too.** `codex review` refuses a prompt alongside `--uncommitted`
  or `--base`. Name the diff command in the prompt instead.
- **`git diff HEAD` skips untracked files.** Run `git add -N <file>` on each new file first, so the
  diff shows it. The entry stays in the index until you commit or `git reset <file>`.
- **Keep `--ignore-user-config` and `--ignore-rules`.** A repo's own `.codex` folder and the user's
  config can both loosen the read-only sandbox. With these flags, Codex skips the user's config, the
  command rules of both, and the config of a repo that only the user's config trusts.
- **Repeat the user's own limits.** Codex skips their config, so when they set
  `web_search = "disabled"` there, add `-c web_search=disabled`. When they keep the sign-in in the
  system keyring, add `-c cli_auth_credentials_store=keyring`.
- **Keep the `otel` parts.** They pass Codex the user's telemetry settings, which
  [`codex-otel.sh`](../scripts/codex-otel.sh) prints, so the review shows up in the user's usage
  records. When the script prints an error, tell the user that this review won't be in those
  records. Never print `$otel`, because it can hold a token.
- **Keep `--disable apps`.** Codex turns the user's connected apps on by default, and a review needs
  none of them.
- **Keep `-c approval_policy=never`.** Codex then never asks to run a command outside the read-only
  sandbox.
- **Outside a git repo,** add `--skip-git-repo-check`.
- **Pass the model with `-c model=`.** Without it, Codex picks its own default, which can differ
  from the model the user picked. When the user names another Codex model, such as astra, luna or
  terra, or a model ID, such as `gpt-6.2-sol`, pass it to `codex-model.sh` in place of `sol`. When
  `codex-model.sh` fails, skip Codex: count the run as a failure, and go on as
  [Who to ask](../SKILL.md#who-to-ask) says.
- **Run the `codex` CLI itself.** A plugin that wraps Codex inside another agent can default to
  write mode in your working tree.

## Claude

Family: Anthropic.

```bash
claude -p --model claude-opus-5-5 --effort medium --permission-mode plan \
  --setting-sources user --strict-mcp-config < <prompt.md> > <reply.md>
```

- **Plan mode keeps Claude read-only.** It reads files and runs commands that only read, and refuses
  to change a file.
- **Keep `--setting-sources user`.** Without it, Claude runs the hooks that the repo you review sets
  up, and plan mode doesn't stop them.
- **Keep `--strict-mcp-config`.** Claude then starts none of the configured MCP servers, which a
  review doesn't need. Without it, a run in a sandbox that can't write to `~/.claude` can refresh an
  MCP sign-in and lose the new token, which signs the user out of that server in every session.
- **Pass the full model ID.** The alias `opus` moves to each new Opus model when it ships. When the
  user names another model, put its ID in place of `claude-opus-5-5`.

## Add a model

Ask the user where the new model goes in the order, and add its section there. Give:

- its family;
- one command that reads the prompt file on stdin and writes the reply to a file;
- how the command keeps the model read-only;
- how to set its model and its effort;
- the rules for running it, and how long it takes to answer, once you've measured it.

When the model can't run read-only, run it with its tools turned off, as its CLI help says. Put the
diff and the files in the prompt, and ask for the command that would prove each finding.
