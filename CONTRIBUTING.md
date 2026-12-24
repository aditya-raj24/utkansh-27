# Contributing to Utkansh ’27

## Branches and pull requests

1. Start from the latest stable main branch:

   ```bash
   git switch main
   git pull --ff-only origin main
   git switch -c feature/your-change
   ```

2. Make focused changes. Use the responsibility-based folders in the README.
3. Run `npm test` and `npm run dev` for a manual review. Check mobile layout and relevant navigation.
4. Commit with a meaningful message, such as `Add cultural event filters`.
5. Push your branch and open a pull request to `main`:

   ```bash
   git push -u origin feature/your-change
   ```

6. Before merging, update your branch with `git fetch origin` and `git merge origin/main`. Resolve any conflicts and rerun the checks.
7. The project lead reviews and explicitly approves the pull request before merging. Do not push directly to main or force-push shared branches. A conflict-free merge is not a substitute for testing.

## Code conventions

- Use two-space indentation, meaningful names and small functions.
- Keep public routes and accessibility behavior stable unless the issue requests a change.
- Put markup in the corresponding frontend partial; use styles for appearance and scripts for behavior.
- Keep database migrations additive and ordered. Never silently modify deployed migration history.
- Explain *why* a non-obvious decision exists rather than commenting every line.
- Do not commit credentials, production records, generated builds or dependency directories.
- Include a brief test summary, screenshots for visual changes, and any known limitations in the pull request.

## Review checklist

- [ ] UI and routing are consistent on desktop and mobile.
- [ ] Existing tests pass; new behavior has a test where possible.
- [ ] No secrets or private records have been committed.
- [ ] Database/API changes, if any, are documented.
- [ ] Project lead has approved the merge.
