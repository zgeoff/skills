# A good alert and a bad one

## The rule in code

The service is `quill`, a notes app that backs up its database every 12 hours. It emits the time of
the last good backup, and the interval its schedule declares, so the 18-hour deadline comes from the
schedule.

```yaml
- alert: QuillBackupStale
  # hours since the last good backup, past 1.5 times the interval the schedule declares
  expr: |
    (time() - quill_backup_last_success_timestamp_seconds) / 3600
      > 1.5 * quill_backup_interval_seconds / 3600
  for: 10m
  labels:
    acts: agent
    service: quill
    repo: example/quill
  annotations:
    summary: 'quill backups have not succeeded for {{ $value | printf "%.0f" }} hours'
    impact:
      'The last good backup is {{ $value | printf "%.0f" }} hours old. If the database disk is lost
      now, every note written since then is lost with it.'
    firstStep: >-
      Read the last backup job's log for the error, fix the cause, and run the backup by hand.
    dashboard: 'quill / Backups / Last success'
    logQuery: '{service="quill", job="backup"} |= "error"'
    clears: 'A backup succeeds, and the age falls under the deadline.'
    personIf: 'The fix needs new storage credentials or a bigger bucket.'
```

## The message it renders

```text
quill backups have not succeeded for 26 hours
Acts: agent · Since: 2026-12-20 03:10 UTC · Still firing

What's wrong: The last good backup is 26 hours old. If the database disk is lost now, every note
written since then is lost with it.
First step: Read the last backup job's log for the error, fix the cause, and run the backup by hand.
Evidence: quill / Backups / Last success · {service="quill", job="backup"} |= "error"
Changed recently: quill 4.2.0, deployed 2026-12-19 22:40 UTC
Clears when: A backup succeeds, and the age falls under the deadline.
Needs a person only if: The fix needs new storage credentials or a bigger bucket.
```

Render each line from the rule's fields and the alert's state, so no line needs a person to write it
at alert time:

| Message line           | From                                                                        |
| ---------------------- | --------------------------------------------------------------------------- |
| the title              | `summary`, with the number from the query                                   |
| Acts, Since, the state | the `acts` label, and the alert's start time and state from the rule engine |
| What's wrong           | `impact`: what missed its target, and what is at risk                       |
| First step             | `firstStep`                                                                 |
| Evidence               | `dashboard`, the panel's path, and `logQuery`, each rendered as a link      |
| Changed recently       | the build info gauge of the `service` label: its version, and when it began |
| Clears when            | `clears`                                                                    |
| Needs a person only if | `personIf`                                                                  |

Write each alert's message to match this one:

- Make the title the symptom in plain words, with the number. Never name the rule.
- Say why the fault matters: what is at risk until it's fixed.
- Give a first step an agent can start on without a hunt.
- Put the evidence one click away: a named panel and a log query.
- Say what fixed looks like, so the agent knows when it's done.
- Say when a person is needed, so the agent asks only then.

## The bad one

```text
[FIRING:1] QuillBackupStale
alertname=QuillBackupStale instance=10.0.3.7:9100 job=quill severity=warning
QuillBackupStale is firing
```

An agent that gets this message sees only the rule's name and its labels. It has to find the rule,
guess what it measures, look for the logs, and decide alone whether a person is needed.
