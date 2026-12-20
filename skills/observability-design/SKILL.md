---
name: observability-design
description:
  "Rules for the metrics, logs, error tracking, dashboards and alert rules of a service: the signals
  each kind of service emits, the tests an alert rule passes, who hears each alert, where thresholds
  come from, missing data, the stack's own heartbeat, noise budgets, silences and drift. Load it
  before you add, change, review or port a metric, a log field, an alert rule, a contact point, a
  dashboard or an error tracker project. Load the repo's project-observability-design skill too, if
  any; where they disagree, the project skill wins."
metadata:
  kind: rule-set
---

# Observability design

## References

- [A good alert and a bad one](./references/alert-example.md): writing or reviewing an alert rule,
  or the message it renders.

## Principles

Judge every metric, rule, route and dashboard against these. Record each departure, with its reason,
in the repo's project-observability-design skill.

1. Add a signal only when a rule or a panel reads it. Send an alert only to someone who acts on it.
2. Measure what the service delivers, and alert on what its users feel. Show the cause beside it.
3. Send each alert that reaches anyone to an agent first: one that fixes it, or one that brings in
   the person who can.
4. Take each threshold from a written target or a declared schedule.
5. Treat missing data as a fault, and have a checker outside the stack report when the stack dies.
6. Keep every rule, route, dashboard and error project in code, and check the live copy for drift.

## Signals

- Give every service the minimum set for its kind, so one rule set and one dashboard fit every
  service of that kind:

  | Kind of service | Emit                                                                      |
  | --------------- | ------------------------------------------------------------------------- |
  | HTTP service    | a request duration histogram by route and status, CPU, memory, pool use   |
  | Queue           | depth, and the age of the oldest item                                     |
  | Job handler     | runs by outcome, a duration histogram, jobs in flight                     |
  | Scheduled job   | the last success time per job, and the interval its schedule declares     |
  | Data sync       | the last good sync time per source, and the maximum age its config allows |
  | Every service   | a build info gauge with the version                                       |

- For each thing the service exists to deliver, such as a report sent or a backup written, emit the
  time it last succeeded, beside the longest gap allowed. A technical metric can stay green while
  nothing ships.
- In Prometheus, name each metric with its base unit, such as `_seconds` or `_bytes`, and each
  counter with `_total`. Record durations and sizes as histograms, never as averages.
- Keep every label to a small, known set of values, such as a route, an outcome or a version. Never
  label by user ID, request ID, job ID or a URL with its query.
- Set a sample limit on every scrape target, so a scrape that returns too many samples fails. Alert
  when a target hits its limit.
- Put the service, the environment and the version on every signal, and the trace or request ID on
  each log line and error event that has one. Write logs as one JSON object per line.
- Turn a number that lives only in database rows into a metric in the service that owns the schema.
  Never point a rule at a production database: the rule's load lands on production.

## Alert rules

