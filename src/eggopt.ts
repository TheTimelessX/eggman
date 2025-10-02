import { execSync } from "child_process";
import fetch from "node-fetch";
import * as fs from "fs";
import * as AdmZip from "adm-zip";
import * as fpath from "path";

export class EggOpt {
    private requirementPattern: RegExp;

    constructor(){
        this.requirementPattern = /^[a-zA-Z0-9_\-\.]+.*$/;
    }

    createUrl(package_name: string){
        return `https://pypi.org/pypi/${package_name}/json`;
    }

    createUrlVersion(package_name: string, version: string){
        return `https://pypi.org/pypi/${package_name}/${version}/json`
    }

    /**
     * 
     * @returns string | null
     */
    getPythonVersion(): string | null {
        try {
            const output = execSync("python3 --version || python --version").toString();
            const match = output.match(/Python (\d+)\.(\d+)\.(\d+)/);
            if (match) return `${match[1]}.${match[2]}.${match[3]}`;
            return null;
        } catch {
            return null;
        }
    }

    /**
     * 
     * @returns string | null
     */
    getPythonPackages(): string | null {
        let vr = this.getPythonVersion();
        if (vr == null){
            return null;
        }

        let _out = execSync(`python -c "import site; print(site.getsitepackages())"`, { encoding: "utf-8" });
        try {
            let _out = execSync(`python -c "import site; print(site.getsitepackages())"`, { encoding: "utf-8" });
            let _paths: string[] = _out
                .trim()
                .slice(1, -1) // remove [ ]
                .split(',')
                .map(s => s.trim().replace(/^'(.*)'$/, '$1'));

            for (let pth of _paths){
                if (pth.endsWith("site-packages")){
                    return pth;
                }
            }
            return null;
        } catch (e) {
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
        } else {
            return 2;
        }
    }

    async downloadPackage(url: string, dest: string, callback: (data: any) => void) {
        const res = await fetch(url);
        if (!res.ok){
            return callback({ status: false, message: "failed to create a connection" });
        }

        const fileStream = fs.createWriteStream(dest);
        if (res == null){
            return callback({ status: false, message: "no results found for url" });
        }
        if (res.body == null){
            return callback({ status: false, message: "no body found for url" });
        }
        res.body.pipe(fileStream);
        res.body.on("error", (err) => {
            console.log(err);
            if (err){
                return callback({ status: false, message: err instanceof Error ? err.message : String(err) });
            }
        });
        fileStream.on("finish", () => {
            return callback({ status: true });
        });
    }

    extractWheel(wheelPath: string, sitePackagesDir: string) {
        const zip = new AdmZip(wheelPath);
        zip.extractAllTo(sitePackagesDir, true);
        // console.log(`Installed to ${sitePackagesDir}`);
    }

    clearDirectory(dirPath: string) {
        const files = fs.readdirSync(dirPath);

        for (const file of files) {
            const fullPath = fpath.join(dirPath, file);
            const stat = fs.statSync(fullPath);

            if (stat.isDirectory()) {
                fs.rmSync(fullPath, { recursive: true, force: true });
            } else {
                fs.unlinkSync(fullPath);
            }
        }
    }

    getLatestVersion(versions: string[]){
        return versions.reduce((latest, current) => {
            const latestParts = latest.split('.').map(Number);
            const currentParts = current.split('.').map(Number);

            for (let i = 0; i < Math.max(latestParts.length, currentParts.length); i++) {
                const l = latestParts[i] || 0;
                const c = currentParts[i] || 0;

                if (c > l) return current;
                if (c < l) return latest;
            }

            return latest;
        });
    }

    async getPackage(package_name: string, callback: (data: any) => void){
        await fetch(this.createUrl(package_name)).then(async (res) => {
            if (res.status != 200){
                await res.json().then(async (js) => {
                    let _js = js as any;
                    return callback({ status: false, message: _js.message ? _js.message : "Not Found" });
                })
            } else {
                await res.json().then(async (js) => {
                    let _js = js as any;
                    let __js = _js.releases[_js.info.version];
                    return callback({
                        status: true, author: _js.info.author, email: _js.info.author_email,
                        home_page: _js.info.home_page, license: _js.info.license, name: _js.info.name, releases: Object.keys(_js.releases),
                        version: _js.info.version, requires: _js.info.requires_dist, summary: _js.info.summary, url: __js[0].url
                    });
                })
            }
        })
    }

    async getPackageByVersion(package_name: string, version: string, callback: (data: any) => void){
        await fetch(this.createUrl(package_name)).then(async (res) => {
            if (res.status != 200){
                await res.json().then(async (js) => {
                    let _js = js as any;
                    return callback({ status: false, message: _js.message ? _js.message : "Not Found" });
                })
            } else {
                await res.json().then(async (js) => {
                    let _js = js as any;
                    let __js = _js.releases[version];
                    if (__js == undefined){
                        return callback({ status: false, message: "version not found", versions: Object.keys(_js.releases) ?? [] });
                    }
                    return callback({
                        status: true, author: _js.info.author, email: _js.info.author_email,
                        home_page: _js.info.home_page, license: _js.info.license, name: _js.info.name, releases: Object.keys(_js.releases),
                        version: _js.info.version, requires: _js.info.requires_dist, summary: _js.info.summary, url: __js[0].url
                    });
                })
            }
        })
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

    parseRequirements(requirements: string[]): Record<string, string> {
        const parsed: Record<string, string> = {};

        for (let req of requirements) {
            req = req.replace(/\\u003C/g, "<").replace(/\\u003E/g, ">");
            req = req.split(";")[0].trim();

            const match = req.match(/^([A-Za-z0-9_.\-]+)(.*)$/);
            if (!match) continue;

            const name = match[1];
            let spec = match[2].trim();

            if (spec) {
            spec = spec.replace(/\s+/g, "");
            parsed[name] = spec;
            } else {
            parsed[name] = "";
            }
        }

        return parsed;
    }

    build(path: string, fname: string){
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
        }
    }
}
