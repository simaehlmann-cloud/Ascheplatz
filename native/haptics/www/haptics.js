var exec = require('cordova/exec');
exports.play = function (kind) { exec(null, null, 'AscheHaptics', 'play', [kind]); };
