# Mini Board

A one-day practice build for Clone Hackathon 2027: a small issue tracker with list and board views. It is a study exercise, not affiliated with Linear, and contains none of its code or assets.

## Run

```bash
npm install
npm run dev   # http://localhost:3100
npm test
```

## Progress

- [x] Block 2: tokens, sidebar, header, list and board layout (placeholder data)
- [x] Block 3: data model, undo and redo, saving to IndexedDB, syncing between tabs
- [x] Block 4: create, edit and delete issues, status and priority menus, saved drafts, keyboard use
- [x] Block 5: drag cards by mouse or touch, move them by keyboard, Undo message
- [x] Block 6: Ctrl+K command menu, search, filters in the URL, shortcuts sheet
- [x] Block 7: small phones, damaged or blocked storage, crash page, offline view switching, 1,000 issues
- [ ] Block 8: comparison and video

## Keyboard

| Key | Action |
|---|---|
| C | New issue |
| Ctrl+K | Command menu |
| / | Search |
| V | Switch between list and board |
| ? | Show all shortcuts |
| J / K or arrows | Move between issues |
| Enter | Open the issue |
| S / P | Change status / priority |
| Ctrl+Shift+arrows | Move the issue up, down, or to the next column |
| Ctrl+Enter | Save the form |
| Escape | Cancel a drag, or close the open menu or form |
| Ctrl+Z, Ctrl+Shift+Z | Undo, redo |

## AI disclosure

Claude Code wrote the code for blocks 2 to 7, including the tests.
