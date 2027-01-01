declare module "*.vue" {
	import type { DefineComponent } from "vue";

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const component: DefineComponent<object, object, any>;
	export default component;
}

declare module "*.webp" {
	const src: string;
	export default src;
}

declare module "*.svg?component" {
	import type { FunctionalComponent, SVGAttributes } from "vue";

	const src: FunctionalComponent<SVGAttributes>;
	export default src;
}
