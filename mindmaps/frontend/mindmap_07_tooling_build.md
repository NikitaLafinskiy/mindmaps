# Tooling & Build

```mermaid
mindmap
  root(("Tooling &amp; Build"))
    ("Bundlers")
      ("Bundlers exist because browsers only run HTML, CSS and JavaScript, because modular source has to arrive as a bundle, and because code splitting keeps a page from loading the whole application at once")
      ("VITE is both a build CLI and a bundler")
      ("Vite starts fast by separating rarely-changing dependencies from source code and by bundling only the files the current screen actually uses, lazy-loading the rest")
      ("Vite reloads quickly through HOT MODULE REPLACEMENT, swapping just the changed module instead of rebundling")
      ("For production Vite bundles the whole project and then code-splits it, so the browser still fetches only the chunk it needs")
      ("Vite differs from Create React App in installing no node_modules by default, skipping redundant dependencies such as jest, using its own package.json scripts, and putting index.html in the project root rather than public")
    ("Linting &amp; Formatting")
      ("ESLint is a linter enforcing coding standards and catching likely errors, while Prettier is a formatter keeping the style consistent across files")
      ("'eslint . --fix' resolves the fixable lint issues after wiring Prettier into ESLint")
```