Before you ship a rule labelled `agent` or `person`, as [Who hears an alert](#who-hears-an-alert)
says, check it against these five tests. Record the answers in its pull request. A rule that fails
them spends agent work on noise. Skip the Clears and Rare tests for the heartbeat rule in
[Missing data](#missing-data).

| Test       | Passes when                                                                      |
| ---------- | -------------------------------------------------------------------------------- |
| First step | it names the first thing to do, and that is never "nothing"                      |
| Symptom    | it watches what a user feels, or the alerting itself, or sits beside a symptom   |
| Owner      | its label matches who acts, and a route exists for that label                    |
| Clears     | it resolves on its own once the fault ends, with no object for a person to clear |
| Rare       | it can't fire once per object or per commit, and its window holds it steady      |

- Give each rule the fields its message renders from: a symptom title with the number, what is at
  risk, the first step, a dashboard panel and a log query, what clears it, and when a person is
  needed. Render the message from those fields, as in
  [A good alert and a bad one](./references/alert-example.md#the-message-it-renders), never as a
  dump of labels.
- Give each ratio or gauge rule a hold of 2 to 15 minutes. Give an event-count rule a window, such
  as `increase(backup_failures_total[30m]) > 0` when the target allows no failure, which clears when
  the window rolls. Give a burn-rate rule a short and a long window in place of a hold.
- Group a rule by what a person fixes, such as a scheduled job, never by the object that failed,
  such as one run of it.
- Keep a paused job and other deliberate choices out of every rule, and show them on a dashboard.

## Who hears an alert

Route each alert by who can act on it:

- When an agent can fix the fault, label it `agent`. File it as a work item in the queue an agent
  works from, once per fault, with the summary, the first step and a link to the evidence.
- When only a person can act, because the fix needs a decision, an authority or hands that no agent
  has, label it `person`. Send it to the agent that speaks for that person, which brings the person
  only what it can't settle.
- When the rule is context for other alerts, label it `none`. Keep it on a dashboard and in the
  alert history, and send it to nobody.

Never make a person the first to hear an alert. When an agent finds that a fault needs a person,
have it ask through the agent that speaks for that person.

## Thresholds

- Take each threshold from a written target: an availability target, a latency target, or a
  freshness limit that a schedule or a config value declares. Write the target in the repo, beside
  the rule.
- Read a schedule's interval from the schedule itself, such as a cron expression or a config value,
  and fire once the last success is older than its declared deadline, by default 1.5 times the
  longest gap the schedule allows. Never infer a threshold from the metric's history: a healthy but
  uneven series then looks the same as a real miss.
- When a service has no target, write one before you add the rule, and review it after a month of
  real alerts.
- Alert on an availability target through its burn rate, measured over a short and a long window. A
  burn that would spend the period's budget within a day is urgent.

## Missing data

- Give each scrape target at least one rule that fires when its data is missing, such as `up == 0`
  for 5 minutes, and an `absent()` check for a target that should exist.
- Choose the no-data behaviour of every other rule on purpose, and write the reason in its pull
  request.
- Keep one rule in each rule engine that always fires. Send it to a checker outside the stack's own
  machines, and have that checker tell an agent when the heartbeat stops. A checker on the same
  machines dies with them.
- Never silence a heartbeat rule.

## Volume and review

- Write a weekly budget for the alerts that reach a person, near zero, and count them each day. When
  a week goes over budget, fix or delete the rules that spent it.
- Measure what each `agent` rule costs: how many work items it filed, and how many ended with no
  change.
- Review every `agent` and `person` rule once a month. Rewrite or delete a rule that fired with
  nobody acting on it in two review periods in a row, and a rule whose silence you renewed at the
  last review.

## Silences

- Give every silence a reason and a link to the change that fixes the rule, or to the maintenance it
  covers.
- End each silence by the next monthly review. Renew one only once, at a review, while its fix is
  still open.

## Error tracking

- Send every service's unexpected exceptions to an error tracker that groups them into issues, with
  the release, the environment and the trace or request ID attached.
- Give each application one project per environment, so a bug first seen in staging still opens an
  issue in production.
- Let the tracker notify once for each new issue, each regression and each issue whose mute reaches
  its end date, never once per event. Route those notices to an agent on their own path, apart from
  the alert rules, so a noisy project can't bury an alert.
- Report only failures the code didn't expect. Log an expected refusal, such as a bad request.
- Watch the error rate with a rule too, so a rise in failures alerts whether or not the tracker
  posts.

## Code and drift

- Declare every rule, contact point, route, dashboard and error project in the repo that owns the
  service. Apply it from CI, through the same review as the code.
- Lock rules and routes against edits in the UI where the tool allows it.
- Check the live copy against the code on a schedule, and on every pull request that changes it.
  Report drift as an `agent` alert.
- Test each rule's expression against sample series in CI, so a broken expression fails the pull
  request.
