import test from "node:test";
import assert from "node:assert/strict";
import pipePkg from "../../dist/common/pipes/parse-module.pipe.js";
import contentPipePkg from "../../dist/common/pipes/parse-content-module.pipe.js";

const { ParseModulePipe } = pipePkg;
const { ParseContentModulePipe } = contentPipePkg;

const meta = { type: "param", data: "module" };

test("ParseModulePipe accepts every ModuleType value", () => {
  const pipe = new ParseModulePipe();
  for (const v of ["anime", "comic", "novel", "game", "goods", "vn", "circle"]) {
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

test("ParseContentModulePipe accepts anime/comic/novel/game/goods/vn", () => {
  const pipe = new ParseContentModulePipe();
  for (const v of ["anime", "comic", "novel", "game", "goods", "vn"]) {
    assert.equal(pipe.transform(v, meta), v);
  }
});

test("ParseContentModulePipe rejects circle with UNSUPPORTED_MODULE_FOR_DISCOVERY", () => {
  const pipe = new ParseContentModulePipe();
  assert.throws(
    () => pipe.transform("circle", meta),
    (e) => e.status === 400 && /UNSUPPORTED_MODULE_FOR_DISCOVERY/.test(e.message)
  );
});

test("ParseContentModulePipe rejects unknown values", () => {
  const pipe = new ParseContentModulePipe();
  assert.throws(
    () => pipe.transform("manga", meta),
    (e) => e.status === 400 && /INVALID_MODULE/.test(e.message)
  );
});
