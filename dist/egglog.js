"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EggLog = void 0;
class EggLog {
    log(...args) {
        if (args.length == 2) {
            let mode = args[0].toUpperCase();
            switch (mode) {
                case "INFO":
                    mode = "\x1b[0m\x1b[1m\x1b[36megg\x1b[0m \x1b[1m\x1b[32m" + mode;
                    break;
                case "WARN":
                    mode = "\x1b[0m\x1b[1m\x1b[36megg\x1b[0m \x1b[1m\x1b[33m" + mode;
                    break;
                case "FLAW":
                    mode = "\x1b[0m\x1b[1m\x1b[36megg\x1b[0m \x1b[1m\x1b[31m" + mode;
                    break;
            }
            !mode.endsWith("FLAW") ? console.log(`${mode} \x1b[0m- ${args[1]}\x1b[0m`) : console.error(`${mode} \x1b[0m- ${args[1]}\x1b[0m`);
        }
        else {
            console.log(`\x1b[0m\x1b[1m\x1b[36megg\x1b[0m \x1b[1m\x1b[32mINFO \x1b[0m- ${args[0]}\x1b[0m`);
        }
    }
}
exports.EggLog = EggLog;
