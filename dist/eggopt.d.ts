export declare class EggOpt {
    private requirementPattern;
    constructor();
    createUrl(package_name: string): string;
    createUrlVersion(package_name: string, version: string): string;
    /**
     *
     * @returns string | null
     */
    getPythonVersion(): string | null;
    /**
     *
     * @returns string | null
     */
    getPythonPackages(): string | null;
    /**
     *
     * @returns number
     */
    checkPythonVersion(): 2 | 0 | 1;
    downloadPackage(url: string, dest: string, callback: (data: any) => void): Promise<void>;
    extractWheel(wheelPath: string, sitePackagesDir: string): void;
    clearDirectory(dirPath: string): void;
    getLatestVersion(versions: string[]): string;
    getPackage(package_name: string, callback: (data: any) => void): Promise<void>;
    getPackageByVersion(package_name: string, version: string, callback: (data: any) => void): Promise<void>;
    parseRequirements(requirements: string[]): Record<string, string>;
    build(path: string, fname: string): {
        path: string;
        name: string;
        author: string;
        author_email: string;
        version: string;
        license: string;
        description: string;
        packages: {};
        home_pages: never[];
    };
}
