# Vim Motions Mindmap

```mermaid
mindmap
  root(("Vim Motions"))
    ("Modes")
      ("Four modes: Normal (move around), Insert (type text), Visual (highlight with cursor), Command-line (run ':' commands)")
      ("Entering modes from Normal: 'i' insert at cursor, 'I' insert at line start, 'v' visual character-wise, 'V' visual line-wise, ':' command-line (Enter to run, Esc to cancel); 'Esc' returns to Normal from any mode")
    ("Saving &amp; Quitting")
      ("':w' + Enter: save; ':wq' + Enter: save and quit")
    ("Movement")
      ("'j'/'k' or arrows: down/up; 'h'/'l' or arrows: left/right")
      ("'w'/'b' or Ctrl+Arrows: hop forward/backward by word")
      ("Prefix a count before a motion to repeat it, e.g. '8' + Ctrl+Right jumps 8 words")
    ("Editing")
      ("'dd': delete a line (also copies it, since delete and yank share a buffer); 'u': undo; Ctrl+R: redo")
      ("'dw' / 'd2w': delete one/two words forward; 'db': delete a word backward")
      ("Visual copy/paste: 'Esc' + 'v' + 'y' to yank (copy) a selection, 'p' to paste")
      ("'Esc' + 'Shift+V': enter visual LINE mode")
      ("Copy multiple lines: 'V' + '5j' + 'y' (select 5 lines down, then yank)")
```
