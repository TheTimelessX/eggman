#!/usr/bin/env node
import { EggOpt } from "./eggopt";
import { EggLog } from "./egglog"
import { Fragrant } from "fragrant";
import * as fs from "fs";
import * as path from "path";
import promptSync from "prompt-sync";
import { execSync } from "child_process";

process.on("uncaughtException", (err) => {
    console.error(err);
})

process.on("uncaughtExceptionMonitor", (err) => {
    console.error(err);
})

let __USAGE__ = `
usage: eggman [[-h | --help] HELP]

--- configurating commands ---

[[init] INITIALIZE] [[add    ...package@version] ADD PACKAGE    ]
                    [[remove ...package] REMOVE PACKAGE         ]
                    [[clear] CLEAR ALL PACKAGES                 ]

--- effective commands ---

                    [[install   ...package@version
                                ...package] INSTALL PACKAGE              ]
                    [[update    ...package] UPDATE PACKAGE               ]
                    [[uninstall ...package] UNINSTALL PACKAGE            ]

--- making-tree commands ---

                    [[build] BUILD TREE FROM 'eggconf.json' INFO ]
`

let prmpt = promptSync();
let eggopt = new EggOpt();
let logger = new EggLog();
let fragrant = new Fragrant({
    sensitivity: "high",
    usage: __USAGE__
});

fragrant.add(
    "call",
    [
        {
            flag: "-h",
            kind: "optional"
        },
        {
            flag: "--help",
            kind: "optional"
        },
        {
            flag: "init",
            kind: "optional"
        }
    ]
);

fragrant.add(
    "middle",
    [
        {
            flag: "add",
            kind: "optional"
        },
        {
            flag: "remove",
            kind: "optional"
        },
        {
            flag: "update",
            kind: "optional"
        },
        {
            flag: "clear",
            kind: "optional"
        },
        {
            flag: "install",
            kind: "optional"
        },
        {
            flag: "uninstall",
            kind: "optional"
        },
        {
            flag: "refresh",
            kind: "optional"
        },
        {
            flag: "build",
            kind: "optional"
        }
    ]
)

