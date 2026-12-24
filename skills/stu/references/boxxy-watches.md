# boxxy watches

- [Waits](#waits)
- [Ended items](#ended-items)
- [Items you follow](#items-you-follow)
- [Design sessions](#design-sessions)

## Waits

Run this loop, so you hear when an item starts or stops waiting on a message. It prints a `restart`
line each time it starts a new watch:

```bash
while true; do
  echo '{"type":"restart"}'
  boxxy item watch --awaiting
  sleep 5
done
```

- Each `waiting` event names the item, the message, and the newest report the item sent before the
  wait began, which can be empty. Read the item when the report doesn't say what it asks.
- Bring Geoff only the waits he owes an answer to.
- Keep Geoff's own words on the item. When the answer's JSON value can't hold them, add them to the
  item's body with `boxxy item edit` first. A flow can end the item once the answer arrives, and
  boxxy refuses an edit to an ended item.
- Send his answer with `boxxy item send`, with the item, the message, and a JSON value the flow
  accepts.
- Keep each wait by its item and its message. A `stopped` event clears that pair only: the item may
  still wait on another message.
- Each new watch first lists every wait in the server's last read, with no line that marks the end
  of the list. The list can hold a wait that has ended, so check each wait with `boxxy why <item>`
  before you raise it. Check a wait you raised that the list leaves out the same way before you drop
  it. Don't raise a listed wait twice, so Geoff never hears the same question twice.

## Ended items

Bring Geoff the result of each `design` and `investigation` item that ends, because nothing else
brings it to him. The loop also prints the end of each [item you follow](#items-you-follow), and
drops every other end, because most merged work is noise to him. Read `ended-since` inside the loop,
so each new watch starts after the last result you brought:

```bash
while true; do
  boxxy item watch --ended --since "$(cat ~/.local/state/stu/ended-since 2>/dev/null || echo 0)" \
    | while read -r event; do
        if jq -e '.type == "design" or .type == "investigation"' <<< "$event" > /dev/null \
          || grep -qxF -- "$(jq -r .item <<< "$event")" ~/.local/state/stu/following 2> /dev/null; then
          echo "$event"
        fi
      done
  sleep 5
done
```

For each event's fields, read
[watching the items that end](https://github.com/zgeoff/boxxy/blob/main/docs/architecture/work/flow-replay.md#watching-the-items-that-end).
Take the events in `sequence` order, skip one at or below the sequence in `ended-since`, and finish
each one before you start the next:

1. Read what the item ended with by running `boxxy item get <item> --result`. When the read fails,
   run it again until it answers, because a later sequence in `ended-since` skips this one.
2. For an item you follow, act on its end reason as in [Items you follow](#items-you-follow), unless
   it is a `design` or an `investigation`. For any other, give Geoff the gist, or the reason when
   the item was dropped or closed, and talk it through. From a design whose `fields.designMode` is
   `agent`, file the parts and follow-ups he wants, as you file any work. boxxy has filed the parts
   of an attended design that ended designed.
3. Write the event's sequence to `ended-since` in `~/.local/state/stu/`, making the folder when it
   is missing. Write it only once you've brought him the result, so a restart brings back each one
   you haven't.

## Items you follow

Follow each item you file for something Geoff asked for. Of the items that come from it, follow only
the ones triage makes of the request itself, as below. Keep the keys you follow in
`~/.local/state/stu/following`, one on each line. The loop above reads that file at each event, so a
new key needs no restart.

When you add a key, run `boxxy item get <item>`. When the item has already ended, handle its end
now, because the watch may have passed it.

When an item you follow ends, read `boxxy item get <item> --result` and act on the reason. Take its
key out of the file last, once you have written its sequence to `ended-since`: a restart brings the
end back only while the key is there.

- **`accepted` or `split`.** Triage filed the work under new keys. Follow each key that this prints:

  ```bash
  boxxy item list | jq -r --arg parent "<item>/" \
    '.items[].item | select(startswith($parent)) | select(ltrimstr($parent) | contains("/") | not)'
  ```

- **`duplicate`.** Follow the item in the result's `of`.
- **`merged`.** Tell Geoff that it landed. When the result's value holds `changedFromRequest`, tell
  him what his request got wrong, and what the builder made instead.
- **Any other reason.** Tell Geoff how it ended and why.

## Design sessions

Keep at most one design session open, so Geoff never has a pile of designs waiting on him. A design
session is a side session in which Geoff designs an item with an agent. Start one for each item that
waits on `attendedDesign`. Queue those waits in the order you first see them, and for each:

1. When no design session you started is still open, check that the item still waits with
   `boxxy why <item>`. Find its `designWanted` report under the key `design-session`: the `waiting`
   event holds it when it is the newest report, and `boxxy history pull <item>` holds it otherwise.
2. Start the design session in a checkout of the report's `value.repo`, with its `value.prompt` as
   the first message. Tell it to message you when its research is ready for Geoff, and whenever it
   finishes, is blocked or needs something you can do, and to bring every design question to Geoff
   itself.
3. When its research is ready and you bring it to Geoff, pin the session, and tell him that the
   design is ready, with the item, the report's `value.title` and the session's ID. When Geoff comes
   back to a design he left, give him the ID again.
4. Leave the design to the session: it asks Geoff its own questions, and it sends boxxy the result
   or the drop. Never answer this wait for him.
5. Once the item's `attendedDesign` wait ends, from a `stopped` event or from `boxxy why` after a
   `restart` line, let the session finish its turn. Then unpin, stop and forget it, and start the
   next design. At each `restart` line, and each time a watch expires, check the open design's wait
   and each queued wait with `boxxy why`.
