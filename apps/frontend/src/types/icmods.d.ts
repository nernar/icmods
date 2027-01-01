import "@icmods/utils";

declare module "@vue/runtime-core" {
	interface ComponentCustomProperties {
		$getProjectTypeForUrl: (type: string, loaders?: string[], tags?: unknown) => string;
	}
}

declare module "vue" {
	interface ComponentCustomProperties {
		$getProjectTypeForUrl: (type: string, loaders?: string[], tags?: unknown) => string;
	}
}