fragrant.on("find", (arg) => {
    if (arg.flag == "-h" || arg.flag == "--help"){
        console.log(__USAGE__);
        process.exit(1);
    } else if (arg.flag == "init"){
        logger.log("creating config file ...");
        let _info = eggopt.build(process.cwd(), __filename);
        fs.writeFileSync(path.join(process.cwd(), "eggconf.json"), JSON.stringify(_info, null, 2), { flag: "w" });
        logger.log(`config file created: ${path.join(process.cwd(), "eggconf.json")}`);
        process.exit(1);
    } else if (arg.flag == "add"){
        if (arg.value == undefined){
            logger.log("flaw", `no package and version inputted for add`);
            process.exit(1);
        } else {
            let val = arg.value as string;
            let confpath = path.join(process.cwd(), "eggconf.json");
            if (!fs.existsSync(confpath)){
                let _info = eggopt.build(process.cwd(), __filename);
                fs.writeFileSync(path.join(process.cwd(), "eggconf.json"), JSON.stringify(_info, null, 2));
                logger.log(`config file created: ${path.join(process.cwd(), "eggconf.json")}`);
            }
            logger.log("adding information into configs ...");
            logger.log("warn", "the package version will replace with new version, if you wont select version it is going to be x.x.x");
            let content = fs.readFileSync(confpath).toString() as any;
            let [pkg_name, version] = val.split("@");
            content = JSON.parse(content);
            content.packages[pkg_name] = version ?? "x.x.x";
            fs.writeFileSync(confpath, JSON.stringify(content, null, 2), { flag: "w" });
            logger.log(`new config wrote in file ${confpath}`);
            logger.log(`new package: \x1b[32m${pkg_name} \x1b[0m- version: \x1b[33m${version}\x1b[0m`);
        }
    } else if (arg.flag == "remove"){
        if (arg.value == undefined){
            logger.log("flaw", `no package and version inputted for add`);
            process.exit(1);
        } else {
            let val = arg.value as string;
            let confpath = path.join(process.cwd(), "eggconf.json");
            if (!fs.existsSync(confpath)){
                let _info = eggopt.build(process.cwd(), __filename);
                fs.writeFileSync(path.join(process.cwd(), "eggconf.json"), JSON.stringify(_info, null, 2));
                logger.log(`config file created: ${path.join(process.cwd(), "eggconf.json")}`);
            }
            logger.log("editing information into configs ...");
            let content = fs.readFileSync(confpath).toString() as any;
            let pkg_name = val;
            content = JSON.parse(content);
            if (!content.packages[pkg_name]){
                logger.log("flaw", `no package name found as ${pkg_name}`);
                return;
            }
            let version = content.packages[pkg_name];
            delete content.packages[pkg_name];
            fs.writeFileSync(confpath, JSON.stringify(content, null, 2), { flag: "w" });
            logger.log(`new config wrote in file ${confpath}`);
            logger.log(`deleted package: \x1b[32m${pkg_name} \x1b[0m- version: \x1b[33m${version}\x1b[0m`);
        }
    } else if (arg.flag == "clear"){
        let confpath = path.join(process.cwd(), "eggconf.json");
        if (!fs.existsSync(confpath)){
            let _info = eggopt.build(process.cwd(), __filename);
            fs.writeFileSync(path.join(process.cwd(), "eggconf.json"), JSON.stringify(_info, null, 2));
            logger.log(`config file created: ${path.join(process.cwd(), "eggconf.json")}`);
        }
        logger.log("deleting packages from config ...");
        let content = fs.readFileSync(confpath).toString() as any;
        content = JSON.parse(content);
        let plength = Object.keys(content.packages).length;
        content.packages = {};
        fs.writeFileSync(confpath, JSON.stringify(content, null, 2), { flag: "w" });
        logger.log(`new config wrote in file ${confpath}`);
        logger.log(`${plength} package(s) deleted`);
    } else if (arg.flag == "install") {
        let val = arg.value as string;
        let pyv = eggopt.getPythonVersion();
        if (pyv == null){
            logger.log("flaw", "cannot find python version, please make sure python compiler is in your home-pathes or you have installed python");
            process.exit(1);
        }
        let pyv2 = eggopt.getPythonPackages();
        if (pyv2 == null){
            logger.log("flaw", "no site-packages found for write data");
            process.exit(1);
        }
        if (!fs.existsSync(pyv2)){
            logger.log("flaw", `path for add packages does not exist: ${pyv2}`);
            process.exit(1);
        }
        let [pkg_name, version] = val.split("@");
        eggopt.getPackage(pkg_name, (data) => {
            if (data.status){
                logger.log(`installing the package: \x1b[32m${pkg_name}`);
                logger.log(`author: \x1b[32m${data.author}`);
                logger.log(`author email: \x1b[32m${data.author_email}`);
                logger.log(`home page: \x1b[32m${data.home_page}`);
                logger.log(`license: \x1b[32m${data.license}`);
                logger.log(`summary: \x1b[32m${data.summary}`)
                logger.log(`requires \x1b[33m${data.requires ? data.requires.length : 0} \x1b[0mpackage`);
                logger.log(`has \x1b[33m${data.releases.length}\x1b[0m releases`)
                logger.log(`name: \x1b[32m${data.name}`);
                logger.log(`version: \x1b[33m${data.version}`);
                logger.log('...');
                installPackageWithDeps(pkg_name, version);
            } else {
                logger.log(`flaw`, data.message ?? "unknown error");
                process.exit(1);
            }
        })
    } else if (arg.flag == "update") {
        let val = arg.value as string;
        let pyv = eggopt.getPythonVersion();
        if (pyv == null){
            logger.log("flaw", "cannot find python version, please make sure python compiler is in your home-pathes or you have installed python");
            process.exit(1);
        }
        let pyv2 = eggopt.getPythonPackages();
        if (pyv2 == null){
            logger.log("flaw", "no site-packages found for write data");
            process.exit(1);
        }
        if (!fs.existsSync(pyv2)){
            logger.log("flaw", `path for add packages does not exist: ${pyv2}`);
            process.exit(1);
        }
        let pkg_name = val;
        eggopt.getPackage(pkg_name, (data) => {
            if (data.status){
                logger.log(`updating the package: \x1b[32m${pkg_name}`);
                logger.log(`author: \x1b[32m${data.author}`);
                logger.log(`author email: \x1b[32m${data.author_email}`);
                logger.log(`home page: \x1b[32m${data.home_page}`);
                logger.log(`license: \x1b[32m${data.license}`);
                logger.log(`summary: \x1b[32m${data.summary}`)
                logger.log(`requires \x1b[33m${data.requires ? data.requires.length : 0} \x1b[0mpackage`);
                logger.log(`has \x1b[33m${data.releases.length}\x1b[0m releases`)
                logger.log(`name: \x1b[32m${data.name}`);
                logger.log(`version: \x1b[33m${data.version}`);
                logger.log('...');
                installPackageWithDeps(pkg_name);
            } else {
                logger.log(`flaw`, data.message ?? "unknown error");
                process.exit(1);
            }
        })
    } else if (arg.flag == "uninstall") {
        let val = arg.value as string;
        let pyv = eggopt.getPythonVersion();
        if (pyv == null){
            logger.log("flaw", "cannot find python version, please make sure python compiler is in your home-pathes or you have installed python");
            process.exit(1);
        }
        let pyv2 = eggopt.getPythonPackages();
        if (pyv2 == null){
            logger.log("flaw", "no site-packages found for write data");
            process.exit(1);
        }
        if (!fs.existsSync(pyv2)){
            logger.log("flaw", `path for add packages does not exist: ${pyv2}`);
            process.exit(1);
        }
        let pkg_name = val;
        eggopt.getPackage(pkg_name, (data) => {
            if (data.status){
                logger.log(`deleting the package: \x1b[32m${pkg_name}`);
                const extractPath = path.join(pyv2, data.name);
                if (!fs.existsSync(extractPath)){
                    logger.log("flaw", `the modules is not installed (directory of ${pkg_name} does not exist)`);
                    return;
                } else if (fs.statSync(extractPath).isFile()) {
                    fs.rmSync(extractPath);
                    logger.log(`package (file) deleted`);
                    return;
                } else if (fs.statSync(extractPath).isDirectory()) {
                    fs.rmdirSync(extractPath, { recursive: true });
                    logger.log(`package (directory/folder) deleted`);
                    return;
                }
            } else {
                logger.log(`flaw`, data.message ?? "unknown error");
                process.exit(1);
            }
        })
    } else if (arg.flag == "build") {
        let confpath = path.join(process.cwd(), "eggconf.json");
        if (!fs.existsSync(confpath)){
            logger.log('flaw', `no eggconf.json found`);
            process.exit(1);
        } else {
            let theJSON = isJSON(fs.readFileSync(confpath));
            if (theJSON == null){
                logger.log('flaw', 'invalid JSON detected in config file');
                logger.log('warn', 'you can delete the eggconf.json but the whole information will delete too');
                logger.log('warn', 'use \x1b[32m"eggman init"\x1b[0m to create eggconf.json');
                process.exit(1);
            } else if (fs.existsSync(theJSON.path)) {
                logger.log('warn', `the folder ${theJSON.path} exists, do you want to delete it ?`);
                const waccept = prmpt("(y/N) > ").trim().toLowerCase();
                if (waccept == ""){
                    return;
                } else if (['n', 'no'].includes(waccept)){
                    return;
                } else if (['y', 'yes'].includes(waccept)){
                    try {
                        fs.rmdirSync(theJSON.path, { recursive: true });
                        fs.mkdirSync(theJSON.path, { recursive: true });
                        fs.writeFileSync(path.join(theJSON.path, theJSON.name), "");
                        fs.copyFileSync(confpath, theJSON.path);
                        if (!(Object.keys(theJSON.packages).length == 0)){
                            logger.log('warn', `do you want to install \x1b[33m${Object.keys(theJSON.packages).length}\x1b[0m packages ?`);
                            const iaccept = prmpt("(y/N) > ").trim().toLowerCase();
                            if (iaccept == ""){
                                return;
                            } else if (['n', 'no'].includes(iaccept)){
                                return;
                            } else if (['y', 'yes'].includes(iaccept)){
                                for (const [pkg, version] of Object.entries(theJSON.packages)){
                                    if (version == "x.x.x"){
                                        execSync(`eggman install ${pkg}`);
                                    } else {
                                        execSync(`eggman install ${pkg}@${version}`);
                                    }
                                }
                                logger.log(`\x1b[33m${Object.keys(theJSON.packages).length}\x1b[0m packages has downloaded`);
                                return;
                            } else {
                                logger.log('warn', 'invalid input - continue as no');
                                return;
                            }
                        }
                    } catch (e) {
                        logger.log('flaw', `error: ${e}`);
                        return;
                    }
                } else {
                    logger.log('warn', 'invalid input - continue as no');
                    return;
                }
            } else {
                try {
                    fs.mkdirSync(theJSON.path, { recursive: true });
                    fs.writeFileSync(path.join(theJSON.path, theJSON.name), "");
                    fs.copyFileSync(confpath, theJSON.path);
                    if (!(Object.keys(theJSON.packages).length == 0)){
                        logger.log('warn', `do you want to install \x1b[33m${Object.keys(theJSON.packages).length}\x1b[0m packages ?`);
                        const iaccept = prmpt("(y/N) > ").trim().toLowerCase();
                        if (iaccept == ""){
                            return;
                        } else if (['n', 'no'].includes(iaccept)){
                            return;
                        } else if (['y', 'yes'].includes(iaccept)){
                            for (const [pkg, version] of Object.entries(theJSON.packages)){
                                if (version == "x.x.x"){
                                    execSync(`eggman install ${pkg}`);
                                } else {
                                    execSync(`eggman install ${pkg}@${version}`);
                                }
                            }
                            logger.log(`\x1b[33m${Object.keys(theJSON.packages).length}\x1b[0m packages has downloaded`);
                            return;
                        } else {
                            logger.log('warn', 'invalid input - continue as no');
                            return;
                        }
                    }
                } catch (e) {
                    logger.log('flaw', `error: ${e}`);
                    return;
                }
            }
        }
    }
});

