"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EggOpt = void 0;
const child_process_1 = require("child_process");
const node_fetch_1 = __importDefault(require("node-fetch"));
const fs = __importStar(require("fs"));
const AdmZip = __importStar(require("adm-zip"));
const fpath = __importStar(require("path"));
class EggOpt {
    constructor() {
        this.requirementPattern = /^[a-zA-Z0-9_\-\.]+.*$/;
    }
    createUrl(package_name) {
        return `https://pypi.org/pypi/${package_name}/json`;
    }
    createUrlVersion(package_name, version) {
        return `https://pypi.org/pypi/${package_name}/${version}/json`;
    }
    /**
     *
     * @returns string | null
     */
    getPythonVersion() {
        try {
            const output = (0, child_process_1.execSync)("python3 --version || python --version").toString();
            const match = output.match(/Python (\d+)\.(\d+)\.(\d+)/);
            if (match)
                return `${match[1]}.${match[2]}.${match[3]}`;
            return null;
        }
        catch {
            return null;
        }
    }
    /**
     *
     * @returns string | null
     */
    getPythonPackages() {
        let vr = this.getPythonVersion();
        if (vr == null) {
            return null;
        }
        let _out = (0, child_process_1.execSync)(`python -c "import site; print(site.getsitepackages())"`, { encoding: "utf-8" });
        try {
            let _out = (0, child_process_1.execSync)(`python -c "import site; print(site.getsitepackages())"`, { encoding: "utf-8" });
            let _paths = _out
                .trim()
                .slice(1, -1) // remove [ ]
                .split(',')
                .map(s => s.trim().replace(/^'(.*)'$/, '$1'));
            for (let pth of _paths) {
                if (pth.endsWith("site-packages")) {
                    return pth;
                }
            }
            return null;
        }
        catch (e) {
            return null;
        }
    }
    /**
     *
     * @returns number
     */
    checkPythonVersion() {
        const version = this.getPythonVersion();
        if (!version) {
            // console.log("Python is not installed.");
            return 0;
        }
        const [major, minor] = version.split(".").map(Number);
        if (major > 3 || (major === 3 && minor >= 7)) {
            return 1;
        }
        else {
            return 2;
        }
    }
    async downloadPackage(url, dest, callback) {
        const res = await (0, node_fetch_1.default)(url);
        if (!res.ok) {
            return callback({ status: false, message: "failed to create a connection" });
        }
        const fileStream = fs.createWriteStream(dest);
        if (res == null) {
            return callback({ status: false, message: "no results found for url" });
        }
        if (res.body == null) {
            return callback({ status: false, message: "no body found for url" });
        }
        res.body.pipe(fileStream);
        res.body.on("error", (err) => {
            console.log(err);
            if (err) {
                return callback({ status: false, message: err instanceof Error ? err.message : String(err) });
            }
        });
        fileStream.on("finish", () => {
            return callback({ status: true });
        });
    }
    extractWheel(wheelPath, sitePackagesDir) {
        const zip = new AdmZip(wheelPath);
        zip.extractAllTo(sitePackagesDir, true);
        // console.log(`Installed to ${sitePackagesDir}`);
    }
    clearDirectory(dirPath) {
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            const fullPath = fpath.join(dirPath, file);
            const stat = fs.statSync(fullPath);
            if (stat.isDirectory()) {
                fs.rmSync(fullPath, { recursive: true, force: true });
            }
            else {
                fs.unlinkSync(fullPath);
            }
        }
    }
    getLatestVersion(versions) {
        return versions.reduce((latest, current) => {
            const latestParts = latest.split('.').map(Number);
            const currentParts = current.split('.').map(Number);
            for (let i = 0; i < Math.max(latestParts.length, currentParts.length); i++) {
                const l = latestParts[i] || 0;
                const c = currentParts[i] || 0;
                if (c > l)
                    return current;
                if (c < l)
                    return latest;
            }
            return latest;
        });
    }
    async getPackage(package_name, callback) {
        await (0, node_fetch_1.default)(this.createUrl(package_name)).then(async (res) => {
            if (res.status != 200) {
                await res.json().then(async (js) => {
                    let _js = js;
                    return callback({ status: false, message: _js.message ? _js.message : "Not Found" });
                });
            }
            else {
                await res.json().then(async (js) => {
                    let _js = js;
                    let __js = _js.releases[_js.info.version];
                    return callback({
                        status: true, author: _js.info.author, email: _js.info.author_email,
                        home_page: _js.info.home_page, license: _js.info.license, name: _js.info.name, releases: Object.keys(_js.releases),
                        version: _js.info.version, requires: _js.info.requires_dist, summary: _js.info.summary, url: __js[0].url
                    });
                });
            }
        });
    }
    async getPackageByVersion(package_name, version, callback) {
        await (0, node_fetch_1.default)(this.createUrl(package_name)).then(async (res) => {
            if (res.status != 200) {
                await res.json().then(async (js) => {
                    let _js = js;
                    return callback({ status: false, message: _js.message ? _js.message : "Not Found" });
                });
            }
            else {
                await res.json().then(async (js) => {
                    var _a;
                    let _js = js;
                    let __js = _js.releases[version];
                    if (__js == undefined) {
                        return callback({ status: false, message: "version not found", versions: (_a = Object.keys(_js.releases)) !== null && _a !== void 0 ? _a : [] });
                    }
                    return callback({
                        status: true, author: _js.info.author, email: _js.info.author_email,
                        home_page: _js.info.home_page, license: _js.info.license, name: _js.info.name, releases: Object.keys(_js.releases),
                        version: _js.info.version, requires: _js.info.requires_dist, summary: _js.info.summary, url: __js[0].url
                    });
                });
            }
        });
    }
    // async getPackageRate(pacakge_name: string, need_version: string, callback: (data: any) => void){
    //     let theRealVersion = this.parseRequirement(need_version);
    //     if (theRealVersion.package_name == ""){
    //         await this.getPackage(pacakge_name, async (data) => {
    //             if (!data.status){
    //                 return callback(data);
    //             }
    //         })
    //     }
    // }
    parseRequirements(requirements) {
        const parsed = {};
        for (let req of requirements) {
            req = req.replace(/\\u003C/g, "<").replace(/\\u003E/g, ">");
            req = req.split(";")[0].trim();
            const match = req.match(/^([A-Za-z0-9_.\-]+)(.*)$/);
            if (!match)
                continue;
            const name = match[1];
            let spec = match[2].trim();
            if (spec) {
                spec = spec.replace(/\s+/g, "");
                parsed[name] = spec;
            }
            else {
                parsed[name] = "";
            }
        }
        return parsed;
    }
    build(path, fname) {
        return {
            path: path,
            name: fpath.basename(fname),
            author: "Unknown",
            author_email: "",
            version: "1.0.0",
            license: "ISC",
            description: "",
            packages: {},
            home_pages: []
        };
    }
}
exports.EggOpt = EggOpt;
