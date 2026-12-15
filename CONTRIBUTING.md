# Contributing

Corrections that are wrong matter most. If the checker changes something that was right, open an issue with the sentence. One sentence is enough.

## Changing a rule

1. Add the sentence to the test of that rule in `test/`, with what should come out. For a sentence that is right as it is, add it to the "leaves alone" list.
2. Run `npm test` and see it fail.
3. Change the rule in `src/rules/` until all tests pass.

A rule speaks up only when it is sure. If a pattern is right in most sentences but not in all, leave the unsure ones out or make the finding a `review`.

Explain a rule in your own words and link to a public source. Please don't copy text from the AP Stylebook.

## Working on it

You need Node.js 22.12 or later.

```sh
npm install --ignore-scripts
npm test          # the tests
npm run check     # the types
npm run demo      # the demo page on http://localhost:4173
```
