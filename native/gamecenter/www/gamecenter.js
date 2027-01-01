var exec = require('cordova/exec');
var call = function (action, args) { exec(null, null, 'AscheOnline', action, args || []); };
// Events: player, invite, match, data, left, cancel, error.
exports.start = function (event, failed) { exec(event, failed, 'AscheOnline', 'start', []); };
exports.login = function () { call('login'); };
exports.find = function () { call('find'); };
exports.send = function (text, sure) { call('send', [text, !!sure]); };
exports.leave = function () { call('leave'); };
