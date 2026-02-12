import * as Spessa from 'spessasynth_lib';
import fs from 'fs';
fs.writeFileSync('spessa_keys.txt', Object.keys(Spessa).join('\n'));
