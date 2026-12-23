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
- [ ] Block 5: drag and keyboard moves
- [ ] Block 6: command menu, shortcuts, filters
- [ ] Block 7: mobile and edge states
- [ ] Block 8: comparison and video

## Keyboard

| Key | Action |
|---|---|
| C | New issue |
| J / K or arrows | Move between issues |
| Enter | Open the issue |
| S / P | Change status / priority |
| Ctrl+Enter | Save the form |
| Ctrl+Z, Ctrl+Shift+Z | Undo, redo |

## AI disclosure

Claude Code wrote the code for blocks 2 to 4, including the tests.
