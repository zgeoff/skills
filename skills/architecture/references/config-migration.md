# Migrating a config file that a user keeps

Migrate the file in the program that reads it, so an upgrade needs no step by hand. Keep an ordered
list of small migrations, one per rename or removal. Write each as a pure function on the raw file,
with its own test. When you rename another setting, add its migration at the end of the list,
because a later migration reads what an earlier one wrote.

At each load:

1. Run every migration on the raw file, before you validate it. The user may restore an old copy at
   any time, so a migration must leave a current file unchanged.
2. In each migration, refuse a file that sets both the old and the new name before you move a value.
   Name the one to delete in the message.
3. When no migration changed anything, stop here and leave the file alone.
4. When you can write the file, save a copy of the old one beside it, then replace the file in one
   rename. Keep the settings you don't know, and the order of the keys. Never overwrite an earlier
   copy.
5. When you can't write the file, go on with the migrated settings in memory. Never stop the start
   for a failed write.
6. Log each setting you renamed or removed, whether or not you wrote the file.

Leave out the version field that SKILL.md asks of a stored format while the old names alone show
which migrations to run. When a name comes back with another meaning, add the field, and run only
the migrations newer than the file's version.
