# Mini Board

A small issue tracker with list and board views, built as practice for Clone Hackathon 2027. It is a study exercise, not affiliated with Linear, and contains none of its code or assets.

Data stays in your browser. There is no account and no server database.

## Run

```bash
npm install
npm run dev     # http://localhost:3100
npm test
npm run build
```

## What works

- Create, edit and delete issues. Unfinished text is kept as a draft.
- Drag cards by mouse or touch, or make the same moves by keyboard.
- Select several issues and change or delete them together, as one undo step.
- Set status, priority, assignee and labels from a row, a card, the form or the command menu.
- Undo and redo for every change, including deletes.
- Search and filters that live in the URL, so refresh, Back and shared links work.
- A command menu (Ctrl+K) and a sheet of all shortcuts (?).
- Changes appear in other open tabs.
- Light and dark mode, and screens down to 320px wide.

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
| S / P / A / L | Change status / priority / assignee / labels |
| X | Select or deselect the issue |
| Shift+J / Shift+K | Extend the selection |
| Ctrl+A | Select all issues shown |
| Ctrl+Shift+arrows | Move the issue up, down, or to the next column |
| Ctrl+Enter | Save the form |
| Escape | Cancel a drag, close the open menu or form, or clear the selection |
| Ctrl+Z, Ctrl+Shift+Z | Undo, redo |

## How it is built

Next.js, React, TypeScript, Tailwind, Zustand and Zod.

| Idea | Where | Why |
|---|---|---|
| Every change is a command that can be reversed | `src/lib/commands.ts` | Undo works the same way for every action |
| Order is a text key between two neighbours | `src/lib/order.ts` | A move saves one issue, not the whole column |
| Storage sits behind one interface | `src/lib/repository.ts` | A server could replace the browser database without changing the screens |
| One list of actions | `src/components/actions.ts` | Keys, command menu and help sheet cannot disagree |

## Checks

- 43 unit tests cover commands, ordering, undo, saving, filters, selection, drafts and shortcuts.
- An axe scan found no WCAG 2.2 A or AA violations after fixes. It covered the list and the board with a selection, their menus and the edit form, in light and dark on desktop and in light at 320px. Automated scans catch only part of the problems. The app has not been tested with a screen reader.
- Tested in Chromium: saving fails, storage is damaged, an issue is deleted in another tab during a drag or an edit, the page crashes, 1,000 issues.

## Known limits

- One team, one user, no comments. The people and labels are fixed lists of made-up examples.
- Search finds labels and assignees, but only status and priority have a filter menu.
- Dragging, and moving with Ctrl+Shift+arrows, move one issue at a time, even when several are selected.
- An open page keeps working without a connection, but a refresh needs one.
- Touch and phone layouts were tested in a simulated phone, not on a real one.
- With 1,000 issues there is a pause of about 0.1 seconds when a card is dropped.

## AI disclosure

Claude Code wrote the code, the tests and this README. It also ran the checks listed above.
