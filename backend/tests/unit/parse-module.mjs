import test from "node:test";
import assert from "node:assert/strict";
import pipePkg from "../../dist/common/pipes/parse-module.pipe.js";

const { ParseModulePipe } = pipePkg;

const meta = { type: "param", data: "module" };

test("ParseModulePipe accepts every ModuleType value", () => {
  const pipe = new ParseModulePipe();
  for (const v of ["anime", "comic", "novel", "game", "goods", "circle"]) {
    assert.equal(pipe.transform(v, meta), v);
  }
});

test("ParseModulePipe rejects unknown values with BAD_REQUEST", () => {
  const pipe = new ParseModulePipe();
  assert.throws(
    () => pipe.transform("manga", meta),
    (err) => err.status === 400 && /INVALID_MODULE/.test(err.message)
  );
});

test("ParseModulePipe rejects non-string input", () => {
  const pipe = new ParseModulePipe();
  assert.throws(() => pipe.transform(undefined, meta), (e) => e.status === 400);
});
