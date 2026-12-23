# Migrating a config file that a user keeps

Migrate the file in the program that reads it, so an upgrade needs no step by hand. Keep an ordered
list of small migrations, one per rename or removal. Write each as a pure function on the raw file,
with its own test. Add each new migration at the end of the list, because a later one reads what an
earlier one wrote.

At each load:

1. Run every migration on the raw file, before you validate it. Write each one so it leaves a
   current file unchanged, because the user may restore an old copy at any time.
2. In each migration, refuse a file that sets both the old and the new name before you move a value.
   Name the one to delete in the message.
3. When no migration changed anything, skip the steps below and load the file as usual.
4. When you can write the file, save the old one beside it under a name made from a hash of its
   text, so the same old file never gets a second copy. Then replace the file in one rename. Keep
   the settings you don't know, and the order of the keys.
5. When you can't write the file, load the migrated settings from memory. Never stop the start for a
   failed write.
6. Log each setting you renamed or removed. Log nothing when you wrote the file and its copy already
   existed, because a dotfiles tool may restore the old file on every run.

While the old names alone show which migrations to run, leave out the version field that
[Contracts](../SKILL.md#contracts) asks for. When a name comes back with another meaning, add the
field, and run only the migrations newer than the file's version.
