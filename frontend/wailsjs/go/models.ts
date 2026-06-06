export namespace imageconcat {
	
	export class SaveResultRequest {
	    jobId: string;
	    targetPath: string;
	    format: string;
	
	    static createFrom(source: any = {}) {
	        return new SaveResultRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.jobId = source["jobId"];
	        this.targetPath = source["targetPath"];
	        this.format = source["format"];
	    }
	}
	export class StartJobRequest {
	    folderPath: string;
	    mode: string;
	
	    static createFrom(source: any = {}) {
	        return new StartJobRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.folderPath = source["folderPath"];
	        this.mode = source["mode"];
	    }
	}

}

export namespace models {
	
	export class CostInfo {
	    inputTokens: number;
	    outputTokens: number;
	    totalUSD: number;
	
	    static createFrom(source: any = {}) {
	        return new CostInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.inputTokens = source["inputTokens"];
	        this.outputTokens = source["outputTokens"];
	        this.totalUSD = source["totalUSD"];
	    }
	}
	export class Progress {
	    current: number;
	    total: number;
	    file: string;
	
	    static createFrom(source: any = {}) {
	        return new Progress(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.current = source["current"];
	        this.total = source["total"];
	        this.file = source["file"];
	    }
	}
	export class Job {
	    id: string;
	    status: string;
	    mode: string;
	    progress: Progress;
	    result: string;
	    cost: CostInfo;
	    error: string;
	    // Go type: time
	    createdAt: any;
	
	    static createFrom(source: any = {}) {
	        return new Job(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.status = source["status"];
	        this.mode = source["mode"];
	        this.progress = this.convertValues(source["progress"], Progress);
	        this.result = source["result"];
	        this.cost = this.convertValues(source["cost"], CostInfo);
	        this.error = source["error"];
	        this.createdAt = this.convertValues(source["createdAt"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace romorganizer {
	
	export class OrganizeRequest {
	    srcFolder: string;
	    destFolder: string;
	    includeUnknown: boolean;
	    useAI: boolean;
	
	    static createFrom(source: any = {}) {
	        return new OrganizeRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.srcFolder = source["srcFolder"];
	        this.destFolder = source["destFolder"];
	        this.includeUnknown = source["includeUnknown"];
	        this.useAI = source["useAI"];
	    }
	}
	export class OrganizeSummary {
	    totalRoms: number;
	    consoles: number;
	    regions: number;
	    unknown: number;
	
	    static createFrom(source: any = {}) {
	        return new OrganizeSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.totalRoms = source["totalRoms"];
	        this.consoles = source["consoles"];
	        this.regions = source["regions"];
	        this.unknown = source["unknown"];
	    }
	}
	export class RomEntry {
	    name: string;
	    fullPath: string;
	    console: string;
	    region: string;
	    ext: string;
	
	    static createFrom(source: any = {}) {
	        return new RomEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.fullPath = source["fullPath"];
	        this.console = source["console"];
	        this.region = source["region"];
	        this.ext = source["ext"];
	    }
	}
	export class RomGroup {
	    console: string;
	    roms: RomEntry[];
	
	    static createFrom(source: any = {}) {
	        return new RomGroup(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.console = source["console"];
	        this.roms = this.convertValues(source["roms"], RomEntry);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace settings {
	
	export class Settings {
	    deepSeekApiKey: string;
	
	    static createFrom(source: any = {}) {
	        return new Settings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.deepSeekApiKey = source["deepSeekApiKey"];
	    }
	}

}