const processed = new Set<string>();

function isJSON(input: any): any | null {
    try {
        return JSON.parse(input);
    } catch (e) {
        return null;
    }
}

async function installPackageWithDeps(pkg: string, version?: string) {
    const pySite = eggopt.getPythonPackages();
    if (!pySite) {
        logger.log("flaw", "cannot find Python site-packages path.");
        return;
    }

    async function installRecursively(packageName: string, packageVersion?: string) {
        if (processed.has(packageName)) return;
        processed.add(packageName);

        await new Promise<void>((resolve) => {
            if (!packageVersion){
                eggopt.getPackage(packageName, (data) => {
                if (!data.status) {
                    logger.log("flaw", data.message ?? `failed to get ${packageName}`);
                    return resolve();
                }

                const destFile = path.join(pySite as string, path.basename(data.url));
                eggopt.downloadPackage(data.url, destFile, (rt) => {
                    if (!rt.status) {
                        logger.log("flaw", rt.message ?? `failed to download ${packageName}`);
                        return resolve();
                    }

                    logger.log(`package downloaded: ${packageName}`);
                    logger.log("extracting package ...");

                    const extractPath = path.join(pySite as string, data.name);
                    if (fs.existsSync(extractPath)) {
                        eggopt.clearDirectory(extractPath);
                    } else {
                        fs.mkdirSync(extractPath);
                    }

                    eggopt.extractWheel(destFile, extractPath);
                    logger.log(`package installed: ${packageName}`);

                    if (data.requires && Array.isArray(data.requires)) {
                        const deps = eggopt.parseRequirements(data.requires);
                        (async () => {
                            for (const [depName, depSpec] of Object.entries(deps)) {
                                await installRecursively(depName, depSpec || undefined);
                            }
                            resolve();
                        })();
                    } else {
                        resolve();
                    }
                });
            });
            } else {
                eggopt.getPackageByVersion(packageName, packageVersion, (data) => {
                if (!data.status) {
                    logger.log("flaw", data.message ?? `failed to get ${packageName}`);
                    return resolve();
                }

                const destFile = path.join(pySite as string, path.basename(data.url));
                eggopt.downloadPackage(data.url, destFile, (rt) => {
                    if (!rt.status) {
                        logger.log("flaw", rt.message ?? `failed to download ${packageName}`);
                        return resolve();
                    }

                    logger.log(`package downloaded: ${packageName}`);
                    logger.log("extracting package ...");

                    const extractPath = path.join(pySite as string, data.name);
                    if (fs.existsSync(extractPath)) {
                        eggopt.clearDirectory(extractPath);
                    } else {
                        fs.mkdirSync(extractPath);
                    }

                    eggopt.extractWheel(destFile, extractPath);
                    logger.log(`package installed: ${packageName}`);

                    if (data.requires && Array.isArray(data.requires)) {
                        const deps = eggopt.parseRequirements(data.requires);
                        (async () => {
                            for (const [depName, depSpec] of Object.entries(deps)) {
                                await installRecursively(depName, depSpec || undefined);
                            }
                            resolve();
                        })();
                    } else {
                        resolve();
                    }
                });
            });
            }
        });
    }

    await installRecursively(pkg, version);
}


fragrant.parse();