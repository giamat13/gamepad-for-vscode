const assert = require('assert');
const { createReader } = require('./buttons');

const read = createReader();
assert.deepStrictEqual(read('4096 0 0').pressed, [], 'buttons already held on connect are ignored');
assert.deepStrictEqual(read('0 0 0').released, []);
assert.deepStrictEqual(read('32768 0 0').pressed, ['Y']);
assert.deepStrictEqual(read('32768 0 0').pressed, [], 'no repeat while held');
assert.deepStrictEqual(read('32768 255 0').released, [], 'LT does not rename a held button');
assert.deepStrictEqual(read('0 255 0').released, ['Y']);
assert.deepStrictEqual(read('16384 255 0').pressed, ['LT+X']);
assert.deepStrictEqual(read('0 0 255').pressed, ['RT']);
const gone = read('none');
assert.strictEqual(gone.connected, false);
assert.deepStrictEqual(gone.released, ['RT']);

const defaults = require('./package.json').contributes.configuration.properties['gamepad.buttons'].default;
assert.strictEqual(defaults.Y, 'hold:git.push', 'push must need a long press');
console.log('ok');
