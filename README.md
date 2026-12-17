# Afterglow website

The website for [Afterglow](https://github.com/harmonic-afterglow/afterglow), which sets up
Logitech Harmony remotes again after Logitech shut the Harmony service down.

## Releases on the download page

`js/releases.js` fills the download page from GitHub's releases. The main buttons offer the
newest release that is not a pre-release (or the newest of all, if every one is). The "Try the
next version" box appears by itself while a pre-release newer than that exists: the release
workflow marks a tag with a hyphen, such as `v0.4.0-beta.1`, as a pre-release. The Beta chips
the remotes had for such builds were removed in commit 88185ea and can be restored from it.

## License

The site's own code and text are under the [MIT license](LICENSE). Not covered by it:

- **Logitech product photos and the Harmony remotes' own icons**: Logitech's. *Harmony* and
  *Logitech* are trademarks of Logitech International S.A. This project is not affiliated
  with Logitech.
- **Source Sans 3**: SIL Open Font License 1.1, see `fonts/OFL.txt`.
- **Oxygen icons** (computer, chat bubble, hammer, heart): KDE Oxygen icon theme, LGPL.
- **Tux**: Larry Ewing, made with The GIMP. Windows and Apple logos belong to their owners.
